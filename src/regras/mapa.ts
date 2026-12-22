import type { Formato, Item } from "./colecao";
import { falha } from "./resultado";

export interface Mapa extends Item {
  readonly nome: string;
  /** O arquivo original. Um Mapa sempre tem imagem. */
  readonly imagem: string;
  /** Dimensões da imagem, em pixels, já na orientação em que ela é vista. */
  readonly largura: number;
  readonly altura: number;
}

export const formatoDosMapas: Formato<Mapa> = {
  tipo: "mapa",
  arquivo: "mapas.json",
  versao: 1,
  campo: "mapas",
  ehValido: ({ nome, imagem, largura, altura }) =>
    typeof nome === "string" &&
    nome.trim() !== "" &&
    typeof imagem === "string" &&
    ehMedida(largura) &&
    ehMedida(altura),
  descricao: "os Mapas",
  nomeDe: ({ nome }) => nome,
  linksDe: () => [],
  naoEncontrado: falha("item-nao-encontrado", "Este Mapa não existe mais."),
};

function ehMedida(valor: unknown): boolean {
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0;
}
