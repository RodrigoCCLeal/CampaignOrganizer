import {
  criarModuloDeRegras,
  problemasDoPacote,
  type Armazenamento,
  type Consultas,
  type ModuloDeRegras,
} from "../../src/regras";
import { ErroDeConversao, lerJson, type Arquivos } from "./arquivos";
import { idDe, type ItemEscrito } from "./itens";
import type { Livro } from "./livros";

export interface ProblemaDoItem {
  /** `null` se o problema é do Pacote, e não de um item. */
  readonly item: string | null;
  readonly texto: string;
}

/** O que o Pacote diz do livro. */
export type LivroDoPacote = Pick<Livro, "id" | "titulo" | "sistema" | "publicadoEm">;

/** O Pacote de um livro, como vai no arquivo. */
export function escreverPacote(
  livro: LivroDoPacote,
  versao: number,
  itens: readonly ItemEscrito[],
): string {
  const pacote = {
    versaoDoFormato: 1,
    id: livro.id,
    nome: livro.titulo,
    versao,
    sistema: livro.sistema,
    livro: livro.titulo,
    publicadoEm: livro.publicadoEm,
    itens,
  };
  return `${JSON.stringify(pacote, null, 2)}\n`;
}

/** Quem confere é o módulo de regras: nada do formato dos itens é repetido aqui. */
export function problemasDosItens(
  livro: LivroDoPacote,
  itens: readonly ItemEscrito[],
): readonly ProblemaDoItem[] {
  return problemasDoPacote(escreverPacote(livro, 1, itens)).map(({ item, texto }) => ({
    item: item === null ? null : idDe(itens[item]!),
    texto,
  }));
}

export function caminhoDoPacote({ id }: LivroDoPacote): string {
  return `${id}/pacote.json`;
}

/** Todos em uma pasta só, com nomes diferentes, para o Mestre os escolher de uma vez no app. */
export function caminhoParaImportar({ id }: LivroDoPacote): string {
  return `pacotes/${id}.json`;
}

/** 0 se ele ainda não existe. */
export function versaoDoPacote(arquivos: Arquivos, livro: LivroDoPacote): number {
  const pacote = lerJson(arquivos, caminhoDoPacote(livro)) as { readonly versao: number } | null;
  return pacote?.versao ?? 0;
}

/**
 * Importa o Pacote no módulo de regras, como o app faria, e abre cada item. Devolve o motivo da
 * recusa; `null` se tudo serve.
 */
export async function lerNaBiblioteca(
  sistema: string,
  pacote: string,
  itens: readonly ItemEscrito[],
  pacotesDoAplicativo: readonly string[],
): Promise<string | null> {
  const regras = await iniciarRegras(sistema, new Map([["pacote", pacote]]), pacotesDoAplicativo);
  const importado = await regras.acoes.importarPacote("pacote");
  if (!importado.ok) return importado.erro.mensagem;
  const ausente = itens.map(idDe).find((id) => !regras.consultas.itemDaBiblioteca(id));
  return ausente ? `${ausente} não aparece na Biblioteca.` : null;
}

/** A Biblioteca que o app teria com todos os livros de um Sistema, sem os itens que ele recusaria. */
export async function abrirBiblioteca(
  sistema: string,
  convertidos: readonly { readonly livro: Livro; readonly itens: readonly ItemEscrito[] }[],
  pacotesDoAplicativo: readonly string[],
): Promise<Consultas> {
  const pacotes = new Map(
    convertidos.map(({ livro, itens }) => {
      const recusados = new Set(problemasDosItens(livro, itens).map(({ item }) => item));
      return [livro.id, escreverPacote(livro, 1, itens.filter((item) => !recusados.has(idDe(item))))];
    }),
  );
  const regras = await iniciarRegras(sistema, pacotes, pacotesDoAplicativo);
  for (const id of pacotes.keys()) {
    const importado = await regras.acoes.importarPacote(id);
    if (!importado.ok) throw new ErroDeConversao(`${id}: ${importado.erro.mensagem}`);
  }
  return regras.consultas;
}

/** O livro e os itens de um Pacote que já se sabe estar certo. */
export function livroDoPacote(pacote: string): {
  readonly titulo: string;
  readonly sistema: string;
  readonly itens: readonly ItemEscrito[];
} {
  const { livro, sistema, itens } = JSON.parse(pacote) as {
    livro: string;
    sistema: string;
    itens: readonly ItemEscrito[];
  };
  return { titulo: livro, sistema, itens };
}

/** A Biblioteca é a do Sistema da Campanha aberta: abre uma, que não vai para lugar nenhum. */
async function iniciarRegras(
  sistema: string,
  pacotes: ReadonlyMap<string, string>,
  pacotesDoAplicativo: readonly string[],
): Promise<ModuloDeRegras> {
  // Só o que criar uma Campanha e importar um Pacote usam; qualquer outra coisa é um defeito, e falha.
  const armazenamento: Partial<Armazenamento> = {
    lerTexto: async () => null,
    listarDados: async () => [],
    listarCopias: async () => [],
    gravarTexto: async () => undefined,
    lerPacote: async (origem) => pacotes.get(origem)!,
  };
  const regras = criarModuloDeRegras({
    armazenamento: armazenamento as Armazenamento,
    relogio: { agora: () => new Date(0) },
    ids: { novo: () => "novo" },
    acaso: {
      dado: () => {
        throw new Error("A conversão não rola dados.");
      },
    },
    pacotesDoAplicativo,
  });
  const inicio = await regras.acoes.iniciar();
  if (!inicio.ok) throw new ErroDeConversao(inicio.erro.mensagem);
  const evolucao = regras.consultas.evolucoesDoSistema(sistema)[0]!.valor;
  const criada = await regras.acoes.criarCampanha({ nome: "Conversão", sistema, evolucao, pasta: "conversao" });
  if (!criada.ok) throw new ErroDeConversao(criada.erro.mensagem);
  return regras;
}
