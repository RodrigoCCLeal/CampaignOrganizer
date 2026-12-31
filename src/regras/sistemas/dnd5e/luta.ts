/** O que cada Participante de um Combate de D&D 5e tem além da vez dele, e o que as ações mudam nisso. */
import { condicoes, type Condicao } from "../../dnd5e";
import type { EstadoDoCombate, MudancaNaFicha, Participante, ParticipanteNaLuta } from "../../combate";
import type { CombateDoSistema } from "../../definicao-de-sistema";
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
  type Campos,
} from "../../esquema";
import { concentrarEm, sofrerCondicao, sofrerDano, type Concentracao } from "./concentracao";
import {
  estadoInicial,
  marcarCondicao,
  MAXIMO_DE_EXAUSTAO,
  receberCura,
  receberDano,
  tirarCondicao,
  type EstadoAtual,
  type EstadoMudado,
  type MudarEstado,
  type TrocaDoEstado,
} from "./estado-atual";
import {
  aoCair,
  aoMorrer,
  estabilizar,
  resultadosDoTeste,
  sofrerCom0Pv,
  testar,
  type ResultadoDoTeste,
  type TestesContraAMorte,
} from "./testes-contra-a-morte";

export interface Luta {
  /** `null` para um Personagem, que tem o estado da Ficha. */
  readonly exemplar: ExemplarNaLuta | null;
  /** `null` se não a usou. O que já voltou não sai daqui: veja `gastoDe`. */
  readonly reacao: GastoAteOTurno | null;
  /** As ações lendárias, também por `gastoDe`; `null` se não usou nenhuma. */
  readonly lendarias: GastoAteOTurno | null;
  /** Se com 0 PV ele faz testes contra a morte: um PC, ou o NPC que o Mestre escolher. */
  readonly fazTestes: boolean;
  /** Só vale enquanto ele tiver 0 PV; `null` se não caiu neste Combate. */
  readonly morte: TestesContraAMorte | null;
  /**
   * De cada condição com prazo, a rodada em que ela acaba: no fim do turno dele ou, se ele não tiver
   * um, no da rodada. Em um Personagem, a condição pode ter sido tirada direto na Ficha.
   */
  readonly prazos: Prazos;
  /** `null` se não se concentra em nada. */
  readonly concentracao: Concentracao | null;
}

export type NaLuta = ParticipanteNaLuta<Luta>;
export type CombateNoDnd5e = EstadoDoCombate<Luta>;

export interface ExemplarNaLuta extends DadosDoExemplar {
  readonly estado: EstadoAtual;
}

/** O que o arquivo guarda dele, além de quem é. */
export interface DadosDoExemplar {
  /** Os do Inimigo ao entrar: uma mudança na Biblioteca não muda a luta. */
  readonly pvMaximos: number;
}

export const regraDoExemplar: Campos = { pvMaximos: inteiro(1) };

/** Um tipo novo entra aqui, em `acoesNaLuta` e em `descricoes`, em `descricao-do-combate.ts`. */
export type AcaoDoDnd5e = {
  readonly fichas?: readonly MudancaNaFicha<TrocaDoEstado>[];
} & (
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
  /** O que deu o dado de um Personagem com 0 PV. Quem volta com 1 PV está também em `fichas`. */
  | { readonly tipo: "teste-contra-a-morte"; readonly participante: string; readonly resultado: ResultadoDoTeste }
  /** `false` a devolve antes da hora. */
  | { readonly tipo: "reacao"; readonly participante: string; readonly usada: boolean }
  /** O total já usado, contando o custo de cada uma. */
  | { readonly tipo: "lendarias"; readonly participante: string; readonly usadas: number }
  /** Um NPC passa a fazer testes contra a morte como um PC. */
  | { readonly tipo: "usar-testes-contra-a-morte"; readonly participante: string }
  /** Sem o dado, como em um teste de Medicina. */
  | { readonly tipo: "estabilizar"; readonly participante: string }
);

export interface ValorNoAlvo {
  readonly participante: string;
  /** O que o Mestre confirmou, já com metades e defesas. */
  readonly valor: number;
}

