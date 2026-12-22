/**
 * Descreve os campos de um formulário para a tela só desenhá-los, sem conhecer as
 * regras. O que o Mestre preenche tem a forma dos dados; o que está em branco sai
 * antes de eles serem conferidos.
 */
import { FALTA, type Lugar, type Problema } from "./esquema";
import { ehObjeto } from "./formato";
import { ehTextoFormatado, temConteudo } from "./texto-formatado";

export interface Opcao<T> {
  readonly valor: T;
  readonly rotulo: string;
}

export type ValorDeOpcao = string | number;

export type Campo = {
  readonly chave: string;
  /** Vazio em um grupo que não precisa aparecer como tal. */
  readonly rotulo: string;
  readonly ajuda?: string;
  /** Pode ficar em branco. Em um `grupo` ou `por-nivel`, `null` diz que não há nenhum. */
  readonly opcional?: true;
  /** Só existe se outro campo do mesmo grupo tem um destes valores. */
  readonly quando?: { readonly campo: string; readonly valores: readonly ValorDeOpcao[] };
  /** O valor de um campo obrigatório novo. Ausente, em branco. */
  readonly inicial?: unknown;
} & (
  | { readonly tipo: "texto" | "texto-formatado" | "logico" }
  /** Inteiro, a não ser com `decimal`. */
  | { readonly tipo: "numero"; readonly decimal?: true }
  /** `opcao` aceita uma; `opcoes`, várias. */
  | { readonly tipo: "opcao" | "opcoes"; readonly opcoes: readonly Opcao<ValorDeOpcao>[] }
  | { readonly tipo: "grupo"; readonly campos: readonly Campo[] }
  /** `item` é o nome de um só, como "Ação". */
  | { readonly tipo: "lista"; readonly item: string; readonly campos: readonly Campo[] }
  /** Um número por nível ou, com `colunas`, uma lista deles. */
  | { readonly tipo: "por-nivel"; readonly niveis: number; readonly colunas?: readonly string[] }
  /** Só para ver, com `consultas.efeitosDescritos`. */
  | { readonly tipo: "efeitos" }
);

/** O que está em um formulário, pelas chaves dos campos. */
export type Rascunho = Readonly<Record<string, unknown>>;

/** Uma opção por termo, como os de `dnd5e.ts`, com o nome que `escrever` tirar dele. */
export function opcoesDe<Termo>(
  termos: Readonly<Record<string, Termo>>,
  escrever: (termo: Termo) => string = String,
): readonly Opcao<string>[] {
  return Object.entries(termos).map(([valor, termo]) => ({ valor, rotulo: escrever(termo) }));
}

/** O que vai entre parênteses depois de um valor. */
export function campoDaObservacao(ajuda: string): Campo {
  return { tipo: "texto", chave: "observacao", rotulo: "Observação", ajuda, opcional: true };
}

export function camposVisiveis(campos: readonly Campo[], valores: Rascunho): readonly Campo[] {
  const ehVisivel = ({ quando }: Campo): boolean => {
    if (!quando) return true;
    // O que depende de um campo escondido também se esconde.
    const outro = campos.find(({ chave }) => chave === quando.campo);
    if (!outro || !ehVisivel(outro)) return false;
    const valor = valores[quando.campo];
    const escolhidos: readonly unknown[] = Array.isArray(valor) ? valor : [valor];
    return quando.valores.some((aceito) => escolhidos.includes(aceito));
  };
  return campos.filter(ehVisivel);
}

/** Para começar um formulário ou acrescentar um item a uma lista. */
export function emBranco(campos: readonly Campo[]): Rascunho {
  return preencher(campos, {});
}

/** O valor de um campo opcional quando o Mestre passa a usá-lo. */
export function valorInicial(campo: Campo): unknown {
  if (campo.inicial !== undefined) return campo.inicial;
  switch (campo.tipo) {
    case "texto":
      return "";
    case "logico":
      return false;
    case "texto-formatado":
    case "opcoes":
    case "lista":
      return [];
    case "grupo":
      return emBranco(campo.campos);
    case "por-nivel":
      return Array.from({ length: campo.niveis }, () => (campo.colunas ? [] : 0));
    case "numero":
    case "opcao":
    case "efeitos":
      return null;
  }
}

/** Os dados com todos os campos, os ausentes em branco, para editá-los. */
export function preencher(campos: readonly Campo[], valores: Rascunho): Rascunho {
  const preenchidos = campos.map((campo) => [
    campo.chave,
    preencherCampo(campo, valores[campo.chave]),
  ]);
  return { ...valores, ...Object.fromEntries(preenchidos) };
}

