import type { Regra } from "./esquema";
import { descreverInimigo, regraDoInimigo, resumirInimigo, type DadosDeInimigo } from "./inimigo";
import type { DadoDoResumo } from "./links";
import { descreverMagia, regraDaMagia, resumirMagia, type DadosDeMagia } from "./magia";
import { temConteudo, type TextoFormatado } from "./texto-formatado";

interface DadosPorTipo {
  readonly inimigo: DadosDeInimigo;
  readonly magia: DadosDeMagia;
}

export type TipoDaBiblioteca = keyof DadosPorTipo;

/** O que cada tipo de item escolhe mostrar. Os textos vão prontos para a tela. */
export interface ConteudoDoItem {
  /** A linha abaixo do nome, como "Humanoide Pequeno (goblinoide), neutro e mau". */
  readonly descricao: string;
  /** Na ordem em que devem aparecer. */
  readonly dados: readonly DadoDoResumo[];
  /** Vazio nos tipos que não têm atributos. */
  readonly atributos: readonly AtributoDoItem[];
  readonly secoes: readonly SecaoDoItem[];
}

export interface AtributoDoItem {
  readonly nome: string;
  readonly valor: number;
  /** Com sinal, como "+2". */
  readonly modificador: string;
}

/** Um grupo de características, como as ações de um Inimigo. */
export interface SecaoDoItem {
  readonly titulo: string;
  /** O que vale para o grupo todo; costuma ser vazio. */
  readonly texto: TextoFormatado;
  readonly itens: readonly { readonly nome: string; readonly texto: TextoFormatado }[];
}

/** O que muda de um tipo de item para outro. Um tipo novo entra aqui e em `DadosPorTipo`. */
interface Tipo<Dados> {
  readonly plural: string;
  /** Confere `dados`. */
  readonly regra: Regra;
  readonly resumir: (dados: Dados) => string;
  readonly descrever: (dados: Dados) => ConteudoDoItem;
  /** Se há texto do item também em `dados`, e o campo `texto` pode ficar vazio. */
  readonly temTexto: (dados: Dados) => boolean;
}

/** Na ordem em que aparecem no filtro. */
const tipos: { readonly [Nome in TipoDaBiblioteca]: Tipo<DadosPorTipo[Nome]> } = {
  inimigo: {
    plural: "Inimigos",
    regra: regraDoInimigo,
    resumir: resumirInimigo,
    descrever: descreverInimigo,
    temTexto: ({ tracos, acoes }) => Boolean(tracos?.length || acoes?.length),
  },
  magia: {
    plural: "Magias",
    regra: regraDaMagia,
    resumir: resumirMagia,
    descrever: descreverMagia,
    temTexto: () => false,
  },
};

export const tiposDaBiblioteca = Object.keys(tipos) as readonly TipoDaBiblioteca[];

export function ehTipoDaBiblioteca(valor: unknown): valor is TipoDaBiblioteca {
  return tiposDaBiblioteca.some((tipo) => tipo === valor);
}

export function pluralDe(tipo: TipoDaBiblioteca): string {
  return tipos[tipo].plural;
}

export function regraDosDados(tipo: TipoDaBiblioteca): Regra {
  return tipos[tipo].regra;
}

interface Item<Nome extends TipoDaBiblioteca> {
  /**
   * Reconhece o mesmo item em Pacotes diferentes: o nome em inglês, em minúsculas
   * e com hifens, como "fire-bolt". Não se repete entre os itens do mesmo tipo.
   */
  readonly chave: string;
  readonly tipo: Nome;
  readonly nome: string;
  /** Em inglês. */
  readonly nomeOriginal: string;
  /** Com o livro do Pacote, forma a Referência. */
  readonly referencia: { readonly pagina: number };
  readonly texto: TextoFormatado;
  readonly dados: DadosPorTipo[Nome];
}

/** Um item da Biblioteca como vai no arquivo. */
export type ItemDoPacote = { [Nome in TipoDaBiblioteca]: Item<Nome> }[TipoDaBiblioteca];

export function resumir<Nome extends TipoDaBiblioteca>({ tipo, dados }: Item<Nome>): string {
  return tipos[tipo].resumir(dados);
}

export function descrever<Nome extends TipoDaBiblioteca>({
  tipo,
  dados,
}: Item<Nome>): ConteudoDoItem {
  return tipos[tipo].descrever(dados);
}

export function temTexto<Nome extends TipoDaBiblioteca>({ tipo, texto, dados }: Item<Nome>): boolean {
  return temConteudo(texto) || tipos[tipo].temTexto(dados);
}
