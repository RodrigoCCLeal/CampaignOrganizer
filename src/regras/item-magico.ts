import { objetoComEfeitos, secaoDosEfeitos } from "./caracteristicas";
import {
  raridades,
  tiposDeItemMagico,
  type Raridade,
  type TipoDeItemMagico,
} from "./dnd5e";
import type { Efeito, Nomear } from "./efeitos";
import { escreverPeso } from "./equipamento";
import { comObservacao } from "./escrita";
import { chave, medida, objeto, texto, umaChaveDe } from "./esquema";
import type { ConteudoDoItem } from "./tipos-da-biblioteca";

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
