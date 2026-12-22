//! O `.zip` de uma Campanha exportada. O que entra nele, e o que é aceito do que vem de fora, é
//! decidido em `src/regras/exportador.ts` e `leitor-do-exportado.ts`; aqui só se garante que
//! nada é lido nem gravado além do que o Mestre escolheu e que nada fica pela metade. As
//! imagens passam aos poucos, sem ficar inteiras na memória.

use std::collections::HashSet;
use std::fs::{self, File};
use std::io::{self, BufReader, BufWriter, ErrorKind, Read, Seek, Write};
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};
use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipArchive, ZipWriter};

use crate::arquivos;
use crate::erro::Erro;
use crate::escolhidos::Escolhidos;
use crate::imagens;

/// O mesmo que `MAXIMO_DO_TEXTO`, em `src/regras/leitor-do-exportado.ts`.
const MAXIMO_DO_TEXTO: u64 = 64 * 1024 * 1024;
/// A partir daí, a entrada precisa do formato estendido.
const ENTRADA_GRANDE: u64 = 4_000_000_000;
const PASSO: usize = 256 * 1024;

/// Os escolhidos para importar desde que o app abriu. A tela não consegue ler outros.
#[derive(Default)]
pub struct ExportadosEscolhidos(pub Escolhidos);

/// Os caminhos em que o Mestre mandou exportar. A tela não consegue gravar em outros.
#[derive(Default)]
pub struct DestinosEscolhidos(pub Escolhidos);

/// O mesmo que `EntradaDoExportado`, em `src/regras/portas.ts`.
#[derive(Serialize)]
pub struct Entrada {
    nome: String,
    tipo: &'static str,
    tamanho: u64,
    comprimido: u64,
}

/// O mesmo que `ImagemParaExtrair`, em `src/regras/portas.ts`.
#[derive(Deserialize)]
pub struct ImagemParaExtrair {
    imagem: String,
    reserva: String,
}

/// O mesmo que `ImagemExtraida`, em `src/regras/portas.ts`.
#[derive(Serialize)]
pub struct ImagemExtraida {
    arquivo: String,
    nova: bool,
}

impl DestinosEscolhidos {
    /// Devolve as que ficaram de fora, por não estarem na pasta ou não serem imagens. Nada é comprimido: as imagens já são, e
    /// assim nenhum texto, por mais repetitivo que seja, parece uma "bomba" ao importar.
    pub fn exportar(
        &self,
        campanha: &Path,
        destino: &str,
        textos: &[(String, String)],
        imagens: &[String],
    ) -> Result<Vec<String>, Erro> {
        if !self.0.contem(destino) {
            return Err(Erro::novo("outro", format!("{destino} não foi escolhido")));
        }
        if textos.iter().any(|(_, texto)| texto.len() as u64 > MAXIMO_DO_TEXTO) {
            return Err(Erro::novo("outro", "um dos JSON passa de 64 MB"));
        }
        let ha_imagens = arquivos::conferir_subpasta(campanha, "imagens")?;
        let mut origens = Vec::new();
        for imagem in imagens {
            imagens::nome_da_copia(imagem)?;
            origens.push((imagem, arquivos::dentro_de(campanha, imagem)?));
        }

        let mut ausentes = Vec::new();
        arquivos::substituir_com(Path::new(destino), |arquivo| {
            let mut zip = ZipWriter::new(BufWriter::with_capacity(PASSO, arquivo));
            let opcoes = SimpleFileOptions::default().compression_method(CompressionMethod::Stored);
            for (nome, texto) in textos {
                zip.start_file(nome.as_str(), opcoes)?;
                zip.write_all(texto.as_bytes())?;
            }
            for (nome, origem) in &origens {
                let imagem = match File::open(origem) {
                    Ok(mut imagem) if ha_imagens => {
                        imagens::e_imagem(&mut imagem)?.then_some(imagem)
                    }
                    Err(erro) if erro.kind() != ErrorKind::NotFound => return Err(erro),
                    _ => None,
                };
                let Some(imagem) = imagem else {
                    ausentes.push((*nome).clone());
                    continue;
                };
                let grande = imagem.metadata()?.len() >= ENTRADA_GRANDE;
                zip.start_file(nome.as_str(), opcoes.large_file(grande))?;
                io::copy(&mut BufReader::with_capacity(PASSO, imagem), &mut zip)?;
            }
            zip.finish()?.flush()
        })?;
        Ok(ausentes)
    }
}

type Zip = ZipArchive<BufReader<File>>;

