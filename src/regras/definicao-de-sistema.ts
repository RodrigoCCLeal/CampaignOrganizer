import type { Evolucao } from "./campanha";

/** O que identifica um Sistema na tela e nos arquivos. */
export interface Sistema {
  readonly id: string;
  readonly nome: string;
}

/**
 * Tudo o que um Sistema fornece ao que é comum. Cada um cumpre a sua em
 * `sistemas/<sistema>/definicao.ts`; o comum a recebe de `acharDefinicao`, em
 * `sistemas.ts`, e nunca importa um Sistema pelo nome. Só entra aqui o que o comum já usa.
 */
export interface DefinicaoDeSistema {
  readonly sistema: Sistema;
  /** As formas de evolução que o Mestre pode escolher na Campanha, na ordem da tela. */
  readonly evolucoes: readonly Evolucao[];
}
