/** A pasta de trabalho (`livros/conversao`), vista por caminhos relativos a ela, com `/`. */
export interface Arquivos {
  /** `null` se não existir. */
  ler(caminho: string): string | null;
  /** Troca o arquivo inteiro ou não muda nada. */
  gravar(caminho: string, conteudo: string): void;
}

/** O que dá para explicar a quem usa a ferramenta. Qualquer outro erro é um defeito dela. */
export class ErroDeConversao extends Error {
  override readonly name = "ErroDeConversao";
}

export type Objeto = Readonly<Record<string, unknown>>;

export function ehObjeto(valor: unknown): valor is Objeto {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** `null` se não existir. */
export function lerJson(arquivos: Arquivos, caminho: string): unknown {
  const texto = arquivos.ler(caminho);
  if (texto === null) return null;
  try {
    return JSON.parse(texto.replace(/^\uFEFF/, ""));
  } catch (erro) {
    throw new ErroDeConversao(`${caminho} não é um JSON válido: ${(erro as Error).message}`);
  }
}

export function gravarJson(arquivos: Arquivos, caminho: string, valor: unknown): void {
  arquivos.gravar(caminho, `${JSON.stringify(valor, null, 2)}\n`);
}

const formas = {
  texto: (valor: unknown) => typeof valor === "string" && valor.trim() !== "",
  número: (valor: unknown) => typeof valor === "number" && Number.isInteger(valor),
  objeto: ehObjeto,
  "lista de números": (valor: unknown) => Array.isArray(valor) && valor.every(formas.número),
  "lista de textos": (valor: unknown) => Array.isArray(valor) && valor.every(formas.texto),
};
type Forma = keyof typeof formas;

/**
 * Uma lista de objetos escrita à mão; vazia se o arquivo não existir. Um campo faltando, de outro
 * tipo ou com o nome errado é apontado aqui, e não vira um resultado errado mais adiante.
 */
export function lerLista<T>(
  arquivos: Arquivos,
  caminho: string,
  obrigatorios: Readonly<Record<string, Forma>>,
  opcionais: Readonly<Record<string, Forma>> = {},
): readonly T[] {
  const lista = lerJson(arquivos, caminho) ?? [];
  if (!Array.isArray(lista)) throw new ErroDeConversao(`${caminho} deve ser uma lista`);
  lista.forEach((item: unknown, indice) => {
    const recusar = (motivo: string): never => {
      throw new ErroDeConversao(`${caminho}, ${indice + 1}º: ${motivo}`);
    };
    if (!ehObjeto(item)) return recusar("deve ser um objeto");
    for (const [campo, forma] of Object.entries(obrigatorios)) {
      if (!formas[forma](item[campo])) recusar(`falta “${campo}” (${forma})`);
    }
    for (const [campo, forma] of Object.entries(opcionais)) {
      if (item[campo] !== undefined && !formas[forma](item[campo])) {
        recusar(`“${campo}” deve ser ${forma}`);
      }
    }
    const sobra = Object.keys(item).find((campo) => !(campo in obrigatorios) && !(campo in opcionais));
    if (sobra) recusar(`o campo “${sobra}” não existe`);
  });
  return lista as T[];
}
