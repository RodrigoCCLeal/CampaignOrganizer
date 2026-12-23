import { ErroDeConversao, gravarJson, lerJson, lerLista, type Arquivos } from "./arquivos";
import type { Livro } from "./livros";

/** Uma página como `extrair.py` a devolve. */
export interface PaginaExtraida {
  /** A partir de 1. */
  readonly pdf: number;
  /** O número que está escrito na margem, se houver. */
  readonly impresso: number | null;
  /** Na ordem de leitura. */
  readonly linhas: readonly string[];
}

export interface Correcao {
  /** A impressa. */
  readonly pagina: number;
  readonly trecho: string;
  readonly correto: string;
  readonly motivo: string;
}

export type CorrecaoConferida = Correcao & {
  /** Por que não foi aplicada; `null` se foi. */
  readonly problema: string | null;
};

export interface ConferenciaDasPaginas {
  readonly conferem: number;
  readonly semNumero: number;
  readonly divergem: readonly {
    readonly pdf: number;
    readonly esperado: number;
    readonly impresso: number;
  }[];
}

/** O texto extraído de um livro, pela página impressa e já com as correções anotadas. */
export class Paginas {
  readonly #livro: Livro;
  readonly #porImpressa: ReadonlyMap<number, PaginaExtraida>;
  readonly #textos = new Map<number, string>();
  readonly correcoes: readonly CorrecaoConferida[];

  constructor(arquivos: Arquivos, livro: Livro) {
    this.#livro = livro;
    const extraido = lerJson(arquivos, caminhoDoTexto(livro)) as { paginas: PaginaExtraida[] } | null;
    if (!extraido) {
      throw new ErroDeConversao(`O texto de ${livro.titulo} ainda não foi extraído.`);
    }
    this.#porImpressa = new Map(
      extraido.paginas.map((pagina) => [pagina.pdf - livro.deslocamento, pagina]),
    );
    for (const [numero, { linhas }] of this.#porImpressa) this.#textos.set(numero, linhas.join("\n"));
    this.correcoes = lerLista<Correcao>(arquivos, `${livro.id}/correcoes.json`, {
      pagina: "número",
      trecho: "texto",
      correto: "texto",
      motivo: "texto",
    }).map((correcao) => ({ ...correcao, problema: this.#corrigir(correcao) }));
  }

  static guardar(arquivos: Arquivos, livro: Livro, paginas: readonly PaginaExtraida[]): void {
    if (paginas.every(({ linhas }) => linhas.join("").trim() === "")) {
      throw new ErroDeConversao(`O PDF de ${livro.titulo} só tem imagens: precisa de OCR.`);
    }
    gravarJson(arquivos, caminhoDoTexto(livro), { pdf: livro.pdf, paginas });
  }

  texto(numero: number): string {
    const texto = this.#textos.get(numero);
    if (texto === undefined) {
      throw new ErroDeConversao(`${this.#livro.titulo} não tem a página ${numero}.`);
    }
    return texto;
  }

  tem(numero: number): boolean {
    return this.#textos.has(numero);
  }

  /** O livro inteiro, na ordem. */
  get tudo(): string {
    return [...this.#textos.values()].join("\n");
  }

  conferir(): ConferenciaDasPaginas {
    const divergem = [];
    let conferem = 0;
    let semNumero = 0;
    for (const [esperado, { pdf, impresso }] of this.#porImpressa) {
      if (impresso === null) semNumero += 1;
      else if (impresso === esperado) conferem += 1;
      else divergem.push({ pdf, esperado, impresso });
    }
    return { conferem, semNumero, divergem };
  }

  /** O trecho pode estar partido em várias linhas. Devolve o problema, se houver. */
  #corrigir({ pagina, trecho, correto }: Correcao): string | null {
    const texto = this.#textos.get(pagina);
    if (texto === undefined) return "o livro não tem esta página";
    const partes = trecho.trim().split(/\s+/).map(escaparParaRegex);
    const procurado = new RegExp(partes.join("\\s+"), "g");
    const vezes = texto.match(procurado)?.length ?? 0;
    if (vezes === 0) return "o trecho não está na página";
    if (vezes > 1) return `o trecho aparece ${vezes} vezes na página: escreva um maior`;
    this.#textos.set(pagina, texto.replace(procurado, () => correto));
    return null;
  }
}

function caminhoDoTexto({ id }: Livro): string {
  return `${id}/texto.json`;
}

export function escaparParaRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
