/** As telas de cada Sistema. Só aqui o que é comum as importa. */
import type { Sistema } from "../regras";
import { telas as dnd5e } from "./sistemas/dnd5e/telas";
import type { TelasDoSistema } from "./telas-do-sistema";

/** Pelo `id` do Sistema. */
const telas: Readonly<Record<string, TelasDoSistema>> = { "dnd5e-2014": dnd5e };

/** As de um Sistema que as regras conhecem, como o de qualquer Campanha que abriu. */
export function telasDe({ id }: Sistema): TelasDoSistema {
  const achadas = telas[id];
  if (!achadas) throw new Error(`O Sistema "${id}" não tem telas.`);
  return achadas;
}
