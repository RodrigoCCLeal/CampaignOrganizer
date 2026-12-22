import type { RegrasNaTela } from "./regras";
import type {
  AvisoDoLink,
  Bloco,
  Posicao,
  Selecao,
  TextoFormatado,
  TipoDeBloco,
  Trecho,
} from "../regras";

const elementoDoBloco: Readonly<Record<TipoDeBloco, string>> = {
  paragrafo: "p",
  titulo: "h2",
  lista: "li",
};

/** O que mostrar em um link; com `aviso`, não há o que abrir. */
type ConsultaDeLink = (id: string) => { readonly nome: string; readonly aviso: AvisoDoLink | null };

export function consultaDeLink(ler: RegrasNaTela["ler"]): ConsultaDeLink {
  return (id) =>
    ler((consultas) => ({ nome: consultas.nomeDoLink(id), aviso: consultas.avisoDoLink(id) }));
}

/** O link, com item, em que um evento aconteceu. O identificador está em `data-link`. */
export function linkDe({ target }: Event): HTMLElement | null {
  return target instanceof Element ? target.closest<HTMLElement>("[data-link][role=link]") : null;
}

/**
 * Mostra um texto formatado dentro de um elemento, editável ou não, e traduz a seleção do
 * navegador para posições no texto, e de volta. Cada filho do elemento é um
 * bloco, e cada filho do bloco, um trecho. O texto do Mestre só entra como nó de
 * texto, nunca como HTML.
 */
export class TextoNoDom {
  readonly #raiz: HTMLElement;
  readonly #consultarLink: ConsultaDeLink;
  #desenhado: TextoFormatado = [];

  constructor(raiz: HTMLElement, consultarLink: ConsultaDeLink) {
    this.#raiz = raiz;
    this.#consultarLink = consultarLink;
  }

