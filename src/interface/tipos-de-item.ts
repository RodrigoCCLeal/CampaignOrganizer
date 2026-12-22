import type { TipoDeItem } from "../regras";
import type { Tela } from "./navegacao.svelte";

/** Como cada tipo de item aparece em links e citações, e a tela que o abre. */
export const tiposDeItem: Readonly<Record<TipoDeItem, { rotulo: string; tela: Tela }>> = {
  nota: { rotulo: "Nota", tela: "notas" },
  personagem: { rotulo: "Personagem", tela: "personagens" },
  mapa: { rotulo: "Mapa", tela: "mapas" },
};
