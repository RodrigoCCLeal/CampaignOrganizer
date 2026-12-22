import type { Formato, Item } from "./colecao";
import { falha } from "./resultado";

/** PC é do jogador; NPC, do Mestre. */
export type TipoDePersonagem = "pc" | "npc";

export interface Personagem extends Item {
  readonly tipo: TipoDePersonagem;
  readonly nome: string;
  readonly anotacoes: string;
}

export function ehTipoDePersonagem(valor: unknown): valor is TipoDePersonagem {
  return valor === "pc" || valor === "npc";
}

export const formatoDosPersonagens: Formato<Personagem> = {
  arquivo: "personagens.json",
  versao: 1,
  campo: "personagens",
  ehValido: ({ tipo, nome, anotacoes }) =>
    ehTipoDePersonagem(tipo) &&
    typeof nome === "string" &&
    nome.trim() !== "" &&
    typeof anotacoes === "string",
  descricao: "os Personagens",
  nomeDe: ({ nome }) => nome,
  naoEncontrado: falha("item-nao-encontrado", "Este Personagem não existe mais."),
};
