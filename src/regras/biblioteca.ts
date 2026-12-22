import { ordemAlfabetica } from "./colecao";
import { escreverNivelDeDesafio } from "./dnd5e";
import { escreverNivelDaMagia } from "./magia";
import { lerPacote, type Pacote } from "./pacote";
import { juntar, type Resultado } from "./resultado";
import { contem } from "./texto";
import type { TextoFormatado } from "./texto-formatado";
import {
  descrever,
  pluralDe,
  resumir,
  tiposDaBiblioteca,
  type ConteudoDoItem,
  type ItemDoPacote,
  type TipoDaBiblioteca,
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
  /** Nível da magia; 0 são os truques. Deixa só magias. */
  readonly nivel?: number;
  /** Nível de desafio. Deixa só Inimigos. */
  readonly nd?: number;
}

export interface Opcao<T> {
  readonly valor: T;
  readonly rotulo: string;
}

/** Só o que leva a algum item. */
export interface OpcoesDeFiltro {
  readonly tipos: readonly Opcao<TipoDaBiblioteca>[];
  readonly livros: readonly string[];
  readonly niveis: readonly Opcao<number>[];
  readonly niveisDeDesafio: readonly Opcao<number>[];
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

  constructor(pacotes: readonly string[], aoMudar: () => void) {
    this.#textos = pacotes;
    this.#aoMudar = aoMudar;
  }

  /** Um Pacote recusado não impede os outros. */
  carregar(): Resultado {
    const lidos = this.#textos.map(lerPacote);
    this.#pacotes = lidos.flatMap((lido) => (lido.ok ? [lido.pacote] : []));
    const porId = new Map<string, Entrada>();
    for (const entrada of this.#pacotes.flatMap(entradasDe)) {
      if (!porId.has(entrada.item.id)) porId.set(entrada.item.id, entrada);
    }
    this.#entradas = [...porId.values()].sort((a, b) =>
      ordemAlfabetica.compare(a.item.nome, b.item.nome),
    );
    this.#aoMudar();
    return juntar(...lidos);
  }

  listar({ busca = "", tipo, livro, nivel, nd }: FiltroDaBiblioteca = {}): readonly ItemDaBiblioteca[] {
    return this.#entradas
      .filter(
        ({ item, conteudo }) =>
          (contem(item.nome, busca) || contem(item.nomeOriginal, busca)) &&
          (tipo === undefined || item.tipo === tipo) &&
          (livro === undefined || item.livro === livro) &&
          (nivel === undefined || nivelDe(conteudo) === nivel) &&
          (nd === undefined || desafioDe(conteudo) === nd),
      )
      .map(({ item }) => item);
  }

  achar(id: string): DetalhesDoItem | null {
    const entrada = this.#entradas.find(({ item }) => item.id === id);
    if (!entrada) return null;
    const { item, conteudo, pacote } = entrada;
    return {
      ...item,
      ...descrever(conteudo),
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
    const conteudos = this.#entradas.map(({ conteudo }) => conteudo);
    const presentes = new Set(conteudos.map(({ tipo }) => tipo));
    return {
      tipos: tiposDaBiblioteca
        .filter((tipo) => presentes.has(tipo))
        .map((tipo) => ({ valor: tipo, rotulo: pluralDe(tipo) })),
      livros: [...new Set(this.#entradas.map(({ item }) => item.livro))].sort(
        ordemAlfabetica.compare,
      ),
      niveis: opcoesDe(conteudos.map(nivelDe), escreverNivelDaMagia),
      niveisDeDesafio: opcoesDe(conteudos.map(desafioDe), escreverNivelDeDesafio),
    };
  }
}

function nivelDe(item: ItemDoPacote): number | undefined {
  return item.tipo === "magia" ? item.dados.nivel : undefined;
}

function desafioDe(item: ItemDoPacote): number | undefined {
  return item.tipo === "inimigo" ? item.dados.nd : undefined;
}

function opcoesDe(
  valores: readonly (number | undefined)[],
  escrever: (valor: number) => string,
): Opcao<number>[] {
  return [...new Set(valores)]
    .filter((valor) => valor !== undefined)
    .sort((a, b) => a - b)
    .map((valor) => ({ valor, rotulo: escrever(valor) }));
}

function entradasDe(pacote: Pacote): Entrada[] {
  return pacote.itens.map((conteudo) => {
    const { tipo, chave, nome, nomeOriginal } = conteudo;
    const id = `${tipo}:${chave}`;
    const detalhe = resumir(conteudo);
    const item = Object.freeze({ id, tipo, nome, nomeOriginal, livro: pacote.livro, detalhe });
    return { item, conteudo, pacote };
  });
}
