//! As cópias de segurança, na subpasta `copias` de uma Campanha. O que elas contêm e
//! quais ficam é decidido em `src/regras/copias-de-seguranca.ts`; aqui só se garante que elas
//! não saem dessa subpasta. Da pasta da Campanha, uma restauração precisa ainda ler e apagar
//! os JSON: só os que estão direto nela.

use std::fs::{self, File};
use std::io::{self, ErrorKind};
use std::path::{Path, PathBuf};

use crate::arquivos;
use crate::erro::Erro;

const SUBPASTA: &str = "copias";

/// Vazia se a subpasta não existir. As sobras de gravações interrompidas não contam.
pub fn listar(campanha: &Path) -> Result<Vec<String>, Erro> {
    if !arquivos::conferir_subpasta(campanha, SUBPASTA)? {
        return Ok(Vec::new());
    }
    let mut nomes = Vec::new();
    for entrada in fs::read_dir(campanha.join(SUBPASTA))? {
        // Um nome que não é texto não foi o app que deu.
        if let Ok(nome) = entrada?.file_name().into_string() {
            if !eh_sobra(&nome) {
                nomes.push(nome);
            }
        }
    }
    Ok(nomes)
}

pub fn ler(campanha: &Path, nome: &str) -> Result<Option<String>, Erro> {
    let arquivo = localizar(campanha, nome)?;
    if !arquivos::conferir_subpasta(campanha, SUBPASTA)? {
        return Ok(None);
    }
    arquivos::ler_texto(&arquivo)
}

/// Quem chama grava um por vez, como em `arquivos::substituir`.
pub fn gravar(campanha: &Path, nome: &str, conteudo: &str) -> Result<(), Erro> {
    let destino = localizar(campanha, nome)?;
    preparar(campanha)?;
    arquivos::substituir(&destino, conteudo.as_bytes())
}

pub fn apagar(campanha: &Path, nome: &str) -> Result<(), Erro> {
    localizar(campanha, nome)?;
    arquivos::apagar(campanha, SUBPASTA, nome)
}

/// Copia JSON da Campanha, byte a byte, para uma pasta nova em `copias`, que só recebe
/// o nome quando está completa.
pub fn guardar(campanha: &Path, nomes: &[String], destino: &str) -> Result<(), Erro> {
    let pasta = arquivos::direto_em(campanha, SUBPASTA, conferir_nome(destino)?)?;
    let origens = nomes
        .iter()
        .map(|nome| json_da_campanha(campanha, nome).map(|origem| (nome, origem)))
        .collect::<Result<Vec<_>, _>>()?;
    preparar(campanha)?;
    if pasta.exists() {
        return Err(Erro::novo("outro", format!("{destino} já existe")));
    }

    let provisoria = pasta.with_file_name(format!("{destino}.{}.tmp", std::process::id()));
    let resultado = fs::create_dir(&provisoria)
        .map_err(Erro::from)
        .and_then(|()| {
            origens.iter().try_for_each(|(nome, origem)| {
                arquivos::copiar(&mut File::open(origem)?, &provisoria.join(nome))
            })
        })
        .and_then(|()| Ok(arquivos::renomear(&provisoria, &pasta, arquivos::TENTATIVAS)?));
    if resultado.is_err() {
        let _ = fs::remove_dir_all(&provisoria);
    }
    resultado
}

/// Apaga um JSON que está direto na pasta da Campanha, menos o principal: sem ele não
/// há Campanha, e nenhuma restauração precisa disso.
pub fn apagar_json(campanha: &Path, nome: &str) -> Result<(), Erro> {
    let alvo = json_da_campanha(campanha, nome)?;
    if nome.eq_ignore_ascii_case("campanha.json") {
        return Err(Erro::novo("outro", "campanha.json não pode ser apagado"));
    }
    arquivos::remover_se_existir(|| fs::remove_file(&alvo))
}

/// Cria a subpasta, se faltar, e limpa as sobras de gravações interrompidas, que podem
/// ter muitos MB.
fn preparar(campanha: &Path) -> Result<(), Erro> {
    match fs::create_dir(campanha.join(SUBPASTA)) {
        Err(erro) if erro.kind() != ErrorKind::AlreadyExists => return Err(erro.into()),
        _ => {}
    }
    arquivos::conferir_subpasta(campanha, SUBPASTA)?;
    for entrada in fs::read_dir(campanha.join(SUBPASTA))?.flatten() {
        if entrada.file_name().to_str().is_some_and(eh_sobra) {
            // Se não der, só ocupa espaço até a próxima vez.
            let _ = apagar_sobra(&entrada);
        }
    }
    Ok(())
}

fn apagar_sobra(entrada: &fs::DirEntry) -> io::Result<()> {
    if entrada.file_type()?.is_dir() {
        fs::remove_dir_all(entrada.path())
    } else {
        fs::remove_file(entrada.path())
    }
}

/// `<nome dado pelo app>.<processo>.tmp`, o único formato dos temporários.
fn eh_sobra(nome: &str) -> bool {
    nome.strip_suffix(".tmp")
        .and_then(|resto| resto.rsplit_once('.'))
        .is_some_and(|(base, processo)| {
            !processo.is_empty()
                && processo.bytes().all(|b| b.is_ascii_digit())
                && conferir_nome(base.strip_suffix(".json").unwrap_or(base)).is_ok()
        })
}

fn localizar(campanha: &Path, nome: &str) -> Result<PathBuf, Erro> {
    conferir_nome(nome.strip_suffix(".json").unwrap_or_default())?;
    arquivos::direto_em(campanha, SUBPASTA, nome)
}

fn json_da_campanha(campanha: &Path, nome: &str) -> Result<PathBuf, Erro> {
    conferir_nome(nome.strip_suffix(".json").unwrap_or_default())?;
    arquivos::dentro_de(campanha, nome)
}

/// Os nomes que o app dá: minúsculas sem acento, números e hífen.
fn conferir_nome(nome: &str) -> Result<&str, Erro> {
    let valido = !nome.is_empty()
        && nome
            .bytes()
            .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-');
    if valido {
        Ok(nome)
    } else {
        Err(Erro::novo("outro", format!("nome inválido: {nome}")))
    }
}
