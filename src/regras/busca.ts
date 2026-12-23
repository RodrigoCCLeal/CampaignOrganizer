import type { ItemDaBiblioteca } from "./biblioteca";
import { ordemAlfabetica } from "./colecao";
import { nomeDaCitacao, type Citacao, type ConteudoDoResumo, type TipoDeItem } from "./links";
import { acharPelosNomes } from "./texto";
import type { TextoFormatado } from "./texto-formatado";

/** Um resultado da busca geral. Como em uma `Citacao`, se for um Marcador, o item é o Mapa. */
export type AchadoNaBusca = (Citacao | ItemDaBiblioteca) & {
  /** O que o separa de outro de mesmo nome, além do tipo; vazio se nada. */
  readonly distincao: string;
};

/** Do mais provável para o menos. */
export interface ResultadoDaBusca {
  /** Os primeiros. */
  readonly achados: readonly AchadoNaBusca[];
  /** Quantos têm a busca no nome, também os que não estão em `achados`. */
  readonly total: number;
}

/** Algo que a busca geral encontra. */
export interface Procuravel {
  readonly achado: Citacao | ItemDaBiblioteca;
  /** Já por `simplificar`. */
  readonly nomesParaBusca: readonly string[];
  /** Veja `AchadoNaBusca.distincao`. Só é pedido para o que aparece. */
  readonly distinguir: () => string;
  /** O que mais há para separá-lo de outro que ainda pareça igual. Pode ser demorado. */
  readonly detalhar: () => Pick<ConteudoDoResumo, "descricao" | "texto">;
}

export interface FonteDaBusca {
  /** Outra lista a cada mudança; sem mudança, a mesma. */
  procuraveis(): readonly Procuravel[];
}

/** Além disso, o Mestre digita mais do nome. */
const MAXIMO_DE_ACHADOS = 50;

/** Procura pelo nome na Campanha aberta e na Biblioteca. */
export class BuscaGeral {
  readonly #daCampanha: readonly FonteDaBusca[];
  readonly #biblioteca: FonteDaBusca;
  readonly #textoPuro: (texto: TextoFormatado) => string;
  /** De que listas saiu `#indice`. */
  #listas: readonly (readonly Procuravel[])[] = [];
  /** Na ordem dos resultados igualmente próximos da busca. */
  #indice: readonly Procuravel[] = [];
  /** Vale enquanto o índice valer: um item pode mostrar o nome de outro. */
  #detalhes = new Map<Procuravel, readonly (string | undefined)[]>();

  /** `textoPuro` põe o nome do item no lugar de cada link. */
  constructor(
    daCampanha: Readonly<Record<TipoDeItem, FonteDaBusca>>,
    biblioteca: FonteDaBusca,
    textoPuro: (texto: TextoFormatado) => string,
  ) {
    this.#daCampanha = Object.values(daCampanha);
    this.#biblioteca = biblioteca;
    this.#textoPuro = textoPuro;
  }

  procurar(busca: string): ResultadoDaBusca {
    if (!busca.trim()) return { achados: [], total: 0 };
    const todos = acharPelosNomes(this.#atualizarIndice(), busca);
    const mostrados = todos.slice(0, MAXIMO_DE_ACHADOS);
    // Os que ficam de fora também contam ao separar os de mesmo nome.
    const nomes = new Set(mostrados.map(({ achado }) => nomeDaCitacao(achado)));
    const homonimos = todos.filter(({ achado }) => nomes.has(nomeDaCitacao(achado)));
    const descritos = new Map(this.#descrever(homonimos));
    return { achados: mostrados.map((mostrado) => descritos.get(mostrado)!), total: todos.length };
  }

  /** Dois resultados nunca aparecem iguais. */
  #descrever(procuraveis: readonly Procuravel[]): readonly (readonly [Procuravel, AchadoNaBusca])[] {
    const distintos = separarIguais(
      procuraveis.map((procuravel) => ({ procuravel, distincao: procuravel.distinguir() })),
      (procuravel) => this.#detalhar(procuravel),
    );
    return separarIguais(distintos, (_, posicao, total) => [`${posicao} de ${total}`]).map(
      ({ procuravel, distincao }) => [procuravel, { ...procuravel.achado, distincao }],
    );
  }

  /** Lembrado, porque pode haver centenas de mesmo nome e isto se repete a cada tecla. */
  #detalhar(procuravel: Procuravel): readonly (string | undefined)[] {
    let detalhes = this.#detalhes.get(procuravel);
    if (!detalhes) {
      const { descricao, texto } = procuravel.detalhar();
      detalhes = [descricao, encurtar(this.#textoPuro(texto))];
      this.#detalhes.set(procuravel, detalhes);
    }
    return detalhes;
  }

  /** Ordenar custa mais que procurar: só é refeito se alguma fonte mudou. */
  #atualizarIndice(): readonly Procuravel[] {
    const daCampanha = this.#daCampanha.map((fonte) => fonte.procuraveis());
    const daBiblioteca = this.#biblioteca.procuraveis();
    const listas = [...daCampanha, daBiblioteca];
    if (listas.some((lista, indice) => lista !== this.#listas[indice])) {
      this.#listas = listas;
      this.#detalhes = new Map();
      const emOrdem = daCampanha
        .flat()
        .sort((a, b) => ordemAlfabetica.compare(nomeDaCitacao(a.achado), nomeDaCitacao(b.achado)));
      this.#indice = [...emOrdem, ...daBiblioteca];
    }
    return this.#indice;
  }
}

interface Descrito {
  readonly procuravel: Procuravel;
  readonly distincao: string;
}

/** Acrescenta à distinção dos que o Mestre veria iguais. `posicao` começa em 1. */
function separarIguais(
  descritos: readonly Descrito[],
  acrescimos: (
    procuravel: Procuravel,
    posicao: number,
    total: number,
  ) => readonly (string | undefined)[],
): readonly Descrito[] {
  const comAparencia = descritos.map((descrito) => ({ descrito, vista: aparencia(descrito) }));
  const totais = new Map<string, number>();
  for (const { vista } of comAparencia) totais.set(vista, (totais.get(vista) ?? 0) + 1);
  const passados = new Map<string, number>();
  return comAparencia.map(({ descrito, vista }) => {
    const total = totais.get(vista)!;
    if (total === 1) return descrito;
    const posicao = (passados.get(vista) ?? 0) + 1;
    passados.set(vista, posicao);
    const { procuravel, distincao } = descrito;
    const novos = acrescimos(procuravel, posicao, total);
    return { procuravel, distincao: [distincao, ...novos].filter(Boolean).join(" · ") };
  });
}

/** Tudo o que a tela mostra de um resultado. */
function aparencia({ procuravel: { achado }, distincao }: Descrito): string {
  const { tipo, nome } = achado;
  const doTipo =
    "detalhe" in achado ? [achado.detalhe, achado.nomeOriginal] : [achado.marcador?.titulo];
  return JSON.stringify([tipo, nome, doTipo, distincao]);
}

const MAIOR_TRECHO = 80;

/** O começo do texto, em uma linha e sem partir uma palavra. */
function encurtar(texto: string): string {
  const linha = texto.replace(/\s+/g, " ").trim();
  if (linha.length <= MAIOR_TRECHO) return linha;
  const comeco = linha.slice(0, MAIOR_TRECHO);
  const fim = comeco.lastIndexOf(" ");
  return `${comeco.slice(0, fim > 0 ? fim : MAIOR_TRECHO - 1)}…`;
}
