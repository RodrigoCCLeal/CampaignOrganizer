import type { Formato, Item } from "./colecao";
import { ehFichaSimples, resumirFichaSimples, type FichaSimples } from "./ficha-simples";
import { falha } from "./resultado";
import {
  ehTextoFormatado,
  linksDoTexto,
  migrarTexto,
  type TextoFormatado,
} from "./texto-formatado";

/** PC é do jogador; NPC, do Mestre. */
export type TipoDePersonagem = "pc" | "npc";

/** A completa tem raça, classe e nível; a simples tem o formato de um Inimigo. */
export type TipoDeFicha = "completa" | "simples";

export interface Personagem extends Item {
  readonly tipo: TipoDePersonagem;
  readonly nome: string;
  readonly anotacoes: TextoFormatado;
  /** A que usa enquanto é NPC. Um PC usa sempre a completa: veja `fichaSimplesEmUso`. */
  readonly tipoDeFicha: TipoDeFicha;
  /** `null` se nunca teve uma. Continua aqui quando ele passa a usar a completa. */
  readonly fichaSimples: FichaSimples | null;
}

/** `null` se a Ficha em uso é a completa. */
export function fichaSimplesEmUso(personagem: Personagem): FichaSimples | null {
  const { tipo, tipoDeFicha, fichaSimples } = personagem;
  return tipo === "npc" && tipoDeFicha === "simples" ? fichaSimples : null;
}

export function ehTipoDePersonagem(valor: unknown): valor is TipoDePersonagem {
  return valor === "pc" || valor === "npc";
}

export const formatoDosPersonagens: Formato<Personagem> = {
  tipo: "personagem",
  arquivo: "personagens.json",
  versao: 5,
  campo: "personagens",
  ehValido: ({ tipo, nome, anotacoes, tipoDeFicha, fichaSimples }) =>
    ehTipoDePersonagem(tipo) &&
    typeof nome === "string" &&
    nome.trim() !== "" &&
    ehTextoFormatado(anotacoes) &&
    (tipoDeFicha === "completa" || (tipoDeFicha === "simples" && fichaSimples !== null)) &&
    (fichaSimples === null || ehFichaSimples(fichaSimples)),
  // Na versão 1, as anotações eram uma string sem formatação; na 2, não havia Lixeira; até a
  // 3, não havia Fichas; na 4, nem a lista dos itens citados da Biblioteca.
  migrar: (personagem, versao) => ({
    ...personagem,
    ...(versao === 1 && { anotacoes: migrarTexto(personagem.anotacoes) }),
    ...(versao <= 3 && { tipoDeFicha: "completa", fichaSimples: null }),
  }),
  descricao: "os Personagens",
  nomeDe: ({ nome }) => nome,
  linksDe: ({ anotacoes }) => [{ links: linksDoTexto(anotacoes) }],
  resumir: (personagem) => {
    const { tipo, imagem, anotacoes } = personagem;
    const simples = fichaSimplesEmUso(personagem);
    const { dados, secoes } = simples ? resumirFichaSimples(simples) : { dados: [] };
    return {
      dados: [{ rotulo: "Tipo", valor: tipo === "pc" ? "PC" : "NPC" }, ...dados],
      imagem,
      ...(secoes && { secoes, tituloDoTexto: "Anotações" }),
      texto: anotacoes,
    };
  },
  naoEncontrado: falha("item-nao-encontrado", "Este Personagem não existe mais."),
};
