import type { ModuloDeRegras, Resultado } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";

export type Objeto = Record<string, unknown>;

export const paragrafo = (texto: string) => ({ tipo: "paragrafo", trechos: [{ texto }] });

/** Um item de Pacote como vai no arquivo. */
export function item(tipo: string, chave: string, nome: string, dados: Objeto): Objeto {
  return {
    chave,
    tipo,
    nome,
    nomeOriginal: nome,
    referencia: { pagina: 1 },
    texto: [paragrafo("Um texto.")],
    dados,
  };
}

/** Um Pacote inteiro, como vai no arquivo. O nome dele é o do livro. */
export function pacote(id: string, livro: string, publicadoEm: string, itens: Objeto[], outros: Objeto = {}) {
  return {
    versaoDoFormato: 1,
    id,
    nome: livro,
    versao: 1,
    sistema: "dnd5e-2014",
    livro,
    publicadoEm,
    itens,
    ...outros,
  };
}

/** Abre o app só com um Pacote, com estes itens. */
export async function abrirItens(
  ...itens: Objeto[]
): Promise<{ regras: ModuloDeRegras; inicio: Resultado }> {
  const pacote = {
    versaoDoFormato: 1,
    id: "teste",
    nome: "Teste",
    versao: 1,
    sistema: "dnd5e-2014",
    livro: "Livro de Teste",
    publicadoEm: "2014-08-19",
    itens,
  };
  const regras = montarApp(new ArmazenamentoEmMemoria(), undefined, [JSON.stringify(pacote)]);
  return { regras, inicio: await regras.acoes.iniciar() };
}
