import { atributos, deslocamentos, MAXIMO_DE_UM_ATRIBUTO, pericias } from "./dnd5e";
import { anotar, chave as regraDaChave, inteiro, metros, problemasDe, type Regra } from "./esquema";
import { ehObjeto } from "./formato";

/** O que o Mestre digitou no lugar do calculado, pela `chave` de cada `ValorDaFicha`. */
export type Fixados = Readonly<Record<string, number>>;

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
};

/** Os que são um por atributo, perícia etc., com o nome da família antes de ":" na chave. */
const familias: Readonly<Record<string, { readonly regra: Regra; readonly tem: (nome: string) => boolean }>> = {
  atributo: { regra: inteiro(1, MAXIMO_DE_UM_ATRIBUTO), tem: entre(atributos) },
  modificador: { regra: comOuSemSinal, tem: entre(atributos) },
  salvaguarda: { regra: comOuSemSinal, tem: entre(atributos) },
  pericia: { regra: comOuSemSinal, tem: entre(pericias) },
  deslocamento: { regra: metros, tem: entre(deslocamentos) },
  recurso: { regra: aPartirDeZero, tem: (nome) => problemasDe(regraDaChave, nome).length === 0 },
};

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
