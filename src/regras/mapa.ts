import type { Formato, Item } from "./colecao";
import { ehMarcador, type Marcador } from "./marcador";
import { falha } from "./resultado";
import { linksDoTexto } from "./texto-formatado";

export interface Mapa extends Item {
  readonly nome: string;
  /** O arquivo original. Um Mapa sempre tem imagem. */
  readonly imagem: string;
  /** Dimensões da imagem, em pixels, já na orientação em que ela é vista. */
  readonly largura: number;
  readonly altura: number;
  /** Na ordem em que foram criados. */
  readonly marcadores: readonly Marcador[];
}

export const formatoDosMapas: Formato<Mapa> = {
  tipo: "mapa",
  arquivo: "mapas.json",
  versao: 2,
  campo: "mapas",
  ehValido: ({ nome, imagem, largura, altura, marcadores }) =>
    typeof nome === "string" &&
    nome.trim() !== "" &&
    typeof imagem === "string" &&
    ehMedida(largura) &&
    ehMedida(altura) &&
    Array.isArray(marcadores) &&
    marcadores.every(ehMarcador) &&
    new Set(marcadores.map(({ id }) => id)).size === marcadores.length,
  // Na versão 1, não havia Marcadores.
  migrar: (mapa) => ({ ...mapa, marcadores: [] }),
  descricao: "os Mapas",
  nomeDe: ({ nome }) => nome,
  linksDe: ({ marcadores }) =>
    marcadores.map(({ id, titulo, anotacoes }) => ({
      marcador: { id, titulo },
      links: linksDoTexto(anotacoes),
    })),
  naoEncontrado: falha("item-nao-encontrado", "Este Mapa não existe mais."),
};

function ehMedida(valor: unknown): boolean {
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0;
}
