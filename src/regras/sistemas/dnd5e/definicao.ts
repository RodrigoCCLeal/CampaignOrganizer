import type { DefinicaoDeSistema } from "../../definicao-de-sistema";
import { biblioteca } from "./biblioteca";

export const dnd5e: DefinicaoDeSistema = {
  sistema: { id: "dnd5e-2014", nome: "D&D 5e (2014)" },
  evolucoes: ["xp", "marco"],
  biblioteca,
};
