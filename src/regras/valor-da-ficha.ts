/** Um número calculado, de onde ele vem e o Valor fixado no lugar dele. Serve à Ficha de qualquer Sistema. */
import { comSinal, semRepetir } from "./escrita";
import type { Fixados } from "./valor-fixado";

/** Uma parte de um valor e de onde ela vem. A soma das parcelas é sempre o valor. */
export interface Parcela {
  readonly origem: string;
  readonly valor: number;
  /** Pronta para a tela, como "+2". */
  readonly escrito: string;
}

/** O que as contas dizem de um valor. */
export interface Calculo {
  /** `null` se ainda falta algo para calculá-lo. */
  readonly valor: number | null;
  /** Pronto para a tela; "—" sem o valor. */
  readonly escrito: string;
  /** Só as que já se conhecem, se `valor` for `null`. */
  readonly parcelas: readonly Parcela[];
  /** O que falta para calculá-lo, como "o nível"; vazio se há um valor. */
  readonly faltam: readonly string[];
  /** O que pode mudá-lo e ainda não entrou na conta. Com alguma, o valor é parcial. */
  readonly ressalvas: readonly string[];
}

export interface ValorDaFicha extends Calculo {
  /** Não se repete na Ficha, como "pv", "modificador:for" ou "pericia:atletismo". */
  readonly chave: string;
  readonly rotulo: string;
  /** O que ele seria sem o Valor fixado que está no lugar dele; `null` se é o próprio calculado. */
  readonly calculado: Calculo | null;
  /** O que o muda só em certas situações, e por isso não está nele. */
  readonly situacionais: readonly string[];
}

/** Uma parcela que pode ainda não ser conhecida. */
export interface Termo {
  readonly origem: string;
  readonly valor: number | null;
  readonly faltam?: readonly string[];
  readonly ressalvas?: readonly string[];
  /** O rótulo do Valor fixado de onde ele sai, se sai de um. */
  readonly fixado?: string | undefined;
}

export type Somar = (
  chave: string,
  rotulo: string,
  escrever: (valor: number) => string,
  termos: readonly Termo[],
  ressalvas?: readonly string[],
  situacionais?: readonly string[],
) => ValorDaFicha;

/** O fixado, se houver, já entra aqui no lugar do calculado: é ele que os outros valores usam. */
export function somarCom(fixados: Fixados): Somar {
  return (chave, rotulo, escrever, termos, ressalvas = [], situacionais = []) => {
    const calculado = calcular(escrever, termos, ressalvas);
    const fixado = fixados[chave];
    if (fixado === undefined) return { chave, rotulo, ...calculado, calculado: null, situacionais };
    const parcela = { origem: "Alterado à mão", valor: fixado, escrito: escrever(fixado) };
    return {
      chave,
      rotulo,
      valor: fixado,
      escrito: parcela.escrito,
      parcelas: [parcela],
      faltam: [],
      ressalvas: [],
      calculado,
      situacionais,
    };
  };
}

/** Um valor já pronto como parcela de outro. */
export function termoDe({ rotulo, valor, faltam, ressalvas, calculado }: ValorDaFicha): Termo {
  const fixado = calculado ? rotulo : undefined;
  return citarFixado({ origem: rotulo, valor, faltam, ressalvas, fixado }, rotulo, rotulo);
}

/** O termo com outra origem, que diz se ele sai de um Valor fixado. `proprio` é o rótulo que ela já traz. */
export function citarFixado(termo: Termo, origem: string, proprio?: string): Termo {
  const { fixado } = termo;
  if (fixado === undefined) return { ...termo, origem };
  const qual = fixado === proprio ? "" : `com “${fixado}” `;
  return { ...termo, origem: `${origem}, ${qual}alterado à mão` };
}

function calcular(
  escrever: (valor: number) => string,
  termos: readonly Termo[],
  ressalvas: readonly string[],
): Calculo {
  const conhecidos = termos.flatMap(({ origem, valor }) => (valor === null ? [] : [{ origem, valor }]));
  const valor =
    conhecidos.length < termos.length
      ? null
      : conhecidos.reduce((soma, parcela) => soma + parcela.valor, 0);
  return {
    valor,
    escrito: valor === null ? "—" : escrever(valor),
    parcelas: conhecidos.map((parcela, indice) => ({
      ...parcela,
      // Só a primeira de um valor sem sinal, como o 10 da CA, vai sem ele.
      escrito: (indice === 0 ? escrever : comSinal)(parcela.valor),
    })),
    faltam: semRepetir(termos.flatMap((termo) => (termo.valor === null ? (termo.faltam ?? []) : []))),
    ressalvas: semRepetir([...ressalvas, ...termos.flatMap((termo) => termo.ressalvas ?? [])]),
  };
}