impl ExportadosEscolhidos {
    fn abrir(&self, caminho: &str) -> Result<Zip, Erro> {
        if !self.0.contem(caminho) {
            return Err(Erro::novo("arquivo-ilegivel", caminho));
        }
        let arquivo = File::open(caminho)
            .map_err(|erro| Erro::novo("arquivo-ilegivel", erro.to_string()))?;
        ZipArchive::new(BufReader::new(arquivo)).map_err(invalido)
    }

    pub fn listar(&self, caminho: &str) -> Result<Vec<Entrada>, Erro> {
        let mut zip = self.abrir(caminho)?;
        // O índice por nome só mostraria a última das repetidas; e entradas que usam os mesmos
        // bytes somam muito mais do que o arquivo tem.
        if zip.has_duplicate_names() || zip.has_overlapping_files().map_err(invalido)? {
            return Err(Erro::novo("exportado-invalido", caminho));
        }
        (0..zip.len())
            .map(|indice| {
                let entrada = zip.by_index_raw(indice).map_err(invalido)?;
                Ok(Entrada {
                    nome: entrada.name().map_err(invalido)?.into_owned(),
                    tipo: if !eh_comum(&entrada) {
                        "outro"
                    } else if entrada.is_dir() {
                        "pasta"
                    } else {
                        "arquivo"
                    },
                    tamanho: entrada.size(),
                    comprimido: entrada.compressed_size(),
                })
            })
            .collect()
    }

    pub fn ler(&self, caminho: &str, nome: &str) -> Result<String, Erro> {
        let mut zip = self.abrir(caminho)?;
        let entrada = zip.by_name(nome).map_err(invalido)?;
        let tamanho = entrada.size();
        if tamanho > MAXIMO_DO_TEXTO {
            return Err(Erro::novo("exportado-invalido", nome));
        }
        // O tamanho declarado pode ser mentira: o que passar dele nem é descomprimido.
        let mut bytes = Vec::new();
        entrada
            .take(tamanho + 1)
            .read_to_end(&mut bytes)
            .map_err(invalido)?;
        if bytes.len() as u64 != tamanho {
            return Err(Erro::novo("exportado-invalido", nome));
        }
        String::from_utf8(bytes).map_err(|erro| Erro::novo("texto-invalido", erro.to_string()))
    }

    /// Extrai e confere todas em uma pasta provisória, e só então as põe em `imagens`.
    pub fn extrair(
        &self,
        caminho: &str,
        campanha: &Path,
        pedidas: &[ImagemParaExtrair],
    ) -> Result<Vec<ImagemExtraida>, Erro> {
        for ImagemParaExtrair { imagem, reserva } in pedidas {
            imagens::nome_da_copia(imagem)?;
            imagens::nome_da_copia(reserva)?;
        }
        let mut zip = self.abrir(caminho)?;
        arquivos::conferir_subpasta(campanha, "imagens")?;
        apagar_sobras(campanha);
        let provisoria = campanha.join(format!("{PROVISORIA}{}.tmp", std::process::id()));
        fs::create_dir(&provisoria)?;
        let resultado = pedidas
            .iter()
            .enumerate()
            .map(|(indice, pedida)| {
                let destino = provisoria.join(indice.to_string());
                extrair_uma(&mut zip, &pedida.imagem, &destino).map(|()| destino)
            })
            .collect::<Result<Vec<_>, _>>()
            .and_then(|extraidas| por_no_lugar(campanha, pedidas, &extraidas));
        let _ = fs::remove_dir_all(&provisoria);
        resultado
    }
}

const PROVISORIA: &str = "importacao.";

/// De importações que o fechamento do app interrompeu.
fn apagar_sobras(campanha: &Path) {
    for entrada in fs::read_dir(campanha).into_iter().flatten().flatten() {
        let sobra = entrada.file_name().to_str().is_some_and(|nome| {
            nome.strip_prefix(PROVISORIA)
                .and_then(|resto| resto.strip_suffix(".tmp"))
                .is_some_and(|n| !n.is_empty() && n.bytes().all(|b| b.is_ascii_digit()))
        });
        if sobra {
            let _ = fs::remove_dir_all(entrada.path());
        }
    }
}

fn extrair_uma(zip: &mut Zip, nome: &str, destino: &Path) -> Result<(), Erro> {
    let mut entrada = zip.by_name(nome).map_err(invalido)?;
    let declarado = entrada.size();
    let mut arquivo = File::create(destino)?;
    let mut parte = vec![0; PASSO];
    let mut lidos = 0;
    loop {
        // Separadas, porque uma falha ao ler é do `.zip`, e ao gravar, do disco.
        let quantos = encher(&mut entrada, &mut parte).map_err(invalido)?;
        if lidos == 0 && imagens::tipo_da_imagem(&parte[..quantos]).is_none() {
            return Err(Erro::novo("imagem-invalida", nome));
        }
        if quantos == 0 {
            break;
        }
        lidos += quantos as u64;
        if lidos > declarado {
            return Err(Erro::novo("exportado-invalido", nome));
        }
        arquivo.write_all(&parte[..quantos])?;
    }
    if lidos != declarado {
        return Err(Erro::novo("exportado-invalido", nome));
    }
    Ok(arquivo.sync_all()?)
}

