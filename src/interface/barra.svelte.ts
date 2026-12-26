import { createContext, tick, type Component } from "svelte";

export const ID_DA_BARRA = "barra-lateral";

interface Conteudo {
  readonly componente: Component<any>;
  readonly props: Record<string, unknown>;
}

/** Como estava um conteúdo quando outro foi aberto por cima dele. */
interface Retorno {
  readonly rolagem: number;
  /** O item do link clicado e qual deles, se o conteúdo tiver mais de um para o mesmo item. */
  readonly item: string | undefined;
  readonly ordem: number;
}

/** A barra lateral direita, a mesma em todas as telas. Continua aberta ao trocar de tela. */
export class Barra {
  #aberta = $state(false);
  /** O último é o que aparece; cada um foi aberto a partir do anterior. */
  #pilha = $state.raw<readonly Conteudo[]>([]);
  /** Um para cada conteúdo abaixo do que aparece. */
  #retornos: readonly Retorno[] = [];
  #origemDoFoco: Element | null = null;

  get aberta(): boolean {
    return this.#aberta;
  }

  get conteudo(): Conteudo | null {
    return this.#pilha.at(-1) ?? null;
  }

  /** Para onde `voltar` leva. */
  get anterior(): Conteudo | null {
    return this.#pilha.at(-2) ?? null;
  }

  /** De onde partiu tudo o que foi consultado. É o próprio `conteudo` se nada foi. */
  get base(): Conteudo | null {
    return this.#pilha[0] ?? null;
  }

  /**
   * Abre a barra com um componente e leva o foco até ela. Passe identificadores,
   * não dados: o componente consulta o item e assim acompanha as mudanças, mesmo
   * depois que a tela que o mostrou sair. Com `selecionarCampo`, o foco vai para
   * o primeiro campo, com o texto selecionado, para o Mestre já escrever. Sem
   * `focar`, o foco fica onde está, para o que a barra mostra sem ser pedido.
   */
  mostrar<P extends Record<string, unknown>>(
    componente: Component<P>,
    props: P,
    { selecionarCampo = false, focar = true } = {},
  ): void {
    // O foco que já está na barra não é origem: ela precisa devolvê-lo à tela.
    const foco = document.activeElement;
    if (focar && !foco?.closest(`#${ID_DA_BARRA}`)) this.#origemDoFoco = foco;
    this.#pilha = [{ componente, props }];
    this.#retornos = [];
    this.#aberta = true;
    if (!focar) return;
    void tick().then(() => {
      this.#comecarDoAlto();
      if (selecionarCampo) acharBarra()?.querySelector("input")?.select();
    });
  }

  /**
   * Mostra outro conteúdo por cima do atual, a partir de um link dele, que tem
   * `data-link`. `voltar` devolve o anterior, com a rolagem e o foco nesse link.
   */
  aprofundar<P extends Record<string, unknown>>(
    componente: Component<P>,
    props: P,
    link: HTMLElement,
  ): void {
    const item = link.dataset.link;
    const retorno = {
      rolagem: acharBarra()?.scrollTop ?? 0,
      item,
      ordem: linksPara(item).indexOf(link),
    };
    this.#retornos = [...this.#retornos, retorno];
    this.#pilha = [...this.#pilha, { componente, props }];
    void tick().then(() => this.#comecarDoAlto());
  }

  voltar(): void {
    const retorno = this.#retornos.at(-1);
    if (!retorno) return;
    this.#retornos = this.#retornos.slice(0, -1);
    this.#pilha = this.#pilha.slice(0, -1);
    void tick().then(() => {
      const elemento = acharBarra();
      if (!elemento) return;
      elemento.scrollTop = retorno.rolagem;
      // O link pode ter sumido ou perdido o item, por uma mudança em outra tela.
      const link = linksPara(retorno.item)[retorno.ordem];
      link?.focus();
      if (!link || document.activeElement !== link) elemento.focus();
    });
  }

  #comecarDoAlto(): void {
    const elemento = acharBarra();
    if (!elemento) return;
    elemento.scrollTop = 0;
    elemento.focus();
  }

  /** Abre com o que foi mostrado por último, sem mover o foco. */
  abrir(): void {
    this.#aberta = true;
  }

  /** Fecha e esquece o que mostrava, porque o item deixou de existir. */
  esvaziar(): void {
    this.fechar();
    this.#pilha = [];
    this.#retornos = [];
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

function acharBarra(): HTMLElement | null {
  return document.getElementById(ID_DA_BARRA);
}

function linksPara(item: string | undefined): HTMLElement[] {
  const links = acharBarra()?.querySelectorAll<HTMLElement>("[data-link]") ?? [];
  return [...links].filter((link) => link.dataset.link === item);
}

/** `Estrutura.svelte` fornece; qualquer tela obtém com `obterBarra()`. */
export const [obterBarra, fornecerBarra] = createContext<Barra>();
