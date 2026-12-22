//! Pedaços de um Mapa: a imagem dividida em arquivos JPEG pequenos, em vários níveis
//! de redução, para a tela carregar só o que mostra.
//!
//! Ficam em `pedacos/<nome da imagem>/<nível>-<coluna>-<linha>.jpg`, na pasta da
//! Campanha. O nível 0 tem o tamanho original, e cada um dos seguintes, a metade do
//! anterior, até caber em um pedaço. São derivados do original: podem ser apagados.

use std::collections::HashSet;
use std::fs::{self, File};
use std::io::{BufReader, BufWriter, ErrorKind};
use std::path::Path;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Condvar, Mutex, PoisonError};
use std::thread;

use image::codecs::jpeg::JpegEncoder;
use image::metadata::Orientation;
use image::{
    ColorType, DynamicImage, ExtendedColorType, ImageDecoder, ImageError, ImageReader, RgbImage,
};
use serde::{Deserialize, Serialize};

use crate::arquivos;
use crate::erro::Erro;
use crate::imagens;

/// O mesmo que `LADO_DO_PEDACO`, em `src/regras/enquadramento.ts`.
const LADO: usize = 1024;
const QUALIDADE: u8 = 88;
/// JPEG não tem transparência: o que era transparente fica desta cor.
const FUNDO: u32 = 255;
const MAXIMO_DE_THREADS: usize = 4;
const TENTATIVAS_DE_EFETIVAR: u32 = 50;

#[derive(Serialize, PartialEq)]
pub struct Tamanho {
    largura: u32,
    altura: u32,
}

/// O mesmo que `ImagemDeMapa`, em `src/regras/portas.ts`.
#[derive(Deserialize)]
pub struct ImagemDeMapa {
    imagem: String,
    largura: u32,
    altura: u32,
}

pub fn medir(arquivo: File) -> Result<Tamanho, Erro> {
    tamanho_visto(&mut abrir(arquivo)?)
}

/// Uma foto pode estar gravada de lado: vale o tamanho com que ela é vista.
fn tamanho_visto(decodificador: &mut impl ImageDecoder) -> Result<Tamanho, Erro> {
    let (largura, altura) = decodificador.dimensions();
    Ok(match decodificador.orientation()? {
        Orientation::Rotate90
        | Orientation::Rotate270
        | Orientation::Rotate90FlipH
        | Orientation::Rotate270FlipH => Tamanho {
            largura: altura,
            altura: largura,
        },
        _ => Tamanho { largura, altura },
    })
}

/// Uma preparação por vez, porque cada uma pode ocupar perto de 1 GB de memória.
#[derive(Default)]
pub struct Preparacoes {
    vez: Mutex<()>,
    canceladas: Mutex<HashSet<String>>,
    /// O nome da imagem que está sendo preparada.
    em_andamento: Mutex<Option<String>>,
    terminou: Condvar,
}

/// Ao sair de cena, mesmo por um `panic`, a preparação deixa de estar em andamento.
struct EmAndamento<'a>(&'a Preparacoes);

impl Drop for EmAndamento<'_> {
    fn drop(&mut self) {
        self.0.marcar(None);
        self.0.terminou.notify_all();
    }
}

impl Preparacoes {
    /// Vale mesmo que chegue antes do começo da preparação.
    pub fn cancelar(&self, preparacao: String) {
        self.canceladas
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
            .insert(preparacao);
    }

    fn marcar(&self, nome: Option<String>) {
        *self
            .em_andamento
            .lock()
            .unwrap_or_else(PoisonError::into_inner) = nome;
    }

