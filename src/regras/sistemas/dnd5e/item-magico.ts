import { objetoComEfeitos, secaoDosEfeitos } from "../../caracteristicas";
import {
  raridades,
  tiposDeItemMagico,
  type Raridade,
  type TipoDeItemMagico,
} from "../../dnd5e";
import type { Efeito } from "../../efeitos";
import { campoDoPeso, escreverPeso } from "../../equipamento";
import { comObservacao, maiuscula } from "../../escrita";
import { chave, medida, objeto, texto, umaChaveDe } from "../../esquema";
import { opcoesDe, type Campo } from "../../formulario";
import type { ConteudoDoItem, ItensParaCitar, Nomear } from "../../tipos-da-biblioteca";

export interface DadosDeItemMagico {
  readonly tipoDeItem: TipoDeItemMagico;
  /** O que vai entre parênteses depois do tipo, como "qualquer espada". */
  readonly detalhe?: string;
  /** `variavel` quando muda com a versão do item. */
  readonly raridade: Raridade;
  /** Ausente se não precisa. */
  readonly sintonizacao?: {
    /** Quem pode, como "por um conjurador". Ausente, qualquer um. */
    readonly requisito?: string;
  };
  /** A chave da arma, da armadura ou do escudo que ele é, de onde vêm a CA e o dano. */
  readonly equipamento?: string;
  /** Em quilogramas. */
  readonly peso?: number;
  /** Valem com ele equipado e, se precisar, sintonizado. */
  readonly efeitos?: readonly Efeito[];
}

export const regraDoItemMagico = objetoComEfeitos(
  { tipoDeItem: umaChaveDe(tiposDeItemMagico), raridade: umaChaveDe(raridades) },
  {
    detalhe: texto,
    sintonizacao: objeto({}, { requisito: texto }),
    equipamento: chave,
    peso: medida,
  },
);

export const camposDoItemMagico = (citar: ItensParaCitar, efeitos: Campo): readonly Campo[] => [
  { tipo: "opcao", chave: "tipoDeItem", rotulo: "Tipo", opcoes: opcoesDe(tiposDeItemMagico) },
  {
    tipo: "texto",
    chave: "detalhe",
    rotulo: "Detalhe do tipo",
    ajuda: "Como “qualquer espada”.",
    opcional: true,
  },
  { tipo: "opcao", chave: "raridade", rotulo: "Raridade", opcoes: opcoesDe(raridades, maiuscula) },
  {
    tipo: "opcao",
    chave: "equipamento",
    rotulo: "Equipamento que ele é",
    ajuda: "De onde vêm a CA e o dano.",
    opcional: true,
    opcoes: citar("equipamento"),
  },
  campoDoPeso,
  {
    tipo: "grupo",
    chave: "sintonizacao",
    rotulo: "Precisa de sintonização",
    opcional: true,
    campos: [
      {
        tipo: "texto",
        chave: "requisito",
        rotulo: "Quem pode",
        ajuda: "Como “por um conjurador”. Em branco, qualquer um.",
        opcional: true,
      },
    ],
  },
  efeitos,
];

export function resumirItemMagico({ tipoDeItem, raridade }: DadosDeItemMagico): string {
  return `${tiposDeItemMagico[tipoDeItem]}, ${raridades[raridade]}`;
}

export function descreverItemMagico(item: DadosDeItemMagico, nomear: Nomear): ConteudoDoItem {
  const { tipoDeItem, detalhe, raridade, sintonizacao, equipamento, peso, efeitos } = item;
  const requisito = sintonizacao?.requisito;
  return {
    descricao: `${comObservacao(tiposDeItemMagico[tipoDeItem], detalhe)}, ${raridades[raridade]}`,
    dados: [
      {
        rotulo: "Sintonização",
        valor: sintonizacao ? ["necessária", requisito].filter(Boolean).join(", ") : "não precisa",
      },
      ...(equipamento === undefined
        ? []
        : [{ rotulo: "Equipamento", valor: nomear("equipamento", equipamento) }]),
      ...(peso === undefined ? [] : [{ rotulo: "Peso", valor: escreverPeso(peso) }]),
    ],
    atributos: [],
    secoes: secaoDosEfeitos(efeitos, nomear),
  };
}
