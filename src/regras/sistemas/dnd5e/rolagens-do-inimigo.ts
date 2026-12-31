import {
  atributos,
  modificador,
  pericias,
  proficienciaPorDesafio,
  tiposDeDano,
  type Atributo,
  type Pericia,
  type TipoDeDano,
} from "../../dnd5e";
import { chavesDe, comObservacao, comSinal } from "../../escrita";
import type { Caracteristica, DadosDeInimigo } from "./inimigo";
import {
  escreverFormula,
  interpretarFormula,
  rolagemInexistente,
  type Formula,
  type GrupoDeRolagens,
  type RolagemAchada,
  type RolagemDisponivel,
} from "../../rolagens";
import { testeCom, type DanoParaRolar } from "./rolagens";

/** A `chave` da rolagem de iniciativa, a mesma na Ficha completa. */
export const INICIATIVA = "iniciativa";
/** Também a mesma na Ficha completa. */
export const SALVAGUARDA_DE_CONSTITUICAO = "salvaguarda:con";
/** Também: a de quem está com 0 PV, que não é de um atributo. */
export const SALVAGUARDA_CONTRA_A_MORTE = "salvaguarda:morte";

/** Onde um Inimigo tem características. Faz parte da chave das rolagens delas. */
export type LugarDaCaracteristica = "tracos" | "acoes" | "acoesBonus" | "reacoes" | "acoesLendarias";

interface RolagemDoInimigo extends RolagemDisponivel {
  readonly rotulo: string;
  readonly formula: Formula;
  /** Só em um dano. */
  readonly tipoDeDano?: TipoDeDano;
}

export function bonusDaSalvaguarda(inimigo: DadosDeInimigo, atributo: Atributo): number {
  const base = modificador(inimigo.atributos[atributo]);
  const treinada = inimigo.salvaguardas?.find((outra) => outra.atributo === atributo);
  return treinada ? (treinada.bonus ?? base + proficienciaPorDesafio(inimigo.nd)) : base;
}

export function bonusDaPericia(inimigo: DadosDeInimigo, pericia: Pericia): number {
  const base = modificador(inimigo.atributos[pericias[pericia].atributo]);
  const treinada = inimigo.pericias?.find((outra) => outra.pericia === pericia);
  if (!treinada) return base;
  if (treinada.bonus !== undefined) return treinada.bonus;
  const vezes = treinada.grau === "especialista" ? 2 : 1;
  return base + vezes * proficienciaPorDesafio(inimigo.nd);
}

/** As que não são de uma característica. Todas, com ou sem proficiência. */
export function rolagensGerais(inimigo: DadosDeInimigo): GrupoDeRolagens[] {
  return [
    { titulo: "Salvaguardas", itens: salvaguardasDe(inimigo).map(oferecer) },
    { titulo: "Perícias", itens: periciasDe(inimigo).map(oferecer) },
  ];
}

/** O ataque e os danos de uma característica, se ela tiver algum. */
export function rolagensDaCaracteristica(
  caracteristica: Caracteristica,
  lugar: LugarDaCaracteristica,
  indice: number,
): { readonly rolagens?: readonly RolagemDisponivel[] } {
  const rolagens = ataqueEDanos(caracteristica, lugar, indice).map(oferecer);
  return rolagens.length > 0 ? { rolagens } : {};
}

/** Serve ao Inimigo e à Ficha simples, que tem os mesmos dados. `de` é o nome de quem rola. */
export function rolagemDoInimigo(inimigo: DadosDeInimigo, de: string, chave: string): RolagemAchada {
  const achada = [
    teste(INICIATIVA, "Iniciativa", "Iniciativa", modificador(inimigo.atributos.des)),
    teste(SALVAGUARDA_CONTRA_A_MORTE, "Contra a morte", "Teste contra a morte", 0),
    ...salvaguardasDe(inimigo),
    ...periciasDe(inimigo),
    ...dasCaracteristicas(inimigo).flatMap(({ rolagens }) => rolagens),
  ].find((rolagem) => rolagem.chave === chave);
  if (!achada) return rolagemInexistente;
  const { rotulo, formula, tipoDeDano } = achada;
  return { ok: true, pronta: { de, rotulo, formula, ehDano: tipoDeDano !== undefined } };
}

/** Todos os que têm dados para rolar, com a característica de onde vêm. */
export function danosDoInimigo(inimigo: DadosDeInimigo): readonly DanoParaRolar[] {
  return dasCaracteristicas(inimigo).flatMap(({ nome, rolagens }) =>
    rolagens.flatMap(({ chave, escrito, tipoDeDano: tipo }) => (tipo ? [{ chave, nome, escrito, tipo }] : [])),
  );
}

function dasCaracteristicas(
  inimigo: DadosDeInimigo,
): { readonly nome: string; readonly rolagens: readonly RolagemDoInimigo[] }[] {
  const lugares: Readonly<Record<LugarDaCaracteristica, readonly Caracteristica[] | undefined>> = {
    tracos: inimigo.tracos,
    acoes: inimigo.acoes,
    acoesBonus: inimigo.acoesBonus,
    reacoes: inimigo.reacoes,
    acoesLendarias: inimigo.acoesLendarias?.opcoes,
  };
  return chavesDe(lugares).flatMap((lugar) =>
    (lugares[lugar] ?? []).map((caracteristica, indice) => ({
      nome: caracteristica.nome,
      rolagens: ataqueEDanos(caracteristica, lugar, indice),
    })),
  );
}

function salvaguardasDe(inimigo: DadosDeInimigo): RolagemDoInimigo[] {
  return chavesDe(atributos).map((atributo) => {
    const nome = atributos[atributo];
    const bonus = bonusDaSalvaguarda(inimigo, atributo);
    return teste(`salvaguarda:${atributo}`, nome, `Salvaguarda de ${nome}`, bonus);
  });
}

function periciasDe(inimigo: DadosDeInimigo): RolagemDoInimigo[] {
  return chavesDe(pericias).map((pericia) => {
    const { nome } = pericias[pericia];
    return teste(`pericia:${pericia}`, nome, nome, bonusDaPericia(inimigo, pericia));
  });
}

function ataqueEDanos(
  { nome, ataque, danos = [] }: Caracteristica,
  lugar: LugarDaCaracteristica,
  indice: number,
): RolagemDoInimigo[] {
  return [
    ...(ataque === undefined ? [] : [teste(`ataque:${lugar}:${indice}`, "Ataque", `${nome}, ataque`, ataque)]),
    ...danos.flatMap(({ formula: escrita, tipo }, qual) => {
      const formula = interpretarFormula(escrita);
      // Um dano fixo, como "1", não tem o que rolar.
      if (!formula) return [];
      return [
        {
          chave: `dano:${lugar}:${indice}:${qual}`,
          nome: "Dano",
          escrito: `${escreverFormula(formula)} ${tiposDeDano[tipo]}`,
          rotulo: comObservacao(`${nome}, dano`, tiposDeDano[tipo]),
          formula,
          tipoDeDano: tipo,
        },
      ];
    }),
  ];
}

function teste(chave: string, nome: string, rotulo: string, bonus: number): RolagemDoInimigo {
  return { chave, nome, escrito: comSinal(bonus), rotulo, formula: testeCom(bonus) };
}

function oferecer({ chave, nome, escrito }: RolagemDoInimigo): RolagemDisponivel {
  return { chave, nome, escrito };
}
