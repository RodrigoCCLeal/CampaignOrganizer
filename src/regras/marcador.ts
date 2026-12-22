import type { Posicao } from "./enquadramento";
import { ehObjeto } from "./formato";
import { ehTextoFormatado, type TextoFormatado } from "./texto-formatado";

export const tiposDeMarcador = ["local", "npc", "perigo", "tesouro", "missao"] as const;

/** A categoria pela qual o Mestre filtra o Mapa. */
export type TipoDeMarcador = (typeof tiposDeMarcador)[number];

export const iconesDeMarcador = [
  "ponto",
  "casa",
  "torre",
  "porta",
  "pessoa",
  "caveira",
  "alerta",
  "espadas",
  "bau",
  "bandeira",
  "estrela",
] as const;

export type IconeDeMarcador = (typeof iconesDeMarcador)[number];

export const coresDeMarcador = [
  "vermelho",
  "laranja",
  "amarelo",
  "verde",
  "azul",
  "roxo",
  "cinza",
  "branco",
] as const;

export type CorDeMarcador = (typeof coresDeMarcador)[number];

/** Um ponto em um Mapa. Fica guardado dentro dele. */
export interface Marcador {
  readonly id: string;
  readonly posicao: Posicao;
  readonly titulo: string;
  readonly icone: IconeDeMarcador;
  readonly cor: CorDeMarcador;
  readonly tipo: TipoDeMarcador;
  readonly anotacoes: TextoFormatado;
  /** Os itens ligados fora do texto, na ordem em que foram ligados. Um deles pode não existir. */
  readonly links: readonly string[];
}

export function novoMarcador(id: string, { x, y }: Posicao): Marcador {
  return {
    id,
    posicao: { x, y },
    titulo: "Novo Marcador",
    icone: "ponto",
    cor: "vermelho",
    tipo: "local",
    anotacoes: [],
    links: [],
  };
}

export function estaNaImagem({ x, y }: Posicao): boolean {
  return x >= 0 && x <= 1 && y >= 0 && y <= 1;
}

export function ehMarcador(valor: unknown): valor is Marcador {
  return (
    ehObjeto(valor) &&
    typeof valor.id === "string" &&
    valor.id !== "" &&
    ehPosicaoNaImagem(valor.posicao) &&
    typeof valor.titulo === "string" &&
    valor.titulo.trim() !== "" &&
    ehUmDe(iconesDeMarcador, valor.icone) &&
    ehUmDe(coresDeMarcador, valor.cor) &&
    ehUmDe(tiposDeMarcador, valor.tipo) &&
    ehTextoFormatado(valor.anotacoes) &&
    ehListaDeLinks(valor.links)
  );
}

function ehListaDeLinks(valor: unknown): boolean {
  return (
    Array.isArray(valor) &&
    valor.every((link) => typeof link === "string" && link !== "") &&
    new Set(valor).size === valor.length
  );
}

function ehPosicaoNaImagem(valor: unknown): boolean {
  return (
    ehObjeto(valor) &&
    typeof valor.x === "number" &&
    typeof valor.y === "number" &&
    estaNaImagem({ x: valor.x, y: valor.y })
  );
}

function ehUmDe(lista: readonly string[], valor: unknown): boolean {
  return typeof valor === "string" && lista.includes(valor);
}
