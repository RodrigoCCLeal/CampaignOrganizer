import type { Formato, Item } from "./colecao";
import { ehFichaCompleta, linksDaFicha, type FichaGuardada } from "./ficha-completa";
import {
  ehInventario,
  inventarioVazio,
  linksDoInventario,
  semMoedas,
  type Inventario,
} from "./inventario";
import { ehFichaSimples, type FichaSimples } from "./ficha-simples";
import { chavesDe } from "./escrita";
import { ouNada, problemasDe } from "./esquema";
import { ehObjeto } from "./formato";
import { regraDoAjuste } from "./precos-de-venda";
import { falha } from "./resultado";
import {
  ehTextoFormatado,
  linksDoTexto,
  migrarTexto,
  type TextoFormatado,
} from "./texto-formatado";
import { regraDoXp } from "./xp";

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
  readonly fichaCompleta: FichaGuardada | null;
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

/** Quem só tinha a condição marcada passa ao 1º nível de exaustão. */
function comExaustao(ficha: unknown): unknown {
  if (!ehObjeto(ficha) || !ehObjeto(ficha.estado) || !Array.isArray(ficha.estado.condicoes)) return ficha;
  const { condicoes } = ficha.estado;
  const outras = condicoes.filter((condicao) => condicao !== "exausto");
  const exaustao = outras.length < condicoes.length ? 1 : 0;
  return { ...ficha, estado: { ...ficha.estado, condicoes: outras, exaustao } };
}

/**
 * Quem já tem algo no inventário não pode passar a dever o equipamento inicial: o da classe e o do
 * antecedente ficam dispensados.
 */
function jaRecebidos({ classe, antecedente, inventario, moedas }: Record<string, unknown>): unknown {
  const temItens = Array.isArray(inventario) && inventario.length > 0;
  const temMoedas = ehObjeto(moedas) && Object.values(moedas).some((quantidade) => quantidade !== 0);
  if (!temItens && !temMoedas) return [];
  return [classe, antecedente]
    .filter((origem) => typeof origem === "string")
    .map((origem) => ({ origem, textos: [] }));
}

/** Os itens e as moedas saem da Ficha completa com os mesmos identificadores, que ela continua a citar. */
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

/** Sem `resumir`, que depende da Biblioteca: veja `Personagens`. */
export const formatoDosPersonagens: Omit<Formato<Personagem>, "resumir"> = {
  tipo: "personagem",
  arquivo: "personagens.json",
  versao: 18,
  campo: "personagens",
  ehValido: ({ tipo, nome, anotacoes, tipoDeFicha, fichaSimples, fichaCompleta, inventario, ajusteDePrecos, xp }) =>
    ehTipoDePersonagem(tipo) &&
    typeof nome === "string" &&
    nome.trim() !== "" &&
    ehTextoFormatado(anotacoes) &&
    (tipoDeFicha === "completa" || (tipoDeFicha === "simples" && fichaSimples !== null)) &&
    (fichaSimples === null || ehFichaSimples(fichaSimples)) &&
    (fichaCompleta === null || ehFichaCompleta(fichaCompleta)) &&
    ehInventario(inventario) &&
    (tipo === "npc" || inventario.moedas !== null) &&
    problemasDe(regraDoAjuste, ajusteDePrecos).length === 0 &&
    problemasDe(ouNada(regraDoXp), xp).length === 0,
  // Na versão 1, as anotações eram uma string sem formatação; na 2, não havia Lixeira; até a
  // 3, não havia Fichas; na 4, nem a lista dos itens citados da Biblioteca; até a 5, a
  // Ficha completa não tinha conteúdo; na 6, ela não tinha subclasse, antecedente nem outras escolhas;
  // até a 7, nem Valores fixados; até a 8, nem inventário; até a 9, nem magias; até a 10, nem o
  // que foi gasto dos espaços de magia e dos recursos; até a 11, nem de quem recebeu o equipamento;
  // até a 12, a exaustão era só uma condição, sem nível, nas duas Fichas;
  // até a 13, os PV de todos os níveis depois do 1º eram a média; até a 14, não havia Características
  // opcionais; até a 15, nem XP; até a 16, o Inventário era da Ficha completa; até a 17, nada
  // ficava À venda, e todo dinheiro era controlado.
  migrar: (original, versao) => {
    const personagem: Readonly<Record<string, unknown>> = {
      ...original,
      // Com limite: depois, o nível já está em `exaustao`, sem a condição, e seria zerado.
      ...(versao <= 12 && {
        fichaSimples: comExaustao(original.fichaSimples),
        fichaCompleta: comExaustao(original.fichaCompleta),
      }),
    };
    const migrado: Readonly<Record<string, unknown>> = {
      ...personagem,
      ...(versao === 1 && { anotacoes: migrarTexto(personagem.anotacoes) }),
      ...(versao <= 3 && { tipoDeFicha: "completa", fichaSimples: null }),
      ...(versao <= 5 && { fichaCompleta: null }),
      ...(versao <= 15 && { xp: null }),
      // Com limites: o que uma versão já traz não pode ser esvaziado.
      ...(versao >= 6 &&
        versao <= 14 &&
        ehObjeto(personagem.fichaCompleta) && {
          fichaCompleta: {
            ...personagem.fichaCompleta,
            ...(versao === 6 && { subclasses: {}, antecedente: null, decisoes: [] }),
            ...(versao <= 7 && { fixados: {} }),
            ...(versao <= 8 && { inventario: [], moedas: semMoedas }),
            ...(versao <= 9 && { magias: [] }),
            ...(versao <= 10 && { estado: comGastos(personagem.fichaCompleta.estado) }),
            ...(versao <= 11 && { equipamentosRecebidos: jaRecebidos(personagem.fichaCompleta) }),
            ...(versao <= 13 && { pvDigitados: [] }),
            caracteristicasOpcionais: [],
          },
        }),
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
        ...(fichaCompleta ? linksDaFicha(fichaCompleta) : []),
        ...linksDoInventario(inventario),
      ],
    },
  ],
  naoEncontrado: falha("item-nao-encontrado", "Este Personagem não existe mais."),
};
