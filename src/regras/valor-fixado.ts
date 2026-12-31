import { atributos, deslocamentos, MAXIMO_DE_UM_ATRIBUTO, pericias } from "./dnd5e";
import { anotar, chave as regraDaChave, inteiro, metros, problemasDe, type Regra } from "./esquema";
import { chavesDe } from "./escrita";
import { ehObjeto } from "./formato";

/** O que o Mestre digitou no lugar do calculado, pela `chave` de cada `ValorDaFicha`. */
export type Fixados = Readonly<Record<string, number>>;

/** O `id` do ataque que não vem de nenhuma linha do inventário. */
export const DESARMADO = "desarmado";

const NAO_E_DA_FICHA = "não é um valor da Ficha";

const aPartirDeZero = inteiro(0);
const comOuSemSinal: Regra = (valor, lugar, problemas) => {
  if (!Number.isSafeInteger(valor)) anotar(problemas, lugar, "deve ser um número inteiro");
};

/** Os que são um só na Ficha. */
const unicos: Readonly<Record<string, Regra>> = {
  proficiencia: aPartirDeZero,
  pv: aPartirDeZero,
  ca: aPartirDeZero,
  iniciativa: comOuSemSinal,
  truques: aPartirDeZero,
  "magias-conhecidas": aPartirDeZero,
  "magias-no-grimorio": aPartirDeZero,
  "magias-preparadas": aPartirDeZero,
};

/** Os que são um por atributo, perícia etc., com o nome da família antes de ":" na chave. */
const familias: Readonly<Record<string, { readonly regra: Regra; readonly tem: (nome: string) => boolean }>> = {
  atributo: { regra: inteiro(1, MAXIMO_DE_UM_ATRIBUTO), tem: entre(atributos) },
  modificador: { regra: comOuSemSinal, tem: entre(atributos) },
  salvaguarda: { regra: comOuSemSinal, tem: entre(atributos) },
  pericia: { regra: comOuSemSinal, tem: entre(pericias) },
  deslocamento: { regra: metros, tem: entre(deslocamentos) },
  ataque: { regra: comOuSemSinal, tem: ehDeUmAtaque },
  dano: { regra: comOuSemSinal, tem: ehDeUmAtaque },
  "dano-duas-maos": { regra: comOuSemSinal, tem: ehIdDeLinha },
  "cd-de-magia": { regra: aPartirDeZero, tem: entre(atributos) },
  "ataque-de-magia": { regra: comOuSemSinal, tem: entre(atributos) },
  espacos: { regra: aPartirDeZero, tem: (nome) => /^[1-9]$/.test(nome) },
  recurso: { regra: aPartirDeZero, tem: (nome) => problemasDe(regraDaChave, nome).length === 0 },
};

/** Se serve à linha de um inventário. */
export function ehIdDeLinha(id: string): boolean {
  return /^[A-Za-z0-9-]+$/.test(id) && id !== DESARMADO;
}

function ehDeUmAtaque(id: string): boolean {
  return id === DESARMADO || ehIdDeLinha(id);
}

function entre(termos: object): (nome: string) => boolean {
  return (nome) => Object.hasOwn(termos, nome);
}

/** `null` se nenhuma Ficha tem um valor com esta chave. */
function regraDoValor(chave: string): Regra | null {
  if (Object.hasOwn(unicos, chave)) return unicos[chave]!;
  const separador = chave.indexOf(":");
  const familia = chave.slice(0, separador);
  if (separador < 0 || !Object.hasOwn(familias, familia)) return null;
  const { regra, tem } = familias[familia]!;
  return tem(chave.slice(separador + 1)) ? regra : null;
}

/** Se alguma Ficha pode ter um valor com esta chave. */
export function ehChaveDeValor(chave: string): boolean {
  return regraDoValor(chave) !== null;
}

/** O que há de errado em fixar o valor em `fixado`, como "deve ser um número inteiro"; `null` se nada. */
export function problemaDoFixado(chave: string, fixado: number): string | null {
  const regra = regraDoValor(chave);
  return regra ? (problemasDe(regra, fixado)[0]?.texto ?? null) : NAO_E_DA_FICHA;
}

export const regraDosFixados: Regra = (valor, lugar, problemas) => {
  if (!ehObjeto(valor)) return anotar(problemas, lugar, "deve ser um objeto");
  for (const [chave, fixado] of Object.entries(valor)) {
    const regra = regraDoValor(chave);
    if (regra) regra(fixado, [...lugar, chave], problemas);
    else anotar(problemas, [...lugar, chave], NAO_E_DA_FICHA);
  }
};

/** O que pode ser fixado em uma linha do inventário, pela família da chave. */
export const rotulosDaLinha = {
  ataque: (nome: string) => `Ataque com ${nome}`,
  dano: (nome: string) => `Dano com ${nome}`,
  "dano-duas-maos": (nome: string) => `Dano com ${nome}, com duas mãos`,
} as const;

export function semFixadosDaLinha(fixados: Fixados, linha: string): Fixados {
  const dela = fixadosDaLinha(fixados, linha);
  return Object.fromEntries(Object.entries(fixados).filter(([chave]) => !Object.hasOwn(dela, chave)));
}

export function fixadosDaLinha(fixados: Fixados, linha: string): Fixados {
  const dela = new Set<string>(chavesDe(rotulosDaLinha).map((familia) => `${familia}:${linha}`));
  return Object.fromEntries(Object.entries(fixados).filter(([chave]) => dela.has(chave)));
}
