import type { Formato, Item } from "./colecao";
import type { FichaCompletaDoSistema } from "./definicao-de-sistema";
import {
  ehInventario,
  inventarioVazio,
  linksDoInventario,
  semMoedas,
  type Inventario,
} from "./inventario";
import { comExaustao } from "./estado-atual";
import { ehFichaSimples, type FichaSimples } from "./ficha-simples";
import { chavesDe } from "./escrita";
import { inteiro, ouNada, problemasDe } from "./esquema";
import { ehObjeto } from "./formato";
import { regraDoAjuste } from "./precos-de-venda";
import { falha } from "./resultado";
import {
  ehTextoFormatado,
  linksDoTexto,
  migrarTexto,
  type TextoFormatado,
} from "./texto-formatado";

/** PC é do jogador; NPC, do Mestre. */
export type TipoDePersonagem = "pc" | "npc";

/** A completa é a do Sistema da Campanha; a simples tem o formato de um Inimigo. */
export type TipoDeFicha = "completa" | "simples";

export interface Personagem extends Item {
  readonly tipo: TipoDePersonagem;
  readonly nome: string;
  readonly anotacoes: TextoFormatado;
  /** A que usa enquanto é NPC. Um PC usa sempre a completa: veja `fichaSimplesEmUso`. */
  readonly tipoDeFicha: TipoDeFicha;
  /** `null` se nunca teve uma. Continua aqui quando ele passa a usar a completa. */
  readonly fichaSimples: FichaSimples | null;
  /**
   * O que há nela só o Sistema da Campanha sabe: veja `FichaCompletaDoSistema`. `null` se nada foi
   * preenchido. Continua aqui quando um NPC passa a usar a simples.
   */
  readonly fichaCompleta: object | null;
  /** Um só, qualquer que seja a Ficha em uso. */
  readonly inventario: Inventario;
  /** Percentual somado aos preços da Biblioteca do que ele tem À venda. O preço do Mestre não muda. */
  readonly ajusteDePrecos: number;
  /**
   * O total de um PC; `null` se nunca foi registrado. Continua aqui se ele vira NPC ou se a Campanha
   * passa a evoluir por marco.
   */
  readonly xp: number | null;
}

/** Folga para quem continua a somar depois do último nível. O que o total quer dizer é do Sistema. */
export const MAXIMO_DE_XP = 9_999_999;

export const regraDoXp = inteiro(0, MAXIMO_DE_XP);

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

/** Até a versão 16, os itens e as moedas eram da Ficha completa: saem dela com os mesmos identificadores, que ela continua a citar. */
function comInventarioForaDaFicha(personagem: Readonly<Record<string, unknown>>): Readonly<Record<string, unknown>> {
  const { fichaCompleta } = personagem;
  if (!ehObjeto(fichaCompleta)) return { ...personagem, inventario: inventarioVazio };
  const { inventario: itens, moedas, ...ficha } = fichaCompleta;
  return { ...personagem, fichaCompleta: ficha, inventario: { itens, moedas } };
}

/** O dinheiro de um NPC em que tudo é zero nunca foi preenchido: passa a não controlado. */
function comVendas(personagem: Readonly<Record<string, unknown>>): Readonly<Record<string, unknown>> {
  const { tipo, inventario } = personagem;
  const nuncaPreenchido =
    tipo === "npc" &&
    ehObjeto(inventario) &&
    ehObjeto(inventario.moedas) &&
    chavesDe(semMoedas).every((moeda) => (inventario.moedas as Record<string, unknown>)[moeda] === 0);
  return {
    ...personagem,
    ajusteDePrecos: 0,
    ...(nuncaPreenchido && { inventario: { ...inventario, moedas: null } }),
  };
}

export const ARQUIVO_DOS_PERSONAGENS = "personagens.json";

/** O que é preciso da Ficha completa do Sistema para ler e gravar o arquivo. */
export type FichaNoFormato = Pick<FichaCompletaDoSistema, "ehValida" | "migrar" | "linksDe">;

/**
 * O dos de uma Campanha, com a Ficha completa do Sistema dela, que por isso é preciso conhecer antes de
 * ler o arquivo. Sem `resumir`, que depende da Biblioteca: veja `Personagens`.
 */
export const formatoDosPersonagens = (
  daFicha: () => FichaNoFormato,
): Omit<Formato<Personagem>, "resumir"> => ({
  tipo: "personagem",
  arquivo: ARQUIVO_DOS_PERSONAGENS,
  versao: 18,
  campo: "personagens",
  ehValido: ({ tipo, nome, anotacoes, tipoDeFicha, fichaSimples, fichaCompleta, inventario, ajusteDePrecos, xp }) =>
    ehTipoDePersonagem(tipo) &&
    typeof nome === "string" &&
    nome.trim() !== "" &&
    ehTextoFormatado(anotacoes) &&
    (tipoDeFicha === "completa" || (tipoDeFicha === "simples" && fichaSimples !== null)) &&
    (fichaSimples === null || ehFichaSimples(fichaSimples)) &&
    (fichaCompleta === null || daFicha().ehValida(fichaCompleta)) &&
    ehInventario(inventario) &&
    (tipo === "npc" || inventario.moedas !== null) &&
    problemasDe(regraDoAjuste, ajusteDePrecos).length === 0 &&
    problemasDe(ouNada(regraDoXp), xp).length === 0,
  // Na versão 1, as anotações eram uma string sem formatação; na 2, não havia Lixeira; até a
  // 3, não havia Fichas; na 4, nem a lista dos itens citados da Biblioteca; até a 5, a
  // Ficha completa não tinha conteúdo; até a 12, a exaustão era só uma condição, sem nível; até a 15,
  // não havia XP; até a 16, o Inventário era da Ficha completa; até a 17, nada ficava À venda, e todo
  // dinheiro era controlado. O que mudou dentro da Ficha completa, o Sistema dela sabe.
  migrar: (personagem, versao) => {
    const { fichaSimples, fichaCompleta } = personagem;
    const migrado: Readonly<Record<string, unknown>> = {
      ...personagem,
      ...(versao === 1 && { anotacoes: migrarTexto(personagem.anotacoes) }),
      // Com limite: depois, o nível já está em `exaustao`, sem a condição, e seria zerado.
      ...(versao <= 12 && ehObjeto(fichaSimples) && { fichaSimples: comExaustao(fichaSimples) }),
      ...(versao <= 3 && { fichaSimples: null }),
      ...(versao <= 5 && { fichaCompleta: null }),
      ...(versao >= 6 && ehObjeto(fichaCompleta) && { fichaCompleta: daFicha().migrar(fichaCompleta, versao) }),
      ...(versao <= 3 && { tipoDeFicha: "completa" }),
      ...(versao <= 15 && { xp: null }),
    };
    const comInventario = versao <= 16 ? comInventarioForaDaFicha(migrado) : migrado;
    // Com limite: depois, o ajuste e o zero de um NPC são os que o Mestre pôs.
    return versao <= 17 ? comVendas(comInventario) : comInventario;
  },
  descricao: "os Personagens",
  nomeDe: ({ nome }) => nome,
  distinguir: ({ tipo }) => nomeDoTipoDePersonagem(tipo),
  linksDe: ({ anotacoes, fichaCompleta, inventario }) => [
    {
      links: [
        ...linksDoTexto(anotacoes),
        ...(fichaCompleta ? daFicha().linksDe(fichaCompleta) : []),
        ...linksDoInventario(inventario),
      ],
    },
  ],
  naoEncontrado: falha("item-nao-encontrado", "Este Personagem não existe mais."),
});
