/** A lista dos Sistemas. Só aqui o que é comum importa a definição de cada um. */
import type { DefinicaoDeSistema, Sistema } from "./definicao-de-sistema";
import { dnd5e } from "./sistemas/dnd5e/definicao";
import type { TipoDoDnd5e } from "./sistemas/dnd5e/itens";

/** Os nomes dos tipos de item de todos os Sistemas. Quais são os de um, a definição dele diz. */
export type TipoDaBiblioteca = TipoDoDnd5e;

export const definicoes: readonly DefinicaoDeSistema[] = [dnd5e];

export const sistemas: readonly Sistema[] = definicoes.map(({ sistema }) => sistema);

/** A de um Sistema que o aplicativo conhece, como o de qualquer Campanha que abriu. */
export function definicaoDe({ id }: Sistema): DefinicaoDeSistema {
  return acharDefinicao(id)!;
}

export function acharDefinicao(id: unknown): DefinicaoDeSistema | undefined {
  return definicoes.find(({ sistema }) => sistema.id === id);
}
