import type { AcoesNoCombate, ConsultasDoCombate } from "./combate-do-dnd5e";
import type { AcoesDaFichaCompleta, ConsultasDaFichaCompleta } from "./fichas-completas";
import type { AcoesDaFichaEmUso, ConsultasDaFichaEmUso } from "./fichas-em-uso";
import type { AcoesDaFichaSimples, ConsultasDaFichaSimples } from "./fichas-simples";

/** As ações públicas que só há em uma Campanha de D&D 5e. Nas outras, são recusadas. */
export interface AcoesDoDnd5e
  extends AcoesDaFichaCompleta,
    AcoesDaFichaSimples,
    AcoesDaFichaEmUso,
    AcoesNoCombate {}

/**
 * As consultas públicas do D&D 5e. Em uma Campanha de outro Sistema, é como se os Personagens não tivessem
 * Ficha e não houvesse Combate; as listas fixas, como a das condições, são sempre as do D&D 5e.
 */
export interface ConsultasDoDnd5e
  extends ConsultasDaFichaCompleta,
    ConsultasDaFichaSimples,
    ConsultasDaFichaEmUso,
    ConsultasDoCombate {}
