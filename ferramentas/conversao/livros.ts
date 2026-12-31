import { LIVRO_DO_GLOSSARIO } from "./sistemas";

/** Um livro de `livros/`. */
export interface Livro {
  /** Nomeia a pasta de trabalho e o Pacote. Não muda. */
  readonly id: string;
  /** Como aparece na Referência. */
  readonly titulo: string;
  /** O id de um de `sistemas.ts`. Vai no Pacote. */
  readonly sistema: string;
  /** O caminho do PDF dentro de `livros/`. */
  readonly pdf: string;
  /** A data de publicação do original, na impressão do PDF. Decide qual versão de um item vale. */
  readonly publicadoEm: string;
  /** O idioma do PDF. De um em inglês, o texto dos itens é tradução. */
  readonly idioma: "pt" | "en";
  /** Se o PDF em português é uma tradução automática, que é revisada e não copiada. */
  readonly traducaoAutomatica?: true;
  /**
   * Se as páginas têm, na margem, uma lista de capítulos e quadros estreitos ao lado das colunas. A lista
   * fica de fora, e cada quadro sai inteiro, antes ou depois das colunas.
   */
  readonly quadrosNaMargem?: true;
  /** Página do PDF menos a página impressa. */
  readonly deslocamento: number;
}

/** Um livro que está em mais de um PDF. Cada um é convertido à parte, e todos viram um Pacote só. */
export interface Reuniao extends Pick<Livro, "titulo" | "sistema" | "publicadoEm"> {
  /** Nomeia o Pacote. Não muda. */
  readonly id: string;
  /** Os ids em `livros`, na ordem em que entram. */
  readonly partes: readonly string[];
}

const DND = "dnd5e-2014";
const REGRAS = "Regras/";
/** Trechos do livro em quatro PDFs, traduzidos por máquina e sem número de página. */
const FIZBAN = {
  sistema: DND,
  publicadoEm: "2021-10-26",
  idioma: "pt",
  traducaoAutomatica: true,
  deslocamento: 0,
} as const;

const NOVOS = "Novos Livros/";
const CTHULHU = "call-of-cthulhu-7e";
const CYBERPUNK = "cyberpunk-red";
const PATHFINDER = {
  sistema: "pathfinder-2e",
  idioma: "en",
  quadrosNaMargem: true,
} as const;

/**
 * O título de um livro em inglês é o do original, porque é por ele que o Mestre o acha. O
 * `deslocamento` foi conferido com o comando `paginas`.
 */
