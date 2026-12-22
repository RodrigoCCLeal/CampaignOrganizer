import { ehObjeto } from "./formato";

/** Um trecho corrido de um bloco: texto, ou um link que guarda só o identificador do item. */
export type Trecho =
  | { readonly texto: string; readonly negrito?: true }
  | { readonly link: string; readonly negrito?: true };

const tiposDeBloco = ["paragrafo", "titulo", "lista"] as const;

/** `lista` é uma linha de uma lista. */
export type TipoDeBloco = (typeof tiposDeBloco)[number];

/** Uma linha do texto, com ou sem conteúdo. */
export interface Bloco {
  readonly tipo: TipoDeBloco;
  readonly trechos: readonly Trecho[];
}

/**
 * O texto de Notas e anotações, guardado já separado em partes. Nenhum
 * caractere digitado pelo Mestre tem significado especial.
 */
export type TextoFormatado = readonly Bloco[];

/** Um parágrafo por linha. Vazio, não tem nenhum bloco. */
export function textoSimples(texto: string): TextoFormatado {
  if (!texto) return [];
  return texto.split(/\r\n|\r|\n/).map((linha) => ({
    tipo: "paragrafo",
    trechos: linha ? [{ texto: linha }] : [],
  }));
}

/**
 * Para a migração dos itens que guardavam o texto como `string`. Outro valor não
 * é de um arquivo válido e vira `null`, que `ehTextoFormatado` recusa.
 */
export function migrarTexto(valor: unknown): TextoFormatado | null {
  return typeof valor === "string" ? textoSimples(valor) : null;
}

export function ehTextoFormatado(valor: unknown): valor is TextoFormatado {
  return Array.isArray(valor) && valor.every(ehBloco);
}

/** Se há algo para ler, além de espaços e linhas vazias. */
export function temConteudo(texto: TextoFormatado): boolean {
  return texto.some(({ trechos }) =>
    trechos.some((trecho) => "link" in trecho || trecho.texto.trim() !== ""),
  );
}

/** Os identificadores dos itens citados no texto. */
export function linksDoTexto(texto: TextoFormatado): string[] {
  return texto.flatMap(({ trechos }) =>
    trechos.flatMap((trecho) => ("link" in trecho ? [trecho.link] : [])),
  );
}

function ehBloco(valor: unknown): boolean {
  return (
    ehObjeto(valor) &&
    tiposDeBloco.some((tipo) => tipo === valor.tipo) &&
    Array.isArray(valor.trechos) &&
    valor.trechos.every(ehTrecho)
  );
}

function ehTrecho(valor: unknown): boolean {
  if (!ehObjeto(valor) || (valor.negrito !== undefined && valor.negrito !== true)) return false;
  return "link" in valor
    ? typeof valor.link === "string" && valor.link !== "" && !("texto" in valor)
    : typeof valor.texto === "string";
}
