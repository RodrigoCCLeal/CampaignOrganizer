/** O XP de um PC e o nível a que ele dá direito, pelas regras de 2014. */

import { comObservacao, numero } from "./escrita";
import { inteiro } from "./esquema";
import { falha, type Falha } from "./resultado";

/** O total que cada nível exige, a partir do 1º. */
const xpPorNivel: readonly number[] = [
  0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000,
  195000, 225000, 265000, 305000, 355000,
];

/** O que a tela mostra do XP de um PC. */
export interface XpDescrito {
  /** `null` se o Mestre nunca registrou. */
  readonly xp: number | null;
  /** Como "2.700 (já dá para o 4º nível)". */
  readonly escrito: string;
  /** O nível mais alto que o XP já permite; `null` se ele não pode subir. */
  readonly podeSubirAte: number | null;
  /** O que dizer ao Mestre se ele pode subir. */
  readonly aviso: string | null;
  /** Quanto falta para o próximo nível; `null` se já não falta, no último ou sem nível na Ficha. */
  readonly progresso: string | null;
  /** O que o Mestre precisa saber do total, como de onde ele parte sem registro. */
  readonly observacao: string | null;
}

/** De onde a conta parte: sem registro, é o mínimo do nível em que o PC já está. */
export function xpDePartida(xp: number | null, nivel: number | null): number {
  return xp ?? minimoDoNivel(nivel);
}

function minimoDoNivel(nivel: number | null): number {
  return xpPorNivel[(nivel ?? 1) - 1]!;
}

/** Em partes iguais e inteiras, arredondadas para baixo, como toda divisão nas regras. */
export function dividirXp(total: number, entre: number): { readonly cada: number; readonly sobra: number } {
  const cada = Math.floor(total / entre);
  return { cada, sobra: total - cada * entre };
}

export type ResultadoDaDivisaoDeXp =
  | {
      readonly ok: true;
      readonly cada: number;
      /** O que não dá para dividir e ninguém recebe. */
      readonly sobra: number;
      /** Para `acoes.darXp`. */
      readonly valores: Readonly<Record<string, number>>;
      readonly mudancas: readonly MudancaDeXp[];
    }
  | Falha;

export interface MudancaDeXp {
  readonly id: string;
  readonly nome: string;
  /** Sem registro, o mínimo do nível dele. */
  readonly antes: number;
  readonly depois: number;
  /** Se com isso ele puder subir de nível, ou já podia. */
  readonly aviso: string | null;
}

export type MudancaPrevistaDeXp = MudancaDeXp & { readonly ok: true };

export const xpNegativo = falha(
  "dados-invalidos",
  "O XP a dar deve ser um número inteiro a partir de 0. Para retirar, use a Ficha do PC.",
);

/** Folga para quem continua a somar depois do 20º nível. */
export const MAXIMO_DE_XP = 9_999_999;

export const regraDoXp = inteiro(0, MAXIMO_DE_XP);

/**
 * O total depois de dar `valor`; negativo, retira, até zero. Com zero, quem não tem registro continua
 * sem. `nome` é o do PC, para a recusa.
 */
export function somarXp(
  nome: string,
  xp: number | null,
  nivel: number | null,
  valor: number,
): { readonly ok: true; readonly xp: number | null } | Falha {
  if (!Number.isInteger(valor)) return falha("dados-invalidos", `O XP de ${nome} deve ser um número inteiro.`);
  if (valor === 0) return { ok: true, xp };
  if (valor < 0 && xp === null) {
    return falha("dados-invalidos", `${nome} ainda não tem XP registrado para retirar.`);
  }
  const total = Math.max(xpDePartida(xp, nivel) + valor, 0);
  if (total > MAXIMO_DE_XP) {
    return falha("dados-invalidos", `O XP de ${nome} não pode passar de ${numero.format(MAXIMO_DE_XP)}.`);
  }
  return { ok: true, xp: total };
}

export function descreverXp(xp: number | null, nivel: number | null): XpDescrito {
  const total = xpDePartida(xp, nivel);
  const peloXp = xpPorNivel.findLastIndex((minimo) => total >= minimo) + 1;
  const niveis = nivel === null ? 0 : Math.max(peloXp - nivel, 0);
  return {
    xp,
    escrito: comObservacao(
      xp === null ? "não registrado" : numero.format(xp),
      niveis > 0 ? `já dá para o ${peloXp}º nível` : undefined,
    ),
    podeSubirAte: niveis > 0 ? peloXp : null,
    aviso: avisar(peloXp, niveis),
    progresso: nivel === null || niveis > 0 ? null : medir(total, nivel),
    observacao: observar(xp, nivel),
  };
}

function observar(xp: number | null, nivel: number | null): string | null {
  if (nivel === null) return "Escolha o nível na Ficha para saber quando ele sobe.";
  const minimo = minimoDoNivel(nivel);
  if (xp !== null) return xp < minimo ? `É menos que os ${numero.format(minimo)} do ${nivel}º nível.` : null;
  const partida = minimo > 0 ? ` A conta parte de ${numero.format(minimo)}, o mínimo do ${nivel}º nível.` : "";
  return `Sem XP registrado.${partida}`;
}

function medir(xp: number, nivel: number): string | null {
  const proximo = xpPorNivel[nivel];
  if (proximo === undefined) return null;
  const falta = proximo - xp;
  return `${falta === 1 ? "Falta" : "Faltam"} ${numero.format(falta)} para o ${nivel + 1}º nível.`;
}

function avisar(peloXp: number, niveis: number): string | null {
  if (niveis === 0) return null;
  const umPorVez = niveis > 1 ? ` Suba um nível por vez: são ${niveis}.` : "";
  return `O XP já dá para o ${peloXp}º nível.${umPorVez}`;
}
