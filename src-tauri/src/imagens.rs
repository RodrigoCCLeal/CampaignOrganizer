//! Imagens: a cópia das que o Mestre escolhe e a entrega, para a tela, das que
//! estão na pasta de uma Campanha.

use std::collections::HashSet;
use std::fs::{self, File};
use std::io::{ErrorKind, Read, Seek};
use std::path::{Path, PathBuf};
use std::sync::{Mutex, PoisonError};

use percent_encoding::percent_decode_str;
use tauri::http::{header, Response, StatusCode};

use crate::arquivos;
use crate::erro::Erro;
use crate::pastas::{Pasta, Pastas};

/// As imagens escolhidas no diálogo do sistema desde que o app abriu. A tela não
/// consegue copiar outros arquivos do computador.
#[derive(Default)]
pub struct ImagensEscolhidas(Mutex<HashSet<String>>);

impl ImagensEscolhidas {
    pub fn liberar(&self, caminho: &str) {
        self.0
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
            .insert(caminho.to_owned());
    }

    /// Abre para copiar, depois de conferir que o conteúdo é de uma imagem.
    pub fn abrir(&self, caminho: &str) -> Result<File, Erro> {
        let mut arquivo = self.abrir_sem_conferir(caminho)?;
        let mut inicio = Vec::new();
        arquivo
            .by_ref()
            .take(TAMANHO_DA_ASSINATURA)
            .read_to_end(&mut inicio)
            .and_then(|_| arquivo.rewind())
            .map_err(ilegivel)?;
        if tipo_da_imagem(&inicio).is_none() {
            return Err(Erro::novo("imagem-invalida", caminho));
        }
        Ok(arquivo)
    }

    pub fn abrir_sem_conferir(&self, caminho: &str) -> Result<File, Erro> {
        let escolhidas = self.0.lock().unwrap_or_else(PoisonError::into_inner);
        if !escolhidas.contains(caminho) {
            return Err(Erro::novo("imagem-ilegivel", caminho));
        }
        drop(escolhidas);

        File::open(caminho).map_err(ilegivel)
    }
}

fn ilegivel(erro: std::io::Error) -> Erro {
    Erro::novo("imagem-ilegivel", erro.to_string())
}

/// Responde a `/<pasta da Campanha>/<arquivo>`, com as duas partes codificadas. Só
/// entrega imagens, e só de pastas que o Mestre escolheu. `origem` é a da página do
/// app, a única que pode ler a resposta com `fetch`.
pub fn responder(pastas: &Pastas, origem: &str, endereco: &str) -> Response<Vec<u8>> {
    let (situacao, tipo, bytes) = match ler(pastas, endereco) {
        Ok((tipo, bytes)) => (StatusCode::OK, tipo, bytes),
        Err(situacao) => (situacao, "text/plain", Vec::new()),
    };
    Response::builder()
        .status(situacao)
        .header(header::CONTENT_TYPE, tipo)
        .header(header::X_CONTENT_TYPE_OPTIONS, "nosniff")
        .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, origem)
        // O arquivo pode sumir ou voltar enquanto o app está aberto.
        .header(header::CACHE_CONTROL, "no-store")
        .body(bytes)
        .expect("a resposta só usa cabeçalhos válidos")
}

fn ler(pastas: &Pastas, endereco: &str) -> Result<(&'static str, Vec<u8>), StatusCode> {
    let (pasta, arquivo) = endereco
        .trim_start_matches('/')
        .split_once('/')
        .ok_or(StatusCode::BAD_REQUEST)?;
    let caminho = localizar(pastas, &decodificar(pasta)?, &decodificar(arquivo)?)
        .map_err(|_| StatusCode::FORBIDDEN)?;
    let bytes = fs::read(caminho).map_err(|erro| match erro.kind() {
        ErrorKind::NotFound => StatusCode::NOT_FOUND,
        _ => StatusCode::INTERNAL_SERVER_ERROR,
    })?;
    let tipo = tipo_da_imagem(&bytes).ok_or(StatusCode::FORBIDDEN)?;
    Ok((tipo, bytes))
}

fn localizar(pastas: &Pastas, pasta: &str, arquivo: &str) -> Result<PathBuf, Erro> {
    let pasta = pastas.localizar(&Pasta::Campanha {
        caminho: pasta.to_owned(),
    })?;
    arquivos::dentro_de(&pasta, arquivo)
}

fn decodificar(parte: &str) -> Result<String, StatusCode> {
    percent_decode_str(parte)
        .decode_utf8()
        .map(|texto| texto.into_owned())
        .map_err(|_| StatusCode::BAD_REQUEST)
}

/// O nome do arquivo, em uma referência com a forma das que o app cria:
/// `imagens/<nome>.<extensão>`. É a única que pode levar a apagar algo, porque a
/// referência vem de um JSON que pode ter sido editado por fora. A mesma regra está em
/// `ehImagemCopiada` (`src/regras/imagens.ts`).
pub fn nome_da_copia(imagem: &str) -> Result<&str, Erro> {
    let valido = |nome: &&str| {
        nome.split_once('.').is_some_and(|(base, extensao)| {
            !base.is_empty()
                && base
                    .chars()
                    .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
                && EXTENSOES
                    .iter()
                    .any(|aceita| extensao.eq_ignore_ascii_case(aceita))
        })
    };
    imagem
        .strip_prefix("imagens/")
        .filter(valido)
        .ok_or_else(|| Erro::novo("outro", format!("não é uma imagem copiada: {imagem}")))
}

/// Se ela já não existir, não faz nada.
pub fn apagar(campanha: &Path, imagem: &str) -> Result<(), Erro> {
    arquivos::apagar(campanha, "imagens", nome_da_copia(imagem)?)
}

/// As mesmas de `extensoesDeImagem` (`src/regras/imagens.ts`).
const EXTENSOES: [&str; 5] = ["png", "jpg", "jpeg", "webp", "gif"];

const TAMANHO_DA_ASSINATURA: u64 = 12;

/// Reconhece pelo conteúdo, e não pelo nome, os formatos de `extensoesDeImagem`
/// (`src/regras/imagens.ts`).
fn tipo_da_imagem(bytes: &[u8]) -> Option<&'static str> {
    match bytes {
        [0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A, ..] => Some("image/png"),
        [0xFF, 0xD8, 0xFF, ..] => Some("image/jpeg"),
        [b'G', b'I', b'F', b'8', ..] => Some("image/gif"),
        [b'R', b'I', b'F', b'F', _, _, _, _, b'W', b'E', b'B', b'P', ..] => Some("image/webp"),
        _ => None,
    }
}
