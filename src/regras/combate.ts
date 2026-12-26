import { concentrarEm, sofrerCondicao, sofrerDano, type Concentracao } from "./concentracao";
import { condicoes, type Condicao } from "./dnd5e";
import {
  estadoInicial,
  marcarCondicao,
  MAXIMO_DE_EXAUSTAO,
  receberCura,
  receberDano,
  regraDaTroca,
  tirarCondicao,
  type EstadoAtual,
  type EstadoMudado,
  type MudarEstado,
  type TrocaDoEstado,
} from "./estado-atual";
import {
  comCondicao,
  inteiro,
  lista,
  logico,
  objeto,
  ouNada,
  problemasDe,
  texto,
  umaChaveDe,
  umDe,
  variante,
  type Campos,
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
  /** Em um ou mais Participantes de uma vez. Cada Personagem que ainda não a tinha está também em `fichas`. */
  | ({ readonly tipo: "marcar-condicao"; readonly participantes: readonly string[] } & CondicaoMarcada)
  | { readonly tipo: "tirar-condicao"; readonly participante: string; readonly condicao: Condicao }
  /** Uma segunda magia substitui a primeira, como manda a regra. `magia` é `null` se o Mestre não disse qual. */
  | { readonly tipo: "concentrar"; readonly participante: string; readonly magia: string | null }
  /** Passou no teste, ou não precisa dele. `teste` é o lugar entre os que estavam à espera, a partir de 0. */
  | { readonly tipo: "manter-concentracao"; readonly participante: string; readonly teste: number }
  | { readonly tipo: "encerrar-concentracao"; readonly participante: string }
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

export interface CondicaoMarcada {
  readonly condicao: Condicao;
  /** Quantos turnos inteiros de quem sofre ela dura; `null` se não tem prazo. */
  readonly rodadas: number | null;
  /** Só na exaustão, o que ela passa a ter; `null` para o 1º ou o que já tinha. */
  readonly nivel: number | null;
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
  /** A última rodada em que ele terminou um turno; 0 se nenhuma. */
  readonly agiuAte: number;
  /**
   * De cada condição com prazo, a rodada em que ela acaba: no fim do turno dele ou, se ele não tiver
   * um, no da rodada. Em um Personagem, a condição pode ter sido tirada direto na Ficha.
   */
  readonly prazos: Prazos;
  /** `null` se não se concentra em nada. */
  readonly concentracao: Concentracao | null;
}

export type Prazos = Readonly<Partial<Record<Condicao, number>>>;

const MAXIMO_DE_RODADAS = 999;
const MINIMO_DA_INICIATIVA = -99;
const MAXIMO_DA_INICIATIVA = 999;
const nivelMarcado = ouNada(inteiro(1, MAXIMO_DE_EXAUSTAO));
const duracao = inteiro(1, MAXIMO_DE_RODADAS);
const iniciativa = inteiro(MINIMO_DA_INICIATIVA, MAXIMO_DA_INICIATIVA);

export function ehIniciativa(valor: number | null): boolean {
  return problemasDe(ouNada(iniciativa), valor).length === 0;
}

export function ehDuracao(rodadas: number | null): boolean {
  return problemasDe(ouNada(duracao), rodadas).length === 0;
}

/** Tirar a exaustão é tirar a condição: por isso o nível 0 não serve. */
export function ehNivelMarcado(nivel: number | null): boolean {
  return problemasDe(nivelMarcado, nivel).length === 0;
}

export const LIMITES_DA_DURACAO = `de 1 a ${MAXIMO_DE_RODADAS} rodadas`;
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
    aplicar: (estado, { alvos, fichas = [] }) =>
      alvos.reduce(
        (outro, { participante, valor, excedente }) =>
          mudarUm(outro, participante, (quem) => {
            const naFicha = fichas.find(({ personagem }) => personagem === participante);
            const caiu = excedente > 0 || (quem.estado ?? naFicha?.depois)?.pvAtuais === 0;
            return { ...quem, concentracao: quem.concentracao && sofrerDano(quem.concentracao, valor, caiu) };
          }),
        mudarExemplares(estado, alvos, receberDano),
      ),
  },
  cura: {
    campos: { alvos: comCondicao(lista(objeto(valorNoAlvo), { minimo: 1 }), naoRepete) },
    aplicar: (estado, { alvos }) => mudarExemplares(estado, alvos, receberCura),
  },
  "tirar-condicao": {
    campos: { participante: texto, condicao: umaChaveDe(condicoes) },
    aplicar: (estado, { participante, condicao }) =>
      mudarUm(estado, participante, (quem) =>
        comPrazo(mudarExemplar(quem, (seu, pvMaximos) => tirarCondicao(seu, pvMaximos, condicao)), condicao, null),
      ),
  },
  "marcar-condicao": {
    campos: {
      participantes: comCondicao<readonly string[]>(lista(texto, { minimo: 1 }), (ids) =>
        new Set(ids).size === ids.length ? [] : ["não pode repetir um Participante"],
      ),
      condicao: umaChaveDe(condicoes),
      rodadas: ouNada(duracao),
      nivel: nivelMarcado,
    },
    aplicar: (estado, { participantes, condicao, rodadas, nivel }) => ({
      ...estado,
      participantes: estado.participantes.map((quem) => {
        if (!participantes.includes(quem.participante.id)) return quem;
        const marcado = mudarExemplar(quem, (seu, pvMaximos) => marcarCondicao(seu, pvMaximos, condicao, nivel));
        return {
          ...comPrazo(marcado, condicao, acabaNaRodada(estado, quem, rodadas)),
          concentracao: quem.concentracao && sofrerCondicao(quem.concentracao, condicao),
        };
      }),
    }),
  },
  concentrar: {
    campos: { participante: texto, magia: ouNada(texto) },
    aplicar: (estado, { participante, magia }) =>
      mudarUm(estado, participante, (quem) => ({ ...quem, concentracao: concentrarEm(magia) })),
  },
  "manter-concentracao": {
    campos: { participante: texto, teste: inteiro(0) },
    aplicar: (estado, { participante, teste }) =>
      mudarUm(estado, participante, ({ concentracao, ...quem }) => ({
        ...quem,
        concentracao: concentracao && {
          ...concentracao,
          danos: concentracao.danos.filter((_, lugar) => lugar !== teste),
        },
      })),
  },
  "encerrar-concentracao": {
    campos: { participante: texto },
    aplicar: (estado, { participante }) =>
      mudarUm(estado, participante, (quem) => ({ ...quem, concentracao: null })),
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
      const turno = estado.atual === id ? andar(estado, 1) : estado;
      const quem = acharNaLuta(turno, id);
      if (!quem) return estado;
      return {
        ...turno,
        participantes: turno.participantes.filter((outro) => outro !== quem),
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
  return {
    participante,
    iniciativa,
    estado: participante.tipo === "inimigo" ? estadoInicial : null,
    agiuAte: 0,
    prazos: {},
    concentracao: null,
  };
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

function mudarUm(
  estado: EstadoDoCombate,
  id: string,
  mudar: (quem: ParticipanteNaLuta) => ParticipanteNaLuta,
): EstadoDoCombate {
  return {
    ...estado,
    participantes: estado.participantes.map((quem) => (quem.participante.id === id ? mudar(quem) : quem)),
  };
}

/** Só um exemplar de Inimigo: o que muda em um Personagem está em `fichas`. */
function mudarExemplar(quem: ParticipanteNaLuta, mudar: MudarEstado): ParticipanteNaLuta {
  if (!quem.estado || quem.participante.tipo !== "inimigo") return quem;
  const mudado = mudar(quem.estado, quem.participante.pvMaximos);
  return mudado.ok ? { ...quem, estado: mudado.estado } : quem;
}

function mudarExemplares(
  estado: EstadoDoCombate,
  alvos: readonly ValorNoAlvo[],
  mudar: <Estado extends EstadoAtual>(estado: Estado, pvMaximos: number | null, valor: number) => EstadoMudado<Estado>,
): EstadoDoCombate {
  return {
    ...estado,
    participantes: estado.participantes.map((quem) => {
      const alvo = alvos.find(({ participante }) => participante === quem.participante.id);
      return alvo ? mudarExemplar(quem, (seu, pvMaximos) => mudar(seu, pvMaximos, alvo.valor)) : quem;
    }),
  };
}

function comPrazo(quem: ParticipanteNaLuta, condicao: Condicao, prazo: number | null): ParticipanteNaLuta {
  const { [condicao]: _anterior, ...outros } = quem.prazos;
  return { ...quem, prazos: prazo === null ? outros : { ...outros, [condicao]: prazo } };
}

/** A de agora só conta se ele ainda vai começar o turno dele nela. */
export function acabaNaRodada(
  estado: EstadoDoCombate,
  quem: ParticipanteNaLuta,
  rodadas: number | null,
): number | null {
  if (rodadas === null) return null;
  return estado.rodada + rodadas - (aindaVaiAgir(estado, quem) ? 1 : 0);
}

/** Quantos turnos inteiros dele faltam; 0 se acaba neste ou no fim desta rodada; `null` se já acabou. */
export function rodadasQueFaltam(
  estado: EstadoDoCombate,
  quem: ParticipanteNaLuta,
  prazo: number,
): number | null {
  if (estado.rodada > prazo || quem.agiuAte >= prazo) return null;
  return prazo - estado.rodada + (aindaVaiAgir(estado, quem) ? 1 : 0);
}

/** Se ainda vai começar o turno dele nesta rodada. */
function aindaVaiAgir({ participantes, atual, rodada }: EstadoDoCombate, quem: ParticipanteNaLuta): boolean {
  const noTurno = participantes.findIndex(({ participante }) => participante.id === atual);
  return noTurno !== -1 && participantes.indexOf(quem) > noTurno && quem.agiuAte < rodada;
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
  const nova = rodada + mudanca;
  const quemAge = participantes[(seguinte + total) % total]!;
  return {
    ...estado,
    participantes: participantes.map((quem, lugar) => {
      if (passo === 1) return lugar === onde ? { ...quem, agiuAte: rodada } : quem;
      // De volta ao turno dele, que assim ainda não terminou.
      return quem === quemAge ? { ...quem, agiuAte: Math.min(quem.agiuAte, nova - 1) } : quem;
    }),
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
 * na 4, não havia condições nem concentração. Nada nelas precisa mudar.
 */
const VERSAO_DO_FORMATO = 5;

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
