import {
  ehObjeto,
  ErroDeConversao,
  gravarJson,
  lerJson,
  lerLista,
  type Arquivos,
  type Objeto,
} from "./arquivos";
import { chaveDoNome, idDe, montarItem, type ItemEscrito } from "./itens";
import type { Livro } from "./livros";
import { Paginas } from "./paginas";
import { Vocabulario } from "./texto-do-livro";

/** Um item que o livro tem, segundo o índice ou uma lista dele, e não segundo o que foi convertido. */
export interface Esperado {
  /** `<tipo>:<chave>`. */
  readonly id: string;
  /** Itens de grupos diferentes ficam em lotes diferentes. */
  readonly grupo: string;
  readonly tipo: string;
  readonly nome: string;
  readonly nomeOriginal: string;
  /** A página impressa em que o item começa. */
  readonly pagina: number;
  /** A última. Ausente, o item termina na mesma ou na seguinte. */
  readonly ate?: number;
  /** Outras páginas com texto dele, como as de um grupo. Não contam no tamanho do lote. */
  readonly tambem?: readonly number[];
  /** Valores que outra parte do livro diz do item, pelo caminho, como `dados.nivel`. */
  readonly confere?: Objeto;
}

export type SituacaoDoLote =
  | "a-fazer"
  | "em-andamento"
  | "pronto"
  /** Os itens não são mais os que foram conferidos. */
  | "itens-mudaram"
  /** O texto do livro, uma correção ou a lista do lote mudou depois da conferência. */
  | "texto-mudou";

export function mudouDepoisDePronto(situacao: SituacaoDoLote): boolean {
  return situacao === "itens-mudaram" || situacao === "texto-mudou";
}

export interface Lote {
  readonly id: string;
  readonly grupo: string;
  /** Páginas impressas. */
  readonly de: number;
  readonly ate: number;
  /** As páginas fora de `de` a `ate` que têm texto dos itens, em ordem. */
  readonly tambem: readonly number[];
  readonly itens: readonly string[];
  readonly situacao: SituacaoDoLote;
  /** Quantos dos itens da lista já estão escritos. */
  readonly convertidos: number;
  readonly faltando: readonly string[];
}

export interface LimitesDoLote {
  readonly paginas?: number;
  readonly itens?: number;
}

/** As páginas de um lote. */
export type PaginasDoLote = Pick<Lote, "de" | "ate" | "tambem">;

export function paginasDoLote({ de, ate, tambem }: PaginasDoLote): readonly number[] {
  return [...Array.from({ length: ate - de + 1 }, (_, indice) => de + indice), ...tambem];
}

type LoteGuardado = Pick<Lote, "id" | "grupo" | "itens">;

/** O que foi conferido ao concluir um lote, resumido em uma impressão. */
interface Conclusao {
  readonly itens: string;
  readonly texto: string;
  readonly em: string;
}

/** O andamento da conversão de um livro. Tudo está nos arquivos: outra sessão continua dali. */
export class Lotes {
  readonly #arquivos: Arquivos;
  readonly #livro: Livro;
  readonly paginas: Paginas;
  readonly esperados: readonly Esperado[];
  readonly #porId: ReadonlyMap<string, Esperado>;
  readonly #guardados: readonly LoteGuardado[];
  readonly #conclusoes: Readonly<Record<string, Conclusao>>;
  #vocabulario: Vocabulario | null = null;

  constructor(arquivos: Arquivos, livro: Livro) {
    this.#arquivos = arquivos;
    this.#livro = livro;
    this.paginas = new Paginas(arquivos, livro);
    this.esperados = lerEsperados(arquivos, livro);
    this.#porId = new Map(this.esperados.map((esperado) => [esperado.id, esperado]));
    this.#guardados = (lerJson(arquivos, `${livro.id}/lotes.json`) as LoteGuardado[] | null) ?? [];
    this.#conclusoes =
      (lerJson(arquivos, `${livro.id}/progresso.json`) as Record<string, Conclusao> | null) ?? {};
  }

