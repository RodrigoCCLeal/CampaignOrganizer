import {
  estadoInicial,
  receberCura,
  receberDano,
  regraDaTroca,
  type EstadoAtual,
  type EstadoMudado,
  type TrocaDoEstado,
} from "./estado-atual";
import { comCondicao, inteiro, lista, logico, objeto, ouNada, problemasDe, texto, umDe, variante, type Campos } from "./esquema";
import { chavesDe } from "./escrita";
import { interpretar, serializar, type Lido } from "./formato";
import { ehItemCitado, type ItemCitado } from "./itens-citados";
import type { TipoDeFicha } from "./personagem";

/**
 * A luta como é guardada: quem começou nela e, na ordem, o que o Mestre fez desde então. Tudo o
 * mais (rodada, turno, ordem) sai disso, por `estadoDo`: desfazer é tirar a última ação.
 */
export interface Combate {
  /** O do Encontro de onde partiu; `null` se de nenhum. */
  readonly nome: string | null;
  readonly inicio: readonly Participante[];
  readonly acoes: readonly AcaoDoCombate[];
}

export type Participante = PersonagemNoCombate | ExemplarDeInimigo;

/** Os PV e as condições dele são os da Ficha. */
export interface PersonagemNoCombate {
  readonly tipo: "pc" | "npc";
  /** O do Personagem, que está no Combate uma vez só. */
  readonly id: string;
  /** Como ele se chamava ao entrar, para o caso de ser excluído. */
  readonly nome: string;
  /** Um NPC que luta ao lado dos PCs. */
  readonly aliado: boolean;
}

/** Só existe no Combate, que por isso guarda o estado dele. */
export interface ExemplarDeInimigo {
  readonly tipo: "inimigo";
  readonly id: string;
  /** O identificador na Biblioteca. */
  readonly inimigo: string;
  readonly nome: string;
  /** Os do Inimigo ao entrar: uma mudança na Biblioteca não muda a luta. */
  readonly pvMaximos: number;
}

/**
 * Cada uma guarda resultados, como o total de uma iniciativa, e nunca o que sortear ou consultar:
 * refazê-las dá sempre no mesmo. Um tipo novo entra aqui e em `tiposDeAcao`.
 */
export type AcaoDoCombate = AcaoNaLuta & {
  /**
   * O que ela mudou nas Fichas, que ficam em outro arquivo e também mudam fora do Combate. É por
   * aqui que elas voltam ao desfazer, seja qual for o tipo da ação.
   */
  readonly fichas?: readonly MudancaNaFicha[];
};

/** `antes` e `depois` têm os mesmos campos: só os que a ação mudou. */
export interface MudancaNaFicha extends TrocaDoEstado {
  readonly personagem: string;
  /** A que estava em uso: um NPC pode passar a usar a outra. */
  readonly ficha: TipoDeFicha;
}

type AcaoNaLuta =
  /** De um ou mais Participantes de uma vez. `null` é ficar sem. */
  | { readonly tipo: "iniciativa"; readonly valores: readonly IniciativaDefinida[] }
  /** `posicao` é a que ele passa a ter na ordem, a partir de 0. */
  | { readonly tipo: "mover"; readonly participante: string; readonly posicao: number }
  /** Em quem foi aplicado algum. Cada Personagem que mudou com ele está também em `fichas`. */
  | { readonly tipo: "dano"; readonly alvos: readonly DanoSofrido[] }
  /** Em quem recuperou PV. */
  | { readonly tipo: "cura"; readonly alvos: readonly ValorNoAlvo[] }
  /** Reforços, um ou mais de uma vez. */
  | { readonly tipo: "entrar"; readonly quem: readonly QuemEntrou[] }
  /** Fugiu, rendeu-se ou não luta mais por outro motivo. Se era o turno dele, passa ao próximo. */
  | { readonly tipo: "sair"; readonly participante: string }
  /** Quem saiu volta como estava, com a iniciativa que tinha. */
  | { readonly tipo: "retornar"; readonly participante: string }
  | { readonly tipo: "avancar" }
  | { readonly tipo: "voltar" };

export interface ValorNoAlvo {
  readonly participante: string;
  /** O que o Mestre confirmou, já com metades e defesas. */
  readonly valor: number;
}

export interface DanoSofrido extends ValorNoAlvo {
  /** Quanto ainda sobrou dele com os PV em 0; o `valor` inteiro em quem já estava assim. */
  readonly excedente: number;
}

