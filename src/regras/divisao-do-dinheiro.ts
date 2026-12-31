import type { Falha } from "./resultado";
import type { Dinheiro, Moedas } from "./valor-em-moedas";

/** O que a divisão do dinheiro do grupo faria, ou por que seria recusada. */
export type PreviaDaDivisao =
  | {
      readonly ok: true;
      /** O que cada PC recebe, como "2 po e 1 pp". */
      readonly cada: string;
      /** O que fica com o grupo; `null` se nada. */
      readonly sobra: string | null;
    }
  | Falha;

/** Cada moeda em partes iguais, sem trocar uma por outra. O que não dá para dividir é a sobra. */
export function dividirMoedas(
  moedas: Moedas,
  entre: number,
  dinheiro: Dinheiro,
): { readonly cada: Moedas; readonly sobra: Moedas } {
  const sobra = dinheiro.cadaMoeda((moeda) => moedas[moeda]! % entre);
  return { cada: dinheiro.cadaMoeda((moeda) => (moedas[moeda]! - sobra[moeda]!) / entre), sobra };
}
