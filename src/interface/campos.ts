/**
 * O campo de número que tem algo escrito que não é um número, ou `undefined`. Para o `bind`, é igual a um
 * campo em branco, que pode querer dizer outra coisa.
 */
export function acharIlegivel(dentro: HTMLElement): HTMLInputElement | undefined {
  return [...dentro.querySelectorAll("input")].find(({ validity }) => validity.badInput);
}
