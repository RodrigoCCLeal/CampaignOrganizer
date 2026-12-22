import type { Formato, Item } from "./colecao";
import { falha } from "./resultado";

export interface Nota extends Item {
  readonly titulo: string;
  readonly texto: string;
  readonly etiquetas: readonly string[];
}

export const formatoDasNotas: Formato<Nota> = {
  arquivo: "notas.json",
  versao: 1,
  campo: "notas",
  ehValido: ({ titulo, texto, etiquetas }) =>
    typeof titulo === "string" &&
    titulo.trim() !== "" &&
    typeof texto === "string" &&
    Array.isArray(etiquetas) &&
    etiquetas.every((etiqueta) => typeof etiqueta === "string"),
  descricao: "as Notas",
  nomeDe: ({ titulo }) => titulo,
  naoEncontrado: falha("item-nao-encontrado", "Esta Nota não existe mais."),
};