    /// Apaga os pedaços de uma imagem. A preparação dela precisa ter sido cancelada: se
    /// ainda estiver parando, espera, porque ela ainda mexe na pasta.
    pub fn apagar(&self, campanha: &Path, imagem: &str) -> Result<(), Erro> {
        let nome = Path::new(imagens::nome_da_copia(imagem)?)
            .file_stem()
            .and_then(|nome| nome.to_str())
            .unwrap_or_default();
        let em_andamento = self
            .em_andamento
            .lock()
            .unwrap_or_else(PoisonError::into_inner);
        // Com a trava na mão até o fim, nenhuma outra começa durante o apagamento.
        let _em_andamento = self
            .terminou
            .wait_while(em_andamento, |atual| atual.as_deref() == Some(nome))
            .unwrap_or_else(PoisonError::into_inner);
        arquivos::apagar_pasta(campanha, "pedacos", nome)
    }

    fn falhar_se_cancelada(&self, preparacao: &str) -> Result<(), Erro> {
        let canceladas = self
            .canceladas
            .lock()
            .unwrap_or_else(PoisonError::into_inner);
        if canceladas.contains(preparacao) {
            return Err(Erro::novo("outro", "a preparação foi cancelada"));
        }
        Ok(())
    }

    /// Não faz nada se os pedaços já estiverem completos, a não ser que seja para
    /// refazê-los, porque algum pode existir e não abrir. Gera todos em uma
    /// pasta provisória, que só recebe o nome definitivo no fim: uma preparação
    /// interrompida nunca passa por completa.
    pub fn preparar(
        &self,
        preparacao: &str,
        campanha: &Path,
        mapa: &ImagemDeMapa,
        refazer: bool,
        ao_andar: &(dyn Fn(f64) + Sync),
    ) -> Result<(), Erro> {
        let original = arquivos::dentro_de(campanha, &mapa.imagem)?;
        let nome = original
            .file_stem()
            .and_then(|nome| nome.to_str())
            .unwrap_or_default();
        let destino = arquivos::dentro_de(campanha, &format!("pedacos/{nome}"))?;
        if !refazer && estao_completos(&destino, mapa) {
            return Ok(());
        }
        ao_andar(0.0);

        let _vez = self.vez.lock().unwrap_or_else(PoisonError::into_inner);
        self.marcar(Some(nome.to_owned()));
        let _em_andamento = EmAndamento(self);
        self.falhar_se_cancelada(preparacao)?;
        // Pode ter ficado pronto durante a espera.
        if !refazer && estao_completos(&destino, mapa) {
            return Ok(());
        }
        let pedacos = campanha.join("pedacos");
        // Sem recriar a pasta da Campanha, se ela sumiu.
        match fs::create_dir(&pedacos) {
            Err(erro) if erro.kind() != ErrorKind::AlreadyExists => return Err(erro.into()),
            _ => apagar_sobras(&pedacos, nome),
        }
        let provisoria = pedacos.join(format!("{nome}.{}.tmp", std::process::id()));
        let falhar_se_cancelada = || self.falhar_se_cancelada(preparacao);
        let resultado = fs::create_dir(&provisoria)
            .map_err(Erro::from)
            .and_then(|()| gerar(&original, mapa, &provisoria, &falhar_se_cancelada, ao_andar))
            .and_then(|()| efetivar(&provisoria, &destino));
        if resultado.is_err() {
            let _ = fs::remove_dir_all(&provisoria);
        }
        resultado
    }
}

fn efetivar(provisoria: &Path, destino: &Path) -> Result<(), Erro> {
    if destino.exists() {
        fs::remove_dir_all(destino)?;
    }
    // São centenas de arquivos novos, que um antivírus pode demorar a soltar.
    Ok(arquivos::renomear(provisoria, destino, TENTATIVAS_DE_EFETIVAR)?)
}

/// De preparações que o fechamento do app interrompeu.
fn apagar_sobras(pedacos: &Path, nome: &str) {
    let Ok(entradas) = fs::read_dir(pedacos) else {
        return;
    };
    for entrada in entradas.flatten() {
        let sobra = entrada.file_name().to_str().is_some_and(|achado| {
            achado.starts_with(&format!("{nome}.")) && achado.ends_with(".tmp")
        });
        if sobra {
            let _ = fs::remove_dir_all(entrada.path());
        }
    }
}

