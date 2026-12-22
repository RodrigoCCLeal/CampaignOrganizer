import { createContext, tick, type Component } from "svelte";

export const ID_DA_BARRA = "barra-lateral";

interface Conteudo {
  readonly componente: Component<any>;
  readonly props: Record<string, unknown>;
}

/** A barra lateral direita, a mesma em todas as telas. Continua aberta ao trocar de tela. */
export class Barra {
  #aberta = $state(false);
  #conteudo = $state.raw<Conteudo | null>(null);
  #origemDoFoco: Element | null = null;

  get aberta(): boolean {
    return this.#aberta;
  }

  get conteudo(): Conteudo | null {
    return this.#conteudo;
  }

  /**
   * Abre a barra com um componente e leva o foco até ela. Passe identificadores,
   * não dados: o componente consulta o item e assim acompanha as mudanças, mesmo
   * depois que a tela que o mostrou sair. Com `selecionarCampo`, o foco vai para
   * o primeiro campo, com o texto selecionado, para o Mestre já escrever.
   */
  mostrar<P extends Record<string, unknown>>(
    componente: Component<P>,
    props: P,
    { selecionarCampo = false } = {},
  ): void {
    // O foco que já está na barra não é origem: ela precisa devolvê-lo à tela.
    const foco = document.activeElement;
    if (!foco?.closest(`#${ID_DA_BARRA}`)) this.#origemDoFoco = foco;
    this.#conteudo = { componente, props };
    this.#aberta = true;
    void tick().then(() => {
      const elemento = document.getElementById(ID_DA_BARRA);
      if (!elemento) return;
      elemento.scrollTop = 0;
      const campo = selecionarCampo ? elemento.querySelector("input") : null;
      if (campo) campo.select();
      else elemento.focus();
    });
  }

  /** Abre com o que foi mostrado por último, sem mover o foco. */
  abrir(): void {
    this.#aberta = true;
  }

  /** Devolve o elemento que tinha o foco quando o conteúdo foi mostrado, se ainda existir. */
  fechar(): HTMLElement | null {
    const origem = this.#origemDoFoco;
    this.#origemDoFoco = null;
    this.#aberta = false;
    const existe = origem instanceof HTMLElement && origem.isConnected && origem !== document.body;
    return existe ? origem : null;
  }
}

/** `Estrutura.svelte` fornece; qualquer tela obtém com `obterBarra()`. */
export const [obterBarra, fornecerBarra] = createContext<Barra>();
