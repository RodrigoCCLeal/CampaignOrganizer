/** Todo arquivo gravado é um JSON com a versão do formato, para permitir migração. */

export type Interpretacao =
  | { readonly situacao: "valido"; readonly dados: Readonly<Record<string, unknown>> }
  | { readonly situacao: "danificado" }
  | { readonly situacao: "versao-mais-nova" };

export function serializar(versao: number, dados: object): string {
  return `${JSON.stringify({ versaoDoFormato: versao, ...dados }, null, 2)}\n`;
}

export function interpretar(texto: string, versaoAtual: number): Interpretacao {
  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    return { situacao: "danificado" };
  }
  if (!ehObjeto(dados)) return { situacao: "danificado" };

  const versao = dados.versaoDoFormato;
  if (typeof versao !== "number" || !Number.isInteger(versao) || versao < 1) {
    return { situacao: "danificado" };
  }
  if (versao > versaoAtual) return { situacao: "versao-mais-nova" };
  return { situacao: "valido", dados };
}

export function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}
