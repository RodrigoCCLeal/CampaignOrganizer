import { objetoComEfeitos, secaoDosEfeitos } from "../../caracteristicas";
import type { Efeito } from "../../efeitos";
import { texto, umDe } from "../../esquema";
import type { Campo } from "../../formulario";
import type { ConteudoDoItem, ItensParaCitar, Nomear } from "../../tipos-da-biblioteca";

export interface DadosDeTalento {
  /** Como "Força 13 ou maior". O aplicativo mostra, mas não confere. */
  readonly preRequisito?: string;
  /** Se a descrição permite escolhê-lo mais de uma vez. */
  readonly repetivel?: true;
  readonly efeitos?: readonly Efeito[];
}

export const regraDoTalento = objetoComEfeitos({}, { preRequisito: texto, repetivel: umDe([true]) });

export const camposDoTalento = (_: ItensParaCitar, efeitos: Campo): readonly Campo[] => [
  {
    tipo: "texto",
    chave: "preRequisito",
    rotulo: "Pré-requisito",
    ajuda: "Como “Força 13 ou maior”. O aplicativo mostra, mas não confere.",
    opcional: true,
  },
  {
    tipo: "logico",
    chave: "repetivel",
    rotulo: "Pode ser escolhido mais de uma vez",
    opcional: true,
  },
  efeitos,
];

export function descreverTalento(
  { preRequisito, repetivel, efeitos }: DadosDeTalento,
  nomear: Nomear,
): ConteudoDoItem {
  return {
    descricao: "Talento",
    dados: [
      ...(preRequisito === undefined ? [] : [{ rotulo: "Pré-requisito", valor: preRequisito }]),
      ...(repetivel ? [{ rotulo: "Repetição", valor: "pode ser escolhido mais de uma vez" }] : []),
    ],
    atributos: [],
    secoes: secaoDosEfeitos(efeitos, nomear),
  };
}