function preencherCampo(campo: Campo, valor: unknown): unknown {
  if (valor === undefined) {
    const semNenhum = campo.opcional && (campo.tipo === "grupo" || campo.tipo === "por-nivel");
    return semNenhum ? null : valorInicial(campo);
  }
  if (campo.tipo === "grupo" && ehObjeto(valor)) return preencher(campo.campos, valor);
  if (campo.tipo === "lista" && Array.isArray(valor)) {
    return valor.map((item) => (ehObjeto(item) ? preencher(campo.campos, item) : item));
  }
  return valor;
}

/** Tira o que está em branco ou não aparece. O que o formulário não conhece fica como está. */
export function arrumar(campos: readonly Campo[], valores: Rascunho): Rascunho {
  const arrumados: Record<string, unknown> = { ...valores };
  const visiveis = camposVisiveis(campos, valores);
  for (const campo of campos) {
    const valor = visiveis.includes(campo)
      ? arrumarValor(campo, valores[campo.chave])
      : undefined;
    if (valor === undefined) delete arrumados[campo.chave];
    else arrumados[campo.chave] = valor;
  }
  return arrumados;
}

/** `undefined` se está em branco. */
function arrumarValor(campo: Campo, valor: unknown): unknown {
  if (valor === null || valor === undefined) return undefined;
  if (campo.tipo === "texto") return typeof valor === "string" ? valor.trim() || undefined : valor;
  if (campo.tipo === "grupo") return ehObjeto(valor) ? arrumar(campo.campos, valor) : valor;
  if (campo.tipo === "logico") return campo.opcional && valor === false ? undefined : valor;
  if (!Array.isArray(valor)) return valor;

  const lista = arrumarLista(campo, valor);
  return campo.opcional && lista.length === 0 ? undefined : lista;
}

function arrumarLista(campo: Campo, lista: readonly unknown[]): readonly unknown[] {
  switch (campo.tipo) {
    case "texto-formatado":
      return ehTextoFormatado(lista) && !temConteudo(lista) ? [] : lista;
    case "opcoes":
      // Números, como os níveis, têm ordem própria; o resto fica na que o Mestre escolheu.
      return lista.every((valor) => typeof valor === "number")
        ? lista.toSorted((a, b) => a - b)
        : lista;
    case "lista":
      return lista.map((item) => (ehObjeto(item) ? arrumar(campo.campos, item) : item));
    case "por-nivel":
      return lista.map((nivel) => (Array.isArray(nivel) ? semZerosNoFim(nivel) : (nivel ?? 0)));
    default:
      return lista;
  }
}

function semZerosNoFim(valores: readonly unknown[]): unknown[] {
  const ultimo = valores.findLastIndex((valor) => Boolean(valor));
  return Array.from(valores.slice(0, ultimo + 1), (valor) => valor ?? 0);
}

/** Os campos obrigatórios em branco, em dados já arrumados. */
export function camposQueFaltam(
  campos: readonly Campo[],
  valores: Rascunho,
  lugar: Lugar = [],
): readonly Problema[] {
  return camposVisiveis(campos, valores).flatMap((campo): readonly Problema[] => {
    const valor = valores[campo.chave];
    const daqui = [...lugar, campo.chave];
    if (valor === undefined) return campo.opcional ? [] : [{ lugar: daqui, texto: FALTA }];
    if (campo.tipo === "grupo" && ehObjeto(valor)) {
      return camposQueFaltam(campo.campos, valor, daqui);
    }
    if (campo.tipo === "lista" && Array.isArray(valor)) {
      return valor.flatMap((item, indice) =>
        ehObjeto(item) ? camposQueFaltam(campo.campos, item, [...daqui, indice]) : [],
      );
    }
    return [];
  });
}

/** Como "Ações, 2º, Nome: falta preencher", com os rótulos que o Mestre vê. */
export function escreverNoFormulario(
  campos: readonly Campo[],
  { lugar, texto }: Problema,
): string {
  const partes: string[] = [];
  let aqui: readonly Campo[] = campos;
  for (const parte of lugar) {
    if (typeof parte === "number") {
      partes.push(`${parte + 1}º`);
      continue;
    }
    const campo = aqui.find(({ chave }) => chave === parte);
    partes.push(campo?.rotulo ?? parte);
    aqui = campo && "campos" in campo ? campo.campos : [];
  }
  const problema = texto === FALTA ? "falta preencher" : texto;
  return [partes.filter(Boolean).join(", "), problema].filter(Boolean).join(": ");
}
