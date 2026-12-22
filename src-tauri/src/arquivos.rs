//! Leitura e gravação segura de arquivos dentro de uma pasta permitida.

use std::fs::{self, File};
use std::io::{self, ErrorKind, Write};
use std::path::{Path, PathBuf};
use std::thread;
use std::time::Duration;

use crate::erro::{em_uso_por_outro_programa, Erro};

const TENTATIVAS: u32 = 5;
const ESPERA: Duration = Duration::from_millis(60);

/// Junta um caminho relativo com `/` à pasta, recusando o que sairia dela ou
/// usaria caracteres que o Windows não aceita.
pub fn dentro_de(pasta: &Path, arquivo: &str) -> Result<PathBuf, Erro> {
    let mut caminho = pasta.to_path_buf();
    for parte in arquivo.split('/') {
        let proibido = |c: char| c.is_control() || r#"<>:"\|?*"#.contains(c);
        // Terminar em ponto inclui "." e "..".
        if parte.is_empty() || parte.ends_with(['.', ' ']) || parte.contains(proibido) {
            return Err(Erro::novo(
                "outro",
                format!("nome de arquivo inválido: {arquivo}"),
            ));
        }
        caminho.push(parte);
    }
    Ok(caminho)
}

pub fn ler_texto(arquivo: &Path) -> Result<Option<String>, Erro> {
    match fs::read_to_string(arquivo) {
        Ok(texto) => Ok(Some(texto)),
        Err(erro) if erro.kind() == ErrorKind::NotFound => Ok(None),
        Err(erro) => Err(erro.into()),
    }
}

/// Grava em um temporário na mesma pasta, garante que chegou ao disco e só então
/// substitui o original. Se algo falhar, o original fica como estava.
///
/// O temporário leva o número do processo para que o app aberto duas vezes não
/// misture as gravações. Dentro do processo, quem chama grava um por vez.
pub fn substituir(arquivo: &Path, conteudo: &[u8]) -> Result<(), Erro> {
    substituir_com(arquivo, |destino| destino.write_all(conteudo))
}

/// Copia sem carregar o arquivo inteiro na memória, criando a subpasta se faltar.
pub fn copiar(origem: &mut File, arquivo: &Path) -> Result<(), Erro> {
    if let Some(subpasta) = arquivo.parent() {
        fs::create_dir_all(subpasta)?;
    }
    substituir_com(arquivo, |destino| io::copy(origem, destino).map(|_| ()))
}

fn substituir_com(
    arquivo: &Path,
    escrever: impl FnOnce(&mut File) -> io::Result<()>,
) -> Result<(), Erro> {
    let mut nome = arquivo.as_os_str().to_owned();
    nome.push(format!(".{}.tmp", std::process::id()));
    let temporario = PathBuf::from(nome);

    let resultado = File::create(&temporario)
        .and_then(|mut destino| {
            escrever(&mut destino)?;
            destino.sync_all()
        })
        .and_then(|()| renomear(&temporario, arquivo, TENTATIVAS));
    if resultado.is_err() {
        let _ = fs::remove_file(&temporario);
    }
    resultado.map_err(Erro::from)
}

/// No Windows, `rename` substitui um arquivo de uma vez, mas falha enquanto um
/// antivírus ou sincronizador estiver com o arquivo aberto. Costuma durar pouco.
pub fn renomear(de: &Path, para: &Path, tentativas: u32) -> io::Result<()> {
    let mut tentativa = 1;
    loop {
        match fs::rename(de, para) {
            Err(erro) if tentativa < tentativas && pode_ser_passageiro(&erro) => {
                tentativa += 1;
                thread::sleep(ESPERA);
            }
            resultado => return resultado,
        }
    }
}

fn pode_ser_passageiro(erro: &io::Error) -> bool {
    em_uso_por_outro_programa(erro)
        || (cfg!(windows) && erro.kind() == ErrorKind::PermissionDenied)
}