export interface IniciativaDefinida {
  readonly participante: string;
  readonly iniciativa: number | null;
}

export interface QuemEntrou {
  readonly participante: Participante;
  readonly iniciativa: number | null;
}

export interface EstadoDoCombate {
  /** Na ordem dos turnos. */
  readonly participantes: readonly ParticipanteNaLuta[];
  /** Quem deixou a luta, como estava ao sair. Pode voltar, e ainda conta para o XP. */
  readonly sairam: readonly ParticipanteNaLuta[];
  /** 0 antes do primeiro turno. */
  readonly rodada: number;
  /** O `id` de quem está no turno; `null` antes do primeiro. */
  readonly atual: string | null;
}

export interface ParticipanteNaLuta {
  readonly participante: Participante;
  readonly iniciativa: number | null;
  /** De um exemplar de Inimigo; `null` para um Personagem, que tem o da Ficha. */
  readonly estado: EstadoAtual | null;
}

const MINIMO_DA_INICIATIVA = -99;
const MAXIMO_DA_INICIATIVA = 999;
const iniciativa = inteiro(MINIMO_DA_INICIATIVA, MAXIMO_DA_INICIATIVA);

export function ehIniciativa(valor: number | null): boolean {
  return problemasDe(ouNada(iniciativa), valor).length === 0;
}

export const LIMITES_DA_INICIATIVA = `de −${-MINIMO_DA_INICIATIVA} a ${MAXIMO_DA_INICIATIVA}`;

interface TipoDeAcao<Acao> {
  /** O que ela tem além de `tipo` e `fichas`, para conferir ao ler o arquivo. */
  readonly campos: Campos;
  readonly aplicar: (estado: EstadoDoCombate, acao: Acao) => EstadoDoCombate;
}

type TiposDeAcao = {
  readonly [Tipo in AcaoDoCombate["tipo"]]: TipoDeAcao<Extract<AcaoDoCombate, { tipo: Tipo }>>;
};

const tipo = texto;
const doPersonagem = objeto({ tipo, id: texto, nome: texto, aliado: logico });
const regraDoParticipante = variante("tipo", {
  pc: doPersonagem,
  npc: doPersonagem,
  inimigo: objeto({ tipo, id: texto, inimigo: texto, nome: texto, pvMaximos: inteiro(1) }),
});
const naoRepete = (alvos: readonly ValorNoAlvo[]) =>
  new Set(alvos.map(({ participante }) => participante)).size === alvos.length
    ? []
    : ["não pode repetir um Participante"];
const valorNoAlvo = { participante: texto, valor: inteiro(1) };
const tiposDeAcao: TiposDeAcao = {
  iniciativa: {
    campos: {
      valores: lista(objeto({ participante: texto, iniciativa: ouNada(iniciativa) }), { minimo: 1 }),
    },
    aplicar: (estado, { valores }) => ({
      ...estado,
      participantes: valores.reduce(definirIniciativa, estado.participantes),
    }),
  },
  mover: {
    campos: { participante: texto, posicao: inteiro(0) },
    aplicar: (estado, { participante, posicao }) => {
      const quem = acharNaLuta(estado, participante);
      if (!quem) return estado;
      const outros = estado.participantes.filter((outro) => outro !== quem);
      return { ...estado, participantes: outros.toSpliced(posicao, 0, quem) };
    },
  },
  dano: {
    campos: {
      alvos: comCondicao(lista(objeto({ ...valorNoAlvo, excedente: inteiro(0) }), { minimo: 1 }), naoRepete),
    },
    aplicar: (estado, { alvos }) => mudarExemplares(estado, alvos, receberDano),
  },
  cura: {
    campos: { alvos: comCondicao(lista(objeto(valorNoAlvo), { minimo: 1 }), naoRepete) },
    aplicar: (estado, { alvos }) => mudarExemplares(estado, alvos, receberCura),
  },
  entrar: {
    campos: {
      quem: lista(objeto({ participante: regraDoParticipante, iniciativa: ouNada(iniciativa) }), { minimo: 1 }),
    },
    aplicar: (estado, { quem }) => ({
      ...estado,
      participantes: quem.reduce(
        (outros, { participante, iniciativa }) => porNaOrdem(outros, aoEntrar(participante, iniciativa)),
        estado.participantes,
      ),
    }),
  },
  sair: {
    campos: { participante: texto },
    aplicar: (estado, { participante: id }) => {
      const quem = acharNaLuta(estado, id);
      if (!quem) return estado;
      const turno = estado.atual === id ? andar(estado, 1) : estado;
      return {
        ...turno,
        participantes: estado.participantes.filter((outro) => outro !== quem),
        sairam: [...estado.sairam, quem],
      };
    },
  },
  retornar: {
    campos: { participante: texto },
    aplicar: (estado, { participante }) => {
      const quem = acharEntreOsQueSairam(estado, participante);
      if (!quem) return estado;
      return {
        ...estado,
        participantes: porNaOrdem(estado.participantes, quem),
        sairam: estado.sairam.filter((outro) => outro !== quem),
      };
    },
  },
  avancar: { campos: {}, aplicar: (estado) => andar(estado, 1) },
  voltar: { campos: {}, aplicar: (estado) => andar(estado, -1) },
};

