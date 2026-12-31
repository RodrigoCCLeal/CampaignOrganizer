import { atributos, type Atributo } from "../../dnd5e";
import { chavesDe } from "../../escrita";
import type { FichaCompleta, FichaMudada } from "./ficha-completa";
import type { Opcao } from "../../formulario";
import { falha } from "../../resultado";

/** Os métodos do Livro do Jogador de 2014. */
export const metodosDeAtributos = [
  { valor: "digitados", rotulo: "Digitar os valores" },
  { valor: "conjunto-padrao", rotulo: "Conjunto padrão" },
  { valor: "compra-de-pontos", rotulo: "Compra de pontos" },
] as const satisfies readonly Opcao<string>[];
export type MetodoDeAtributos = (typeof metodosDeAtributos)[number]["valor"];
/** Os que limitam os valores. Os digitados mudam por `alterarFichaCompleta`. */
export type MetodoDeDistribuicao = Exclude<MetodoDeAtributos, "digitados">;

export interface DistribuicaoDeAtributos {
  readonly explicacao: string;
  readonly atributos: readonly {
    readonly atributo: Atributo;
    readonly nome: string;
    /** `null` também se o que está na Ficha não cabe no método. */
    readonly valor: number | null;
    readonly opcoes: readonly Opcao<number>[];
  }[];
  /** Só da compra. `restantes` é negativo se os valores já na Ficha passam do total. */
  readonly pontos: { readonly total: number; readonly gastos: number; readonly restantes: number } | null;
  readonly avisos: readonly string[];
}

type Valores = FichaCompleta["atributos"];

const conjuntoPadrao: readonly number[] = [15, 14, 13, 12, 10, 8];

const PONTOS = 27;
const MENOR_VALOR = 8;
/** O custo de cada valor, a partir do menor. */
const custos: readonly number[] = [0, 1, 2, 3, 4, 5, 7, 9];
const valoresDaCompra = custos.map((_, indice) => MENOR_VALOR + indice);
const MAIOR_VALOR = valoresDaCompra.at(-1)!;

/** 0 para o que ainda falta ou não cabe na compra. */
const custoDe = (valor: number | null) => (valor === null ? 0 : (custos[valor - MENOR_VALOR] ?? 0));

export function descreverDistribuicao(
  { atributos: naFicha }: Pick<FichaCompleta, "atributos">,
  metodo: MetodoDeDistribuicao,
): DistribuicaoDeAtributos {
  const cabem = osQueCabem(naFicha, metodo);
  const foraDoMetodo = chavesDe(atributos)
    .filter((atributo) => naFicha[atributo] !== cabem[atributo])
    .map(
      (atributo) =>
        `${atributos[atributo]} tem ${naFicha[atributo]}, que não cabe neste método. O valor continua na Ficha até você escolher outro.`,
    );
  const descrever = (opcoesDe: (atributo: Atributo) => readonly Opcao<number>[]) =>
    chavesDe(atributos).map((atributo) => ({
      atributo,
      nome: atributos[atributo],
      valor: cabem[atributo],
      opcoes: opcoesDe(atributo),
    }));
  if (metodo === "conjunto-padrao") {
    return {
      explicacao: `Cada um destes valores vai para um atributo: ${conjuntoPadrao.join(", ")}. Escolher um que já está em outro troca os dois.`,
      atributos: descrever(() => conjuntoPadrao.map((valor) => ({ valor, rotulo: String(valor) }))),
      pontos: null,
      avisos: foraDoMetodo,
    };
  }
  const gastos = pontosDe(cabem);
  const restantes = PONTOS - gastos;
  return {
    explicacao: `Todos começam em ${MENOR_VALOR}, e há ${PONTOS} pontos para aumentá-los até ${MAIOR_VALOR}. Só aparecem os valores que os pontos restantes pagam.`,
    atributos: descrever((atributo) =>
      valoresDaCompra
        .filter((valor) => daParaPagar(valor, cabem[atributo], restantes))
        .map((valor) => ({ valor, rotulo: `${valor} (${escreverPontos(custoDe(valor))})` })),
    ),
    pontos: { total: PONTOS, gastos, restantes },
    avisos: [
      ...foraDoMetodo,
      ...(restantes < 0 ? [`Os valores passam dos ${PONTOS} pontos: ${-restantes} a mais.`] : []),
    ],
  };
}

/** `null` volta a ser algo por preencher. */
export function distribuirAtributo(
  ficha: FichaCompleta,
  metodo: MetodoDeDistribuicao,
  atributo: Atributo,
  valor: number | null,
): FichaMudada {
  const novos = { ...ficha.atributos, [atributo]: valor };
  if (valor === null) return { ok: true, ficha: { ...ficha, atributos: novos } };
  const cabem = osQueCabem(ficha.atributos, metodo);
  if (metodo === "conjunto-padrao") {
    if (!conjuntoPadrao.includes(valor)) return foraDoConjunto;
    const deixado = cabem[atributo] === valor ? null : cabem[atributo];
    for (const outro of chavesDe(atributos)) {
      if (outro === atributo || novos[outro] !== valor) continue;
      // Só quem tinha o valor pelo método recebe o outro em troca.
      novos[outro] = cabem[outro] === valor ? deixado : null;
    }
    return { ok: true, ficha: { ...ficha, atributos: novos } };
  }
  if (!valoresDaCompra.includes(valor)) return foraDaCompra;
  const restantes = PONTOS - pontosDe(cabem);
  if (!daParaPagar(valor, cabem[atributo], restantes)) {
    const disponiveis = Math.max(0, restantes + custoDe(cabem[atributo]));
    return falha(
      "dados-invalidos",
      `Não há pontos para isso: ${valor} custa ${escreverPontos(custoDe(valor))}, e o disponível é ${disponiveis}.`,
    );
  }
  for (const outro of chavesDe(atributos)) novos[outro] ??= MENOR_VALOR;
  return { ok: true, ficha: { ...ficha, atributos: novos } };
}

/** Os valores da Ficha, com `null` no lugar dos que não cabem no método ou, no conjunto, se repetem. */
function osQueCabem(naFicha: Valores, metodo: MetodoDeDistribuicao): Valores {
  const cabem = { ...naFicha };
  const livres = new Set(metodo === "conjunto-padrao" ? conjuntoPadrao : valoresDaCompra);
  for (const atributo of chavesDe(atributos)) {
    const valor = naFicha[atributo];
    if (valor === null) continue;
    if (!livres.has(valor)) cabem[atributo] = null;
    else if (metodo === "conjunto-padrao") livres.delete(valor);
  }
  return cabem;
}

function pontosDe(valores: Valores): number {
  return chavesDe(atributos).reduce((soma, atributo) => soma + custoDe(valores[atributo]), 0);
}

/** Com os pontos estourados, ainda dá para diminuir. */
function daParaPagar(valor: number, atual: number | null, restantes: number): boolean {
  return custoDe(valor) <= custoDe(atual) + Math.max(0, restantes);
}

function escreverPontos(quantos: number): string {
  return quantos === 1 ? "1 ponto" : `${quantos} pontos`;
}

const foraDoConjunto = falha("dados-invalidos", `O conjunto padrão só tem ${conjuntoPadrao.join(", ")}.`);
const foraDaCompra = falha(
  "dados-invalidos",
  `Na compra de pontos, cada valor vai de ${MENOR_VALOR} a ${MAIOR_VALOR}.`,
);
