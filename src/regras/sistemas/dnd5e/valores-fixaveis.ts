/** Os valores da Ficha completa do D&D 5e que o Mestre pode fixar, e o que cada um aceita. */
import { atributos, deslocamentos, MAXIMO_DE_UM_ATRIBUTO, pericias } from "../../dnd5e";
import { chavesDe } from "../../escrita";
import { anotar, chave as regraDaChave, inteiro, metros, problemasDe, type Regra } from "../../esquema";
import { ehIdDeLinha, type ValoresFixaveis } from "../../valor-fixado";

/** O `id` do ataque que não vem de nenhuma linha do Inventário: nenhuma pode ter este. */
export const DESARMADO = "desarmado";

const aPartirDeZero = inteiro(0);
const comOuSemSinal: Regra = (valor, lugar, problemas) => {
  if (!Number.isSafeInteger(valor)) anotar(problemas, lugar, "deve ser um número inteiro");
};

export const valoresFixaveis: ValoresFixaveis = {
  unicos: {
    proficiencia: aPartirDeZero,
    pv: aPartirDeZero,
    ca: aPartirDeZero,
    iniciativa: comOuSemSinal,
    truques: aPartirDeZero,
    "magias-conhecidas": aPartirDeZero,
    "magias-no-grimorio": aPartirDeZero,
    "magias-preparadas": aPartirDeZero,
  },
  familias: {
    atributo: { regra: inteiro(1, MAXIMO_DE_UM_ATRIBUTO), tem: entre(atributos) },
    modificador: { regra: comOuSemSinal, tem: entre(atributos) },
    salvaguarda: { regra: comOuSemSinal, tem: entre(atributos) },
    pericia: { regra: comOuSemSinal, tem: entre(pericias) },
    deslocamento: { regra: metros, tem: entre(deslocamentos) },
    ataque: { regra: comOuSemSinal, tem: ehIdDeLinha },
    dano: { regra: comOuSemSinal, tem: ehIdDeLinha },
    "dano-duas-maos": { regra: comOuSemSinal, tem: (id) => id !== DESARMADO && ehIdDeLinha(id) },
    "cd-de-magia": { regra: aPartirDeZero, tem: entre(atributos) },
    "ataque-de-magia": { regra: comOuSemSinal, tem: entre(atributos) },
    espacos: { regra: aPartirDeZero, tem: (nome) => /^[1-9]$/.test(nome) },
    recurso: { regra: aPartirDeZero, tem: (nome) => problemasDe(regraDaChave, nome).length === 0 },
  },
};

function entre(termos: object): (nome: string) => boolean {
  return (nome) => Object.hasOwn(termos, nome);
}

/** O que pode ser fixado em uma linha do inventário, pela família da chave. */
export const rotulosDaLinha = {
  ataque: (nome: string) => `Ataque com ${nome}`,
  dano: (nome: string) => `Dano com ${nome}`,
  "dano-duas-maos": (nome: string) => `Dano com ${nome}, com duas mãos`,
} as const;

export const familiasDaLinha: readonly string[] = chavesDe(rotulosDaLinha);
