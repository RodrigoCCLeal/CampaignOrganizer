// Evita abrir um console junto com a janela no executável do Windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod arquivos;
mod copias;
mod erro;
mod escolhidos;
mod exportacao;
mod imagens;
mod pacotes;
mod pastas;
mod pedacos;

use std::sync::{Mutex, PoisonError};
use std::time::Duration;

use tauri::ipc::Channel;
use tauri::{AppHandle, Manager, State, WebviewWindow};
use tauri_plugin_dialog::{DialogExt, FilePath};

use erro::Erro;
use escolhidos::Escolhidos;
use exportacao::{
    DestinosEscolhidos, Entrada, ExportadosEscolhidos, ImagemExtraida, ImagemParaExtrair,
};
use imagens::ImagensEscolhidas;
use pacotes::PacotesEscolhidos;
use pastas::{Pasta, Pastas};
use pedacos::{ImagemDeMapa, Preparacoes};

/// Impede duas gravações ao mesmo tempo.
#[derive(Default)]
struct VezDeGravar(Mutex<()>);

/// Para o que pode demorar e não pode ocupar as threads que atendem os outros comandos.
async fn sem_pressa<T: Send + 'static>(
    trabalho: impl FnOnce() -> Result<T, Erro> + Send + 'static,
) -> Result<T, Erro> {
    tauri::async_runtime::spawn_blocking(trabalho)
        .await
        .unwrap_or_else(|erro| Err(Erro::novo("outro", erro.to_string())))
}

fn em_texto(escolhido: FilePath) -> Result<String, Erro> {
    escolhido
        .into_path()
        .ok()
        .and_then(|caminho| caminho.into_os_string().into_string().ok())
        .ok_or_else(|| Erro::novo("outro", "o caminho escolhido não pode ser usado"))
}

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
    let caminho = em_texto(escolhida)?;
    pastas.autorizar(&caminho);
    Ok(Some(caminho))
}

/// `None` se o Mestre cancelar.
fn escolher_arquivo(
    janela: &WebviewWindow,
    titulo: String,
    filtro: &str,
    extensoes: &[&str],
    escolhidos: &Escolhidos,
) -> Result<Option<String>, Erro> {
    let escolhido = janela
        .dialog()
        .file()
        .set_parent(janela)
        .set_title(titulo)
        .add_filter(filtro, extensoes)
        .blocking_pick_file();
    let Some(escolhido) = escolhido else {
        return Ok(None);
    };
    let caminho = em_texto(escolhido)?;
    escolhidos.liberar(&caminho);
    Ok(Some(caminho))
}

/// Abre o diálogo do sistema e libera a cópia da imagem escolhida. `None` se o
/// Mestre cancelar.
#[tauri::command(async)]
fn escolher_imagem(
    janela: WebviewWindow,
    escolhidas: State<ImagensEscolhidas>,
    titulo: String,
    extensoes: Vec<String>,
) -> Result<Option<String>, Erro> {
    let extensoes: Vec<&str> = extensoes.iter().map(String::as_str).collect();
    escolher_arquivo(&janela, titulo, "Imagens", &extensoes, &escolhidas.0)
}

/// Abre o diálogo do sistema, que aceita mais de um arquivo, e libera a leitura dos Pacotes
/// escolhidos. Uma lista vazia se o Mestre cancelar.
#[tauri::command(async)]
fn escolher_pacotes(
    janela: WebviewWindow,
    escolhidos: State<PacotesEscolhidos>,
    titulo: String,
) -> Result<Vec<String>, Erro> {
    let caminhos = janela
        .dialog()
        .file()
        .set_parent(&janela)
        .set_title(titulo)
        .add_filter("Pacotes", &["json"])
        .blocking_pick_files()
        .unwrap_or_default()
        .into_iter()
        .map(em_texto)
        .collect::<Result<Vec<_>, _>>()?;
    for caminho in &caminhos {
        escolhidos.0.liberar(caminho);
    }
    Ok(caminhos)
}

#[tauri::command(async)]
fn ler_pacote(escolhidos: State<PacotesEscolhidos>, origem: String) -> Result<String, Erro> {
    escolhidos.ler(&origem)
}

/// Abre o diálogo do sistema e libera a leitura da Campanha exportada que for escolhida.
/// `None` se o Mestre cancelar.
#[tauri::command(async)]
fn escolher_exportado(
    janela: WebviewWindow,
    escolhidos: State<ExportadosEscolhidos>,
    titulo: String,
) -> Result<Option<String>, Erro> {
    escolher_arquivo(&janela, titulo, "Campanhas exportadas", &["zip"], &escolhidos.0)
}

