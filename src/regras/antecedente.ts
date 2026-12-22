import {
  campoDasCaracteristicas,
  campoDosEfeitos,
  camposDasCaracteristicas,
  objetoComEfeitos,
  secaoDasCaracteristicas,
  secaoDosEfeitos,
  type ComCaracteristicas,
} from "./caracteristicas";
import type { Pericia } from "./dnd5e";
import type { Nomear } from "./efeitos";
import {
  campoDoEquipamentoInicial,
  regraDoEquipamentoInicial,
  secaoDoEquipamento,
  type EquipamentoInicial,
} from "./equipamento-inicial";
import { texto } from "./esquema";
import type { Campo } from "./formulario";
import type { ConteudoDoItem, ItensParaCitar } from "./tipos-da-biblioteca";

export interface DadosDeAntecedente extends ComCaracteristicas {
  /** Como "dois à sua escolha". */
  readonly idiomas?: string;
  readonly equipamentoInicial?: EquipamentoInicial;
}

export const regraDoAntecedente = objetoComEfeitos(camposDasCaracteristicas, {
  idiomas: texto,
  equipamentoInicial: regraDoEquipamentoInicial,
});

export const camposDoAntecedente = (citar: ItensParaCitar): readonly Campo[] => [
  {
    tipo: "texto",
    chave: "idiomas",
    rotulo: "Idiomas",
    ajuda: "Como “dois à sua escolha”.",
    opcional: true,
  },
  campoDasCaracteristicas("Características", "Característica"),
  campoDoEquipamentoInicial(citar),
  campoDosEfeitos,
];

/** As que dá sempre, sem contar as que o Mestre escolhe. */
export function periciasDoAntecedente({ efeitos = [] }: DadosDeAntecedente): Pericia[] {
  return efeitos.flatMap((efeito) => (efeito.tipo === "proficiencia" ? (efeito.pericias ?? []) : []));
}

export function descreverAntecedente(
  { efeitos, idiomas, equipamentoInicial, caracteristicas }: DadosDeAntecedente,
  nomear: Nomear,
): ConteudoDoItem {
  return {
    descricao: "Antecedente",
    dados: idiomas === undefined ? [] : [{ rotulo: "Idiomas", valor: idiomas }],
    atributos: [],
    secoes: [
      ...secaoDosEfeitos(efeitos, nomear, "Proficiências"),
      ...secaoDoEquipamento(equipamentoInicial),
      ...secaoDasCaracteristicas("Características", caracteristicas, nomear),
    ],
  };
}
