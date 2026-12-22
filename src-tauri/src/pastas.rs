//! A que pastas a tela tem acesso: a de dados do app e as de Campanha que o
//! Mestre escolheu no diálogo do sistema. A tela não consegue liberar outras,
//! porque a lista fica fora da pasta de dados que ela pode gravar.

use std::path::{Path, PathBuf};
use std::sync::{Mutex, PoisonError};

use serde::Deserialize;

use crate::arquivos;
use crate::erro::Erro;

/// O mesmo que `Pasta`, em `src/regras/portas.ts`.
#[derive(Deserialize)]
#[serde(tag = "tipo", rename_all = "lowercase")]
pub enum Pasta {
    Dados,
    Campanha { caminho: String },
}

pub struct Pastas {
    dados: PathBuf,
    arquivo_de_autorizadas: PathBuf,
    autorizadas: Mutex<Vec<String>>,
}

impl Pastas {
    /// `raiz` é a pasta que o sistema reserva para o app.
    pub fn carregar(raiz: &Path) -> Self {
        let arquivo_de_autorizadas = raiz.join("pastas-autorizadas.json");
        // Sem a lista, ou com ela danificada, basta o Mestre escolher a pasta de novo.
        let autorizadas = std::fs::read(&arquivo_de_autorizadas)
            .ok()
            .and_then(|bytes| serde_json::from_slice(&bytes).ok())
            .unwrap_or_default();
        Self {
            dados: raiz.join("dados"),
            arquivo_de_autorizadas,
            autorizadas: Mutex::new(autorizadas),
        }
    }

    pub fn autorizar(&self, caminho: &str) {
        let mut autorizadas = self
            .autorizadas
            .lock()
            .unwrap_or_else(PoisonError::into_inner);
        if autorizadas.iter().any(|autorizada| autorizada == caminho) {
            return;
        }
        autorizadas.push(caminho.to_owned());
        // Se não der para gravar, a autorização vale só até o app fechar.
        if let Ok(bytes) = serde_json::to_vec_pretty(&*autorizadas) {
            let _ = std::fs::create_dir_all(&self.dados)
                .map_err(Erro::from)
                .and_then(|()| arquivos::substituir(&self.arquivo_de_autorizadas, &bytes));
        }
    }

    /// Como `localizar`, para o que só existe em uma Campanha.
    pub fn localizar_campanha(&self, pasta: &Pasta) -> Result<PathBuf, Erro> {
        match pasta {
            Pasta::Dados => Err(Erro::novo("outro", "não é a pasta de uma Campanha")),
            Pasta::Campanha { .. } => self.localizar(pasta),
        }
    }

    /// Caminho da pasta em disco. A de dados é criada se faltar; uma de Campanha,
    /// nunca: se sumiu, o Mestre precisa saber.
    pub fn localizar(&self, pasta: &Pasta) -> Result<PathBuf, Erro> {
        match pasta {
            Pasta::Dados => {
                std::fs::create_dir_all(&self.dados)?;
                Ok(self.dados.clone())
            }
            Pasta::Campanha { caminho } => {
                let autorizadas = self
                    .autorizadas
                    .lock()
                    .unwrap_or_else(PoisonError::into_inner);
                if !autorizadas.contains(caminho) {
                    return Err(Erro::novo("pasta-nao-autorizada", caminho));
                }
                let caminho = PathBuf::from(caminho);
                if !caminho.is_dir() {
                    return Err(Erro::novo("pasta-inexistente", ""));
                }
                Ok(caminho)
            }
        }
    }
}
