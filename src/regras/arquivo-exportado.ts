import type { Itens } from "./arquivos-da-campanha";
import type { Item, ItensGuardados } from "./colecao";
import { lerItemProprio, type ItemProprio } from "./conteudo-proprio";
import type { BibliotecaDoSistema } from "./definicao-de-sistema";
import { ehObjeto, interpretar, serializar } from "./formato";
import { mesmaImagem } from "./imagens";
import type { PacoteDoItem } from "./itens-citados";
import { idNaBiblioteca } from "./tipos-da-biblioteca";

/**
 * Uma Campanha exportada é um `.zip` com os JSON dela, as imagens que ela usa, em `imagens/`,
 * e este arquivo, com o que a Campanha precisa e que não está na pasta dela.
 */
export const ARQUIVO_DA_EXPORTACAO = "exportacao.json";
/**
 * Sobe também quando a Campanha ganha um arquivo, que uma versão anterior do app estranharia. Na 1,
 * não havia Inventário do grupo. Nada nela precisa mudar.
 */
const VERSAO_DO_FORMATO = 2;

export interface Exportacao {
  /** Em ISO 8601. */
  readonly exportadaEm: string;
  /** Os necessários. O conteúdo deles nunca vai no arquivo. */
  readonly pacotes: readonly PacoteDoItem[];
  readonly conteudoProprio: readonly ItemProprio[];
}

export function serializarExportacao(exportacao: Exportacao): string {
  return serializar(VERSAO_DO_FORMATO, exportacao);
}

/** Cada uma uma vez, também as da Lixeira. */
export function imagensDosItens(itens: Itens): readonly string[] {
  const imagens: string[] = [];
  const guardados: readonly ItensGuardados<Item>[] = Object.values(itens);
  for (const { itens: atuais, lixeira } of guardados) {
    for (const { imagem } of [...atuais, ...lixeira.map(({ item }) => item)]) {
      if (imagem !== null && !imagens.some((outra) => mesmaImagem(outra, imagem))) imagens.push(imagem);
    }
  }
  return imagens;
}

/** O Conteúdo próprio só pode ser conferido quando se sabe o Sistema, que é o da Campanha. */
export type ExportacaoSemConferir = Omit<Exportacao, "conteudoProprio"> & {
  readonly conteudoProprio: readonly unknown[];
};

export type ExportacaoLida =
  | { readonly situacao: "valido"; readonly exportacao: ExportacaoSemConferir }
  | { readonly situacao: "danificado" | "versao-mais-nova" };

export function interpretarExportacao(texto: string): ExportacaoLida {
  const lido = interpretar(texto, VERSAO_DO_FORMATO);
  if (lido.situacao !== "valido") return lido;
  const { exportadaEm, pacotes, conteudoProprio } = lido.conteudo;
  if (typeof exportadaEm !== "string" || Number.isNaN(Date.parse(exportadaEm))) return danificado;
  if (!Array.isArray(pacotes) || !pacotes.every(ehPacote)) return danificado;
  if (!Array.isArray(conteudoProprio)) return danificado;
  return { situacao: "valido", exportacao: { exportadaEm, pacotes, conteudoProprio } };
}

/** `null` se algum dos itens de Conteúdo próprio não serve ou se repete. */
export function conferirExportacao(
  exportacao: ExportacaoSemConferir,
  biblioteca: BibliotecaDoSistema,
): Exportacao | null {
  const conteudoProprio = exportacao.conteudoProprio.flatMap(
    (item) => lerItemProprio(biblioteca, item) ?? [],
  );
  const diferentes = new Set(conteudoProprio.map(idNaBiblioteca)).size;
  return diferentes === exportacao.conteudoProprio.length ? { ...exportacao, conteudoProprio } : null;
}

const danificado = { situacao: "danificado" } as const;

function ehPacote(valor: unknown): valor is PacoteDoItem {
  return (
    ehObjeto(valor) &&
    typeof valor.id === "string" &&
    valor.id !== "" &&
    typeof valor.nome === "string" &&
    valor.nome !== ""
  );
}
