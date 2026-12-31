import type { DefinicaoDeSistema } from "../../definicao-de-sistema";
import { biblioteca } from "./biblioteca";
import { fichaCompleta, fichaSimples } from "./ficha-do-personagem";
import { inventario } from "./inventario";
import { sistema } from "./sistema";

export const dnd5e: DefinicaoDeSistema = {
  sistema,
  evolucoes: ["xp", "marco"],
  biblioteca,
  fichaCompleta,
  fichaSimples,
  inventario,
};
