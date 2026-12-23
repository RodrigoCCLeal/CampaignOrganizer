import { item, type Objeto } from "./apoio-da-biblioteca";

/** As tabelas do SRD 5.1, uma linha por nível, dos espaços de 1º nível em diante. */
const doClerigo = [
  [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
];
const doPaladino = [
  [], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2], [4, 3, 3], [4, 3, 3],
  [4, 3, 3, 1], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2], [4, 3, 3, 3, 2],
];
const doBruxo = [
  [1], [2], [0, 2], [0, 2], [0, 0, 2], [0, 0, 2], [0, 0, 0, 2], [0, 0, 0, 2],
  [0, 0, 0, 0, 2], [0, 0, 0, 0, 2],
  ...Array.from({ length: 6 }, () => [0, 0, 0, 0, 3]),
  ...Array.from({ length: 4 }, () => [0, 0, 0, 0, 4]),
];

const classe = (chave: string, nome: string, dadoDeVida: number, conjuracao: Objeto) =>
  item("classe", chave, nome, { dadoDeVida, caracteristicas: [], conjuracao });

/** Conjurador completo, que prepara da lista inteira. */
export const clerigo = classe("cleric", "Clérigo", 8, {
  atributo: "sab",
  lista: "cleric",
  espacos: doClerigo,
  recupera: "longo",
  truques: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
  preparadas: "nivel",
});

/** Meio conjurador, que só começa no 2º nível. */
export const paladino = classe("paladin", "Paladino", 10, {
  atributo: "car",
  lista: "paladin",
  espacos: doPaladino,
  recupera: "longo",
  preparadas: "metade-do-nivel",
});

/** Magia de pacto: poucos espaços, todos do mesmo nível, e magias conhecidas. */
export const bruxo = classe("warlock", "Bruxo", 8, {
  atributo: "car",
  lista: "warlock",
  espacos: doBruxo,
  recupera: "curto",
  truques: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
  conhecidas: {
    nome: "Magias conhecidas",
    quantidades: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
  },
});

/** Inventada: uma subclasse do Guerreiro que conjura a partir do 3º nível, com a lista do Mago. */
export const runico = item("subclasse", "runic-knight", "Cavaleiro Rúnico", {
  classe: "fighter",
  caracteristicas: [],
  conjuracao: {
    atributo: "int",
    lista: "wizard",
    espacos: Array.from({ length: 20 }, (_, indice) => (indice < 2 ? [] : indice < 6 ? [2] : [3, 1])),
    recupera: "longo",
    truques: Array.from({ length: 20 }, (_, indice) => (indice < 2 ? 0 : 2)),
    conhecidas: {
      nome: "Magias conhecidas",
      quantidades: Array.from({ length: 20 }, (_, indice) => (indice < 2 ? 0 : 3)),
    },
  },
});

export function magia(chave: string, nome: string, nivel: number, classes: string[], outros: Objeto = {}): Objeto {
  return item("magia", chave, nome, {
    nivel,
    escola: "evocacao",
    ritual: false,
    tempoDeConjuracao: "1 ação",
    alcance: "Toque",
    componentes: { verbal: true, somatico: false },
    concentracao: false,
    duracao: "Instantânea",
    classes,
    ...outros,
  });
}
