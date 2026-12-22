//! A leitura dos Pacotes que o Mestre escolhe para importar. O que há neles é conferido e
//! guardado pelo módulo de regras (`src/regras/pacotes.ts`).

use std::fs::File;
use std::io::{ErrorKind, Read};

use crate::erro::Erro;
use crate::escolhidos::Escolhidos;

/// O bastante para vários livros inteiros. A mensagem de `src/regras/mensagens.ts` diz este valor.
const TAMANHO_MAXIMO: u64 = 32 * 1024 * 1024;

/// Os escolhidos para importar desde que o app abriu. A tela não consegue ler outros
/// arquivos do computador.
#[derive(Default)]
pub struct PacotesEscolhidos(pub Escolhidos);

impl PacotesEscolhidos {
    pub fn ler(&self, caminho: &str) -> Result<String, Erro> {
        if !self.0.contem(caminho) {
            return Err(Erro::novo("arquivo-ilegivel", caminho));
        }
        let arquivo = File::open(caminho).map_err(ilegivel)?;
        let grande = || Erro::novo("arquivo-grande", caminho);
        if arquivo.metadata().map_err(ilegivel)?.len() > TAMANHO_MAXIMO {
            return Err(grande());
        }
        // Mesmo que cresça durante a leitura, não passa do limite na memória.
        let mut bytes = Vec::new();
        arquivo
            .take(TAMANHO_MAXIMO + 1)
            .read_to_end(&mut bytes)
            .map_err(ilegivel)?;
        if bytes.len() as u64 > TAMANHO_MAXIMO {
            return Err(grande());
        }
        String::from_utf8(bytes)
            .map_err(|erro| std::io::Error::new(ErrorKind::InvalidData, erro).into())
    }
}

fn ilegivel(erro: std::io::Error) -> Erro {
    Erro::novo("arquivo-ilegivel", erro.to_string())
}