/// Largura e altura de cada nível.
fn niveis(mapa: &ImagemDeMapa) -> Vec<(usize, usize)> {
    let mut nivel = (mapa.largura as usize, mapa.altura as usize);
    let mut niveis = vec![nivel];
    while nivel.0.max(nivel.1) > LADO {
        nivel = (nivel.0.div_ceil(2), nivel.1.div_ceil(2));
        niveis.push(nivel);
    }
    niveis
}

fn quantos_pedacos((largura, altura): (usize, usize)) -> usize {
    largura.div_ceil(LADO) * altura.div_ceil(LADO)
}

fn nome_do_pedaco(nivel: usize, indice: usize, largura: usize) -> String {
    let colunas = largura.div_ceil(LADO);
    format!("{nivel}-{}-{}.jpg", indice % colunas, indice / colunas)
}

fn estao_completos(pasta: &Path, mapa: &ImagemDeMapa) -> bool {
    let Ok(entradas) = fs::read_dir(pasta) else {
        return false;
    };
    let presentes: HashSet<String> = entradas
        .flatten()
        .filter(|entrada| entrada.metadata().is_ok_and(|dados| dados.len() > 0))
        .filter_map(|entrada| entrada.file_name().into_string().ok())
        .collect();
    niveis(mapa).into_iter().enumerate().all(|(nivel, tamanho)| {
        (0..quantos_pedacos(tamanho))
            .all(|indice| presentes.contains(&nome_do_pedaco(nivel, indice, tamanho.0)))
    })
}

fn gerar(
    original: &Path,
    mapa: &ImagemDeMapa,
    pasta: &Path,
    falhar_se_cancelada: &(dyn Fn() -> Result<(), Erro> + Sync),
    ao_andar: &(dyn Fn(f64) + Sync),
) -> Result<(), Erro> {
    let arquivo = File::open(original).map_err(|erro| match erro.kind() {
        ErrorKind::NotFound => Erro::novo("original-ausente", ""),
        _ => erro.into(),
    })?;
    let mut imagem = decodificar(arquivo, mapa)?;
    let niveis = niveis(mapa);
    let total: usize = niveis.iter().copied().map(quantos_pedacos).sum();
    let prontos = AtomicUsize::new(0);
    let mais_um = || {
        let quantos = prontos.fetch_add(1, Ordering::Relaxed) + 1;
        ao_andar(quantos as f64 / total as f64);
    };
    for nivel in 0..niveis.len() {
        if nivel > 0 {
            falhar_se_cancelada()?;
            imagem.reduzir();
        }
        imagem.gravar(nivel, pasta, falhar_se_cancelada, &mais_um)?;
    }
    Ok(())
}

/// Uma imagem inteira, com 3 bytes (RGB) por pixel.
struct ImagemEmMemoria {
    largura: usize,
    altura: usize,
    bytes: Vec<u8>,
}

impl ImagemEmMemoria {
    /// Metade do tamanho; cada pixel é a média de quatro. Reaproveita a memória: o
    /// que é escrito nunca passa do que já foi lido.
    fn reduzir(&mut self) {
        let (largura, altura) = (self.largura.div_ceil(2), self.altura.div_ceil(2));
        let mut destino = 0;
        for y in 0..altura {
            let de_cima = 2 * y * self.largura;
            let de_baixo = (2 * y + 1).min(self.altura - 1) * self.largura;
            for x in 0..largura {
                let esquerda = 2 * x;
                let direita = (2 * x + 1).min(self.largura - 1);
                for cor in 0..3 {
                    let soma: u32 = [
                        de_cima + esquerda,
                        de_cima + direita,
                        de_baixo + esquerda,
                        de_baixo + direita,
                    ]
                    .into_iter()
                    .map(|pixel| u32::from(self.bytes[pixel * 3 + cor]))
                    .sum();
                    self.bytes[destino] = ((soma + 2) / 4) as u8;
                    destino += 1;
                }
            }
        }
        self.bytes.truncate(destino);
        (self.largura, self.altura) = (largura, altura);
    }

