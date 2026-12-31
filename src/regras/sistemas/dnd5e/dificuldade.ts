/**
 * A dificuldade de um Encontro pelas regras de 2014. Os números são os das Basic Rules
 * oficiais: a tradução do Guia do Mestre em `livros/` traz dois diferentes, na dificuldade
 * média do 11º nível e na mortal do 15º.
 */

export const niveisDeDificuldade = {
  facil: "Fácil",
  media: "Média",
  dificil: "Difícil",
  mortal: "Mortal",
} as const;

/** A regra não dá nome ao que não chega a ser fácil. */
export type Dificuldade = keyof typeof niveisDeDificuldade | "abaixo-de-facil";

/** O XP que cada PC soma a cada limite do grupo, do 1º ao 20º nível. */
const limitesPorNivel: readonly (readonly [number, number, number, number])[] = [
  [25, 50, 75, 100],
  [50, 100, 150, 200],
  [75, 150, 225, 400],
  [125, 250, 375, 500],
  [250, 500, 750, 1100],
  [300, 600, 900, 1400],
  [350, 750, 1100, 1700],
  [450, 900, 1400, 2100],
  [550, 1100, 1600, 2400],
  [600, 1200, 1900, 2800],
  [800, 1600, 2400, 3600],
  [1000, 2000, 3000, 4500],
  [1100, 2200, 3400, 5100],
  [1250, 2500, 3800, 5700],
  [1400, 2800, 4300, 6400],
  [1600, 3200, 4800, 7200],
  [2000, 3900, 5900, 8800],
  [2100, 4200, 6300, 9500],
  [2400, 4900, 7300, 10900],
  [2800, 5700, 8500, 12700],
];

/** Um a mais em cada ponta, para os grupos muito pequenos ou muito grandes. */
const multiplicadores = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5] as const;

/** A menor quantidade que leva a cada multiplicador, a partir do ×1. */
const quantidadesMinimas = [1, 2, 3, 7, 11, 15] as const;

/** Um grupo menor ou maior que estes usa o multiplicador seguinte ou o anterior. */
export const MENOR_GRUPO_COMUM = 3;
export const MAIOR_GRUPO_COMUM = 5;

/** Um Inimigo, com todos os exemplares, ou um NPC. */
export interface Adversario {
  readonly nd: number;
  /** De cada exemplar. */
  readonly xp: number;
  readonly quantidade: number;
  readonly contaNoMultiplicador: boolean;
}

export interface LimiteDeXp {
  readonly nivel: keyof typeof niveisDeDificuldade;
  readonly rotulo: string;
  readonly xp: number;
}

export interface ContaDaDificuldade {
  /** `null` se falta quem enfrentar ou quem enfrente. */
  readonly nivel: Dificuldade | null;
  readonly rotulo: string;
  /** A soma do XP dos adversários, sem o multiplicador: é o que eles valem para os PCs. */
  readonly xp: number;
  /** Quantos contam no multiplicador. */
  readonly quantidade: number;
  readonly multiplicador: number;
  /** Só serve para medir a dificuldade. */
  readonly xpAjustado: number;
  /** Do mais baixo para o mais alto. Zero, se não há PCs. */
  readonly limites: readonly LimiteDeXp[];
}

export function calcularDificuldade(
  niveisDosPcs: readonly number[],
  adversarios: readonly Adversario[],
): ContaDaDificuldade {
  const limites = (["facil", "media", "dificil", "mortal"] as const).map((nivel, indice) => ({
    nivel,
    rotulo: niveisDeDificuldade[nivel],
    xp: somar(niveisDosPcs.map((nivelDoPc) => limitesPorNivel[nivelDoPc - 1]![indice]!)),
  }));
  const xp = somar(adversarios.map((adversario) => adversario.xp * adversario.quantidade));
  const quantidade = somar(
    adversarios.map((adversario) => (adversario.contaNoMultiplicador ? adversario.quantidade : 0)),
  );
  const multiplicador = multiplicadorPara(quantidade, niveisDosPcs.length);
  const xpAjustado = xp * multiplicador;
  const atingido = limites.findLast((limite) => xpAjustado >= limite.xp);
  const semConta = niveisDosPcs.length === 0 || adversarios.length === 0;
  return {
    nivel: semConta ? null : (atingido?.nivel ?? "abaixo-de-facil"),
    rotulo: semConta ? "Sem cálculo" : (atingido?.rotulo ?? "Abaixo de fácil"),
    xp,
    quantidade,
    multiplicador,
    xpAjustado,
    limites,
  };
}

function multiplicadorPara(quantidade: number, pcs: number): number {
  // Se nenhum conta, ainda há com quem lutar: vale o de um só.
  const faixa = quantidadesMinimas.findLastIndex((minima) => Math.max(quantidade, 1) >= minima);
  return multiplicadores[faixa + 1 + ajusteDoGrupo(pcs)]!;
}

/** Quantas posições o tamanho do grupo anda na tabela de multiplicadores. */
export function ajusteDoGrupo(pcs: number): -1 | 0 | 1 {
  if (pcs < MENOR_GRUPO_COMUM) return 1;
  return pcs > MAIOR_GRUPO_COMUM ? -1 : 0;
}

/**
 * Se o ND está bem abaixo da média dos outros: a regra diz para não o contar no multiplicador,
 * a menos que ele pese na luta. Ela não dá um número; aqui, é menos da metade da média.
 */
export function eBemMaisFraco(
  adversario: Adversario,
  adversarios: readonly Adversario[],
): boolean {
  const outros = adversarios.filter((outro) => outro !== adversario && outro.contaNoMultiplicador);
  if (outros.length === 0) return false;
  const quantos = somar(outros.map(({ quantidade }) => quantidade));
  const media = somar(outros.map(({ nd, quantidade }) => nd * quantidade)) / quantos;
  return adversario.nd < media / 2;
}

function somar(valores: readonly number[]): number {
  return valores.reduce((soma, valor) => soma + valor, 0);
}