/** Os que começaram e os que entraram depois, estejam ainda na luta ou não. */
export function participantesDe({ inicio, acoes }: Combate): readonly Participante[] {
  const depois = acoes.flatMap((acao) => (acao.tipo === "entrar" ? acao.quem : []));
  return [...inicio, ...depois.map(({ participante }) => participante)];
}

export function estadoDo({ inicio, acoes }: Combate): EstadoDoCombate {
  return acoes.reduce(aplicar, {
    participantes: inicio.map((participante) => aoEntrar(participante, null)),
    sairam: [],
    rodada: 0,
    atual: null,
  });
}

function aoEntrar(participante: Participante, iniciativa: number | null): ParticipanteNaLuta {
  return { participante, iniciativa, estado: participante.tipo === "inimigo" ? estadoInicial : null };
}

/** `null` também para quem saiu, que não age nem recebe dano. */
export function acharNaLuta(estado: EstadoDoCombate, id: string): ParticipanteNaLuta | null {
  return acharEm(estado.participantes, id);
}

export function acharEntreOsQueSairam(estado: EstadoDoCombate, id: string): ParticipanteNaLuta | null {
  return acharEm(estado.sairam, id);
}

/** Na luta ou entre os que saíram. */
export function acharNoCombate(estado: EstadoDoCombate, id: string): ParticipanteNaLuta | null {
  return acharEm(todosDoCombate(estado), id);
}

/** Quem está na luta e quem já saiu. */
export function todosDoCombate({ participantes, sairam }: EstadoDoCombate): readonly ParticipanteNaLuta[] {
  return [...participantes, ...sairam];
}

function acharEm(lista: readonly ParticipanteNaLuta[], id: string): ParticipanteNaLuta | null {
  return lista.find(({ participante }) => participante.id === id) ?? null;
}

function aplicar(estado: EstadoDoCombate, acao: AcaoDoCombate): EstadoDoCombate {
  // Cada tipo só recebe as suas ações, o que o TypeScript não acompanha em uma tabela.
  const { aplicar } = tiposDeAcao[acao.tipo] as TipoDeAcao<AcaoDoCombate>;
  return aplicar(estado, acao);
}

/** Só os exemplares de Inimigo: o que muda em um Personagem está em `fichas`. */
function mudarExemplares(
  estado: EstadoDoCombate,
  alvos: readonly ValorNoAlvo[],
  mudar: (estado: EstadoAtual, pvMaximos: number | null, valor: number) => EstadoMudado<EstadoAtual>,
): EstadoDoCombate {
  return {
    ...estado,
    participantes: estado.participantes.map((quem) => {
      const alvo = alvos.find(({ participante }) => participante === quem.participante.id);
      if (!alvo || !quem.estado || quem.participante.tipo !== "inimigo") return quem;
      const mudado = mudar(quem.estado, quem.participante.pvMaximos, alvo.valor);
      return mudado.ok ? { ...quem, estado: mudado.estado } : quem;
    }),
  };
}

function definirIniciativa(
  participantes: readonly ParticipanteNaLuta[],
  { participante: id, iniciativa }: IniciativaDefinida,
): readonly ParticipanteNaLuta[] {
  const quem = participantes.find(({ participante }) => participante.id === id);
  if (!quem) return participantes;
  return porNaOrdem(
    participantes.filter((outro) => outro !== quem),
    { ...quem, iniciativa },
  );
}