/// Abre o diálogo de salvar do sistema, que já pergunta antes de substituir um arquivo, e
/// libera a gravação no caminho escolhido. `None` se o Mestre cancelar.
#[tauri::command(async)]
fn escolher_destino_da_exportacao(
    janela: WebviewWindow,
    escolhidos: State<DestinosEscolhidos>,
    titulo: String,
    nome: String,
) -> Result<Option<String>, Erro> {
    let escolhido = janela
        .dialog()
        .file()
        .set_parent(&janela)
        .set_title(titulo)
        .set_file_name(nome)
        .add_filter("Campanhas exportadas", &["zip"])
        .blocking_save_file();
    let Some(escolhido) = escolhido else {
        return Ok(None);
    };
    let caminho = em_texto(escolhido)?;
    escolhidos.0.liberar(&caminho);
    Ok(Some(caminho))
}

#[tauri::command]
async fn exportar(
    app: AppHandle,
    pasta: Pasta,
    destino: String,
    textos: Vec<(String, String)>,
    imagens: Vec<String>,
) -> Result<Vec<String>, Erro> {
    sem_pressa(move || {
        let campanha = app.state::<Pastas>().localizar_campanha(&pasta)?;
        app.state::<DestinosEscolhidos>()
            .exportar(&campanha, &destino, &textos, &imagens)
    })
    .await
}

#[tauri::command]
async fn listar_exportado(app: AppHandle, origem: String) -> Result<Vec<Entrada>, Erro> {
    sem_pressa(move || app.state::<ExportadosEscolhidos>().listar(&origem)).await
}

#[tauri::command]
async fn ler_exportado(app: AppHandle, origem: String, nome: String) -> Result<String, Erro> {
    sem_pressa(move || app.state::<ExportadosEscolhidos>().ler(&origem, &nome)).await
}

#[tauri::command]
async fn extrair_imagens(
    app: AppHandle,
    origem: String,
    pasta: Pasta,
    imagens: Vec<ImagemParaExtrair>,
) -> Result<Vec<ImagemExtraida>, Erro> {
    sem_pressa(move || {
        let campanha = app.state::<Pastas>().localizar_campanha(&pasta)?;
        app.state::<ExportadosEscolhidos>()
            .extrair(&origem, &campanha, &imagens)
    })
    .await
}

#[tauri::command(async)]
fn listar_dados(pastas: State<Pastas>) -> Result<Vec<String>, Erro> {
    arquivos::listar(&pastas.localizar(&Pasta::Dados)?)
}

#[tauri::command(async)]
fn copiar_imagem(
    pastas: State<Pastas>,
    escolhidas: State<ImagensEscolhidas>,
    origem: String,
    pasta: Pasta,
    arquivo: String,
) -> Result<(), Erro> {
    let destino = arquivos::dentro_de(&pastas.localizar(&pasta)?, &arquivo)?;
    arquivos::copiar(&mut escolhidas.abrir(&origem)?, &destino)
}

/// Só apaga imagens da subpasta `imagens`.
#[tauri::command(async)]
fn apagar_imagem(pastas: State<Pastas>, pasta: Pasta, imagem: String) -> Result<(), Erro> {
    imagens::apagar(&pastas.localizar(&pasta)?, &imagem)
}

/// Só apaga o que a preparação do Mapa criou na subpasta `pedacos`.
#[tauri::command]
async fn apagar_pedacos(app: AppHandle, pasta: Pasta, imagem: String) -> Result<(), Erro> {
    // Pode esperar uma preparação parar.
    sem_pressa(move || {
        let campanha = app.state::<Pastas>().localizar(&pasta)?;
        app.state::<Preparacoes>().apagar(&campanha, &imagem)
    })
    .await
}

/// Largura e altura, sem decodificar a imagem.
#[tauri::command(async)]
fn medir_imagem_de_mapa(
    escolhidas: State<ImagensEscolhidas>,
    origem: String,
) -> Result<pedacos::Tamanho, Erro> {
    pedacos::medir(escolhidas.abrir_sem_conferir(&origem)?)
}

