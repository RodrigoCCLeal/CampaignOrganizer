/**
 * O que os itens da Biblioteca têm em comum em qualquer Sistema. Os tipos de item de cada um, com os
 * dados deles, vêm da `DefinicaoDeSistema`.
 */
import { anotar, type Regra } from "./esquema";
import type { Opcao } from "./formulario";
import type { DadoDoResumo } from "./links";
import type { GrupoDeRolagens, RolagemDisponivel } from "./rolagens";
import type { TipoDaBiblioteca } from "./sistemas";
import type { TextoFormatado } from "./texto-formatado";

export type { TipoDaBiblioteca } from "./sistemas";

/** O que um item da Biblioteca tem, venha de onde vier. */
export interface ItemGuardado {
  /**
   * Reconhece o mesmo item em Pacotes diferentes do mesmo Sistema: o nome em inglês, em minúsculas
   * e com hifens, como "fire-bolt". Não se repete entre os itens do mesmo tipo.
   */
  readonly chave: string;
  readonly tipo: TipoDaBiblioteca;
  readonly nome: string;
  /** Em inglês. */
  readonly nomeOriginal: string;
  readonly texto: TextoFormatado;
  /** A forma depende do tipo, e só o Sistema a conhece. */
  readonly dados: object;
}

/** O que cada tipo de item escolhe mostrar. Os textos vão prontos para a tela. */
export interface ConteudoDoItem {
  /** A linha abaixo do nome, como "Humanoide Pequeno (goblinoide), neutro e mau". */
  readonly descricao: string;
  /** Na ordem em que devem aparecer. */
  readonly dados: readonly DadoDoResumo[];
  /** Vazio nos tipos que não têm atributos. */
  readonly atributos: readonly AtributoDoItem[];
  /** Só em um Inimigo e em uma Ficha simples. As de uma característica vêm com ela. */
  readonly rolagens?: readonly GrupoDeRolagens[];
  /** Só em classes e em subclasses que conjuram: o que se recebe em cada nível. */
  readonly tabela?: TabelaDoItem;
  readonly secoes: readonly SecaoDoItem[];
}

/** Do conteúdo de um item, o que cabe em uma consulta rápida. */
export type DestaquesDoItem = Pick<ConteudoDoItem, "dados" | "secoes">;

export interface TabelaDoItem {
  readonly titulo: string;
  readonly colunas: readonly string[];
  /** Cada uma com um texto por coluna. */
  readonly linhas: readonly (readonly string[])[];
}

export interface AtributoDoItem {
  readonly nome: string;
  readonly valor: number;
  /** Com sinal, como "+2". */
  readonly modificador: string;
}

/** Um grupo de características, como as ações de um Inimigo, ou os Efeitos do item. */
export interface SecaoDoItem {
  readonly titulo: string;
  /** O que vale para o grupo todo; costuma ser vazio. */
  readonly texto: TextoFormatado;
  /** Os que não são de uma das características. */
  readonly efeitos?: readonly EfeitoDescrito[];
  readonly itens: readonly CaracteristicaDescrita[];
}

export interface CaracteristicaDescrita {
  readonly nome: string;
  readonly texto: TextoFormatado;
  readonly efeitos?: readonly EfeitoDescrito[];
  /** O ataque e os danos dela, se tiver. */
  readonly rolagens?: readonly RolagemDisponivel[];
}

export type ValorDeFiltro = string | number;

/** Um Efeito como a tela o mostra. */
export interface EfeitoDescrito {
  readonly texto: string;
  /** O que há para escolher; vazio se o texto já diz tudo. */
  readonly opcoes: readonly OpcaoDescrita[];
}

export interface OpcaoDescrita {
  readonly nome: string;
  readonly texto: TextoFormatado;
  readonly efeitos: readonly EfeitoDescrito[];
}

/**
 * O nome de um item da Biblioteca pela chave; a própria chave, se ele não estiver nela. Com `parte`,
 * o do que há dentro dele com essa chave, como uma escolha.
 */
export type Nomear = (tipo: TipoDaBiblioteca, chave: string, parte?: string) => string;

/** Os itens de um tipo que outro pode citar, pela chave. */
export type ItensParaCitar = (tipo: TipoDaBiblioteca) => readonly Opcao<string>[];

/** O identificador de um item da Biblioteca. O de um item da Campanha nunca tem ":". */
export function idNaBiblioteca({
  tipo,
  chave,
}: {
  readonly tipo: TipoDaBiblioteca;
  readonly chave: string;
}): string {
  return `${tipo}:${chave}`;
}

/**
 * O contrário, esteja o item na Biblioteca ou não; `null` se o identificador não tem a forma dos de
 * lá. Se o tipo é de um Sistema, quem diz é a `Biblioteca` dele, com `chaveDe`.
 */
export function chaveNaBiblioteca(id: string): string | null {
  const [tipo, chave] = id.split(":");
  return tipo && chave ? chave : null;
}

/** O identificador de um item de um destes tipos, que pode não estar na Biblioteca. */
export function identificadorDe(...aceitos: readonly TipoDaBiblioteca[]): Regra {
  return (valor, lugar, problemas) => {
    const chave = typeof valor === "string" ? chaveNaBiblioteca(valor) : null;
    if (chave === null || !aceitos.some((tipo) => valor === idNaBiblioteca({ tipo, chave }))) {
      anotar(problemas, lugar, "deve ser o identificador de um item da Biblioteca");
    }
  };
}

/**
 * Os identificadores do que os dados de um item citam. Podem não estar na Biblioteca. `campos` são os
 * que citam outros, só pela chave, com o tipo do citado.
 */
export function itensCitadosEm(
  dados: unknown,
  campos: Readonly<Record<string, TipoDaBiblioteca>>,
): readonly string[] {
  if (typeof dados !== "object" || dados === null) return [];
  return Object.entries(dados).flatMap(([campo, valor]: [string, unknown]) => {
    const tipo = Object.hasOwn(campos, campo) ? campos[campo] : undefined;
    if (!tipo) return itensCitadosEm(valor, campos);
    const chaves: readonly unknown[] = Array.isArray(valor) ? valor : [valor];
    return chaves.flatMap((chave) =>
      typeof chave === "string" ? [idNaBiblioteca({ tipo, chave })] : itensCitadosEm(chave, campos),
    );
  });
}

/** As chaves do Conteúdo próprio começam assim, e nenhum item de Pacote pode ter uma. */
export const PREFIXO_DO_PROPRIO = "proprio-";

/** Pelo identificador, mesmo que o item não esteja na Biblioteca. */
export function ehDeConteudoProprio(id: string): boolean {
  return ehChaveGerada(chaveNaBiblioteca(id) ?? "");
}

/**
 * Se foi o aplicativo que a criou, para um item ou para algo dentro dele. A de um Pacote é o nome
 * em inglês, que ainda diz algo a quem a lê; esta, não.
 */
export function ehChaveGerada(chave: string): boolean {
  return chave.startsWith(PREFIXO_DO_PROPRIO);
}
