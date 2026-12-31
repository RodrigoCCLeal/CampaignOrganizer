/** O que muda, na conversão, de um Sistema para outro. O formato dos itens vem das regras do app. */
export interface SistemaDosLivros {
  /** O mesmo do app. Vai no Pacote, e não muda. */
  readonly id: string;
  readonly nome: string;
  /** O arquivo dos termos dele, na pasta de trabalho. */
  readonly glossario: string;
  /** O id do livro de onde vêm os termos. */
  readonly livroDeReferencia: string;
  /** Se todo metro dos textos vem de uma medida em pés, a 0,3 metro cada. */
  readonly medidasEmPes: boolean;
}

/** O id do livro de onde vêm os termos traduzidos do D&D 5e. */
export const LIVRO_DO_GLOSSARIO = "livro-do-jogador";

/** Um que o app ainda não tem só pode ter os livros preparados. */
export const sistemasDosLivros: readonly SistemaDosLivros[] = [
  {
    id: "dnd5e-2014",
    nome: "D&D 5e (2014)",
    glossario: "glossario.json",
    livroDeReferencia: LIVRO_DO_GLOSSARIO,
    medidasEmPes: true,
  },
  {
    id: "tormenta-20",
    nome: "Tormenta 20",
    glossario: "glossario-tormenta-20.json",
    livroDeReferencia: "tormenta-20",
    medidasEmPes: false,
  },
  {
    id: "call-of-cthulhu-7e",
    nome: "Call of Cthulhu 7e",
    glossario: "glossario-call-of-cthulhu-7e.json",
    livroDeReferencia: "cthulhu-guardiao",
    medidasEmPes: false,
  },
  {
    id: "cyberpunk-red",
    nome: "Cyberpunk Red",
    glossario: "glossario-cyberpunk-red.json",
    livroDeReferencia: "cyberpunk-red",
    medidasEmPes: false,
  },
  {
    id: "pathfinder-2e",
    nome: "Pathfinder 2e",
    glossario: "glossario-pathfinder-2e.json",
    livroDeReferencia: "pathfinder-basico",
    medidasEmPes: true,
  },
];