    /// Divide e grava usando mais de um núcleo, mas deixando um livre para a tela.
    fn gravar(
        &self,
        nivel: usize,
        pasta: &Path,
        falhar_se_cancelada: &(dyn Fn() -> Result<(), Erro> + Sync),
        ao_gravar: &(dyn Fn() + Sync),
    ) -> Result<(), Erro> {
        let total = quantos_pedacos((self.largura, self.altura));
        let nucleos = thread::available_parallelism().map_or(1, usize::from);
        let threads = (nucleos - 1).clamp(1, MAXIMO_DE_THREADS).min(total);
        let proximo = AtomicUsize::new(0);
        let trabalhar = || -> Result<(), Erro> {
            loop {
                let indice = proximo.fetch_add(1, Ordering::Relaxed);
                if indice >= total {
                    return Ok(());
                }
                let arquivo = pasta.join(nome_do_pedaco(nivel, indice, self.largura));
                let gravado =
                    falhar_se_cancelada().and_then(|()| self.gravar_pedaco(indice, &arquivo));
                if let Err(erro) = gravado {
                    // As outras threads também param.
                    proximo.store(total, Ordering::Relaxed);
                    return Err(erro);
                }
                ao_gravar();
            }
        };
        thread::scope(|escopo| {
            let equipe: Vec<_> = (0..threads).map(|_| escopo.spawn(trabalhar)).collect();
            equipe.into_iter().try_for_each(|thread| {
                thread
                    .join()
                    .unwrap_or_else(|_| Err(Erro::novo("outro", "falha ao gravar um pedaço")))
            })
        })
    }

    fn gravar_pedaco(&self, indice: usize, arquivo: &Path) -> Result<(), Erro> {
        let colunas = self.largura.div_ceil(LADO);
        let (x, y) = (indice % colunas * LADO, indice / colunas * LADO);
        let largura = LADO.min(self.largura - x);
        let altura = LADO.min(self.altura - y);
        let mut pixels = Vec::with_capacity(largura * altura * 3);
        for linha in y..y + altura {
            let inicio = (linha * self.largura + x) * 3;
            pixels.extend_from_slice(&self.bytes[inicio..inicio + largura * 3]);
        }
        let mut saida = BufWriter::new(File::create(arquivo)?);
        JpegEncoder::new_with_quality(&mut saida, QUALIDADE).encode(
            &pixels,
            largura as u32,
            altura as u32,
            ExtendedColorType::Rgb8,
        )?;
        // Garante que chegou ao disco antes de a pasta valer como completa.
        saida
            .into_inner()
            .map_err(|erro| erro.into_error())?
            .sync_all()?;
        Ok(())
    }
}

fn abrir(arquivo: File) -> Result<impl ImageDecoder, Erro> {
    let mut leitor = ImageReader::new(BufReader::new(arquivo)).with_guessed_format()?;
    // O limite de lado já foi conferido ao criar o Mapa (`src/regras/mapas.ts`).
    leitor.no_limits();
    Ok(leitor.into_decoder()?)
}

