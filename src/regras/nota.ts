import { ehObjeto, interpretar, serializar, type Lido } from "./formato";

export const ARQUIVO_DAS_NOTAS = "notas.json";
const VERSAO_DO_FORMATO = 1;

export interface Nota {
  readonly id: string;
  readonly titulo: string;
  readonly texto: string;
  readonly etiquetas: readonly string[];
  /** Referência relativa à pasta da Campanha. O arquivo pode ter sumido de lá. */
  readonly imagem: string | null;
}

export function serializarNotas(notas: readonly Nota[]): string {
  return serializar(VERSAO_DO_FORMATO, { notas });
}

export function interpretarNotas(texto: string): Lido<readonly Nota[]> {
  const lido = interpretar(texto, VERSAO_DO_FORMATO);
  if (lido.situacao !== "valido") return lido;

  const { notas } = lido.conteudo;
  if (!Array.isArray(notas) || !notas.every(ehNota)) return { situacao: "danificado" };
  const ids = new Set(notas.map(({ id }) => id));
  if (ids.size !== notas.length) return { situacao: "danificado" };
  return { situacao: "valido", conteudo: notas };
}

function ehNota(valor: unknown): valor is Nota {
  return (
    ehObjeto(valor) &&
    typeof valor.id === "string" &&
    valor.id !== "" &&
    typeof valor.titulo === "string" &&
    typeof valor.texto === "string" &&
    Array.isArray(valor.etiquetas) &&
    valor.etiquetas.every((etiqueta) => typeof etiqueta === "string") &&
    (valor.imagem === null || typeof valor.imagem === "string")
  );
}
