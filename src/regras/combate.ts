import type { CombateDoSistema } from "./definicao-de-sistema";
import {
  comCondicao,
  inteiro,
  lista,
  logico,
  objeto,
  ouNada,
  problemasDe,
  texto,
  umDe,
  variante,
  type Campos,
  type Regra,
} from "./esquema";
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

/** `DoExemplar` é o que o Sistema guarda de um exemplar de Inimigo ao entrar. */
export type Participante<DoExemplar = object> = PersonagemNoCombate | (ExemplarDeInimigo & DoExemplar);

/** O estado dele é o da Ficha. */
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
}

/**
 * Cada uma guarda resultados, como o total de uma iniciativa, e nunca o que sortear ou consultar:
 * refazê-las dá sempre no mesmo.
 */
export type AcaoDoCombate = AcaoDaConducao | AcaoDoSistema;

/** O que toda ação pode ter. */
interface ComFichas {
  /**
   * O que ela mudou nas Fichas, que ficam em outro arquivo e também mudam fora do Combate. É por
   * aqui que elas voltam ao desfazer, seja qual for o tipo da ação.
   */
  readonly fichas?: readonly MudancaNaFicha[];
}

/** Uma das de `CombateDoSistema.acoes`. O que mais há nela, só o Sistema sabe. */
export interface AcaoDoSistema extends ComFichas {
  readonly tipo: string;
}

/** Só o que mudou no estado de uma Ficha, na forma do Sistema: `antes` e `depois` têm os mesmos campos. */
export interface TrocaNaFicha {
  readonly antes: object;
  readonly depois: object;
}

export type MudancaNaFicha<Troca extends TrocaNaFicha = TrocaNaFicha> = Troca & {
  readonly personagem: string;
  /** A que estava em uso: um NPC pode passar a usar a outra. */
  readonly ficha: TipoDeFicha;
};

/** As que são iguais em qualquer Sistema. Um tipo novo entra aqui e em `tiposDaConducao`. */
export type AcaoDaConducao = ComFichas &
  (
    /** De um ou mais Participantes de uma vez. `null` é ficar sem. */
    | { readonly tipo: "iniciativa"; readonly valores: readonly IniciativaDefinida[] }
    /** `posicao` é a que ele passa a ter na ordem, a partir de 0. */
    | { readonly tipo: "mover"; readonly participante: string; readonly posicao: number }
    /** Reforços, um ou mais de uma vez. */
    | { readonly tipo: "entrar"; readonly quem: readonly QuemEntrou[] }
    /** Fugiu, rendeu-se ou não luta mais por outro motivo. Se era o turno dele, passa ao próximo. */
    | { readonly tipo: "sair"; readonly participante: string }
    /** Quem saiu volta como estava, com a iniciativa que tinha. */
    | { readonly tipo: "retornar"; readonly participante: string }
    | { readonly tipo: "avancar" }
    | { readonly tipo: "voltar" }
  );

export interface IniciativaDefinida {
  readonly participante: string;
  readonly iniciativa: number | null;
}

export interface QuemEntrou {
  readonly participante: Participante;
  readonly iniciativa: number | null;
}

/** `Luta` é o que o Sistema sabe de cada Participante. O comum a guarda sem saber o que há nela. */
export interface EstadoDoCombate<Luta = object> {
  /** Na ordem dos turnos. */
  readonly participantes: readonly ParticipanteNaLuta<Luta>[];
  /** Quem deixou a luta, como estava ao sair. Pode voltar, e ainda conta para as recompensas. */
  readonly sairam: readonly ParticipanteNaLuta<Luta>[];
  /** 0 antes do primeiro turno. */
  readonly rodada: number;
  /** O `id` de quem está no turno; `null` antes do primeiro. */
  readonly atual: string | null;
}

export interface ParticipanteNaLuta<Luta = object> {
  readonly participante: Participante;
  /** O número que o põe na ordem dos turnos. Como se chega a ele, o Sistema diz. */
  readonly iniciativa: number | null;
  /** A última rodada em que ele terminou um turno; 0 se nenhuma. */
  readonly agiuAte: number;
  /** Quantos turnos ele já começou. Volta atrás com "Turno anterior". */
  readonly turnos: number;
  readonly noSistema: Luta;
}

