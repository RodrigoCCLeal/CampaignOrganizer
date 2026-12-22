import type { NovaFicha } from "../regras";

/** O que está marcado em `EscolhaDaFicha`, também o que ainda não vale. */
export interface FichaEscolhida {
  origem: "completa" | "do-zero" | "de-inimigo";
  /** Vazio enquanto o Mestre não escolheu. */
  inimigo: string;
  busca: string;
}

export function lerEscolha({ origem, inimigo }: FichaEscolhida): NovaFicha {
  if (origem === "completa") return { tipo: "completa" };
  return origem === "do-zero" ? { tipo: "simples" } : { tipo: "simples", inimigo };
}
