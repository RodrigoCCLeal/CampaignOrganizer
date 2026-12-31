import { lerLista, ErroDeConversao, type Arquivos } from "./arquivos";
import type { Livro } from "./livros";
import { lerEsperados } from "./lotes";
import { escaparParaRegex } from "./paginas";
import type { SistemaDosLivros } from "./sistemas";

/** Um termo do arquivo do glossário. */
interface Termo {
  readonly ingles: string;
  readonly portugues: string;
  readonly categoria: string;
  /** Só em um nome de item: o tipo dele. "Shield" é uma magia e um equipamento. */
  readonly tipo?: string;
  /** A página do livro de referência que o traz. */
  readonly pagina?: number;
  /** Outras traduções do termo, que os livros usam e o app não. */
  readonly evitar?: readonly string[];
  /** Só estes livros usam as de `evitar` para o termo; nos outros, são outra coisa. */
  readonly livros?: readonly string[];
  readonly obs?: string;
}

/** O que quem converte um lote precisa saber de um termo. */
export type TermoDoLote = Pick<Termo, "ingles" | "portugues" | "tipo" | "evitar">;

interface NomeDeOutroLivro extends TermoDoLote {
  readonly livro: Livro;
}

/** As palavras inglesas mais comuns que não são também portuguesas. */
const INGLES_COMUM =
  "the and of with that which when you your is are be must can until each from this its their they within before after target creature damage feet".split(" ");

const TAMBEM_PORTUGUES: ReadonlySet<string> = new Set(["arcana"]);

/** Os termos de um Sistema, iguais em todos os livros dele. */
export class Glossario {
  readonly #arquivos: Arquivos;
  readonly #livros: readonly Livro[];
  readonly #referencia: string;
  readonly #termos: readonly Termo[];
  readonly #emIngles: RegExp;
  readonly #nomes = new Map<string, readonly NomeDeOutroLivro[]>();

