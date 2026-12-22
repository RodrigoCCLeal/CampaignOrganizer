use std::io::{self, ErrorKind};

use serde::Serialize;

/// Os códigos são os de `CodigoDeErroDeArmazenamento`, em `src/regras/portas.ts`.
#[derive(Debug, Serialize)]
pub struct Erro {
    codigo: &'static str,
    detalhe: String,
}

impl Erro {
    pub fn novo(codigo: &'static str, detalhe: impl Into<String>) -> Self {
        Self {
            codigo,
            detalhe: detalhe.into(),
        }
    }
}

impl From<io::Error> for Erro {
    fn from(erro: io::Error) -> Self {
        let codigo = match erro.kind() {
            _ if em_uso_por_outro_programa(&erro) => "sem-permissao",
            ErrorKind::PermissionDenied | ErrorKind::ReadOnlyFilesystem => "sem-permissao",
            ErrorKind::StorageFull | ErrorKind::QuotaExceeded => "disco-cheio",
            ErrorKind::InvalidData => "texto-invalido",
            _ => "outro",
        };
        Self::novo(codigo, erro.to_string())
    }
}

/// ERROR_SHARING_VIOLATION e ERROR_LOCK_VIOLATION, que só existem no Windows.
pub fn em_uso_por_outro_programa(erro: &io::Error) -> bool {
    cfg!(windows) && matches!(erro.raw_os_error(), Some(32 | 33))
}