/// Só termina quando os pedaços do Mapa estão completos em disco. `preparacao` é o
/// identificador a usar em `cancelar_preparacao`.
#[tauri::command]
async fn preparar_mapa(
    app: AppHandle,
    pasta: Pasta,
    imagem: ImagemDeMapa,
    refazer: bool,
    preparacao: String,
    andamento: Channel<f64>,
) -> Result<(), Erro> {
    // Pode levar minutos.
    sem_pressa(move || {
        let campanha = app.state::<Pastas>().localizar(&pasta)?;
        let ao_andar = |fracao| {
            let _ = andamento.send(fracao);
        };
        app.state::<Preparacoes>()
            .preparar(&preparacao, &campanha, &imagem, refazer, &ao_andar)
    })
    .await
}

#[tauri::command(async)]
fn cancelar_preparacao(preparacoes: State<Preparacoes>, preparacao: String) {
    preparacoes.cancelar(preparacao);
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

/// Só apaga JSON que está direto na pasta de uma Campanha, menos o principal.
#[tauri::command(async)]
fn apagar_arquivo(pastas: State<Pastas>, pasta: Pasta, arquivo: String) -> Result<(), Erro> {
    copias::apagar_json(&pastas.localizar_campanha(&pasta)?, &arquivo)
}

#[tauri::command(async)]
fn listar_copias(pastas: State<Pastas>, pasta: Pasta) -> Result<Vec<String>, Erro> {
    copias::listar(&pastas.localizar_campanha(&pasta)?)
}

#[tauri::command(async)]
fn ler_copia(pastas: State<Pastas>, pasta: Pasta, nome: String) -> Result<Option<String>, Erro> {
    copias::ler(&pastas.localizar_campanha(&pasta)?, &nome)
}

#[tauri::command(async)]
fn gravar_copia(
    pastas: State<Pastas>,
    vez: State<VezDeGravar>,
    pasta: Pasta,
    nome: String,
    conteudo: String,
) -> Result<(), Erro> {
    let _vez = vez.0.lock().unwrap_or_else(PoisonError::into_inner);
    copias::gravar(&pastas.localizar_campanha(&pasta)?, &nome, &conteudo)
}

#[tauri::command(async)]
fn apagar_copia(pastas: State<Pastas>, pasta: Pasta, nome: String) -> Result<(), Erro> {
    copias::apagar(&pastas.localizar_campanha(&pasta)?, &nome)
}

#[tauri::command(async)]
fn guardar_arquivos(
    pastas: State<Pastas>,
    vez: State<VezDeGravar>,
    pasta: Pasta,
    arquivos: Vec<String>,
    destino: String,
) -> Result<(), Erro> {
    let _vez = vez.0.lock().unwrap_or_else(PoisonError::into_inner);
    copias::guardar(&pastas.localizar_campanha(&pasta)?, &arquivos, &destino)
}

/// A origem da página do app: a do servidor do Vite só existe em desenvolvimento.
fn origem_da_pagina(app: &AppHandle) -> String {
    match &app.config().build.dev_url {
        Some(endereco) if tauri::is_dev() => endereco.origin().ascii_serialization(),
        _ if cfg!(windows) => "http://tauri.localhost".to_owned(),
        _ => "tauri://localhost".to_owned(),
    }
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
        .manage(ImagensEscolhidas::default())
        .manage(PacotesEscolhidos::default())
        .manage(ExportadosEscolhidos::default())
        .manage(DestinosEscolhidos::default())
        .manage(Preparacoes::default())
        .register_asynchronous_uri_scheme_protocol("imagem", |contexto, pedido, resposta| {
            // Fora da thread principal: a imagem pode ser grande, e o disco, lento.
            let app = contexto.app_handle().clone();
            tauri::async_runtime::spawn_blocking(move || {
                resposta.respond(imagens::responder(
                    &app.state::<Pastas>(),
                    &origem_da_pagina(&app),
                    pedido.uri().path(),
                ));
            });
        })
        .setup(|app| {
            let raiz = app.path().app_data_dir()?;
            app.manage(Pastas::carregar(&raiz));
            mostrar_de_todo_jeito(app.handle().clone());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            escolher_pasta,
            escolher_imagem,
            escolher_pacotes,
            ler_pacote,
            escolher_exportado,
            escolher_destino_da_exportacao,
            exportar,
            listar_exportado,
            ler_exportado,
            extrair_imagens,
            listar_dados,
            copiar_imagem,
            apagar_imagem,
            apagar_pedacos,
            medir_imagem_de_mapa,
            preparar_mapa,
            cancelar_preparacao,
            ler_texto,
            gravar_texto,
            apagar_arquivo,
            listar_copias,
            ler_copia,
            gravar_copia,
            apagar_copia,
            guardar_arquivos
        ])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar o Campaign Organizer");
}
