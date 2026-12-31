import type { Formato, Item } from "./colecao";
import type { FichaNoArquivo, InventarioNoArquivo } from "./definicao-de-sistema";
import {
  ehInventario,
  inventarioVazio,
  linksDoInventario,
  type Inventario,
} from "./inventario";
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
  /**
   * Como a completa, só o Sistema sabe o que há nela: veja `FichaSimplesDoSistema`. `null` se nunca teve
   * uma. Continua aqui quando ele passa a usar a completa.
   */
  readonly fichaSimples: object | null;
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
export function fichaSimplesEmUso(personagem: Personagem): object | null {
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
function comInventarioForaDaFicha(
  personagem: Readonly<Record<string, unknown>>,
  dinheiro: InventarioNoArquivo["dinheiro"],
): Readonly<Record<string, unknown>> {
  const { fichaCompleta } = personagem;
  if (!ehObjeto(fichaCompleta)) return { ...personagem, inventario: inventarioVazio(dinheiro) };
  const { inventario: itens, moedas, ...ficha } = fichaCompleta;
  return { ...personagem, fichaCompleta: ficha, inventario: { itens, moedas } };
}

/** O dinheiro de um NPC em que tudo é zero nunca foi preenchido: passa a não controlado. */
function comVendas(
  personagem: Readonly<Record<string, unknown>>,
  { nenhum }: InventarioNoArquivo["dinheiro"],
): Readonly<Record<string, unknown>> {
  const { tipo, inventario } = personagem;
  const nuncaPreenchido =
    tipo === "npc" &&
    ehObjeto(inventario) &&
    ehObjeto(inventario.moedas) &&
    Object.keys(nenhum).every((moeda) => (inventario.moedas as Record<string, unknown>)[moeda] === 0);
  return {
    ...personagem,
    ajusteDePrecos: 0,
    ...(nuncaPreenchido && { inventario: { ...inventario, moedas: null } }),
  };
}

export const ARQUIVO_DOS_PERSONAGENS = "personagens.json";

/** O que é preciso do Sistema para ler e gravar o arquivo. */
export interface SistemaDoArquivo {
  readonly fichaCompleta: FichaNoArquivo;
  readonly fichaSimples: FichaNoArquivo;
  readonly inventario: InventarioNoArquivo;
}

/**
 * O dos de uma Campanha, com as Fichas e as moedas do Sistema dela, que por isso é preciso conhecer antes de ler o
 * arquivo. Sem `resumir`, que depende da Biblioteca: veja `Personagens`.
 */
export const formatoDosPersonagens = (
  doSistema: () => SistemaDoArquivo,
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
    (fichaSimples === null || doSistema().fichaSimples.ehValida(fichaSimples)) &&
    (fichaCompleta === null || doSistema().fichaCompleta.ehValida(fichaCompleta)) &&
    ehInventario(inventario, doSistema().inventario) &&
    (tipo === "npc" || inventario.moedas !== null) &&
    problemasDe(regraDoAjuste, ajusteDePrecos).length === 0 &&
    problemasDe(ouNada(regraDoXp), xp).length === 0,
  // Na versão 1, as anotações eram uma string sem formatação; na 2, não havia Lixeira; até a
  // 3, não havia Fichas; na 4, nem a lista dos itens citados da Biblioteca; até a 5, a
  // Ficha completa não tinha conteúdo; até a 15, não havia XP; até a 16, o Inventário era da Ficha
  // completa; até a 17, nada ficava À venda, e todo dinheiro era controlado. O que mudou dentro das
  // Fichas, o Sistema delas sabe.
  migrar: (personagem, versao) => {
    const { fichaSimples, fichaCompleta } = personagem;
    const migrado: Readonly<Record<string, unknown>> = {
      ...personagem,
      ...(versao === 1 && { anotacoes: migrarTexto(personagem.anotacoes) }),
      ...(versao <= 3 && { fichaSimples: null }),
      ...(versao >= 4 &&
        ehObjeto(fichaSimples) && { fichaSimples: doSistema().fichaSimples.migrar(fichaSimples, versao) }),
      ...(versao <= 5 && { fichaCompleta: null }),
      ...(versao >= 6 &&
        ehObjeto(fichaCompleta) && { fichaCompleta: doSistema().fichaCompleta.migrar(fichaCompleta, versao) }),
      ...(versao <= 3 && { tipoDeFicha: "completa" }),
      ...(versao <= 15 && { xp: null }),
    };
    if (versao > 17) return migrado;
    const { dinheiro } = doSistema().inventario;
    const comInventario = versao <= 16 ? comInventarioForaDaFicha(migrado, dinheiro) : migrado;
    // Com limite: depois, o ajuste e o zero de um NPC são os que o Mestre pôs.
    return comVendas(comInventario, dinheiro);
  },
  descricao: "os Personagens",
  nomeDe: ({ nome }) => nome,
  distinguir: ({ tipo }) => nomeDoTipoDePersonagem(tipo),
  linksDe: ({ anotacoes, fichaSimples, fichaCompleta, inventario }) => [
    {
      links: [
        ...linksDoTexto(anotacoes),
        ...(fichaSimples ? doSistema().fichaSimples.linksDe(fichaSimples) : []),
        ...(fichaCompleta ? doSistema().fichaCompleta.linksDe(fichaCompleta) : []),
        ...linksDoInventario(inventario),
      ],
    },
  ],
  naoEncontrado: falha("item-nao-encontrado", "Este Personagem não existe mais."),
});