export interface DanoSofrido extends ValorNoAlvo {
  /** Quanto ainda sobrou dele com os PV em 0; o `valor` inteiro em quem já estava assim. */
  readonly excedente: number;
  /** De um acerto crítico, que em quem está com 0 PV são duas falhas; ausente se não foi. */
  readonly critico?: boolean;
  /** De um Personagem, se o `excedente` chegou aos PV máximos que ele tinha: morre na hora. Ausente se não. */
  readonly fatal?: boolean;
}

export interface CondicaoMarcada {
  readonly condicao: Condicao;
  /** Quantos turnos inteiros de quem sofre ela dura; `null` se não tem prazo. */
  readonly rodadas: number | null;
  /** Só na exaustão, o que ela passa a ter; `null` para o 1º ou o que já tinha. */
  readonly nivel: number | null;
}

/** O que volta no começo do próximo turno dele. */
export interface GastoAteOTurno {
  readonly quanto: number;
  /** Os `turnos` dele ao gastar. */
  readonly turnos: number;
}

/** Quanto ainda está gasto. Com "Turno anterior", volta a estar o que estava. */
export function gastoDe({ turnos }: NaLuta, gasto: GastoAteOTurno | null): number {
  return gasto && gasto.turnos >= turnos ? gasto.quanto : 0;
}

export type Prazos = Readonly<Partial<Record<Condicao, number>>>;

const MAXIMO_DE_RODADAS = 999;
const MAXIMO_DE_LENDARIAS = 99;
const nivelMarcado = ouNada(inteiro(1, MAXIMO_DE_EXAUSTAO));
const duracao = inteiro(1, MAXIMO_DE_RODADAS);
const lendariasUsadas = inteiro(0, MAXIMO_DE_LENDARIAS);

export function ehDuracao(rodadas: number | null): boolean {
  return problemasDe(ouNada(duracao), rodadas).length === 0;
}

/** Tirar a exaustão é tirar a condição: por isso o nível 0 não serve. */
export function ehNivelMarcado(nivel: number | null): boolean {
  return problemasDe(nivelMarcado, nivel).length === 0;
}

export function ehUsoDeLendarias(usadas: number): boolean {
  return problemasDe(lendariasUsadas, usadas).length === 0;
}

export const LIMITES_DAS_LENDARIAS = `de 0 a ${MAXIMO_DE_LENDARIAS}`;
export const LIMITES_DA_DURACAO = `de 1 a ${MAXIMO_DE_RODADAS} rodadas`;

const naoRepete = (alvos: readonly ValorNoAlvo[]) =>
  new Set(alvos.map(({ participante }) => participante)).size === alvos.length
    ? []
    : ["não pode repetir um Participante"];
const valorNoAlvo = { participante: texto, valor: inteiro(1) };

type AcoesNaLuta = CombateDoSistema<Luta, DadosDoExemplar, AcaoDoDnd5e>["acoes"];