  /** Refaz só os blocos que mudaram: os outros são os mesmos objetos. */
  desenhar(texto: TextoFormatado): void {
    const antes = this.#desenhado;
    const menor = Math.min(antes.length, texto.length);
    let inicio = 0;
    while (inicio < menor && antes[inicio] === texto[inicio]) inicio++;
    let fim = 0;
    while (fim < menor - inicio && antes.at(-1 - fim) === texto.at(-1 - fim)) fim++;

    const velhos = [...this.#raiz.children].slice(inicio, antes.length - fim);
    const seguinte = this.#raiz.children[antes.length - fim] ?? null;
    for (const velho of velhos) velho.remove();
    for (const bloco of texto.slice(inicio, texto.length - fim)) {
      this.#raiz.insertBefore(this.#criarBloco(bloco), seguinte);
    }
    this.#desenhado = texto;
  }

  /** Desfaz o que o navegador tiver mudado por conta própria. */
  redesenhar(): void {
    const texto = this.#desenhado;
    this.#desenhado = [];
    this.#raiz.replaceChildren();
    this.desenhar(texto);
  }

  /** O nome vem sempre do item, que pode ter mudado. */
  atualizarLinks(): void {
    for (const link of this.#raiz.querySelectorAll<HTMLElement>("[data-link]")) {
      this.#preencherLink(link);
    }
  }

  /** `null` se a seleção do navegador está fora deste texto. */
  lerSelecao(): Selecao | null {
    const selecao = document.getSelection();
    if (!selecao?.anchorNode || !selecao.focusNode) return null;
    const ancora = this.posicaoDe(selecao.anchorNode, selecao.anchorOffset);
    const foco = this.posicaoDe(selecao.focusNode, selecao.focusOffset);
    return ancora && foco && { ancora, foco };
  }

  selecionar({ ancora, foco }: Selecao): void {
    const de = this.#pontoDe(ancora);
    const ate = this.#pontoDe(foco);
    document.getSelection()?.setBaseAndExtent(de.no, de.deslocamento, ate.no, ate.deslocamento);
  }

  posicaoDe(no: Node, deslocamento: number): Posicao | null {
    if (!this.#raiz.contains(no)) return null;
    if (no === this.#raiz) {
      const bloco = this.#raiz.children[deslocamento];
      if (bloco) return { bloco: deslocamento, deslocamento: 0 };
      const ultimo = this.#raiz.lastElementChild;
      return ultimo
        ? { bloco: this.#raiz.children.length - 1, deslocamento: largura(ultimo) }
        : { bloco: 0, deslocamento: 0 };
    }

    const link = (no instanceof Element ? no : no.parentElement)?.closest("[data-link]");
    let atual: Node = link ?? no;
    let soma = 0;
    if (link) soma = deslocamento > 0 ? 1 : 0;
    else if (no instanceof Text) soma = deslocamento;
    else for (const filho of [...no.childNodes].slice(0, deslocamento)) soma += largura(filho);

    while (atual.parentNode && atual.parentNode !== this.#raiz) {
      for (let irmao = atual.previousSibling; irmao; irmao = irmao.previousSibling) {
        soma += largura(irmao);
      }
      atual = atual.parentNode;
    }
    return { bloco: [...this.#raiz.childNodes].indexOf(atual as ChildNode), deslocamento: soma };
  }

  /** Onde o cursor está na janela. */
  areaDoCursor({ foco }: Selecao): DOMRect {
    const { no, deslocamento } = this.#pontoDe(foco);
    const ponto = document.createRange();
    ponto.setStart(no, deslocamento);
    // Ao lado de um link, o ponto não tem área própria: vale a do link. Em uma linha vazia, a dela.
    const link = no.childNodes[deslocamento - 1] ?? no.childNodes[deslocamento];
    const vizinho = link instanceof HTMLElement ? [...link.getClientRects()].at(-1) : undefined;
    return (
      ponto.getClientRects()[0] ??
      vizinho ??
      this.#raiz.children[foco.bloco]!.getBoundingClientRect()
    );
  }

  #pontoDe({ bloco, deslocamento }: Posicao): { no: Node; deslocamento: number } {
    const elemento = this.#raiz.children[bloco]!;
    let restante = deslocamento;
    let indice = 0;
    for (const filho of elemento.childNodes) {
      const texto = filho instanceof Text ? filho : filho.firstChild;
      const ehLink = filho instanceof HTMLElement && filho.dataset.link !== undefined;
      if (ehLink ? restante === 0 : !(texto instanceof Text)) break;
      if (!ehLink && texto instanceof Text && restante <= texto.length) {
        return { no: texto, deslocamento: restante };
      }
      restante -= largura(filho);
      indice++;
    }
    return { no: elemento, deslocamento: indice };
  }

  #criarBloco({ tipo, trechos }: Bloco): HTMLElement {
    const elemento = document.createElement(elementoDoBloco[tipo]);
    elemento.append(...trechos.map((trecho) => this.#criarTrecho(trecho)));
    // Dá altura à linha vazia e lugar ao cursor depois de um link.
    const ultimo = trechos.at(-1);
    if (!ultimo || "link" in ultimo) elemento.append(document.createElement("br"));
    return elemento;
  }

  #criarTrecho(trecho: Trecho): Node {
    if ("link" in trecho) {
      const link = document.createElement("span");
      link.contentEditable = "false";
      link.dataset.link = trecho.link;
      link.classList.toggle("negrito", trecho.negrito ?? false);
      this.#preencherLink(link);
      return link;
    }
    const texto = document.createTextNode(trecho.texto);
    if (!trecho.negrito) return texto;
    const negrito = document.createElement("strong");
    negrito.append(texto);
    return negrito;
  }

  #preencherLink(link: HTMLElement): void {
    const { nome, aviso } = this.#consultarLink(link.dataset.link!);
    if (link.textContent !== nome) link.textContent = nome;
    link.classList.toggle("sem-item", aviso !== null);
    link.classList.toggle("ausente", aviso?.situacao === "ausente");
    if (!aviso) {
      link.setAttribute("role", "link");
      link.removeAttribute("title");
      link.tabIndex = 0;
    } else {
      link.title = aviso.mensagem;
      link.removeAttribute("role");
      link.removeAttribute("tabindex");
    }
  }
}

/** Como nas posições do texto: um link vale um caractere. */
function largura(no: Node): number {
  if (no instanceof Text) return no.length;
  if (no instanceof HTMLElement && no.dataset.link !== undefined) return 1;
  let soma = 0;
  for (const filho of no.childNodes) soma += largura(filho);
  return soma;
}
