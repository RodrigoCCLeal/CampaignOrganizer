/** Como o módulo escreve números e observações nos textos que a tela mostra. */

/** "7,5" e "18.000". */
export const numero = new Intl.NumberFormat("pt-BR");

/** "+2" e "−1". */
export function comSinal(valor: number): string {
  return valor < 0 ? `−${numero.format(-valor)}` : `+${numero.format(valor)}`;
}

export function comObservacao(texto: string, observacao: string | undefined): string {
  return observacao === undefined ? texto : `${texto} (${observacao})`;
}

export function semRepetir<T extends string>(textos: readonly T[]): T[] {
  return [...new Set(textos)];
}

export function maiuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function chavesDe<T extends object>(objeto: T): (keyof T)[] {
  return Object.keys(objeto) as (keyof T)[];
}