/** Como uma ação é conferida ao ler o arquivo e o que ela muda. */
export interface TipoDeAcao<Acao, Luta = object> {
  /** O que ela tem além de `tipo` e `fichas`. */
  readonly campos: Campos;
  readonly aplicar: (estado: EstadoDoCombate<Luta>, acao: Acao) => EstadoDoCombate<Luta>;
}

interface TipoDaConducao<Acao> {
  readonly campos: (sistema: CombateDoSistema) => Campos;
  readonly aplicar: (estado: EstadoDoCombate, acao: Acao, sistema: CombateDoSistema) => EstadoDoCombate;
}

type TiposDaConducao = {
  readonly [Tipo in AcaoDaConducao["tipo"]]: TipoDaConducao<Extract<AcaoDaConducao, { tipo: Tipo }>>;
};

const tipo = texto;
const doPersonagem = objeto({ tipo, id: texto, nome: texto, aliado: logico });

function regraDoParticipante({ regraDoExemplar }: CombateDoSistema): Regra {
  return variante("tipo", {
    pc: doPersonagem,
    npc: doPersonagem,
    inimigo: objeto({ tipo, id: texto, inimigo: texto, nome: texto, ...regraDoExemplar }),
  });
}

const tiposDaConducao: TiposDaConducao = {
  iniciativa: {
    campos: ({ ordem }) => ({
      valores: lista(objeto({ participante: texto, iniciativa: ouNada(ordem.regra) }), { minimo: 1 }),
    }),
    aplicar: (estado, { valores }, { ordem }) => ({
      ...estado,
      participantes: valores.reduce(
        (participantes, valor) => definirIniciativa(participantes, valor, ordem),
        estado.participantes,
      ),
    }),
  },
  mover: {
    campos: () => ({ participante: texto, posicao: inteiro(0) }),
    aplicar: (estado, { participante, posicao }) => {
      const quem = acharNaLuta(estado, participante);
      if (!quem) return estado;
      const outros = estado.participantes.filter((outro) => outro !== quem);
      return { ...estado, participantes: outros.toSpliced(posicao, 0, quem) };
    },
  },
  entrar: {
    campos: (sistema) => ({
      quem: lista(
        objeto({ participante: regraDoParticipante(sistema), iniciativa: ouNada(sistema.ordem.regra) }),
        { minimo: 1 },
      ),
    }),
    aplicar: (estado, { quem }, sistema) => ({
      ...estado,
      participantes: quem.reduce(
        (outros, { participante, iniciativa }) =>
          porNaOrdem(outros, aoEntrar(participante, iniciativa, sistema), sistema.ordem),
        estado.participantes,
      ),
    }),
  },
  sair: {
    campos: () => ({ participante: texto }),
    aplicar: (estado, { participante: id }, sistema) => {
      const turno = estado.atual === id ? andar(estado, 1, sistema) : estado;
      const quem = acharNaLuta(turno, id);
      if (!quem) return estado;
      return {
        ...turno,
        participantes: turno.participantes.filter((outro) => outro !== quem),
        sairam: [...turno.sairam, quem],
      };
    },
  },
  retornar: {
    campos: () => ({ participante: texto }),
    aplicar: (estado, { participante }, { ordem }) => {
      const quem = acharEntreOsQueSairam(estado, participante);
      if (!quem) return estado;
      return {
        ...estado,
        participantes: porNaOrdem(estado.participantes, quem, ordem),
        sairam: estado.sairam.filter((outro) => outro !== quem),
      };
    },
  },
  avancar: { campos: () => ({}), aplicar: (estado, _, sistema) => andar(estado, 1, sistema) },
  voltar: { campos: () => ({}), aplicar: (estado, _, sistema) => andar(estado, -1, sistema) },
};

export function ehDaConducao(acao: AcaoDoCombate): acao is AcaoDaConducao {
  return Object.hasOwn(tiposDaConducao, acao.tipo);
}

/** Os que começaram e os que entraram depois, estejam ainda na luta ou não. */
export function participantesDe({ inicio, acoes }: Combate): readonly Participante[] {
  const depois = acoes.flatMap((acao) => (ehDaConducao(acao) && acao.tipo === "entrar" ? acao.quem : []));
  return [...inicio, ...depois.map(({ participante }) => participante)];
}

