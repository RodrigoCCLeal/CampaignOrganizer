import type { Paginas } from "./paginas";

/** Onde um texto deixa de ser igual ao do livro. */
export type Diferenca =
  | { readonly tipo: "igual" }
  /** Começa em um lugar do livro e termina em outro. */
  | { readonly tipo: "misturado" }
  | { readonly tipo: "diferente"; readonly palavra: string };

/** Cada pedaço de uma frase misturada precisa ter ao menos tantas palavras, ou seria acaso. */
const PALAVRAS_DE_UM_PEDACO = 4;

/** As páginas de um lote, para comparar com o que foi convertido delas. */
export class TextoDoLivro {
  readonly texto: string;
  readonly #comparavel: string;
  readonly #uniformizar: (texto: string) => string;

  /** `uniformizar` leva os termos do livro e os do convertido à mesma tradução. */
  constructor(texto: string, uniformizar: (texto: string) => string) {
    this.texto = texto;
    this.#uniformizar = uniformizar;
    this.#comparavel = comparavel(uniformizar(texto));
  }

  comparar(convertido: string): Diferenca {
    const texto = this.#uniformizar(convertido);
    if (this.#tem(texto)) return { tipo: "igual" };
    const palavras = texto.split(/\s+/).filter((palavra) => comparavel(palavra) !== "");
    const comeco = this.#maiorQueTem(palavras.length, (n) => palavras.slice(0, n));
    const fim = this.#maiorQueTem(palavras.length, (n) => palavras.slice(-n));
    const misturado = comeco + fim >= palavras.length && Math.min(comeco, fim) >= PALAVRAS_DE_UM_PEDACO;
    return misturado ? { tipo: "misturado" } : { tipo: "diferente", palavra: palavras[comeco]! };
  }

  /** Um número precisa estar inteiro: "8 metros" não está em "18 metros". */
  #tem(texto: string): boolean {
    const procurado = comparavel(texto);
    for (let em = this.#comparavel.indexOf(procurado); em >= 0; em = this.#comparavel.indexOf(procurado, em + 1)) {
      const antes = this.#comparavel[em - 1] ?? "";
      const depois = this.#comparavel[em + procurado.length] ?? "";
      const cortado = (dentro: string | undefined, fora: string) => /\d/.test(dentro ?? "") && /[\dV]/.test(fora);
      if (!cortado(procurado[0], antes) && !cortado(procurado.at(-1), depois)) return true;
    }
    return false;
  }

  #maiorQueTem(total: number, pedaco: (quantas: number) => readonly string[]): number {
    let quantas = 0;
    while (quantas < total && this.#tem(pedaco(quantas + 1).join(" "))) quantas += 1;
    return quantas;
  }
}

/** Quantas vezes cada palavra aparece no livro inteiro. */
export class Vocabulario {
  readonly #vezes = new Map<string, number>();

  constructor(paginas: Paginas) {
    for (const palavra of palavrasDe(paginas.tudo)) {
      this.#vezes.set(palavra, (this.#vezes.get(palavra) ?? 0) + 1);
    }
  }

  /** As palavras vizinhas que, juntas, formam uma que o livro usa bem mais do que uma delas. */
  partidas(texto: string): { readonly partes: string; readonly inteira: string }[] {
    const vezes = (palavra: string) => this.#vezes.get(palavra) ?? 0;
    const achadas = [];
    for (const [partes, primeira, segunda] of texto.matchAll(/(\p{L}+) (?=(\p{L}+))/gu)) {
      const inteira = `${primeira}${segunda}`.toLowerCase();
      const rara = Math.min(vezes(primeira!.toLowerCase()), vezes(segunda!.toLowerCase()));
      if (rara <= 2 && vezes(inteira) > rara + 1) achadas.push({ partes: `${partes}${segunda}`, inteira });
    }
    return achadas;
  }
}

function palavrasDe(texto: string): readonly string[] {
  return texto.toLowerCase().match(/\p{L}+/gu) ?? [];
}

/**
 * Só letras e números, para o texto do livro, com as suas quebras de linha e hifens, ser igual ao
 * convertido. Uma vírgula decimal, um sinal e o espaço entre dois números mudam o valor, e por
 * isso continuam, como maiúsculas.
 */
function comparavel(texto: string): string {
  return texto
    .normalize("NFD")
    .toLowerCase()
    .replace(/(\d)[.,](?=\d)/g, "$1V")
    .replace(/(\d)\s+(?=\d)/g, "$1E")
    .replace(/\+\s*(?=\d)/g, "P")
    .replace(/(^|[\s(])[-–−](?=\d)/g, "$1N")
    .replace(/[^a-z0-9VEPN]/g, "");
}
