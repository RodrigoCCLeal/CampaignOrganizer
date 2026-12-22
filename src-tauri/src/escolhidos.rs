use std::collections::HashSet;
use std::sync::{Mutex, PoisonError};

/// Os caminhos que o Mestre escolheu em um diálogo do sistema desde que o app abriu.
#[derive(Default)]
pub struct Escolhidos(Mutex<HashSet<String>>);

impl Escolhidos {
    pub fn liberar(&self, caminho: &str) {
        self.0
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
            .insert(caminho.to_owned());
    }

    pub fn contem(&self, caminho: &str) -> bool {
        self.0
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
            .contains(caminho)
    }
}
