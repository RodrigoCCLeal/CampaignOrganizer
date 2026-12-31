/**
 * Descreve os campos de um formulário para a tela só desenhá-los, sem conhecer as
 * regras. O que o Mestre preenche tem a forma dos dados; o que está em branco sai
 * antes de eles serem conferidos.
 */
import { FALTA, type Lugar, type Problema } from "./esquema";
import { ehObjeto } from "./formato";
import { ehTextoFormatado, temConteudo } from "./texto-formatado";
import type { TipoDaBiblioteca, ValorDeFiltro } from "./tipos-da-biblioteca";

export interface Opcao<T> {
  readonly valor: T;
  readonly rotulo: string;
}

export type ValorDeOpcao = string | number;

/**
 * Dois campos podem ter a mesma `chave` se `quando` nunca mostra os dois: é o que muda de uma
 * variante para outra.
 */
export type Campo = {
  readonly chave: string;
  /** Vazio em um grupo que não precisa aparecer como tal. */
  readonly rotulo: string;
  readonly ajuda?: string;
  /** Pode ficar em branco. Em um `grupo` ou `por-nivel`, `null` diz que não há nenhum. */
  readonly opcional?: true;
  /** Só existe se outro campo do mesmo grupo tem um destes valores; `null` é ele em branco. */
  readonly quando?: { readonly campo: string; readonly valores: readonly (ValorDeOpcao | null)[] };
  /** O valor de um campo obrigatório novo. Ausente, em branco. */
  readonly inicial?: unknown;
} & (
  | { readonly tipo: "texto" | "texto-formatado" | "logico" }
  /** Inteiro, a não ser com `decimal`. */
  | { readonly tipo: "numero"; readonly decimal?: true }
  /** `opcao` aceita uma; `opcoes`, várias. */
  | {
      readonly tipo: "opcao" | "opcoes";
      readonly opcoes: readonly Opcao<ValorDeOpcao>[];
      /** Não oferece o valor deste outro campo do mesmo grupo. */
      readonly exceto?: string;
    }
  /**
   * Um item da Biblioteca, ou vários, pela chave. Podem ser milhares: em vez de trazer as opções,
   * a tela os procura com `consultas.sugestoesParaCitar`.
   */
  | {
      readonly tipo: "item" | "itens";
      readonly de: TipoDaBiblioteca;
      /** Só os que têm estes filtros próprios do tipo. */
      readonly filtros?: Readonly<Record<string, ValorDeFiltro>>;
    }
  | { readonly tipo: "grupo"; readonly campos: readonly Campo[] }
  /** `item` é o nome de um só, como "Ação". */
  | {
      readonly tipo: "lista";
      readonly item: string;
      readonly campos: readonly Campo[];
      /** O que cada item é, em uma linha. Com ele, a tela mostra os itens fechados. */
      readonly resumir?: (item: Rascunho) => string;
    }
  /** Um número por nível ou, com `colunas`, uma lista deles. */
  | { readonly tipo: "por-nivel"; readonly niveis: number; readonly colunas?: readonly string[] }
  /**
   * O que identifica o item de uma lista, para a Ficha achar o que foi escolhido mesmo que o nome
   * ou a ordem mudem. A tela não o mostra; `completarChaves` o preenche.
   */
  | { readonly tipo: "chave" }
);

/** O que está em um formulário, pelas chaves dos campos. */
export type Rascunho = Readonly<Record<string, unknown>>;

/** Uma opção por termo, como os atributos de uma Ficha, com o nome que `escrever` tirar dele. */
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

/** Os que a tela mostra com os valores de agora, já com o que cada um pode oferecer. */
export function camposVisiveis(campos: readonly Campo[], valores: Rascunho): readonly Campo[] {
  return camposEmUso(campos, valores).flatMap((campo) => {
    if (campo.tipo === "chave") return [];
    if (!("exceto" in campo) || campo.exceto === undefined) return [campo];
    const fora = valores[campo.exceto];
    return [{ ...campo, opcoes: campo.opcoes.filter(({ valor }) => valor !== fora) }];
  });
}

function camposEmUso(campos: readonly Campo[], valores: Rascunho): readonly Campo[] {
  return campos.filter((campo) => estaEmUso(campo, campos, valores));
}

function estaEmUso({ quando }: Campo, campos: readonly Campo[], valores: Rascunho): boolean {
  if (!quando) return true;
  // O que depende de um campo escondido também se esconde.
  const outro = campos.find(({ chave }) => chave === quando.campo);
  if (!outro || !estaEmUso(outro, campos, valores)) return false;
  const valor = valores[quando.campo] ?? null;
  const escolhidos: readonly unknown[] = Array.isArray(valor) ? valor : [valor];
  return quando.valores.some((aceito) => escolhidos.includes(aceito));
}

/**
 * Os valores depois de o Mestre mudar um campo. O que estava em um campo que se escondeu continua
 * guardado e volta com ele; se outro campo de mesma `chave` tomar o lugar e aquilo não servir a
 * ele, ele começa em branco.
 */
export function mudarCampo(
  campos: readonly Campo[],
  valores: Rascunho,
  chave: string,
  valor: unknown,
): Rascunho {
  const antes = camposEmUso(campos, valores);
  let novos: Rascunho = { ...valores, [chave]: valor };
  for (const campo of campos) {
    const apareceu =
      campo.chave !== chave && !antes.includes(campo) && estaEmUso(campo, campos, novos);
    if (apareceu && temVariantes(campo, campos) && !serve(campo, novos[campo.chave])) {
      novos = { ...novos, [campo.chave]: preencherCampo(campo, undefined) };
    }
  }
  return novos;
}

