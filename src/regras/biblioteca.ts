import { ordemAlfabetica } from "./colecao";
import { classesConjuradoras } from "./dnd5e";
import type { Nomear } from "./efeitos";
import { lerPacote, type Pacote } from "./pacote";
import { juntar, type Resultado } from "./resultado";
import { contem } from "./texto";
import type { TextoFormatado } from "./texto-formatado";
import {
  descrever,
  filtrosDe,
  pluralDe,
  resumir,
  tiposDaBiblioteca,
  valoresNoFiltro,
  type ConteudoDoItem,
  type ItemDoPacote,
  type TipoDaBiblioteca,
  type ValorDeFiltro,
} from "./tipos-da-biblioteca";

/** O bastante para mostrar um item da Biblioteca em uma lista e abri-lo. */
export interface ItemDaBiblioteca {
  /** O mesmo em qualquer Pacote que traga o item, porque vem do tipo e da chave dele. */
  readonly id: string;
  readonly tipo: TipoDaBiblioteca;
  readonly nome: string;
  /** Em inglês. */
  readonly nomeOriginal: string;
  readonly livro: string;
  /** O tipo e o que mais o distingue, como "Inimigo, ND 1/4". */
  readonly detalhe: string;
}

/** Tudo o que a tela mostra de um item. */
export interface DetalhesDoItem extends ItemDaBiblioteca, ConteudoDoItem {
  /** O livro e a página, como "Livro do Jogador, página 23". */
  readonly referencia: string;
  readonly texto: TextoFormatado;
  /** O que a licença do conteúdo exige mostrar; `null` se nada. */
  readonly atribuicao: string | null;
}

export interface AtribuicaoDePacote {
  readonly pacote: string;
  readonly texto: string;
}

export interface FiltroDaBiblioteca {
  /** Qualquer parte do nome, em português ou em inglês. */
  readonly busca?: string;
  readonly tipo?: TipoDaBiblioteca;
  readonly livro?: string;
  /**
   * Os filtros próprios de um tipo, pela chave que está em `OpcoesDeFiltro`, como
   * `{ nivel: 3 }`. Deixa só itens que têm todos eles.
   */
  readonly proprios?: Readonly<Record<string, ValorDeFiltro>>;
}

export interface Opcao<T> {
  readonly valor: T;
  readonly rotulo: string;
}

/** Só o que leva a algum item. */
export interface OpcoesDeFiltro {
  readonly tipos: readonly TipoNoFiltro[];
  readonly livros: readonly string[];
}

export interface TipoNoFiltro extends Opcao<TipoDaBiblioteca> {
  /** Os que só valem para itens deste tipo. */
  readonly filtros: readonly {
    readonly chave: string;
    readonly rotulo: string;
    readonly opcoes: readonly Opcao<ValorDeFiltro>[];
  }[];
}

interface Entrada {
  readonly item: ItemDaBiblioteca;
  readonly conteudo: ItemDoPacote;
  readonly pacote: Pacote;
}

/** O conteúdo do Sistema, comum a todas as Campanhas. O Conteúdo base não muda depois de lido. */
export class Biblioteca {
  readonly #textos: readonly string[];
  readonly #aoMudar: () => void;
  #pacotes: readonly Pacote[] = [];
  #entradas: readonly Entrada[] = [];
  /** Pelo identificador. */
  #nomes: ReadonlyMap<string, string> = new Map();

  constructor(pacotes: readonly string[], aoMudar: () => void) {
    this.#textos = pacotes;
    this.#aoMudar = aoMudar;
  }

