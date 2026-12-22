import { campoDosEfeitos, objetoComEfeitos, secaoDosEfeitos } from "./caracteristicas";
import type { Efeito, Nomear } from "./efeitos";
import { texto } from "./esquema";
import type { Campo } from "./formulario";
import type { ConteudoDoItem } from "./tipos-da-biblioteca";

export interface DadosDeTalento {
  /** Como "Força 13 ou maior". O aplicativo mostra, mas não confere. */
  readonly preRequisito?: string;
  readonly efeitos?: readonly Efeito[];
}

export const regraDoTalento = objetoComEfeitos({}, { preRequisito: texto });

export const camposDoTalento = (): readonly Campo[] => [
  {
    tipo: "texto",
    chave: "preRequisito",
    rotulo: "Pré-requisito",
    ajuda: "Como “Força 13 ou maior”. O aplicativo mostra, mas não confere.",
    opcional: true,
  },
  campoDosEfeitos,
];

export function descreverTalento(
  { preRequisito, efeitos }: DadosDeTalento,
  nomear: Nomear,
): ConteudoDoItem {
  return {
    descricao: "Talento",
    dados: preRequisito === undefined ? [] : [{ rotulo: "Pré-requisito", valor: preRequisito }],
    atributos: [],
    secoes: secaoDosEfeitos(efeitos, nomear),
  };
}
