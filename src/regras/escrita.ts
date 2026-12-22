/** Como o módulo escreve números e observações nos textos que a tela mostra. */

/** "7,5" e "18.000". */
export const numero = new Intl.NumberFormat("pt-BR");

export function comObservacao(texto: string, observacao: string | undefined): string {
  return observacao === undefined ? texto : `${texto} (${observacao})`;
}

export function chavesDe<T extends object>(objeto: T): (keyof T)[] {
  return Object.keys(objeto) as (keyof T)[];
}