  /** Só os que ainda têm algum item na lista de esperados. */
  get lista(): readonly Lote[] {
    return this.#guardados.flatMap((guardado) => {
      const esperados = guardado.itens.flatMap((item) => this.#porId.get(item) ?? []);
      if (esperados.length > 0) return [this.#descrever(guardado, esperados)];
      if (this.itens(guardado.id).length === 0) return [];
      throw new ErroDeConversao(
        `O lote ${guardado.id} tem itens escritos, mas nenhum dos dele está mais em ${this.#livro.id}/esperados.json.`,
      );
    });
  }

  achar(id: string): Lote {
    const lote = this.lista.find((outro) => outro.id === id);
    if (!lote) throw new ErroDeConversao(`${this.#livro.titulo} não tem o lote “${id}”.`);
    return lote;
  }

  /** Os esperados que ainda não estão em nenhum lote. */
  get semLote(): readonly Esperado[] {
    const comLote = new Set(this.#guardados.flatMap(({ itens }) => itens));
    return this.esperados.filter(({ id }) => !comLote.has(id));
  }

  /** Cria os lotes do que ainda não tem um, sem mexer nos outros. Devolve os identificadores. */
  dividir({ paginas = 5, itens = 12 }: LimitesDoLote = {}): readonly string[] {
    const novos: LoteGuardado[] = [];
    const numeros = new Map<string, number>();
    for (const { grupo } of this.#guardados) numeros.set(grupo, (numeros.get(grupo) ?? 0) + 1);
    const grupos = Map.groupBy(this.semLote, ({ grupo }) => grupo);
    for (const [grupo, esperados] of grupos) {
      let atual: Esperado[] = [];
      const fechar = () => {
        if (atual.length === 0) return;
        const numero = (numeros.get(grupo) ?? 0) + 1;
        numeros.set(grupo, numero);
        const id = `${grupo}-${String(numero).padStart(2, "0")}`;
        novos.push({ id, grupo, itens: atual.map((esperado) => esperado.id) });
        atual = [];
      };
      for (const esperado of esperados.toSorted((a, b) => a.pagina - b.pagina)) {
        const { de, ate } = this.#intervalo([...atual, esperado]);
        if (atual.length >= itens || ate - de + 1 > paginas) fechar();
        atual.push(esperado);
      }
      fechar();
    }
    if (novos.length > 0) {
      gravarJson(this.#arquivos, `${this.#livro.id}/lotes.json`, [...this.#guardados, ...novos]);
    }
    return novos.map(({ id }) => id);
  }

  /** O que o agente lê para converter o lote. */
  texto(lote: PaginasDoLote): string {
    return paginasDoLote(lote)
      .map(
        (pagina) =>
          `===== página ${pagina} (PDF ${pagina + this.#livro.deslocamento}) =====\n${this.paginas.texto(pagina)}`,
      )
      .join("\n\n");
  }

  /** Sem os títulos das páginas: uma frase pode passar de uma para a outra. */
  textoCorrido(lote: PaginasDoLote): string {
    return paginasDoLote(lote)
      .map((pagina) => this.paginas.texto(pagina))
      .join("\n");
  }

  /** `undefined` se ele não está na lista. */
  esperado(id: string): Esperado | undefined {
    return this.#porId.get(id);
  }

  get vocabulario(): Vocabulario {
    return (this.#vocabulario ??= new Vocabulario(this.paginas));
  }

  /** Os itens já escritos, com os textos no formato do Pacote; vazio se o lote não começou. */
  itens(id: string): readonly ItemEscrito[] {
    const caminho = this.caminhoDosItens(id);
    const lidos = lerJson(this.#arquivos, caminho) ?? [];
    if (!Array.isArray(lidos) || !lidos.every(ehObjeto)) {
      throw new ErroDeConversao(`${caminho} deve ser uma lista de itens`);
    }
    return lidos.map(montarItem);
  }

  caminhoDosItens(id: string): string {
    return `${this.#livro.id}/lotes/${id}.json`;
  }

  concluir(lote: Lote, em: Date): void {
    const conclusao: Conclusao = { ...this.#impressoes(lote), em: em.toISOString() };
    const conclusoes = { ...this.#conclusoes, [lote.id]: conclusao };
    gravarJson(this.#arquivos, `${this.#livro.id}/progresso.json`, conclusoes);
  }

  #descrever({ id, grupo }: LoteGuardado, esperados: readonly Esperado[]): Lote {
    const intervalo = this.#intervalo(esperados);
    const outras = new Set(esperados.flatMap(({ tambem = [] }) => tambem));
    // Uma página que o livro não tem é recusada aqui, como em `#intervalo`.
    for (const pagina of outras) this.paginas.texto(pagina);
    const escritos = new Set(this.itens(id).map(idDe));
    const faltando = esperados.filter((esperado) => !escritos.has(esperado.id)).map((e) => e.id);
    const lote = {
      id,
      grupo,
      ...intervalo,
      tambem: [...outras].filter((n) => n < intervalo.de || n > intervalo.ate).sort((a, b) => a - b),
      itens: esperados.map((esperado) => esperado.id),
      convertidos: esperados.length - faltando.length,
      faltando,
    };
    return { ...lote, situacao: this.#situacao(lote) };
  }

  #situacao(lote: Omit<Lote, "situacao">): SituacaoDoLote {
    const conclusao = this.#conclusoes[lote.id];
    if (!conclusao) return this.itens(lote.id).length > 0 ? "em-andamento" : "a-fazer";
    const agora = this.#impressoes(lote);
    if (agora.itens !== conclusao.itens) return "itens-mudaram";
    return agora.texto === conclusao.texto ? "pronto" : "texto-mudou";
  }

  #impressoes(lote: Omit<Lote, "situacao">): Omit<Conclusao, "em"> {
    const esperados = lote.itens.map((id) => this.#porId.get(id));
    return {
      itens: impressao(JSON.stringify(this.itens(lote.id))),
      texto: impressao(JSON.stringify(esperados) + this.texto(lote)),
    };
  }

  /** Um item sem `ate` pode terminar na página seguinte. */
  #intervalo(esperados: readonly Esperado[]): Pick<Lote, "de" | "ate"> {
    const fins = esperados.map(({ pagina, ate }) => {
      this.paginas.texto(pagina);
      if (ate !== undefined) this.paginas.texto(ate);
      return ate ?? (this.paginas.tem(pagina + 1) ? pagina + 1 : pagina);
    });
    return { de: Math.min(...esperados.map(({ pagina }) => pagina)), ate: Math.max(...fins) };
  }
}

export function lerEsperados(arquivos: Arquivos, livro: Livro): readonly Esperado[] {
  const caminho = `${livro.id}/esperados.json`;
  const lidos = lerLista<Omit<Esperado, "id">>(
    arquivos,
    caminho,
    { grupo: "texto", tipo: "texto", nome: "texto", nomeOriginal: "texto", pagina: "número" },
    { ate: "número", tambem: "lista de números", confere: "objeto" },
  );
  const vistos = new Set<string>();
  return lidos.map((lido) => {
    const id = `${lido.tipo}:${chaveDoNome(lido.nomeOriginal)}`;
    if (vistos.has(id)) throw new ErroDeConversao(`${caminho}: “${id}” está duas vezes na lista`);
    vistos.add(id);
    return { id, ...lido };
  });
}

/** Para perceber uma mudança, e não para segurança (FNV-1a de 64 bits, por caractere). */
export function impressao(texto: string): string {
  let soma = 0xcbf29ce484222325n;
  for (let i = 0; i < texto.length; i += 1) {
    soma = BigInt.asUintN(64, (soma ^ BigInt(texto.charCodeAt(i))) * 0x100000001b3n);
  }
  return soma.toString(16).padStart(16, "0");
}
