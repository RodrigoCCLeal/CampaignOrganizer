import { condicoes, tiposDeDano, type Condicao, type TipoDeDano } from "./dnd5e";
import type { EfeitoDaFicha } from "./sistemas/dnd5e/efeitos-da-ficha";
import { chavesDe, comObservacao, maiuscula, semRepetir } from "./escrita";
import { opcoesDe, type Opcao } from "./formulario";
import type { DadosDeInimigo } from "./inimigo";

export const opcoesDeDano = opcoesDe(tiposDeDano, maiuscula) as readonly Opcao<TipoDeDano>[];

/** Uma resistência, vulnerabilidade ou imunidade a dano, venha de um Inimigo, de uma Ficha ou de uma condição. */
export interface Defesa {
  readonly tipo: "resistencia" | "vulnerabilidade" | "imunidade";
  /** `null` se é a todo dano, também ao que não tem tipo. */
  readonly danos: readonly TipoDeDano[] | null;
  /** Quando não vale sempre, como "de ataques não mágicos". */
  readonly condicao?: string | undefined;
  /** De onde vem, se não é da própria criatura. */
  readonly origem?: string;
}

/** Parte de um dano: um ataque pode causar cortante e fogo de uma vez. */
export interface ParcelaDeDano {
  readonly valor: number;
  /** `null` se o Mestre não disse: nenhuma defesa a um tipo vale contra ela. */
  readonly tipo: TipoDeDano | null;
}

export interface ContaDoDano {
  readonly valor: number;
  /** Cada passo que mudou o valor, como "Resistência a fogo: 13 → 6.". */
  readonly motivos: readonly string[];
  /** O que o Mestre precisa decidir, porque o aplicativo não tem como saber. */
  readonly avisos: readonly string[];
}

const nomes = {
  resistencia: "Resistência",
  vulnerabilidade: "Vulnerabilidade",
  imunidade: "Imunidade",
} as const;

export function defesasDoInimigo({
  resistencias = [],
  vulnerabilidades = [],
  imunidades = [],
}: DadosDeInimigo): readonly Defesa[] {
  const doTipo = (tipo: Defesa["tipo"], lista: typeof resistencias) =>
    lista.map(({ tipos, condicao }) => ({ tipo, danos: tipos, condicao }));
  return [
    ...doTipo("resistencia", resistencias),
    ...doTipo("vulnerabilidade", vulnerabilidades),
    ...doTipo("imunidade", imunidades),
  ];
}

export function defesasDosEfeitos(efeitos: readonly EfeitoDaFicha[]): readonly Defesa[] {
  return efeitos.flatMap(({ efeito, origem }) => {
    if (efeito.tipo !== "resistencia" && efeito.tipo !== "vulnerabilidade" && efeito.tipo !== "imunidade") {
      return [];
    }
    const { tipo, danos = [], condicao } = efeito;
    return danos.length > 0 ? [{ tipo, danos, condicao, origem }] : [];
  });
}

export function defesasDasCondicoes(marcadas: readonly Condicao[]): readonly Defesa[] {
  return marcadas.includes("petrificado")
    ? [{ tipo: "resistencia", danos: null, origem: condicoes.petrificado }]
    : [];
}

/**
 * Na ordem das regras de 2014, para cada tipo de dano: a metade, a resistência, uma vez só mesmo que
 * venha de mais de um lugar, e a vulnerabilidade, sempre arredondando para baixo. A imunidade zera. Uma
 * defesa com condição não entra na conta: vai em `avisos`, com o total que ela daria.
 */
export function calcularDano(
  parcelas: readonly ParcelaDeDano[],
  metade: boolean,
  defesas: readonly Defesa[],
): ContaDoDano {
  const porTipo = new Map<TipoDeDano | null, number>();
  for (const { tipo, valor } of parcelas) porTipo.set(tipo, (porTipo.get(tipo) ?? 0) + valor);
  const sempre = defesas.filter(({ condicao }) => condicao === undefined);
  const { valor, motivos } = somar(porTipo, metade, sempre);
  const avisos = defesas.flatMap((defesa) => {
    if (defesa.condicao === undefined) return [];
    const valendo = somar(porTipo, metade, [...sempre, defesa]).valor;
    if (valendo === valor) return [];
    const contra = chavesDe(tiposDeDano).filter((tipo) => porTipo.get(tipo) && defesa.danos?.includes(tipo));
    const qual = `${nomes[defesa.tipo]} a ${contra.map((tipo) => tiposDeDano[tipo]).join(" e ")}`;
    const quando = comObservacao(`${qual} só ${defesa.condicao}`, defesa.origem);
    return [`${quando}: não aplicada. Se valer, o total é ${valendo}.`];
  });
  if (porTipo.get(null) && defesas.some(({ danos }) => danos !== null)) {
    avisos.push("Há dano sem tipo: as defesas deste alvo a certos tipos não foram consideradas nele.");
  }
  return { valor, motivos, avisos: semRepetir(avisos) };
}

function somar(
  porTipo: ReadonlyMap<TipoDeDano | null, number>,
  metade: boolean,
  defesas: readonly Defesa[],
): Omit<ContaDoDano, "avisos"> {
  const motivos: string[] = [];
  let total = 0;
  for (const [tipo, dano] of porTipo) {
    let valor = dano;
    const passar = (motivo: string, novo: number) => {
      if (novo === valor) return;
      motivos.push(`${motivo}: ${valor} → ${novo}.`);
      valor = novo;
    };
    const defender = (qual: Defesa["tipo"], conta: (valor: number) => number) => {
      const defesa = defesas.find(
        ({ tipo: deles, danos }) => deles === qual && (danos === null || (tipo !== null && danos.includes(tipo))),
      );
      if (!defesa) return;
      const contra = defesa.danos === null || tipo === null ? "todo dano" : tiposDeDano[tipo];
      passar(comObservacao(`${nomes[qual]} a ${contra}`, defesa.origem), conta(valor));
    };
    const deQual = tipo === null ? "do que não tem tipo" : `de ${tiposDeDano[tipo]}`;
    if (metade) passar(porTipo.size === 1 ? "Metade" : `Metade ${deQual}`, aMetade(valor));
    defender("imunidade", () => 0);
    defender("resistencia", aMetade);
    defender("vulnerabilidade", (inteiro) => inteiro * 2);
    total += valor;
  }
  return { valor: total, motivos };
}

export function aMetade(valor: number): number {
  return Math.floor(valor / 2);
}
