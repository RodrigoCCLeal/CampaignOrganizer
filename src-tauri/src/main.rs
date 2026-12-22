// Evita abrir um console junto com a janela no executável do Windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod arquivos;
mod erro;
mod pastas;

use std::sync::{Mutex, PoisonError};
use std::time::Duration;

use tauri::{AppHandle, Manager, State, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

use erro::Erro;
use pastas::{Pasta, Pastas};

/// Impede duas gravações ao mesmo tempo.
#[derive(Default)]
struct VezDeGravar(Mutex<()>);

/// Abre o diálogo do sistema e libera a pasta escolhida. `None` se o Mestre cancelar.
#[tauri::command(async)]
fn escolher_pasta(
    janela: WebviewWindow,
    pastas: State<Pastas>,
    titulo: String,
) -> Result<Option<String>, Erro> {
    let escolhida = janela
        .dialog()
        .file()
        .set_parent(&janela)
        .set_title(titulo)
        .blocking_pick_folder();
    let Some(escolhida) = escolhida else {
        return Ok(None);
    };
    let caminho = escolhida
        .into_path()
        .ok()
        .and_then(|caminho| caminho.into_os_string().into_string().ok())
        .ok_or_else(|| Erro::novo("outro", "o caminho da pasta não pode ser usado"))?;
    pastas.autorizar(&caminho);
    Ok(Some(caminho))
}

#[tauri::command(async)]
fn ler_texto(
    pastas: State<Pastas>,
    pasta: Pasta,
    arquivo: String,
) -> Result<Option<String>, Erro> {
    arquivos::ler_texto(&arquivos::dentro_de(&pastas.localizar(&pasta)?, &arquivo)?)
}

#[tauri::command(async)]
fn gravar_texto(
    pastas: State<Pastas>,
    vez: State<VezDeGravar>,
    pasta: Pasta,
    arquivo: String,
    conteudo: String,
) -> Result<(), Erro> {
    let _vez = vez.0.lock().unwrap_or_else(PoisonError::into_inner);
    let destino = arquivos::dentro_de(&pastas.localizar(&pasta)?, &arquivo)?;
    arquivos::substituir(&destino, conteudo.as_bytes())
}

/// A interface mostra a janela quando fica pronta. Se ela falhar antes disso, o app
/// não pode continuar rodando sem janela.
fn mostrar_de_todo_jeito(app: AppHandle) {
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(5));
        if let Some(janela) = app.get_webview_window("main") {
            if !janela.is_visible().unwrap_or(false) {
                let _ = janela.show();
            }
        }
    });
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(VezDeGravar::default())
        .setup(|app| {
            let raiz = app.path().app_data_dir()?;
            app.manage(Pastas::carregar(&raiz));
            mostrar_de_todo_jeito(app.handle().clone());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            escolher_pasta,
            ler_texto,
            gravar_texto
        ])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar o Campaign Organizer");
}
