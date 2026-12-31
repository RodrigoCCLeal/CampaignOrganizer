/**
 * O que os Sistemas acrescentam à interface pública das regras: tipos, ações e consultas. Junta os de
 * todos em um lugar só, e só `index.ts` o importa: o resto do que é comum usa `sistemas.ts`.
 */
import type { FontesDasAcoes } from "./definicao-de-sistema";
import type { Resultado } from "./resultado";
import {
  montarDnd5e,
  type AcoesDoDnd5e,
  type ConsultasDoDnd5e,
  type XpPorPc,
} from "./sistemas/dnd5e/acoes-e-consultas";

export * from "./sistemas/dnd5e/publico";

/** As de um Sistema são recusadas em uma Campanha de outro. */
export interface AcoesDosSistemas extends AcoesDoDnd5e {}
/** As de um Sistema não acham nada em uma Campanha de outro. */
export interface ConsultasDosSistemas extends ConsultasDoDnd5e {}

/** O que dar ao encerrar um Combate. Com mais de um Sistema, o de um deles. */
export type RecompensasDoCombate = XpPorPc;

interface PartesDosSistemas {
  readonly acoes: AcoesDosSistemas;
  readonly consultas: ConsultasDosSistemas;
  /** Encerra o Combate dando as `recompensas`. Se não puder dá-las, nada muda. */
  encerrarCom(recompensas: RecompensasDoCombate): Resultado;
}

/** Uma vez só, ao criar o módulo de regras. */
export const montarAcoesEConsultas: (fontes: FontesDasAcoes) => PartesDosSistemas = montarDnd5e;
