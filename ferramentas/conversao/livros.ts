/** Um livro de `livros/Regras` ou de `livros/Campanhas`. */
export interface Livro {
  /** Nomeia a pasta de trabalho e o Pacote. Não muda. */
  readonly id: string;
  /** Como aparece na Referência. */
  readonly titulo: string;
  /** O caminho do PDF dentro de `livros/`. */
  readonly pdf: string;
  /** A data de publicação do original, em inglês. Decide qual versão de um item vale. */
  readonly publicadoEm: string;
  /** O idioma do PDF. De um em inglês, o texto dos itens é tradução. */
  readonly idioma: "pt" | "en";
  /** Se o PDF em português é uma tradução automática, que é revisada e não copiada. */
  readonly traducaoAutomatica?: true;
  /** Página do PDF menos a página impressa. */
  readonly deslocamento: number;
}

/** Um livro que está em mais de um PDF. Cada um é convertido à parte, e todos viram um Pacote só. */
export interface Reuniao extends Pick<Livro, "titulo" | "publicadoEm"> {
  /** Nomeia o Pacote. Não muda. */
  readonly id: string;
  /** Os ids em `livros`, na ordem em que entram. */
  readonly partes: readonly string[];
}

/** O id do livro de onde vêm os termos traduzidos. */
export const LIVRO_DO_GLOSSARIO = "livro-do-jogador";

const REGRAS = "Regras/";
/** Trechos do livro em quatro PDFs, traduzidos por máquina e sem número de página. */
const FIZBAN = {
  publicadoEm: "2021-10-26",
  idioma: "pt",
  traducaoAutomatica: true,
  deslocamento: 0,
} as const;

/**
 * O título de um livro em inglês é o do original, porque é por ele que o Mestre o acha. O
 * `deslocamento` foi conferido com o comando `paginas`.
 */
export const livros: readonly Livro[] = [
  {
    id: LIVRO_DO_GLOSSARIO,
    titulo: "Livro do Jogador",
    pdf: `${REGRAS}D&D+5E+-+Livro+do+Jogador+(Fundo+Colorido)+-+Biblioteca+Élfica.pdf`,
    publicadoEm: "2014-08-19",
    idioma: "pt",
    deslocamento: 1,
  },
  {
    id: "manual-dos-monstros",
    titulo: "Manual dos Monstros",
    pdf: `${REGRAS}D&D+5E+-+Manual+dos+Monstros+-+Biblioteca+Élfica.pdf`,
    publicadoEm: "2014-09-30",
    idioma: "pt",
    deslocamento: 0,
  },
  {
    id: "guia-do-mestre",
    titulo: "Guia do Mestre",
    pdf: `${REGRAS}D&D+5E+-+Guia+do+Mestre+-+Biblioteca+Élfica.pdf`,
    publicadoEm: "2014-12-09",
    idioma: "pt",
    deslocamento: 1,
  },
  {
    // Só imagem: o texto vem do comando `reconhecer`.
    id: "costa-da-espada",
    titulo: "Guia de Aventureiros da Costa da Espada",
    pdf: `${REGRAS}Dnd 5e - Costa Da Espada Guia De Aventureiros (Fundo Branco Biblioteca Elfica).pdf`,
    publicadoEm: "2015-11-03",
    idioma: "pt",
    deslocamento: 1,
  },
  {
    id: "maldicao-de-strahd",
    titulo: "Curse of Strahd",
    pdf: "Campanhas/Curse of Strahd.pdf",
    publicadoEm: "2016-03-15",
    idioma: "en",
    deslocamento: 1,
  },
  {
    id: "guia-do-volo",
    titulo: "Guia do Volo para Monstros",
    pdf: `${REGRAS}D_and_D_5E_Guia_do_Volo_para_Monstros_v..pdf`,
    publicadoEm: "2016-11-15",
    idioma: "pt",
    deslocamento: 2,
  },
  {
    id: "guia-de-xanathar",
    titulo: "Guia de Xanathar para Todas as Coisas",
    pdf: `${REGRAS}D_and_D_5E_Guia_de_Xanathar_Para_Todas_A.pdf`,
    publicadoEm: "2017-11-21",
    idioma: "pt",
    deslocamento: -1,
  },
  {
    id: "tomo-de-mordenkainen",
    titulo: "Mordenkainen’s Tome of Foes",
    pdf: `${REGRAS}Mordenkainen's Tome of Foes Deluxe.pdf`,
    publicadoEm: "2018-05-29",
    idioma: "en",
    deslocamento: 1,
  },
  {
    id: "caldeirao-de-tasha",
    titulo: "Caldeirão de Tasha para Tudo",
    pdf: `${REGRAS}dampd-5e---caldeirao-de-tasha-para-tudo.pdf`,
    publicadoEm: "2020-11-17",
    idioma: "pt",
    deslocamento: 0,
  },
  {
    id: "guia-de-van-richten",
    titulo: "Van Richten’s Guide to Ravenloft",
    pdf: `${REGRAS}Van Richtens Guide to Ravenloft Both Covers.pdf`,
    publicadoEm: "2021-05-18",
    idioma: "en",
    deslocamento: 1,
  },
  {
    id: "fizban-racas",
    titulo: "Fizban’s Treasury of Dragons: raças",
    pdf: `${REGRAS}raça.pdf`,
    ...FIZBAN,
  },
  {
    id: "fizban-classes",
    titulo: "Fizban’s Treasury of Dragons: classes",
    pdf: `${REGRAS}Classes traduzidas.pdf`,
    ...FIZBAN,
  },
  {
    id: "fizban-talentos",
    titulo: "Fizban’s Treasury of Dragons: talentos",
    pdf: `${REGRAS}Talentos Draconatos.pdf`,
    ...FIZBAN,
  },
  {
    id: "fizban-magias",
    titulo: "Fizban’s Treasury of Dragons: magias e itens mágicos",
    pdf: `${REGRAS}Spells e Itens magicos.pdf`,
    ...FIZBAN,
  },
  {
    id: "monstros-do-multiverso",
    titulo: "Monsters of the Multiverse",
    pdf: `${REGRAS}Monsters of the Multiverse.pdf`,
    publicadoEm: "2022-05-16",
    idioma: "en",
    deslocamento: 1,
  },
  {
    // Só de apoio ao item do Guia do Mestre: um Pacote dele venceria o do livro oficial.
    id: "baralho-das-surpresas",
    titulo: "Deck of Many Things",
    pdf: `${REGRAS}Deck of Many Things.pdf`,
    publicadoEm: "2019-01-24",
    idioma: "en",
    deslocamento: 0,
  },
];

export const reunioes: readonly Reuniao[] = [
  {
    id: "fizban",
    titulo: "Fizban’s Treasury of Dragons",
    publicadoEm: FIZBAN.publicadoEm,
    partes: ["fizban-racas", "fizban-classes", "fizban-talentos", "fizban-magias"],
  },
];
