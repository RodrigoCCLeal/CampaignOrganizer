import type { Formato, Item } from "./colecao";
import { ehFichaCompleta, linksDaFicha, type FichaCompleta } from "./ficha-completa";
import { semMoedas } from "./inventario";
import { ehFichaSimples, type FichaSimples } from "./ficha-simples";
import { ehObjeto } from "./formato";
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
  /** `null` se nada foi preenchido. Continua aqui quando um NPC passa a usar a simples. */
  readonly fichaCompleta: FichaCompleta | null;
}

/** `null` se a Ficha em uso é a completa. */
export function fichaSimplesEmUso(personagem: Personagem): FichaSimples | null {
  const { tipo, tipoDeFicha, fichaSimples } = personagem;
  return tipo === "npc" && tipoDeFicha === "simples" ? fichaSimples : null;
}

export function nomeDoTipoDePersonagem(tipo: TipoDePersonagem): string {
  return tipo === "pc" ? "PC" : "NPC";
}

export function ehTipoDePersonagem(valor: unknown): valor is TipoDePersonagem {
  return valor === "pc" || valor === "npc";
}

/** Um estado que não é um objeto fica como está, para o arquivo ser dado como danificado. */
function comGastos(estado: unknown): unknown {
  return ehObjeto(estado) ? { ...estado, gastos: {} } : estado;
}

/** Sem `resumir`, que depende da Biblioteca: veja `Personagens`. */
export const formatoDosPersonagens: Omit<Formato<Personagem>, "resumir"> = {
  tipo: "personagem",
  arquivo: "personagens.json",
  versao: 11,
  campo: "personagens",
  ehValido: ({ tipo, nome, anotacoes, tipoDeFicha, fichaSimples, fichaCompleta }) =>
    ehTipoDePersonagem(tipo) &&
    typeof nome === "string" &&
    nome.trim() !== "" &&
    ehTextoFormatado(anotacoes) &&
    (tipoDeFicha === "completa" || (tipoDeFicha === "simples" && fichaSimples !== null)) &&
    (fichaSimples === null || ehFichaSimples(fichaSimples)) &&
    (fichaCompleta === null || ehFichaCompleta(fichaCompleta)),
  // Na versão 1, as anotações eram uma string sem formatação; na 2, não havia Lixeira; até a
  // 3, não havia Fichas; na 4, nem a lista dos itens citados da Biblioteca; até a 5, a
  // Ficha completa não tinha conteúdo; na 6, ela não tinha subclasse, antecedente nem outras escolhas;
  // até a 7, nem Valores fixados; até a 8, nem inventário; até a 9, nem magias; até a 10, nem o
  // que foi gasto dos espaços de magia e dos recursos.
  migrar: (personagem, versao) => ({
    ...personagem,
    ...(versao === 1 && { anotacoes: migrarTexto(personagem.anotacoes) }),
    ...(versao <= 3 && { tipoDeFicha: "completa", fichaSimples: null }),
    ...(versao <= 5 && { fichaCompleta: null }),
    // Com limites: o que uma versão já traz não pode ser esvaziado.
    ...(versao >= 6 &&
      versao <= 10 &&
      ehObjeto(personagem.fichaCompleta) && {
        fichaCompleta: {
          ...personagem.fichaCompleta,
          ...(versao === 6 && { subclasses: {}, antecedente: null, decisoes: [] }),
          ...(versao <= 7 && { fixados: {} }),
          ...(versao <= 8 && { inventario: [], moedas: semMoedas }),
          ...(versao <= 9 && { magias: [] }),
          estado: comGastos(personagem.fichaCompleta.estado),
        },
      }),
  }),
  descricao: "os Personagens",
  nomeDe: ({ nome }) => nome,
  distinguir: ({ tipo }) => nomeDoTipoDePersonagem(tipo),
  linksDe: ({ anotacoes, fichaCompleta }) => [
    { links: [...linksDoTexto(anotacoes), ...(fichaCompleta ? linksDaFicha(fichaCompleta) : [])] },
  ],
  naoEncontrado: falha("item-nao-encontrado", "Este Personagem não existe mais."),
};