export function estadoDo({ inicio, acoes }: Combate, sistema: CombateDoSistema): EstadoDoCombate {
  return acoes.reduce<EstadoDoCombate>((estado, acao) => aplicar(estado, acao, sistema), {
    participantes: inicio.map((participante) => aoEntrar(participante, null, sistema)),
    sairam: [],
    rodada: 0,
    atual: null,
  });
}

function aplicar(estado: EstadoDoCombate, acao: AcaoDoCombate, sistema: CombateDoSistema): EstadoDoCombate {
  if (!ehDaConducao(acao)) return sistema.acoes[acao.tipo]!.aplicar(estado, acao);
  // Cada tipo só recebe as suas ações, o que o TypeScript não acompanha em uma tabela.
  const daConducao = tiposDaConducao[acao.tipo] as TipoDaConducao<AcaoDaConducao>;
  return daConducao.aplicar(estado, acao, sistema);
}

function aoEntrar(
  participante: Participante,
  iniciativa: number | null,
  sistema: CombateDoSistema,
): ParticipanteNaLuta {
  return { participante, iniciativa, agiuAte: 0, turnos: 0, noSistema: sistema.aoEntrar(participante) };
}

/** `null` também para quem saiu, que não age nem recebe dano. */
export function acharNaLuta<Luta>(estado: EstadoDoCombate<Luta>, id: string): ParticipanteNaLuta<Luta> | null {
  return acharEm(estado.participantes, id);
}

export function acharEntreOsQueSairam<Luta>(
  estado: EstadoDoCombate<Luta>,
  id: string,
): ParticipanteNaLuta<Luta> | null {
  return acharEm(estado.sairam, id);
}

/** Na luta ou entre os que saíram. */
export function acharNoCombate<Luta>(estado: EstadoDoCombate<Luta>, id: string): ParticipanteNaLuta<Luta> | null {
  return acharEm(todosDoCombate(estado), id);
}

/** Quem está na luta e quem já saiu. */
export function todosDoCombate<Luta>({
  participantes,
  sairam,
}: EstadoDoCombate<Luta>): readonly ParticipanteNaLuta<Luta>[] {
  return [...participantes, ...sairam];
}

function acharEm<Luta>(lista: readonly ParticipanteNaLuta<Luta>[], id: string): ParticipanteNaLuta<Luta> | null {
  return lista.find(({ participante }) => participante.id === id) ?? null;
}

function definirIniciativa(
  participantes: readonly ParticipanteNaLuta[],
  { participante: id, iniciativa }: IniciativaDefinida,
  ordem: CombateDoSistema["ordem"],
): readonly ParticipanteNaLuta[] {
  const quem = participantes.find(({ participante }) => participante.id === id);
  if (!quem) return participantes;
  return porNaOrdem(
    participantes.filter((outro) => outro !== quem),
    { ...quem, iniciativa },
    ordem,
  );
}

/**
 * Antes do primeiro que deve agir depois dele. Os outros não mudam de lugar, mesmo que o Mestre os
 * tenha posto fora da ordem.
 */
function porNaOrdem(
  outros: readonly ParticipanteNaLuta[],
  quem: ParticipanteNaLuta,
  { vemAntes }: CombateDoSistema["ordem"],
): readonly ParticipanteNaLuta[] {
  const posicao = outros.findIndex((outro) => vemAntes(quem, outro));
  return outros.toSpliced(posicao === -1 ? outros.length : posicao, 0, quem);
}

