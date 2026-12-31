/** De "2d6 + 3", arredondada para baixo. */
export function mediaDe(formula: string): number {
  const [, dados, lados, sinal, soma] = /^(\d+)d(\d+)(?: ?([-+–−]) ?(\d+))?$/i.exec(formula) ?? [];
  const extra = Number(soma ?? 0) * (sinal === "+" ? 1 : -1);
  return Math.floor((Number(dados) * (Number(lados) + 1)) / 2 + extra);
}
