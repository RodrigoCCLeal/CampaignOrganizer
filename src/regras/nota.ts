import type { Formato, Item } from "./colecao";
import { falha } from "./resultado";
import {
  ehTextoFormatado,
  linksDoTexto,
  migrarTexto,
  type TextoFormatado,
} from "./texto-formatado";

export interface Nota extends Item {
  readonly titulo: string;
  readonly texto: TextoFormatado;
  readonly etiquetas: readonly string[];
}

export const formatoDasNotas: Formato<Nota> = {
  tipo: "nota",
  arquivo: "notas.json",
  versao: 4,
  campo: "notas",
  ehValido: ({ titulo, texto, etiquetas }) =>
    typeof titulo === "string" &&
    titulo.trim() !== "" &&
    ehTextoFormatado(texto) &&
    Array.isArray(etiquetas) &&
    etiquetas.every((etiqueta) => typeof etiqueta === "string"),
  // Na versão 1, o texto era uma string sem formatação; na 2, não havia Lixeira; na 3,
  // nem a lista dos itens citados da Biblioteca.
  migrar: (nota, versao) =>
    versao === 1 ? { ...nota, texto: migrarTexto(nota.texto) } : nota,
  descricao: "as Notas",
  nomeDe: ({ titulo }) => titulo,
  distinguir: ({ etiquetas }) => etiquetas.join(", "),
  linksDe: ({ texto }) => [{ links: linksDoTexto(texto) }],
  resumir: ({ etiquetas, imagem, texto }) => ({
    dados: etiquetas.length > 0 ? [{ rotulo: "Etiquetas", valor: etiquetas.join(", ") }] : [],
    imagem,
    texto,
  }),
  naoEncontrado: falha("item-nao-encontrado", "Esta Nota não existe mais."),
};
