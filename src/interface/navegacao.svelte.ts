import { createContext } from "svelte";

export type Tela =
  | "inicio"
  /** O `item` é um Personagem ou `INVENTARIO_DO_GRUPO`. */
  | "personagens"
  | "mapas"
  | "notas"
  | "encontros"
  /** O que está em andamento ou, sem nenhum, a preparação de um. O `item` é o Encontro de onde parte. */
  | "combate"
  | "biblioteca"
  /** Um item novo da Biblioteca. O `item` é o tipo dele. */
  | "cadastro"
  | "lixeira";

/** Uma tela e, quando couber, o identificador do item aberto nela. */
export interface Lugar {
  readonly tela: Tela;
  readonly item: string | null;
}

/** Onde o Mestre está, por onde passou e como deixou cada lugar. Uma por Campanha aberta. */
export class Navegacao {
  #visitados = $state.raw<readonly Lugar[]>([{ tela: "inicio", item: null }]);
  readonly #lembrancas = new Map<string, unknown>();

  get atual(): Lugar {
    return this.#visitados.at(-1)!;
  }

  /** Identifica o lugar atual. `Estrutura.svelte` recria a tela quando muda. */
  get chave(): string {
    return JSON.stringify([this.atual.tela, this.atual.item]);
  }

  get podeVoltar(): boolean {
    return this.#visitados.length > 1;
  }

  /** Sem `item`, abre a tela inteira, como uma lista. */
  abrir(tela: Tela, item: string | null = null): void {
    if (tela === this.atual.tela && item === this.atual.item) return;
    this.#visitados = [...this.#visitados, { tela, item }];
  }

  voltar(): void {
    if (this.podeVoltar) this.#visitados = this.#visitados.slice(0, -1);
  }

  /**
   * Tira um item excluído do caminho de volta. Se o Mestre estiver nele, vai para a
   * lista da tela.
   */
  esquecer(tela: Tela, item: string): void {
    const ehEle = (lugar: Lugar) => lugar.tela === tela && lugar.item === item;
    const restantes = this.#visitados.filter((lugar) => !ehEle(lugar));
    if (ehEle(this.atual)) restantes.push({ tela, item: null });
    // O que só o item separava ficou repetido, e voltar pareceria não funcionar.
    this.#visitados = restantes.filter((lugar, indice) => {
      const anterior = restantes[indice - 1];
      return anterior?.tela !== lugar.tela || anterior.item !== lugar.item;
    });
  }

  /**
   * Estado reativo que sobrevive à saída do lugar atual, como a posição e o zoom
   * de um Mapa. Chame ao criar o componente e altere o objeto devolvido:
   * `const vista = navegacao.lembrar("vista", { x: 0, y: 0, zoom: 1 })`.
   */
  lembrar<T extends object>(nome: string, inicial: T): T {
    const chave = `${this.chave} ${nome}`;
    if (!this.#lembrancas.has(chave)) {
      const estado = $state(inicial);
      this.#lembrancas.set(chave, estado);
    }
    return this.#lembrancas.get(chave) as T;
  }
}

/** `Estrutura.svelte` fornece; as telas e os resumos obtêm com `obterNavegacao()`. */
export const [obterNavegacao, fornecerNavegacao] = createContext<Navegacao>();
