/**
 * O número que o Mestre põe no lugar de um calculado. O mecanismo serve à Ficha de qualquer Sistema;
 * quais valores existem, e o que cada um aceita, é o Sistema que diz, em `ValoresFixaveis`.
 */
import { anotar, problemasDe, type Regra } from "./esquema";
import { ehObjeto } from "./formato";

/** O que o Mestre digitou no lugar do calculado, pela `chave` de cada `ValorDaFicha`. */
export type Fixados = Readonly<Record<string, number>>;

/** Os valores que uma Ficha de um Sistema pode ter, com o que cada um aceita. */
export interface ValoresFixaveis {
  /** Os que são um só na Ficha. */
  readonly unicos: Readonly<Record<string, Regra>>;
  /** Os que são um por atributo, perícia etc., com o nome da família antes de ":" na chave. */
  readonly familias: Readonly<
    Record<string, { readonly regra: Regra; readonly tem: (nome: string) => boolean }>
  >;
}

/** O `id` do ataque que não vem de nenhuma linha do inventário. */
export const DESARMADO = "desarmado";

const NAO_E_DA_FICHA = "não é um valor da Ficha";

/** Se serve à linha de um inventário. */
export function ehIdDeLinha(id: string): boolean {
  return /^[A-Za-z0-9-]+$/.test(id) && id !== DESARMADO;
}

/** `null` se nenhuma Ficha tem um valor com esta chave. */
function regraDoValor({ unicos, familias }: ValoresFixaveis, chave: string): Regra | null {
  if (Object.hasOwn(unicos, chave)) return unicos[chave]!;
  const separador = chave.indexOf(":");
  const familia = chave.slice(0, separador);
  if (separador < 0 || !Object.hasOwn(familias, familia)) return null;
  const { regra, tem } = familias[familia]!;
  return tem(chave.slice(separador + 1)) ? regra : null;
}

/** Se alguma Ficha pode ter um valor com esta chave. */
export function ehChaveDeValor(valores: ValoresFixaveis, chave: string): boolean {
  return regraDoValor(valores, chave) !== null;
}

/** O que há de errado em fixar o valor em `fixado`, como "deve ser um número inteiro"; `null` se nada. */
export function problemaDoFixado(valores: ValoresFixaveis, chave: string, fixado: number): string | null {
  const regra = regraDoValor(valores, chave);
  return regra ? (problemasDe(regra, fixado)[0]?.texto ?? null) : NAO_E_DA_FICHA;
}

export function regraDosFixados(valores: ValoresFixaveis): Regra {
  return (valor, lugar, problemas) => {
    if (!ehObjeto(valor)) return anotar(problemas, lugar, "deve ser um objeto");
    for (const [chave, fixado] of Object.entries(valor)) {
      const regra = regraDoValor(valores, chave);
      if (regra) regra(fixado, [...lugar, chave], problemas);
      else anotar(problemas, [...lugar, chave], NAO_E_DA_FICHA);
    }
  };
}

/** `familias` são as dos valores que são um por linha do Inventário. */
export function semFixadosDaLinha(fixados: Fixados, linha: string, familias: readonly string[]): Fixados {
  const dela = fixadosDaLinha(fixados, linha, familias);
  return Object.fromEntries(Object.entries(fixados).filter(([chave]) => !Object.hasOwn(dela, chave)));
}

export function fixadosDaLinha(fixados: Fixados, linha: string, familias: readonly string[]): Fixados {
  const dela = new Set(familias.map((familia) => `${familia}:${linha}`));
  return Object.fromEntries(Object.entries(fixados).filter(([chave]) => dela.has(chave)));
}
