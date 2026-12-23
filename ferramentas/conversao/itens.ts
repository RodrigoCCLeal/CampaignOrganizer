import type { TextoFormatado } from "../../src/regras";
import { ehObjeto, type Objeto } from "./arquivos";

/** Um item de Pacote ainda por conferir: qualquer campo pode faltar ou estar errado. */
export type ItemEscrito = Objeto;

/** O identificador na Biblioteca; diz o que houver se o item não tiver tipo ou chave. */
export function idDe({ tipo, chave }: ItemEscrito): string {
  return `${String(tipo)}:${String(chave)}`;
}

/**
 * A chave que o SRD do app usa: o nome em inglês em minúsculas, com hifens, sem apóstrofos nem o
 * que está entre parênteses. "Smith’s Tools" vira "smiths-tools".
 */
export function chaveDoNome(nomeOriginal: string): string {
  return nomeOriginal
    .replace(/\(.*?\)/g, "")
    .replace(/['’‘]/g, "")
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Troca os textos escritos em linhas simples pelos blocos do Pacote: cada linha é um parágrafo,
 * "# " começa um título, "- " uma linha de lista, e o que está entre ** fica em negrito.
 */
export function montarItem(item: ItemEscrito): ItemEscrito {
  return montar(item) as ItemEscrito;
}

function montar(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(montar);
  if (!ehObjeto(valor)) return valor;
  return Object.fromEntries(
    Object.entries(valor).map(([campo, conteudo]) => {
      // Nele, `texto` é um texto comum.
      if (campo === "equipamentoInicial") return [campo, conteudo];
      // Uma lista já está em blocos.
      if (campo === "texto") {
        return [campo, typeof conteudo === "string" ? montarTexto(conteudo) : conteudo];
      }
      return [campo, montar(conteudo)];
    }),
  );
}

function montarTexto(texto: string): TextoFormatado {
  return texto
    .split("\n")
    .filter((linha) => linha.trim() !== "")
    .map((linha) => {
      const marca = /^(# |- )/.exec(linha)?.[0];
      const tipo = marca === "# " ? "titulo" : marca === "- " ? "lista" : "paragrafo";
      const partes = linha.slice(marca?.length ?? 0).split("**");
      return {
        tipo,
        trechos: partes.flatMap((parte, indice) =>
          parte === "" ? [] : [indice % 2 === 1 ? { texto: parte, negrito: true as const } : { texto: parte }],
        ),
      };
    });
}
