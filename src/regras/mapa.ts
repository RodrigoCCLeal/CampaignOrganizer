import type { Formato, Item } from "./colecao";
import { ehObjeto } from "./formato";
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
  versao: 5,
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
  // Na versão 1, não havia Marcadores; na 2, eles não tinham links fora do texto; na 3,
  // não havia Lixeira; na 4, nem a lista dos itens citados da Biblioteca.
  migrar: (mapa, versao) => {
    if (versao === 1) return { ...mapa, marcadores: [] };
    return versao === 2 ? { ...mapa, marcadores: semLinks(mapa.marcadores) } : mapa;
  },
  descricao: "os Mapas",
  nomeDe: ({ nome }) => nome,
  distinguir: ({ marcadores: { length } }) =>
    length === 1 ? "1 Marcador" : `${length} Marcadores`,
  linksDe: ({ marcadores }) =>
    marcadores.map(({ id, titulo, anotacoes, links }) => ({
      marcador: { id, titulo },
      links: [...links, ...linksDoTexto(anotacoes)],
    })),
  marcadoresDe: ({ marcadores }) =>
    marcadores.map(({ id, titulo, anotacoes }) => ({ marcador: { id, titulo }, texto: anotacoes })),
  // O original pode ter 16000 px: nunca vai para a tela inteiro.
  resumir: ({ marcadores }) => ({
    dados: [{ rotulo: "Marcadores", valor: String(marcadores.length) }],
    imagem: null,
    texto: [],
  }),
  naoEncontrado: falha("item-nao-encontrado", "Este Mapa não existe mais."),
};

/** O que não for de um arquivo válido fica como está, para `ehMarcador` recusar. */
function semLinks(marcadores: unknown): unknown {
  if (!Array.isArray(marcadores)) return marcadores;
  return marcadores.map((marcador) => (ehObjeto(marcador) ? { ...marcador, links: [] } : marcador));
}

function ehMedida(valor: unknown): boolean {
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0;
}
