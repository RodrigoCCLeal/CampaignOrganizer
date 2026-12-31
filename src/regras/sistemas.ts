/** A lista dos Sistemas. Só aqui o que é comum importa a definição de cada um. */
import type { DefinicaoDeSistema, Sistema } from "./definicao-de-sistema";
import { dnd5e } from "./sistemas/dnd5e/definicao";
import type { ParticipanteDoDnd5e } from "./sistemas/dnd5e/descricao-do-combate";
import type { EncontroDescrito } from "./sistemas/dnd5e/descricao-do-encontro";
import type { TipoDoDnd5e } from "./sistemas/dnd5e/itens";
import type { LembreteDoDnd5e } from "./sistemas/dnd5e/lembretes-do-combate";
import type { ModoDoDnd5e } from "./sistemas/dnd5e/rolagens";

/** Os nomes dos tipos de item de todos os Sistemas. Quais são os de um, a definição dele diz. */
export type TipoDaBiblioteca = TipoDoDnd5e;

/**
 * O que a tela mostra que só um Sistema conhece: o comum passa adiante, sem olhar. Com mais de um Sistema,
 * cada um destes é um dos deles.
 */
export type EncontroNoSistema = EncontroDescrito;
export type ParticipanteNoSistema = ParticipanteDoDnd5e;
export type LembreteNoSistema = LembreteDoDnd5e;

/** Os modos de rolar de todos os Sistemas, como a vantagem. Todos têm o "normal". */
export type ModoDaRolagem = ModoDoDnd5e;

export const definicoes: readonly DefinicaoDeSistema[] = [dnd5e];

export const sistemas: readonly Sistema[] = definicoes.map(({ sistema }) => sistema);

/** A de um Sistema que o aplicativo conhece, como o de qualquer Campanha que abriu. */
export function definicaoDe({ id }: Sistema): DefinicaoDeSistema {
  return acharDefinicao(id)!;
}

export function acharDefinicao(id: unknown): DefinicaoDeSistema | undefined {
  return definicoes.find(({ sistema }) => sistema.id === id);
}
