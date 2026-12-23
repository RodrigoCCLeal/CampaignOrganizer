import {
  campoDasCaracteristicas,
  camposDasCaracteristicas,
  objetoComEfeitos,
  secaoDasCaracteristicas,
  secaoDosEfeitos,
  type ComCaracteristicas,
} from "./caracteristicas";
import {
  campoDoDeslocamento,
  escreverDeslocamento,
  regraDoDeslocamento,
  type Deslocamento,
} from "./deslocamento";
import { tamanhos, type TamanhoDeCriatura } from "./dnd5e";
import type { Nomear } from "./efeitos";
import { chave, umaChaveDe } from "./esquema";
import { opcoesDe, type Campo } from "./formulario";
import type { ConteudoDoItem, ItensParaCitar } from "./tipos-da-biblioteca";

export interface DadosDeRaca extends ComCaracteristicas {
  readonly tamanho: TamanhoDeCriatura;
  readonly deslocamento: Deslocamento;
}

/** Soma-se à raça: traz só o que muda. */
export interface DadosDeSubRaca extends ComCaracteristicas {
  /** A chave da raça. */
  readonly raca: string;
}

export const regraDaRaca = objetoComEfeitos({
  tamanho: umaChaveDe(tamanhos),
  deslocamento: regraDoDeslocamento,
  ...camposDasCaracteristicas,
});

export const regraDaSubRaca = objetoComEfeitos({ raca: chave, ...camposDasCaracteristicas });

const tracosRaciais = (efeitos: Campo) => campoDasCaracteristicas("Traços raciais", "Traço", efeitos);

export const camposDaRaca = (_: ItensParaCitar, efeitos: Campo): readonly Campo[] => [
  {
    tipo: "opcao",
    chave: "tamanho",
    rotulo: "Tamanho",
    opcoes: opcoesDe(tamanhos, ([nome]) => nome),
  },
  campoDoDeslocamento,
  tracosRaciais(efeitos),
  efeitos,
];

export const camposDaSubRaca = (citar: ItensParaCitar, efeitos: Campo): readonly Campo[] => [
  { tipo: "opcao", chave: "raca", rotulo: "Raça", opcoes: citar("raca") },
  tracosRaciais(efeitos),
  efeitos,
];

export function descreverRaca(raca: DadosDeRaca, nomear: Nomear): ConteudoDoItem {
  return {
    descricao: "Raça",
    dados: [
      { rotulo: "Tamanho", valor: tamanhos[raca.tamanho][0] },
      { rotulo: "Deslocamento", valor: escreverDeslocamento(raca.deslocamento) },
    ],
    atributos: [],
    secoes: tracos(raca, nomear),
  };
}

export function descreverSubRaca(subRaca: DadosDeSubRaca, nomear: Nomear): ConteudoDoItem {
  return {
    descricao: "Sub-raça",
    dados: [{ rotulo: "Raça", valor: nomear("raca", subRaca.raca) }],
    atributos: [],
    secoes: tracos(subRaca, nomear),
  };
}

function tracos({ efeitos, caracteristicas }: ComCaracteristicas, nomear: Nomear) {
  return [
    ...secaoDosEfeitos(efeitos, nomear),
    ...secaoDasCaracteristicas("Traços raciais", caracteristicas, nomear),
  ];
}
