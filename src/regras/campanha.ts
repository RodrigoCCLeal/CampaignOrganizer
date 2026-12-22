import { interpretar, serializar } from "./formato";
import { acharSistema, type Sistema } from "./sistemas";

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

export type CampanhaLida =
  | { readonly situacao: "valido"; readonly campanha: Campanha }
  | { readonly situacao: "danificado" }
  | { readonly situacao: "versao-mais-nova" };

export function ehEvolucao(valor: unknown): valor is Evolucao {
  return valor === "xp" || valor === "marco";
}

/** A pasta não é gravada, para que a Campanha possa mudar de lugar. */
export function serializarCampanha({ id, nome, sistema, evolucao }: Campanha): string {
  return serializar(VERSAO_DO_FORMATO, { id, nome, sistema: sistema.id, evolucao });
}

export function interpretarCampanha(texto: string, pasta: string): CampanhaLida {
  const lido = interpretar(texto, VERSAO_DO_FORMATO);
  if (lido.situacao !== "valido") return lido;

  const { id, nome, evolucao } = lido.dados;
  const sistema = acharSistema(lido.dados.sistema);
  if (typeof id !== "string" || !id || typeof nome !== "string" || !nome.trim()) {
    return { situacao: "danificado" };
  }
  if (!sistema || !ehEvolucao(evolucao)) return { situacao: "danificado" };
  return { situacao: "valido", campanha: { id, nome, sistema, evolucao, pasta } };
}
