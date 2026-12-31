import type { Moedas } from "./inventario";
import type { Falha } from "./resultado";
import { cadaMoeda } from "./valor-em-moedas";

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
): { readonly cada: Moedas; readonly sobra: Moedas } {
  const sobra = cadaMoeda((moeda) => moedas[moeda] % entre);
  return { cada: cadaMoeda((moeda) => (moedas[moeda] - sobra[moeda]) / entre), sobra };
}
