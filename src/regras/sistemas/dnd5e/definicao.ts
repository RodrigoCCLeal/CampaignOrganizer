import type { DefinicaoDeSistema } from "../../definicao-de-sistema";
import { biblioteca } from "./biblioteca";
import { combate } from "./combate";
import { encontro } from "./descricao-do-encontro";
import { fichaCompleta, fichaSimples } from "./ficha-do-personagem";
import { inventario } from "./inventario";
import { rolagens } from "./rolagens";
import { sistema } from "./sistema";

export const dnd5e: DefinicaoDeSistema = {
  sistema,
  evolucoes: ["xp", "marco"],
  biblioteca,
  fichaCompleta,
  fichaSimples,
  inventario,
  rolagens,
  encontro,
  combate,
};