/** Passar do último leva ao primeiro da rodada seguinte, e voltar do primeiro, ao último da anterior. */
function andar(estado: EstadoDoCombate, passo: 1 | -1, sistema: CombateDoSistema): EstadoDoCombate {
  const { participantes, rodada, atual } = estado;
  const total = participantes.length;
  const onde = participantes.findIndex(({ participante }) => participante.id === atual);
  if (total === 0 || (passo === -1 && !podeVoltar(estado))) return estado;
  // Antes do primeiro turno, avançar começa o do primeiro da 1ª rodada.
  const seguinte = onde + passo;
  const mudanca = onde === -1 || seguinte === total ? 1 : seguinte < 0 ? -1 : 0;
  const nova = rodada + mudanca;
  const quemAge = participantes[(seguinte + total) % total]!;
  return {
    ...estado,
    participantes: participantes.map((quem, lugar) => {
      const agia = lugar === onde;
      const age = quem === quemAge;
      if (passo === 1) {
        return { ...quem, agiuAte: agia ? rodada : quem.agiuAte, turnos: quem.turnos + (age ? 1 : 0) };
      }
      return {
        ...quem,
        // De volta ao turno dele, que assim ainda não terminou.
        agiuAte: age ? Math.min(quem.agiuAte, nova - 1) : quem.agiuAte,
        // Quem perdeu a vez, porque mudou de lugar ou acabou de entrar, só agora começa o dele.
        turnos: quem.turnos - (agia ? 1 : 0) + (age && quem.agiuAte < nova ? 1 : 0),
      };
    }),
    // Fora da luta, cada rodada vale por um turno.
    sairam:
      mudanca === 0
        ? estado.sairam
        : estado.sairam.map((quem) => ({
            ...quem,
            turnos: quem.turnos + mudanca,
            noSistema: sistema.passarForaDaLuta(quem.noSistema, mudanca),
          })),
    rodada: nova,
    atual: quemAge.participante.id,
  };
}

/** Não há turno antes do primeiro da primeira rodada. */
export function podeVoltar({ participantes, rodada, atual }: EstadoDoCombate): boolean {
  return atual !== null && (rodada > 1 || participantes[0]?.participante.id !== atual);
}

export const ARQUIVO_DO_COMBATE = "combate.json";
/**
 * Na 1, as ações não tinham `fichas`; na 2, não havia dano nem cura; na 3, ninguém entrava nem saía;
 * na 4, não havia condições nem concentração; na 5, testes contra a morte, reações, ações lendárias
 * nem acerto crítico. Nada nelas precisa mudar.
 */
const VERSAO_DO_FORMATO = 6;

/** O que há no arquivo, que só existe depois do primeiro Combate. */
export interface CombateGuardado {
  /** `null` se nenhum está em andamento. */
  readonly combate: Combate | null;
  /** Os Inimigos dele: um pode não estar neste computador. */
  readonly citados: readonly ItemCitado[];
}

export const semCombate: CombateGuardado = { combate: null, citados: [] };

function regraDasFichas({ regraDaTroca }: CombateDoSistema): Regra {
  return comCondicao<readonly MudancaNaFicha[]>(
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
}

function regraDoCombate(sistema: CombateDoSistema): Regra {
  const fichas = regraDasFichas(sistema);
  const camposPorTipo: readonly (readonly [string, Campos])[] = [
    ...chavesDe(tiposDaConducao).map((qual) => [qual, tiposDaConducao[qual].campos(sistema)] as const),
    ...Object.entries(sistema.acoes).map(([qual, { campos }]) => [qual, campos] as const),
  ];
  return comCondicao<Combate>(
    objeto({
      nome: ouNada(texto),
      inicio: lista(regraDoParticipante(sistema), { minimo: 1 }),
      acoes: lista(
        variante(
          "tipo",
          Object.fromEntries(
            camposPorTipo.map(([qual, campos]) => [qual, objeto({ tipo, ...campos }, { fichas })]),
          ),
        ),
      ),
    }),
    (combate) => {
      const todos = participantesDe(combate);
      return new Set(todos.map(({ id }) => id)).size === todos.length ? [] : ["não pode repetir um Participante"];
    },
  );
}

export function serializarCombate({ combate, citados }: CombateGuardado): string {
  return serializar(VERSAO_DO_FORMATO, { combate, citados });
}

/** `sistema` é o da Campanha; `null` se não se sabe qual é, e então o que há no Combate não é conferido. */
export function interpretarCombate(texto: string, sistema: CombateDoSistema | null): Lido<CombateGuardado> {
  const lido = interpretar(texto, VERSAO_DO_FORMATO);
  if (lido.situacao !== "valido") return lido;
  const { combate, citados } = lido.conteudo;
  const serve =
    (sistema === null || problemasDe(ouNada(regraDoCombate(sistema)), combate).length === 0) &&
    Array.isArray(citados) &&
    citados.every(ehItemCitado);
  if (!serve) return { situacao: "danificado" };
  return { situacao: "valido", conteudo: { combate: combate as Combate | null, citados } };
}