  constructor(arquivos: Arquivos, todos: readonly Livro[], sistema: SistemaDosLivros) {
    const { glossario, livroDeReferencia: referencia } = sistema;
    this.#arquivos = arquivos;
    this.#referencia = referencia;
    // O livro de referência primeiro; entre os outros, o mais antigo dá o nome.
    this.#livros = todos
      .filter((livro) => livro.sistema === sistema.id)
      .toSorted(
        (a, b) =>
          Number(b.id === referencia) - Number(a.id === referencia) ||
          a.publicadoEm.localeCompare(b.publicadoEm),
      );
    this.#termos = lerLista<Termo>(
      arquivos,
      glossario,
      { ingles: "texto", portugues: "texto", categoria: "texto" },
      { tipo: "texto", pagina: "número", evitar: "lista de textos", livros: "lista de textos", obs: "texto" },
    );
    const vistos = new Map<string, Termo>();
    for (const termo of this.#termos) {
      const outro = vistos.get(identidade(termo));
      if (outro && outro.portugues !== termo.portugues) {
        const traducoes = `“${outro.portugues}” e “${termo.portugues}”`;
        throw new ErroDeConversao(`${glossario}: “${termo.ingles}” tem duas traduções: ${traducoes}`);
      }
      vistos.set(identidade(termo), termo);
    }
    const ingles = this.#termos
      .filter(({ ingles: termo, portugues }) => {
        const minusculas = termo.toLowerCase();
        return minusculas !== portugues.toLowerCase() && !TAMBEM_PORTUGUES.has(minusculas);
      })
      .map((termo) => termo.ingles);
    this.#emIngles = palavras([...ingles, ...INGLES_COMUM]);
  }

  /** Os que aparecem no texto, com os nomes que os outros livros já dão aos itens. */
  termosEm(texto: string, livro: Livro): readonly TermoDoLote[] {
    const vistos = new Set<string>();
    return [...this.#termosPara(livro), ...this.#nomesAntesDe(livro)]
      .filter((termo) => {
        const chave = identidade(termo);
        if (vistos.has(chave)) return false;
        vistos.add(chave);
        const procurados = livro.idioma === "en" ? [termo.ingles] : [termo.portugues, ...(termo.evitar ?? [])];
        return palavras(procurados).test(texto);
      })
      .map(({ ingles, portugues, tipo, evitar }) => ({
        ingles,
        portugues,
        ...(tipo && { tipo }),
        ...(evitar && { evitar }),
      }));
  }

  /** O que há de errado com o nome de um item; `null` se nada. */
  nomeDivergente(
    { tipo, nome, nomeOriginal }: { readonly tipo: string; readonly nome: string; readonly nomeOriginal: string },
    livro: Livro,
  ): string | null {
    const procurado = identidade({ tipo, ingles: nomeOriginal });
    const doGlossario = this.#termos.find((termo) => identidade(termo) === procurado);
    if (doGlossario) {
      if (doGlossario.portugues === nome) return null;
      return `“${nome}”; no glossário, “${doGlossario.ingles}” é “${doGlossario.portugues}”`;
    }
    const outro = this.#nomesAntesDe(livro).find((termo) => identidade(termo) === procurado);
    if (!outro || outro.portugues === nome) return null;
    return `“${nome}”; em ${outro.livro.titulo}, “${outro.ingles}” é “${outro.portugues}”`;
  }

  /** O que há de errado com os termos de um texto. */
  termosDivergentes(texto: string, livro: Livro): readonly string[] {
    if (this.#ditaOsTermos(livro)) return [];
    const evitados = this.#termosPara(livro).flatMap(({ ingles, portugues, evitar }) => {
      const achado = evitar && palavras(evitar).exec(texto)?.[0];
      return achado ? [`“${achado}”; o glossário usa “${portugues}” para “${ingles}”`] : [];
    });
    if (livro.idioma === "pt") return evitados;
    const restos = new Set([...texto.matchAll(this.#emIngles)].map(([achado]) => `“${achado}”`));
    return restos.size === 0 ? evitados : [...evitados, `ficou em inglês: ${[...restos].join(", ")}`];
  }

  /**
   * Troca os termos a evitar pelos do glossário, sem as palavras antes dele que concordam com ele,
   * porque o gênero pode mudar. Assim o texto de um livro e o convertido dele, que já usa os
   * termos certos, ficam iguais.
   */
  uniformizador(livro: Livro): (texto: string) => string {
    if (this.#ditaOsTermos(livro)) return (texto) => texto;
    const trocas = this.#termosPara(livro).flatMap(({ portugues, evitar }) =>
      evitar && evitar.length > 0
        ? [[new RegExp(`${CONCORDAM}${palavras([portugues, ...evitar]).source}`, "giu"), portugues] as const]
        : [],
    );
    return (texto) => trocas.reduce((lido, [termo, certo]) => lido.replace(termo, () => certo), texto);
  }

  /** O livro de referência é a própria regra, a não ser que o texto dos itens dele seja uma tradução. */
  #ditaOsTermos({ id, idioma }: Livro): boolean {
    return id === this.#referencia && idioma === "pt";
  }

  /** Sem o que só outros livros devem evitar. */
  #termosPara(livro: Livro): readonly Termo[] {
    return this.#termos.map((termo) => {
      const { evitar, ...semEvitar } = termo;
      return !termo.livros || termo.livros.includes(livro.id) ? termo : semEvitar;
    });
  }

  /** Só os livros que vêm antes na ordem, para dois livros não se apontarem um ao outro. */
  #nomesAntesDe(livro: Livro): readonly NomeDeOutroLivro[] {
    const antes = this.#livros.slice(0, this.#livros.findIndex(({ id }) => id === livro.id));
    return antes.flatMap((outro) => {
      const lidos =
        this.#nomes.get(outro.id) ??
        lerEsperados(this.#arquivos, outro).map(({ tipo, nome, nomeOriginal }) => ({
          ingles: nomeOriginal,
          portugues: nome,
          tipo,
          livro: outro,
        }));
      this.#nomes.set(outro.id, lidos);
      return lidos;
    });
  }
}

/** O que vem antes de um termo e concorda com ele, como em "essa mesma". */
const CONCORDAM = String.raw`(?:(?<!\p{L})(?:${[
  "[oa]s?|uma?|uns|umas|n[oa]s?|d[oa]s?|numa?|aos?|às?|pel[oa]s?",
  "[nd]?es[st][ea]s?|seus?|suas?|mesm[oa]s?|próxim[oa]s?|primeir[oa]s?|outr[oa]s?|tod[oa]s?",
].join("|")})\s+)*`;

function identidade({ ingles, tipo }: Pick<Termo, "ingles" | "tipo">): string {
  return `${tipo ?? ""}:${ingles.toLowerCase().replaceAll("’", "'")}`;
}

/** Qualquer um deles, como palavra inteira; o mais longo primeiro. */
function palavras(termos: readonly string[]): RegExp {
  const opcoes = termos
    .toSorted((a, b) => b.length - a.length)
    .map((termo) => termo.split(/\s+/).map(escaparParaRegex).join("\\s+"));
  return new RegExp(`(?<!\\p{L})(?:${opcoes.join("|")})(?!\\p{L})`, "giu");
}