  /** Um Pacote recusado não impede os outros. */
  carregar(): Resultado {
    const lidos = this.#textos.map(lerPacote);
    this.#pacotes = lidos.flatMap((lido) => (lido.ok ? [lido.pacote] : []));
    const porId = new Map<string, Omit<Entrada, "item">>();
    for (const pacote of this.#pacotes) {
      for (const conteudo of pacote.itens) {
        const id = idDe(conteudo.tipo, conteudo.chave);
        if (!porId.has(id)) porId.set(id, { conteudo, pacote });
      }
    }
    this.#nomes = new Map([...porId].map(([id, { conteudo }]) => [id, conteudo.nome]));
    // Só depois dos nomes: o resumo de um item pode citar outro.
    this.#entradas = [...porId]
      .map(([id, { conteudo, pacote }]) => ({
        item: Object.freeze({
          id,
          tipo: conteudo.tipo,
          nome: conteudo.nome,
          nomeOriginal: conteudo.nomeOriginal,
          livro: pacote.livro,
          detalhe: resumir(conteudo, this.#nomear),
        }),
        conteudo,
        pacote,
      }))
      .sort((a, b) => ordemAlfabetica.compare(a.item.nome, b.item.nome));
    this.#aoMudar();
    return juntar(...lidos);
  }

  readonly #nomear: Nomear = (tipo, chave) =>
    this.#nomes.get(idDe(tipo, chave)) ??
    (tipo === "classe" ? classesConjuradoras[chave] : undefined) ??
    chave;

  listar({ busca = "", tipo, livro, proprios = {} }: FiltroDaBiblioteca = {}): readonly ItemDaBiblioteca[] {
    return this.#entradas
      .filter(
        ({ item, conteudo }) =>
          (contem(item.nome, busca) || contem(item.nomeOriginal, busca)) &&
          (tipo === undefined || item.tipo === tipo) &&
          (livro === undefined || item.livro === livro) &&
          Object.entries(proprios).every(([chave, valor]) =>
            valoresNoFiltro(conteudo, chave).includes(valor),
          ),
      )
      .map(({ item }) => item);
  }

  achar(id: string): DetalhesDoItem | null {
    const entrada = this.#entradas.find(({ item }) => item.id === id);
    if (!entrada) return null;
    const { item, conteudo, pacote } = entrada;
    return {
      ...item,
      ...descrever(conteudo, this.#nomear),
      referencia: `${pacote.livro}, página ${conteudo.referencia.pagina}`,
      texto: conteudo.texto,
      atribuicao: pacote.atribuicao ?? null,
    };
  }

  /** Dos Pacotes carregados que exigem uma, na ordem em que foram carregados. */
  atribuicoes(): readonly AtribuicaoDePacote[] {
    return this.#pacotes.flatMap(({ nome, atribuicao }) =>
      atribuicao === undefined ? [] : [{ pacote: nome, texto: atribuicao }],
    );
  }

  opcoes(): OpcoesDeFiltro {
    return {
      tipos: tiposDaBiblioteca.flatMap((tipo) => {
        const conteudos = this.#entradas
          .map(({ conteudo }) => conteudo)
          .filter((conteudo) => conteudo.tipo === tipo);
        if (conteudos.length === 0) return [];
        const filtros = filtrosDe(tipo).map(({ chave, rotulo, escrever, ordem }) => {
          const valores = conteudos.flatMap((conteudo) => valoresNoFiltro(conteudo, chave));
          const opcoes = [...new Set(valores)].map((valor) => ({
            valor,
            rotulo: escrever(valor, this.#nomear),
          }));
          return { chave, rotulo, opcoes: opcoes.sort(comparador(ordem)) };
        });
        return [{ valor: tipo, rotulo: pluralDe(tipo), filtros }];
      }),
      livros: [...new Set(this.#entradas.map(({ item }) => item.livro))].sort(
        ordemAlfabetica.compare,
      ),
    };
  }
}

function comparador(ordem: readonly ValorDeFiltro[] | undefined) {
  return (a: Opcao<ValorDeFiltro>, b: Opcao<ValorDeFiltro>): number => {
    if (ordem) return ordem.indexOf(a.valor) - ordem.indexOf(b.valor);
    if (typeof a.valor === "number" && typeof b.valor === "number") return a.valor - b.valor;
    return ordemAlfabetica.compare(a.rotulo, b.rotulo);
  };
}

function idDe(tipo: TipoDaBiblioteca, chave: string): string {
  return `${tipo}:${chave}`;
}