/// Só devolve menos do que cabe se a origem acabou.
fn encher(origem: &mut impl Read, parte: &mut [u8]) -> io::Result<usize> {
    let mut quantos = 0;
    while quantos < parte.len() {
        match origem.read(&mut parte[quantos..]) {
            Ok(0) => break,
            Ok(lidos) => quantos += lidos,
            Err(erro) if erro.kind() == ErrorKind::Interrupted => {}
            Err(erro) => return Err(erro),
        }
    }
    Ok(quantos)
}

/// Se alguma não puder, as que já foram saem.
fn por_no_lugar(
    campanha: &Path,
    pedidas: &[ImagemParaExtrair],
    extraidas: &[PathBuf],
) -> Result<Vec<ImagemExtraida>, Erro> {
    match fs::create_dir(campanha.join("imagens")) {
        Err(erro) if erro.kind() != ErrorKind::AlreadyExists => return Err(erro.into()),
        _ => {}
    }
    let mut ocupados = HashSet::new();
    for entrada in fs::read_dir(campanha.join("imagens"))? {
        ocupados.insert(sem_extensao(&entrada?.path()));
    }
    let mut postas = Vec::new();
    for (pedida, extraida) in pedidas.iter().zip(extraidas) {
        match por_uma(campanha, &ocupados, pedida, extraida) {
            Ok(posta) => postas.push(posta),
            Err(erro) => {
                for posta in postas.iter().filter(|posta| posta.nova) {
                    let _ = imagens::apagar(campanha, &posta.arquivo);
                }
                return Err(erro);
            }
        }
    }
    Ok(postas)
}

/// Os pedaços de um Mapa ficam em uma pasta com o nome da imagem sem a extensão.
fn sem_extensao(imagem: &Path) -> String {
    let nome = imagem.file_stem().unwrap_or_default();
    nome.to_string_lossy().to_lowercase()
}

fn por_uma(
    campanha: &Path,
    ocupados: &HashSet<String>,
    ImagemParaExtrair { imagem, reserva }: &ImagemParaExtrair,
    extraida: &Path,
) -> Result<ImagemExtraida, Erro> {
    let atual = arquivos::dentro_de(campanha, imagem)?;
    if sao_iguais(&atual, extraida)? {
        return Ok(ImagemExtraida {
            arquivo: imagem.clone(),
            nova: false,
        });
    }
    let arquivo = if ocupados.contains(&sem_extensao(&atual)) { reserva } else { imagem };
    let destino = arquivos::dentro_de(campanha, arquivo)?;
    if fs::symlink_metadata(&destino).is_ok() {
        return Err(Erro::novo("outro", format!("{arquivo} já existe")));
    }
    arquivos::renomear(extraida, &destino, arquivos::TENTATIVAS)?;
    Ok(ImagemExtraida {
        arquivo: arquivo.clone(),
        nova: true,
    })
}

fn sao_iguais(um: &Path, outro: &Path) -> Result<bool, Erro> {
    if !um.is_file() || um.metadata()?.len() != outro.metadata()?.len() {
        return Ok(false);
    }
    let (mut um, mut outro) = (File::open(um)?, File::open(outro)?);
    let (mut parte, mut outra) = (vec![0; PASSO], vec![0; PASSO]);
    loop {
        let quantos = encher(&mut um, &mut parte)?;
        if quantos != encher(&mut outro, &mut outra)? || parte[..quantos] != outra[..quantos] {
            return Ok(false);
        }
        if quantos == 0 {
            return Ok(true);
        }
    }
}

/// Um arquivo ou uma pasta que este app sabe ler: nem atalho, nem dispositivo, nem cifrado.
fn eh_comum<R: Read + Seek>(entrada: &zip::read::ZipFile<'_, R>) -> bool {
    const TIPO: u32 = 0o170_000;
    let tipo = entrada.unix_mode().unwrap_or_default() & TIPO;
    !entrada.is_symlink()
        && !entrada.encrypted()
        && matches!(tipo, 0 | 0o100_000 | 0o040_000)
        && matches!(
            entrada.compression(),
            CompressionMethod::Stored | CompressionMethod::Deflated
        )
}

fn invalido(erro: impl std::fmt::Display) -> Erro {
    Erro::novo("exportado-invalido", erro.to_string())
}