/**
 * Antes do primeiro com iniciativa menor. Em um empate, fica depois de quem já a tinha, e o Mestre
 * decide se troca. Os outros não mudam de lugar, mesmo que ele os tenha posto fora da ordem.
 */
function porNaOrdem(
  outros: readonly ParticipanteNaLuta[],
  quem: ParticipanteNaLuta,
): readonly ParticipanteNaLuta[] {
  const valor = ({ iniciativa }: ParticipanteNaLuta) => iniciativa ?? -Infinity;
  const posicao = outros.findIndex((outro) => valor(outro) < valor(quem));
  return outros.toSpliced(posicao === -1 ? outros.length : posicao, 0, quem);
}

/** Passar do último leva ao primeiro da rodada seguinte, e voltar do primeiro, ao último da anterior. */
function andar(estado: EstadoDoCombate, passo: 1 | -1): EstadoDoCombate {
  const { participantes, rodada, atual } = estado;
  const total = participantes.length;
  const onde = participantes.findIndex(({ participante }) => participante.id === atual);
  if (total === 0 || (passo === -1 && !podeVoltar(estado))) return estado;
  if (onde === -1) return { ...estado, rodada: 1, atual: participantes[0]!.participante.id };
  const seguinte = onde + passo;
  const mudanca = seguinte < 0 ? -1 : seguinte === total ? 1 : 0;
  return {
    ...estado,
    rodada: rodada + mudanca,
    atual: participantes[(seguinte + total) % total]!.participante.id,
  };
}

/** Não há turno antes do primeiro da primeira rodada. */
export function podeVoltar({ participantes, rodada, atual }: EstadoDoCombate): boolean {
  return atual !== null && (rodada > 1 || participantes[0]?.participante.id !== atual);
}

export const ARQUIVO_DO_COMBATE = "combate.json";
/** Na 1, as ações não tinham `fichas`; na 2, não havia dano nem cura; na 3, ninguém entrava nem saía. Nada nelas precisa mudar. */
const VERSAO_DO_FORMATO = 4;

/** O que há no arquivo, que só existe depois do primeiro Combate. */
export interface CombateGuardado {
  /** `null` se nenhum está em andamento. */
  readonly combate: Combate | null;
  /** Os Inimigos dele: um pode não estar neste computador. */
  readonly citados: readonly ItemCitado[];
}

export const semCombate: CombateGuardado = { combate: null, citados: [] };

const regraDasFichas = comCondicao<readonly MudancaNaFicha[]>(
  lista(
    comCondicao<MudancaNaFicha>(
      objeto({ personagem: texto, ficha: umDe(["simples", "completa"]), ...regraDaTroca }),
      ({ antes, depois }) =>
        chavesDe(antes).sort().join() === chavesDe(depois).sort().join()
          ? []
          : ["deve ter os mesmos campos antes e depois"],
    ),
  ),
  (fichas) =>
    new Set(fichas.map(({ personagem }) => personagem)).size === fichas.length
      ? []
      : ["não pode repetir um Personagem"],
);
const regraDoCombate = comCondicao<Combate>(
  objeto({
    nome: ouNada(texto),
    inicio: lista(regraDoParticipante, { minimo: 1 }),
    acoes: lista(
      variante(
        "tipo",
        Object.fromEntries(
          chavesDe(tiposDeAcao).map((qual) => [
            qual,
            objeto({ tipo, ...tiposDeAcao[qual].campos }, { fichas: regraDasFichas }),
          ]),
        ),
      ),
    ),
  }),
  (combate) => {
    const todos = participantesDe(combate);
    return new Set(todos.map(({ id }) => id)).size === todos.length ? [] : ["não pode repetir um Participante"];
  },
);

export function serializarCombate({ combate, citados }: CombateGuardado): string {
  return serializar(VERSAO_DO_FORMATO, { combate, citados });
}

export function interpretarCombate(texto: string): Lido<CombateGuardado> {
  const lido = interpretar(texto, VERSAO_DO_FORMATO);
  if (lido.situacao !== "valido") return lido;
  const { combate, citados } = lido.conteudo;
  const serve =
    problemasDe(ouNada(regraDoCombate), combate).length === 0 &&
    Array.isArray(citados) &&
    citados.every(ehItemCitado);
  if (!serve) return { situacao: "danificado" };
  return { situacao: "valido", conteudo: { combate: combate as Combate | null, citados } };
}
