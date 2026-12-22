import type { Formato, Item } from "./colecao";
import { falha } from "./resultado";
import {
  ehTextoFormatado,
  linksDoTexto,
  migrarTexto,
  type TextoFormatado,
} from "./texto-formatado";

/** PC é do jogador; NPC, do Mestre. */
export type TipoDePersonagem = "pc" | "npc";

export interface Personagem extends Item {
  readonly tipo: TipoDePersonagem;
  readonly nome: string;
  readonly anotacoes: TextoFormatado;
}

export function ehTipoDePersonagem(valor: unknown): valor is TipoDePersonagem {
  return valor === "pc" || valor === "npc";
}

export const formatoDosPersonagens: Formato<Personagem> = {
  tipo: "personagem",
  arquivo: "personagens.json",
  versao: 3,
  campo: "personagens",
  ehValido: ({ tipo, nome, anotacoes }) =>
    ehTipoDePersonagem(tipo) &&
    typeof nome === "string" &&
    nome.trim() !== "" &&
    ehTextoFormatado(anotacoes),
  // Na versão 1, as anotações eram uma string sem formatação; na 2, não havia Lixeira.
  migrar: (personagem, versao) =>
    versao === 1
      ? { ...personagem, anotacoes: migrarTexto(personagem.anotacoes) }
      : personagem,
  descricao: "os Personagens",
  nomeDe: ({ nome }) => nome,
  linksDe: ({ anotacoes }) => [{ links: linksDoTexto(anotacoes) }],
  resumir: ({ tipo, imagem, anotacoes }) => ({
    dados: [{ rotulo: "Tipo", valor: tipo === "pc" ? "PC" : "NPC" }],
    imagem,
    texto: anotacoes,
  }),
  naoEncontrado: falha("item-nao-encontrado", "Este Personagem não existe mais."),
};
