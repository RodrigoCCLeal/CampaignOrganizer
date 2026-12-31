/** A concentração em uma magia, pelas regras de 2014. */

import { aMetade } from "./dano";
import type { Condicao } from "../../dnd5e";
import type { EstadoDescrito } from "./estado-atual";

export interface Concentracao {
  /** `null` se o Mestre não disse qual. */
  readonly magia: string | null;
  /** O valor de cada dano que ainda pede um teste, na ordem em que foi sofrido. */
  readonly danos: readonly number[];
  /**
   * O que a fez acabar, mesmo que já tenha passado, como em quem caiu e foi curado; `null` se nada.
   * Ela continua aqui até o Mestre a encerrar.
   */
  readonly perdida: MotivoDoFim | null;
}

/** Ficar com 0 PV ou com uma condição que incapacita. */
export type MotivoDoFim = "pv" | Condicao;

export function concentrarEm(magia: string | null): Concentracao {
  return { magia, danos: [], perdida: null };
}

/** 10 ou a metade do dano, arredondada para baixo: a que for maior. */
export function cdDaConcentracao(dano: number): number {
  return Math.max(10, aMetade(dano));
}

/** As que trazem a incapacitação com elas, e a própria. */
const incapacitam: readonly Condicao[] = ["incapacitado", "atordoado", "inconsciente", "paralisado", "petrificado"];

export function sofrerDano(concentracao: Concentracao, dano: number, caiu: boolean): Concentracao {
  const { danos, perdida } = concentracao;
  return { ...concentracao, danos: [...danos, dano], perdida: perdida ?? (caiu ? "pv" : null) };
}

export function sofrerCondicao(concentracao: Concentracao, condicao: Condicao): Concentracao {
  const { perdida } = concentracao;
  return { ...concentracao, perdida: perdida ?? (incapacitam.includes(condicao) ? condicao : null) };
}

/** Considera também o que o Mestre mudou direto na Ficha, que não passa pelo Combate. */
export function motivoDoFim({ perdida }: Concentracao, estado: EstadoDescrito | null): MotivoDoFim | null {
  if (perdida !== null) return perdida;
  if (estado?.pvAtuais === 0) return "pv";
  return estado?.condicoes.find((condicao) => incapacitam.includes(condicao)) ?? null;
}
