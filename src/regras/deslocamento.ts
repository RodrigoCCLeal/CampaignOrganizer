import { deslocamentos, type ModoDeDeslocamento } from "./dnd5e";
import { comObservacao, numero } from "./escrita";
import { lista, metros, objeto, texto, umaChaveDe } from "./esquema";

/** De uma criatura ou de uma raça, em metros. O primeiro é o principal. */
export type Deslocamento = readonly {
  readonly modo: ModoDeDeslocamento;
  readonly metros: number;
  /** O que vai entre parênteses, como "planar". */
  readonly observacao?: string;
}[];

export const regraDoDeslocamento = lista(
  objeto({ modo: umaChaveDe(deslocamentos), metros }, { observacao: texto }),
  { minimo: 1 },
);

export function escreverDeslocamento(deslocamento: Deslocamento): string {
  return deslocamento
    .map(({ modo, metros, observacao }) => {
      const distancia = `${numero.format(metros)} m`;
      const escrito = modo === "caminhada" ? distancia : `${deslocamentos[modo]} ${distancia}`;
      return comObservacao(escrito, observacao);
    })
    .join(", ");
}
