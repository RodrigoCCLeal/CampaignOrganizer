import type { Sistema } from "./definicao-de-sistema";
import { interpretar, serializar, type Lido } from "./formato";
import type { Opcao } from "./formulario";
import { acharDefinicao } from "./sistemas";

export const ARQUIVO_DA_CAMPANHA = "campanha.json";
const VERSAO_DO_FORMATO = 1;

/** Como os PCs evoluem: somando XP ou quando o Mestre declara um marco. */
export type Evolucao = "xp" | "marco";

export interface Campanha {
  readonly id: string;
  readonly nome: string;
  readonly sistema: Sistema;
  readonly evolucao: Evolucao;
  readonly pasta: string;
}

const rotulosDasEvolucoes: Readonly<Record<Evolucao, string>> = {
  xp: "Por XP",
  marco: "Por marco",
};

/** Vazia, se o Sistema não existe. */
export function evolucoesDoSistema(id: string): readonly Opcao<Evolucao>[] {
  const oferecidas = acharDefinicao(id)?.evolucoes ?? [];
  return oferecidas.map((valor) => ({ valor, rotulo: rotulosDasEvolucoes[valor] }));
}

export function ofereceEvolucao({ id }: Sistema, evolucao: unknown): evolucao is Evolucao {
  return acharDefinicao(id)?.evolucoes.some((oferecida) => oferecida === evolucao) ?? false;
}

/** A pasta não é gravada, para que a Campanha possa mudar de lugar. */
export function serializarCampanha({ id, nome, sistema, evolucao }: Campanha): string {
  return serializar(VERSAO_DO_FORMATO, { id, nome, sistema: sistema.id, evolucao });
}

export function interpretarCampanha(texto: string, pasta: string): Lido<Campanha> {
  const lido = interpretar(texto, VERSAO_DO_FORMATO);
  if (lido.situacao !== "valido") return lido;

  const { id, nome, evolucao } = lido.conteudo;
  const sistema = acharDefinicao(lido.conteudo.sistema)?.sistema;
  if (typeof id !== "string" || !id || typeof nome !== "string" || !nome.trim()) {
    return { situacao: "danificado" };
  }
  if (!sistema || !ofereceEvolucao(sistema, evolucao)) return { situacao: "danificado" };
  return { situacao: "valido", conteudo: { id, nome, sistema, evolucao, pasta } };
}
