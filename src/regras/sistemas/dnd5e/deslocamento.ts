import { deslocamentos, type ModoDeDeslocamento } from "../../dnd5e";
import { comObservacao, maiuscula, numero } from "../../escrita";
import { lista, metros, objeto, texto, umaChaveDe } from "../../esquema";
import { campoDaObservacao, opcoesDe, type Campo } from "../../formulario";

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

export const campoDoDeslocamento: Campo = {
  tipo: "lista",
  chave: "deslocamento",
  rotulo: "Deslocamento",
  item: "Deslocamento",
  inicial: [{ modo: "caminhada", metros: null, observacao: "" }],
  campos: [
    { tipo: "opcao", chave: "modo", rotulo: "Modo", inicial: "caminhada", opcoes: opcoesDe(deslocamentos, maiuscula) },
    { tipo: "numero", chave: "metros", rotulo: "Metros", decimal: true },
    campoDaObservacao("Como “planar”."),
  ],
};

export function escreverMetros(metros: number): string {
  return `${numero.format(metros)} m`;
}

export function escreverDeslocamento(deslocamento: Deslocamento): string {
  return deslocamento
    .map(({ modo, metros, observacao }) => {
      const distancia = escreverMetros(metros);
      const escrito = modo === "caminhada" ? distancia : `${deslocamentos[modo]} ${distancia}`;
      return comObservacao(escrito, observacao);
    })
    .join(", ");
}