export const livros: readonly Livro[] = [
  {
    id: LIVRO_DO_GLOSSARIO,
    titulo: "Livro do Jogador",
    sistema: DND,
    pdf: `${REGRAS}D&D+5E+-+Livro+do+Jogador+(Fundo+Colorido)+-+Biblioteca+Élfica.pdf`,
    publicadoEm: "2014-08-19",
    idioma: "pt",
    deslocamento: 1,
  },
  {
    id: "manual-dos-monstros",
    titulo: "Manual dos Monstros",
    sistema: DND,
    pdf: `${REGRAS}D&D+5E+-+Manual+dos+Monstros+-+Biblioteca+Élfica.pdf`,
    publicadoEm: "2014-09-30",
    idioma: "pt",
    deslocamento: 0,
  },
  {
    id: "guia-do-mestre",
    titulo: "Guia do Mestre",
    sistema: DND,
    pdf: `${REGRAS}D&D+5E+-+Guia+do+Mestre+-+Biblioteca+Élfica.pdf`,
    publicadoEm: "2014-12-09",
    idioma: "pt",
    deslocamento: 1,
  },
  {
    // Só imagem: o texto vem do comando `reconhecer`.
    id: "costa-da-espada",
    titulo: "Guia de Aventureiros da Costa da Espada",
    sistema: DND,
    pdf: `${REGRAS}Dnd 5e - Costa Da Espada Guia De Aventureiros (Fundo Branco Biblioteca Elfica).pdf`,
    publicadoEm: "2015-11-03",
    idioma: "pt",
    deslocamento: 1,
  },
  {
    id: "maldicao-de-strahd",
    titulo: "Curse of Strahd",
    sistema: DND,
    pdf: "Campanhas/Curse of Strahd.pdf",
    publicadoEm: "2016-03-15",
    idioma: "en",
    deslocamento: 1,
  },
  {
    id: "guia-do-volo",
    titulo: "Guia do Volo para Monstros",
    sistema: DND,
    pdf: `${REGRAS}D_and_D_5E_Guia_do_Volo_para_Monstros_v..pdf`,
    publicadoEm: "2016-11-15",
    idioma: "pt",
    deslocamento: 2,
  },
  {
    id: "guia-de-xanathar",
    titulo: "Guia de Xanathar para Todas as Coisas",
    sistema: DND,
    pdf: `${REGRAS}D_and_D_5E_Guia_de_Xanathar_Para_Todas_A.pdf`,
    publicadoEm: "2017-11-21",
    idioma: "pt",
    deslocamento: -1,
  },
  {
    id: "tomo-de-mordenkainen",
    titulo: "Mordenkainen’s Tome of Foes",
    sistema: DND,
    pdf: `${REGRAS}Mordenkainen's Tome of Foes Deluxe.pdf`,
    publicadoEm: "2018-05-29",
    idioma: "en",
    deslocamento: 1,
  },
  {
    id: "caldeirao-de-tasha",
    titulo: "Caldeirão de Tasha para Tudo",
    sistema: DND,
    pdf: `${REGRAS}dampd-5e---caldeirao-de-tasha-para-tudo.pdf`,
    publicadoEm: "2020-11-17",
    idioma: "pt",
    deslocamento: 0,
  },
  {
    id: "guia-de-van-richten",
    titulo: "Van Richten’s Guide to Ravenloft",
    sistema: DND,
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
    sistema: DND,
    pdf: `${REGRAS}Monsters of the Multiverse.pdf`,
    publicadoEm: "2022-05-16",
    idioma: "en",
    deslocamento: 1,
  },
  {
    // Só de apoio ao item do Guia do Mestre: um Pacote dele venceria o do livro oficial.
    id: "baralho-das-surpresas",
    titulo: "Deck of Many Things",
    sistema: DND,
    pdf: `${REGRAS}Deck of Many Things.pdf`,
    publicadoEm: "2019-01-24",
    idioma: "en",
    deslocamento: 0,
  },
  {
    id: "tormenta-20",
    titulo: "Tormenta20",
    sistema: "tormenta-20",
    pdf: `${NOVOS}T20 (v1.0).pdf`,
    publicadoEm: "2020-08-01",
    idioma: "pt",
    deslocamento: 0,
  },
  {
    // Mais novo que o Investigator’s Handbook: o PDF é o da 4ª impressão.
    id: "cthulhu-guardiao",
    titulo: "Call of Cthulhu: Keeper Rulebook",
    sistema: CTHULHU,
    pdf: `${NOVOS}CoC 7e - 1920 - Keeper Rulebook.pdf`,
    publicadoEm: "2015-10-01",
    idioma: "en",
    deslocamento: 0,
  },
  {
    id: "cthulhu-investigador",
    titulo: "Call of Cthulhu: Investigator’s Handbook",
    sistema: CTHULHU,
    pdf: `${NOVOS}CoC 7e - 1920 - Investigator's Handbook.pdf`,
    publicadoEm: "2015-01-01",
    idioma: "en",
    deslocamento: 0,
  },
  {
    id: "cyberpunk-red",
    titulo: "Cyberpunk Red",
    sistema: CYBERPUNK,
    pdf: `${NOVOS}Cyberpunk Red.-.Corebook - Cyberpunk Red v122.pdf`,
    publicadoEm: "2020-11-19",
    idioma: "en",
    quadrosNaMargem: true,
    deslocamento: 1,
  },
  {
    // Só de apoio ao livro básico, para conferir as correções: não tem itens próprios.
    id: "cyberpunk-red-errata",
    titulo: "Cyberpunk Red: errata",
    sistema: CYBERPUNK,
    pdf: `${NOVOS}Cyberpunk Red.-.Corebook - Errata.pdf`,
    publicadoEm: "2020-11-17",
    idioma: "en",
    deslocamento: 0,
  },
  {
    // A 2ª impressão, e não a de 2019: vale mais que os livros publicados entre as duas.
    id: "pathfinder-basico",
    titulo: "Pathfinder Core Rulebook",
    pdf: `${NOVOS}PF 2E - Core Rulebook [2nd Printing] {PZO2101}.pdf`,
    publicadoEm: "2020-11-09",
    ...PATHFINDER,
    deslocamento: 1,
  },
  {
    id: "pathfinder-bestiario",
    titulo: "Pathfinder Bestiary",
    pdf: `${NOVOS}PF 2E - Bestiary.pdf`,
    publicadoEm: "2019-08-01",
    ...PATHFINDER,
    deslocamento: 1,
  },
  {
    id: "pathfinder-mestre",
    titulo: "Pathfinder Gamemastery Guide",
    pdf: `${NOVOS}PF 2E - Gamemastery Guide {PZO2103}.pdf`,
    publicadoEm: "2020-02-26",
    ...PATHFINDER,
    deslocamento: 1,
  },
  {
    id: "pathfinder-bestiario-2",
    titulo: "Pathfinder Bestiary 2",
    pdf: `${NOVOS}PF 2E - Bestiary 2 {PZO2104}.pdf`,
    publicadoEm: "2020-05-27",
    ...PATHFINDER,
    deslocamento: 1,
  },
  {
    id: "pathfinder-jogador-avancado",
    titulo: "Pathfinder Advanced Player’s Guide",
    pdf: `${NOVOS}PF 2E - Advanced Players Guide [PZO2105].pdf`,
    publicadoEm: "2020-07-30",
    ...PATHFINDER,
    deslocamento: 1,
  },
  {
    id: "pathfinder-bestiario-3",
    titulo: "Pathfinder Bestiary 3",
    pdf: `${NOVOS}PF 2E - Bestiary 3 {PZO2107}.pdf`,
    publicadoEm: "2021-04-07",
    ...PATHFINDER,
    deslocamento: 1,
  },
];

export const reunioes: readonly Reuniao[] = [
  {
    id: "fizban",
    titulo: "Fizban’s Treasury of Dragons",
    sistema: FIZBAN.sistema,
    publicadoEm: FIZBAN.publicadoEm,
    partes: ["fizban-racas", "fizban-classes", "fizban-talentos", "fizban-magias"],
  },
];
