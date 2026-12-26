/** Liga o módulo de regras à camada nativa (`src-tauri/src/main.rs`). */
import { Channel, convertFileSrc, invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import srd from "../../pacotes/srd-5.1.json?raw";
import {
  ErroDeArmazenamento,
  type Armazenamento,
  type CodigoDeErroDeArmazenamento,
  type Portas,
} from "../regras";

const armazenamento: Armazenamento = {
  lerTexto: (pasta, arquivo) => chamar("ler_texto", { pasta, arquivo }),
  gravarTexto: (pasta, arquivo, conteudo) => chamar("gravar_texto", { pasta, arquivo, conteudo }),
  apagarArquivo: (pasta, arquivo) => chamar("apagar_arquivo", { pasta, arquivo }),
  listarDados: () => chamar("listar_dados", {}),
  lerPacote: (origem) => chamar("ler_pacote", { origem }),
  listarCopias: (pasta) => chamar("listar_copias", { pasta }),
  lerCopia: (pasta, nome) => chamar("ler_copia", { pasta, nome }),
  gravarCopia: (pasta, nome, conteudo) => chamar("gravar_copia", { pasta, nome, conteudo }),
  apagarCopia: (pasta, nome) => chamar("apagar_copia", { pasta, nome }),
  guardarArquivos: (pasta, arquivos, destino) =>
    chamar("guardar_arquivos", { pasta, arquivos, destino }),
  copiarImagem: (origem, pasta, arquivo) => chamar("copiar_imagem", { origem, pasta, arquivo }),
  exportar: (pasta, destino, textos, imagens) =>
    chamar("exportar", { pasta, destino, textos: Object.entries(textos), imagens }),
  listarExportado: (origem) => chamar("listar_exportado", { origem }),
  lerExportado: (origem, nome) => chamar("ler_exportado", { origem, nome }),
  extrairImagens: (origem, pasta, imagens) =>
    chamar("extrair_imagens", { origem, pasta, imagens }),
  apagarImagem: (pasta, imagem) => chamar("apagar_imagem", { pasta, imagem }),
  apagarPedacos: (pasta, imagem) => chamar("apagar_pedacos", { pasta, imagem }),
  medirImagemDeMapa: (origem) => chamar("medir_imagem_de_mapa", { origem }),
  prepararMapa(pasta, imagem, refazer, aoAndar) {
    const preparacao = crypto.randomUUID();
    const andamento = new Channel<number>(aoAndar);
    return {
      fim: chamar("preparar_mapa", { pasta, imagem, refazer, preparacao, andamento }),
      cancelar: () => void chamar("cancelar_preparacao", { preparacao }),
    };
  },
};

export const portas: Portas = {
  armazenamento,
  relogio: { agora: () => new Date() },
  ids: { novo: () => crypto.randomUUID() },
  acaso: { dado: sortear },
  pacotesDoAplicativo: [srd],
};

function sortear(faces: number): number {
  // Os sorteios que sobram da divisão são refeitos, ou os números menores sairiam mais.
  const limite = 2 ** 32 - (2 ** 32 % faces);
  const sorteio = new Uint32Array(1);
  do crypto.getRandomValues(sorteio);
  while (sorteio[0]! >= limite);
  return (sorteio[0]! % faces) + 1;
}

/**
 * Abre o diálogo do sistema. Devolve `null` se o Mestre cancelar. Só as pastas
 * escolhidas aqui podem ser lidas e gravadas pelo aplicativo.
 */
export function escolherPasta(titulo: string): Promise<string | null> {
  return chamar("escolher_pasta", { titulo });
}

/**
 * Abre o diálogo do sistema. Devolve `null` se o Mestre cancelar. Só as imagens
 * escolhidas aqui podem ser copiadas para uma Campanha.
 */
export function escolherImagem(extensoes: readonly string[]): Promise<string | null> {
  return chamar("escolher_imagem", { titulo: "Escolha uma imagem", extensoes });
}

/**
 * Abre o diálogo do sistema. Devolve uma lista vazia se o Mestre cancelar. Só os
 * Pacotes escolhidos aqui podem ser importados.
 */
export function escolherPacotes(): Promise<readonly string[]> {
  return chamar("escolher_pacotes", { titulo: "Escolha um ou mais Pacotes a importar" });
}

/**
 * Abre o diálogo do sistema. Devolve `null` se o Mestre cancelar. Só os arquivos
 * escolhidos aqui podem ser importados.
 */
export function escolherExportado(): Promise<string | null> {
  return chamar("escolher_exportado", { titulo: "Escolha a Campanha exportada" });
}

/**
 * Abre o diálogo do sistema, que pergunta antes de substituir um arquivo. Devolve `null` se o
 * Mestre cancelar. Só dá para exportar para um caminho escolhido aqui.
 */
export function escolherDestinoDaExportacao(nome: string): Promise<string | null> {
  return chamar("escolher_destino_da_exportacao", { titulo: "Exportar Campanha", nome });
}

/** Endereço, para um `<img>` ou `fetch`, de uma imagem na pasta de uma Campanha (`src-tauri/src/imagens.rs`). */
export function enderecoDaImagem(pasta: string, imagem: string): string {
  const raiz = convertFileSrc("", "imagem");
  return `${raiz}${encodeURIComponent(pasta)}/${encodeURIComponent(imagem)}`;
}

/** A janela é criada escondida (`tauri.conf.json`), para não piscar no tema errado. */
export function mostrarJanela(): Promise<void> {
  return getCurrentWindow().show();
}

async function chamar<T>(comando: string, argumentos: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(comando, argumentos);
  } catch (erro) {
    if (typeof erro === "object" && erro !== null && "codigo" in erro && "detalhe" in erro) {
      const codigo = erro.codigo as CodigoDeErroDeArmazenamento;
      throw new ErroDeArmazenamento(codigo, String(erro.detalhe));
    }
    throw new ErroDeArmazenamento("outro", String(erro));
  }
}