export const acoesNaLuta: AcoesNaLuta = {
  dano: {
    campos: {
      alvos: comCondicao(
        lista(objeto({ ...valorNoAlvo, excedente: inteiro(0) }, { critico: logico, fatal: logico }), { minimo: 1 }),
        naoRepete,
      ),
    },
    aplicar: (estado, { alvos, fichas = [] }) =>
      alvos.reduce(
        (outro, { participante, valor, excedente, critico = false, fatal = false }) =>
          mudarUm(outro, participante, (luta, quem) => {
            const naFicha = fichas.find(({ personagem }) => personagem === participante);
            const caiu = excedente > 0 || (luta.exemplar?.estado ?? naFicha?.depois)?.pvAtuais === 0;
            return {
              ...luta,
              morte: morteAposDano(outro, quem, { excedente, critico, fatal }, naFicha?.depois.pvAtuais),
              concentracao: luta.concentracao && sofrerDano(luta.concentracao, valor, caiu),
            };
          }),
        mudarExemplares(estado, alvos, receberDano),
      ),
  },
  cura: {
    campos: { alvos: comCondicao(lista(objeto(valorNoAlvo), { minimo: 1 }), naoRepete) },
    aplicar: (estado, { alvos }) =>
      alvos.reduce(
        (outro, { participante }) => mudarUm(outro, participante, (luta) => ({ ...luta, morte: null })),
        mudarExemplares(estado, alvos, receberCura),
      ),
  },
  "tirar-condicao": {
    campos: { participante: texto, condicao: umaChaveDe(condicoes) },
    aplicar: (estado, { participante, condicao }) =>
      mudarUm(estado, participante, (luta) =>
        comPrazo(mudarExemplar(luta, (seu, pvMaximos) => tirarCondicao(seu, pvMaximos, condicao)), condicao, null),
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
        const { noSistema: luta } = quem;
        const marcado = mudarExemplar(luta, (seu, pvMaximos) => marcarCondicao(seu, pvMaximos, condicao, nivel));
        return {
          ...quem,
          noSistema: {
            ...comPrazo(marcado, condicao, acabaNaRodada(estado, quem, rodadas)),
            concentracao: luta.concentracao && sofrerCondicao(luta.concentracao, condicao),
          },
        };
      }),
    }),
  },
  concentrar: {
    campos: { participante: texto, magia: ouNada(texto) },
    aplicar: (estado, { participante, magia }) =>
      mudarUm(estado, participante, (luta) => ({ ...luta, concentracao: concentrarEm(magia) })),
  },
  "manter-concentracao": {
    campos: { participante: texto, teste: inteiro(0) },
    aplicar: (estado, { participante, teste }) =>
      mudarUm(estado, participante, ({ concentracao, ...luta }) => ({
        ...luta,
        concentracao: concentracao && {
          ...concentracao,
          danos: concentracao.danos.filter((_, lugar) => lugar !== teste),
        },
      })),
  },
  "encerrar-concentracao": {
    campos: { participante: texto },
    aplicar: (estado, { participante }) =>
      mudarUm(estado, participante, (luta) => ({ ...luta, concentracao: null })),
  },
  "teste-contra-a-morte": {
    campos: { participante: texto, resultado: umDe(resultadosDoTeste) },
    aplicar: (estado, { participante, resultado }) =>
      mudarUm(estado, participante, (luta, quem) => ({
        ...luta,
        morte: resultado === "volta" ? null : testar(testesDe(estado, quem), resultado, quem.turnos),
      })),
  },
  reacao: {
    campos: { participante: texto, usada: logico },
    aplicar: (estado, { participante, usada }) =>
      mudarUm(estado, participante, (luta, { turnos }) => ({ ...luta, reacao: usada ? { quanto: 1, turnos } : null })),
  },
  lendarias: {
    campos: { participante: texto, usadas: lendariasUsadas },
    aplicar: (estado, { participante, usadas }) =>
      mudarUm(estado, participante, (luta, { turnos }) => ({ ...luta, lendarias: { quanto: usadas, turnos } })),
  },
  "usar-testes-contra-a-morte": {
    campos: { participante: texto },
    aplicar: (estado, { participante }) =>
      mudarUm(estado, participante, (luta) => ({ ...luta, fazTestes: true, morte: null })),
  },
  estabilizar: {
    campos: { participante: texto },
    aplicar: (estado, { participante }) =>
      mudarUm(estado, participante, (luta, { turnos }) => ({ ...luta, morte: estabilizar(turnos) })),
  },
};

export function aoEntrar(participante: Participante<DadosDoExemplar>): Luta {
  return {
    exemplar:
      participante.tipo === "inimigo" ? { estado: estadoInicial, pvMaximos: participante.pvMaximos } : null,
    reacao: null,
    lendarias: null,
    fazTestes: participante.tipo === "pc",
    morte: null,
    prazos: {},
    concentracao: null,
  };
}

/** Os testes contra a morte ficam com o Mestre: a rodada que passa não pede um. */
export function passarForaDaLuta({ morte, ...luta }: Luta, rodadas: 1 | -1): Luta {
  return { ...luta, morte: morte && { ...morte, testadoAte: morte.testadoAte + rodadas } };
}