fn decodificar(arquivo: File, mapa: &ImagemDeMapa) -> Result<ImagemEmMemoria, Erro> {
    let mut decodificador = abrir(arquivo)?;
    let esperado = Tamanho {
        largura: mapa.largura,
        altura: mapa.altura,
    };
    // O arquivo foi trocado por outro, talvez acima do limite: não chega a ser decodificado.
    if tamanho_visto(&mut decodificador)? != esperado {
        return Err(Erro::novo("mapa-invalido", "as dimensões mudaram"));
    }
    let orientacao = decodificador.orientation()?;
    let cor = decodificador.color_type();
    let (largura, altura) = decodificador.dimensions();
    let mut bytes = reservar(decodificador.total_bytes())?;
    decodificador.read_image(&mut bytes)?;
    let bytes = em_rgb(bytes, cor)?;
    if orientacao == Orientation::NoTransforms {
        return Ok(ImagemEmMemoria {
            largura: largura as usize,
            altura: altura as usize,
            bytes,
        });
    }

    // Virar a imagem usa uma segunda cópia, que o `image` reserva sem poder avisar que faltou.
    drop(reservar(bytes.len() as u64)?);
    let imagem = RgbImage::from_raw(largura, altura, bytes)
        .ok_or_else(|| Erro::novo("mapa-invalido", "faltam pixels"))?;
    let mut imagem = DynamicImage::ImageRgb8(imagem);
    imagem.apply_orientation(orientacao);
    let imagem = imagem.into_rgb8();
    Ok(ImagemEmMemoria {
        largura: imagem.width() as usize,
        altura: imagem.height() as usize,
        bytes: imagem.into_raw(),
    })
}

/// Memória para uma imagem inteira. Sem espaço, o app avisa em vez de cair.
fn reservar(tamanho: u64) -> Result<Vec<u8>, Erro> {
    let sem_memoria = || Erro::novo("memoria-insuficiente", "");
    let tamanho = usize::try_from(tamanho).map_err(|_| sem_memoria())?;
    let mut bytes = Vec::new();
    bytes
        .try_reserve_exact(tamanho)
        .map_err(|_| sem_memoria())?;
    bytes.resize(tamanho, 0);
    Ok(bytes)
}

/// Converte para RGB de 8 bits, pintando o fundo do que for transparente. Quando cabe,
/// usa a mesma memória, porque uma segunda cópia da imagem poderia não caber.
fn em_rgb(mut bytes: Vec<u8>, cor: ColorType) -> Result<Vec<u8>, Erro> {
    if cor == ColorType::Rgb8 {
        return Ok(bytes);
    }
    let canais = usize::from(cor.channel_count());
    let por_pixel = usize::from(cor.bytes_per_pixel());
    let por_canal = por_pixel / canais;
    let pixels = bytes.len() / por_pixel;
    let ler = |bytes: &[u8], pixel: usize| -> [u8; 3] {
        let canal = |qual: usize| -> u32 {
            let inicio = pixel * por_pixel + qual * por_canal;
            if por_canal == 1 {
                u32::from(bytes[inicio])
            } else {
                u32::from(u16::from_ne_bytes([bytes[inicio], bytes[inicio + 1]]) >> 8)
            }
        };
        let opacidade = if cor.has_alpha() { canal(canais - 1) } else { 255 };
        [0, 1, 2].map(|qual| {
            let valor = canal(if cor.has_color() { qual } else { 0 });
            ((valor * opacidade + FUNDO * (255 - opacidade) + 127) / 255) as u8
        })
    };

    if por_pixel >= 3 {
        for pixel in 0..pixels {
            let rgb = ler(&bytes, pixel);
            bytes[pixel * 3..pixel * 3 + 3].copy_from_slice(&rgb);
        }
        bytes.truncate(pixels * 3);
        return Ok(bytes);
    }
    let mut saida = reservar(pixels as u64 * 3)?;
    for (pixel, destino) in saida.chunks_exact_mut(3).enumerate() {
        destino.copy_from_slice(&ler(&bytes, pixel));
    }
    Ok(saida)
}

impl From<ImageError> for Erro {
    fn from(erro: ImageError) -> Self {
        match erro {
            ImageError::Limits(_) => Self::novo("memoria-insuficiente", erro.to_string()),
            // Um arquivo cortado no meio também é uma imagem danificada.
            ImageError::IoError(erro) if erro.kind() != ErrorKind::UnexpectedEof => erro.into(),
            _ => Self::novo("mapa-invalido", erro.to_string()),
        }
    }
}
