/** Liga o módulo de regras à camada nativa (`src-tauri/src/main.rs`). */
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  ErroDeArmazenamento,
  type Armazenamento,
  type CodigoDeErroDeArmazenamento,
  type Portas,
} from "../regras";

const armazenamento: Armazenamento = {
  lerTexto: (pasta, arquivo) => chamar("ler_texto", { pasta, arquivo }),
  gravarTexto: (pasta, arquivo, conteudo) => chamar("gravar_texto", { pasta, arquivo, conteudo }),
};

export const portas: Portas = {
  armazenamento,
  relogio: { agora: () => new Date() },
  ids: { novo: () => crypto.randomUUID() },
};

/**
 * Abre o diálogo do sistema. Devolve `null` se o Mestre cancelar. Só as pastas
 * escolhidas aqui podem ser lidas e gravadas pelo aplicativo.
 */
export function escolherPasta(titulo: string): Promise<string | null> {
  return chamar("escolher_pasta", { titulo });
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
