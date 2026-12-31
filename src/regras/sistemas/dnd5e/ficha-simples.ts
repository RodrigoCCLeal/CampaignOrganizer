import {
  descreverEstado,
  escreverEstado,
  estadoInicial,
  regraDoEstado,
  type EstadoAtual,
  type EstadoDescrito,
} from "./estado-atual";
import { descreverInventario, type InventarioDescrito } from "../../descricao-do-inventario";
import type { BibliotecaDaFicha } from "./ficha-completa";
import type { Inventario } from "../../inventario";
import { inventario as doSistema, itensDoInventario } from "./inventario";
import { objeto, problemasDe, texto, textoFormatadoSemLinks } from "../../esquema";
import { preencher, type Campo, type Rascunho } from "../../formulario";
import {
  camposDoInimigo,
  descreverInimigo,
  escreverCa,
  regraDoInimigo,
  secoesDasAcoes,
  type DadosDeInimigo,
} from "./inimigo";
import type { ConteudoDoResumo } from "../../links";
import { montarDoRascunho } from "../../preenchimento";
import type { Falha } from "../../resultado";
import type { TextoFormatado } from "../../texto-formatado";
import type { ConteudoDoItem } from "../../tipos-da-biblioteca";

/**
 * A Ficha de um NPC no formato de um Inimigo. A que nasce de um é uma cópia: não
 * guarda de qual, porque nada mais os liga.
 */
export interface FichaSimples {
  readonly dados: DadosDeInimigo;
  readonly texto: TextoFormatado;
  /** O que exige a licença do Inimigo copiado. */
  readonly atribuicao?: string;
  readonly estado: EstadoAtual;
}

/**
 * O começo de uma Ficha do zero, já válida: os números do Plebeu do SRD 5.1, sem o
 * ataque dele, e por isso sem XP.
 */
export const fichaDoZero: FichaSimples = {
  dados: {
    tamanho: "medio",
    tipoDeCriatura: "humanoide",
    tendencia: "qualquer tendência",
    ca: { valor: 10 },
    pv: { media: 4, formula: "1d8" },
    deslocamento: [{ modo: "caminhada", metros: 9 }],
    atributos: { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 },
    nd: 0,
    xp: 0,
  },
  texto: [],
  estado: estadoInicial,
};

/** O que a tela mostra de uma Ficha simples. */
export interface FichaSimplesDescrita extends ConteudoDoItem {
  readonly tipo: "simples";
  readonly texto: TextoFormatado;
  /** O que a licença do conteúdo exige mostrar; `null` se nada. */
  readonly atribuicao: string | null;
  readonly estado: EstadoDescrito;
  /** Nada do que está nele muda os números dela, nem o que está equipado. */
  readonly inventario: InventarioDescrito;
}

const editaveis = { dados: regraDoInimigo, texto: textoFormatadoSemLinks };
const regraDaFichaSimples = objeto(
  { ...editaveis, estado: regraDoEstado },
  { atribuicao: texto },
);

export function ehFichaSimples(valor: unknown): valor is FichaSimples {
  return problemasDe(regraDaFichaSimples, valor).length === 0;
}

export function descreverFichaSimples(
  { dados, texto, atribuicao, estado }: FichaSimples,
  inventario: Inventario,
  biblioteca: BibliotecaDaFicha,
): FichaSimplesDescrita {
  return {
    tipo: "simples",
    ...descreverInimigo(dados),
    texto,
    atribuicao: atribuicao === undefined ? null : `${atribuicao} ${AVISO_DE_COPIA}`,
    estado: descreverEstado(estado, dados.pv.media),
    inventario: descreverInventario(inventario, doSistema, itensDoInventario(biblioteca)),
  };
}

/** O que consultar no meio da mesa. */
export function resumirFichaSimples({
  dados,
  estado,
}: FichaSimples): Required<Pick<ConteudoDoResumo, "dados" | "secoes">> {
  return {
    dados: [
      { rotulo: "CA", valor: escreverCa(dados.ca) },
      ...escreverEstado(estado, dados.pv.media),
    ],
    secoes: secoesDasAcoes(dados),
  };
}

/** O estado não está aqui: muda em jogo, sem formulário. */
export const camposDaFichaSimples: readonly Campo[] = [
  { tipo: "grupo", chave: "dados", rotulo: "", campos: camposDoInimigo() },
  { tipo: "texto-formatado", chave: "texto", rotulo: "Texto" },
];

export function desmontarFichaSimples({ dados, texto }: FichaSimples): Rascunho {
  return preencher(camposDaFichaSimples, { dados, texto });
}

/** A Ficha com o que o Mestre preencheu, sem mudar o estado. */
export function editarFichaSimples(
  ficha: FichaSimples,
  rascunho: Rascunho,
): { readonly ok: true; readonly ficha: FichaSimples } | Falha {
  const montada = montarDoRascunho<Pick<FichaSimples, "dados" | "texto">>(
    camposDaFichaSimples,
    rascunho,
    objeto(editaveis),
  );
  return montada.ok ? { ok: true, ficha: { ...ficha, ...montada.dados } } : montada;
}

/** A licença do SRD pede que se diga que houve mudança. */
const AVISO_DE_COPIA = "Esta Ficha é uma cópia e pode ter sido alterada.";