function mudarUm(
  estado: CombateNoDnd5e,
  id: string,
  mudar: (luta: Luta, quem: NaLuta) => Luta,
): CombateNoDnd5e {
  return {
    ...estado,
    participantes: estado.participantes.map((quem) =>
      quem.participante.id === id ? { ...quem, noSistema: mudar(quem.noSistema, quem) } : quem,
    ),
  };
}

/** Os que já fez ou, se os PV mudaram direto na Ficha, os de quem acaba de cair: falta só o deste turno. */
export function testesDe({ atual }: CombateNoDnd5e, { participante, turnos, noSistema: { morte } }: NaLuta) {
  return morte ?? aoCair(participante.id === atual ? turnos - 1 : turnos);
}

/** `pvAtuais` é com quantos a Ficha ficou, se eles mudaram: em quem já estava com 0, não mudam. */
function morteAposDano(
  estado: CombateNoDnd5e,
  quem: NaLuta,
  { excedente, critico, fatal }: Required<Pick<DanoSofrido, "excedente" | "critico" | "fatal">>,
  pvAtuais: number | null | undefined,
): TestesContraAMorte | null {
  const { fazTestes, morte } = quem.noSistema;
  if (!fazTestes) return null;
  if (fatal) return aoMorrer(quem.turnos);
  if (pvAtuais !== undefined) return pvAtuais === 0 ? aoCair(quem.turnos) : null;
  // Os PV temporários podem absorver tudo.
  return excedente > 0 ? sofrerCom0Pv(testesDe(estado, quem), critico, quem.turnos) : morte;
}

/** Só um exemplar de Inimigo: o que muda em um Personagem está em `fichas`. */
function mudarExemplar(luta: Luta, mudar: MudarEstado): Luta {
  if (!luta.exemplar) return luta;
  const { estado, pvMaximos } = luta.exemplar;
  const mudado = mudar(estado, pvMaximos);
  return mudado.ok ? { ...luta, exemplar: { estado: mudado.estado, pvMaximos } } : luta;
}

function mudarExemplares(
  estado: CombateNoDnd5e,
  alvos: readonly ValorNoAlvo[],
  mudar: <Estado extends EstadoAtual>(estado: Estado, pvMaximos: number | null, valor: number) => EstadoMudado<Estado>,
): CombateNoDnd5e {
  return alvos.reduce(
    (outro, { participante, valor }) =>
      mudarUm(outro, participante, (luta) => mudarExemplar(luta, (seu, pvMaximos) => mudar(seu, pvMaximos, valor))),
    estado,
  );
}

function comPrazo(luta: Luta, condicao: Condicao, prazo: number | null): Luta {
  const { [condicao]: _anterior, ...outros } = luta.prazos;
  return { ...luta, prazos: prazo === null ? outros : { ...outros, [condicao]: prazo } };
}

/** A de agora só conta se ele ainda vai começar o turno dele nela. */
export function acabaNaRodada(
  estado: CombateNoDnd5e,
  quem: NaLuta,
  rodadas: number | null,
): number | null {
  if (rodadas === null) return null;
  return estado.rodada + rodadas - (aindaVaiAgir(estado, quem) ? 1 : 0);
}

/** Quantos turnos inteiros dele faltam; 0 se acaba neste ou no fim desta rodada; `null` se já acabou. */
export function rodadasQueFaltam(
  estado: CombateNoDnd5e,
  quem: NaLuta,
  prazo: number,
): number | null {
  if (estado.rodada > prazo || quem.agiuAte >= prazo) return null;
  return prazo - estado.rodada + (aindaVaiAgir(estado, quem) ? 1 : 0);
}

/** Se ainda vai começar o turno dele nesta rodada. */
function aindaVaiAgir({ participantes, atual, rodada }: CombateNoDnd5e, quem: NaLuta): boolean {
  const noTurno = participantes.findIndex(({ participante }) => participante.id === atual);
  return noTurno !== -1 && participantes.indexOf(quem) > noTurno && quem.agiuAte < rodada;
}