function temVariantes(campo: Campo, campos: readonly Campo[]): boolean {
  return campos.some((outro) => outro !== campo && outro.chave === campo.chave);
}

/** Se o valor que veio de outro campo pode ficar neste. */
function serve(campo: Campo, valor: unknown): boolean {
  if (valor === null || valor === undefined) return false;
  switch (campo.tipo) {
    case "opcao":
      return campo.opcoes.some((opcao) => opcao.valor === valor);
    case "grupo":
      return ehObjeto(valor) && campo.campos.every(({ chave }) => chave in valor);
    default:
      return true;
  }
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
    case "itens":
    case "lista":
      return [];
    case "grupo":
      return emBranco(campo.campos);
    case "por-nivel":
      return Array.from({ length: campo.niveis }, () => (campo.colunas ? [] : 0));
    case "numero":
    case "opcao":
    case "item":
    case "chave":
      return null;
  }
}

/** Os dados com todos os campos, os ausentes em branco, para editá-los. */
export function preencher(campos: readonly Campo[], valores: Rascunho): Rascunho {
  const preenchidos: Record<string, unknown> = { ...valores };
  const [comuns, variantes] = [false, true].map((tem) =>
    campos.filter((campo) => temVariantes(campo, campos) === tem),
  );
  for (const campo of comuns!) {
    preenchidos[campo.chave] = preencherCampo(campo, valores[campo.chave]);
  }
  // Das variantes, vale a que aparece, e isso depende dos outros campos.
  for (const campo of variantes!) {
    if (estaEmUso(campo, campos, preenchidos)) {
      preenchidos[campo.chave] = preencherCampo(campo, valores[campo.chave]);
    } else preenchidos[campo.chave] ??= null;
  }
  return preenchidos;
}

/**
 * Dá uma chave a cada item novo que precisa de uma. As que já existem nunca mudam, e o que não
 * precisou de nenhuma continua a ser o mesmo objeto.
 */
export function completarChaves(
  campos: readonly Campo[],
  valores: Rascunho,
  nova: () => string,
): Rascunho {
  let completos = valores;
  for (const campo of camposEmUso(campos, valores)) {
    const valor = valores[campo.chave];
    const completo = completarCampo(campo, valor, nova);
    if (completo !== valor) completos = { ...completos, [campo.chave]: completo };
  }
  return completos;
}

function completarCampo(campo: Campo, valor: unknown, nova: () => string): unknown {
  if (campo.tipo === "chave") return valor || nova();
  if (campo.tipo === "grupo" && ehObjeto(valor)) return completarChaves(campo.campos, valor, nova);
  if (campo.tipo !== "lista" || !Array.isArray(valor)) return valor;
  const itens = valor.map((item: unknown) =>
    ehObjeto(item) ? completarChaves(campo.campos, item, nova) : item,
  );
  return itens.some((item, indice) => item !== valor[indice]) ? itens : valor;
}

/**
 * Se retirar o item de uma lista precisa de confirmação: há nele um texto, uma lista ou algo a que
 * uma Ficha pode estar ligada.
 */
export function temOQuePerder(campos: readonly Campo[], valores: Rascunho): boolean {
  return camposEmUso(campos, valores).some((campo) => {
    const valor = valores[campo.chave];
    if (campo.tipo === "chave") return Boolean(valor);
    if (campo.tipo === "texto-formatado") return ehTextoFormatado(valor) && temConteudo(valor);
    if (campo.tipo === "lista") return Array.isArray(valor) && valor.length > 0;
    return campo.tipo === "grupo" && ehObjeto(valor) && temOQuePerder(campo.campos, valor);
  });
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
  const emUso = new Map(camposEmUso(campos, valores).map((campo) => [campo.chave, campo]));
  for (const { chave } of campos) {
    const campo = emUso.get(chave);
    const valor = campo && arrumarValor(campo, valores[chave]);
    if (valor === undefined) delete arrumados[chave];
    else arrumados[chave] = valor;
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
  return camposEmUso(campos, valores).flatMap((campo): readonly Problema[] => {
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

/**
 * Como "Ações, 2º, Nome: falta preencher", com os rótulos que o Mestre vê. `valores` são os
 * conferidos, para saber qual das variantes de um campo ele vê.
 */
export function escreverNoFormulario(
  campos: readonly Campo[],
  valores: Rascunho,
  { lugar, texto }: Problema,
): string {
  const partes: string[] = [];
  let camposDaqui: readonly Campo[] = campos;
  let aqui: unknown = valores;
  for (const parte of lugar) {
    if (typeof parte === "number") {
      partes.push(`${parte + 1}º`);
      aqui = Array.isArray(aqui) ? aqui[parte] : undefined;
      continue;
    }
    const dentro = ehObjeto(aqui) ? aqui : {};
    const doNome = camposDaqui.filter(({ chave }) => chave === parte);
    const campo = doNome.find((outro) => estaEmUso(outro, camposDaqui, dentro)) ?? doNome[0];
    partes.push(campo?.rotulo ?? parte);
    camposDaqui = campo && "campos" in campo ? campo.campos : [];
    aqui = dentro[parte];
  }
  const problema = texto === FALTA ? "falta preencher" : texto;
  return [partes.filter(Boolean).join(", "), problema].filter(Boolean).join(": ");
}
