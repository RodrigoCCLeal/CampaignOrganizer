import type { ItensDoInventario } from "./definicao-de-sistema";
import { numero } from "./escrita";
import { inteiro, problemasDe, type Regra } from "./esquema";
import type { Inventario, Venda } from "./inventario";
import { falha, sucesso, type Resultado } from "./resultado";
import type { Dinheiro, Quantia } from "./valor-em-moedas";

const AJUSTE_MAXIMO = 1000;

/** Um percentual somado aos preços da Biblioteca, como 20 ou -10. */
export const regraDoAjuste: Regra = inteiro(-100, AJUSTE_MAXIMO);

export function conferirAjuste(ajuste: number): Resultado {
  return problemasDe(regraDoAjuste, ajuste).length === 0 ? sucesso : ajusteInvalido;
}

/** Por quanto sai uma unidade de um item À venda, como é vendido: "Flechas (20)" é um item só. */
export interface PrecoDeVenda {
  /** O que vale, na menor moeda; `null` se falta o preço. */
  readonly valor: number | null;
  readonly escrito: string | null;
  /**
   * O do Mestre, que toma o lugar do sugerido, em cada moeda em que é inteiro, da mais à menos usual;
   * `null` se ele não definiu um.
   */
  readonly definido: readonly Quantia[] | null;
  /** O dela, sem o ajuste; `null` se a Biblioteca não tem um. */
  readonly daBiblioteca: string | null;
  /** O da Biblioteca com o ajuste geral. */
  readonly sugerido: string | null;
}

/** Pelo `id` da linha. Só as que estão À venda. */
export type PrecosDeVenda = Readonly<Record<string, PrecoDeVenda>>;

/** `ajuste` é o geral de quem vende. */
export function precosDeVenda(
  { itens }: Inventario,
  ajuste: number,
  dinheiro: Dinheiro,
  { precoDaLinha }: ItensDoInventario,
): PrecosDeVenda {
  return Object.fromEntries(
    itens.flatMap((linha) =>
      linha.venda ? [[linha.id, precoDe(linha.venda, precoDaLinha(linha), ajuste, dinheiro)]] : [],
    ),
  );
}

function precoDe(
  { preco }: Venda,
  naBiblioteca: number | null,
  ajuste: number,
  dinheiro: Dinheiro,
): PrecoDeVenda {
  const sugerido = naBiblioteca === null ? null : ajustar(naBiblioteca, ajuste);
  const valor = preco ?? sugerido;
  return {
    valor,
    escrito: escrever(valor, dinheiro),
    definido: preco === null ? null : dinheiro.quantiasDe(preco),
    daBiblioteca: escrever(naBiblioteca, dinheiro),
    sugerido: escrever(sugerido, dinheiro),
  };
}

function escrever(valor: number | null, dinheiro: Dinheiro): string | null {
  return valor === null ? null : dinheiro.escreverValor(valor);
}

/** Para o inteiro mais próximo; a metade sobe. Só um ajuste de -100% faz algo sair de graça. */
function ajustar(valor: number, ajuste: number): number {
  if (ajuste === -100) return 0;
  return Math.max(1, Math.round((valor * (100 + ajuste)) / 100));
}

/** Como se escrevem, pelo `id` da linha; `null` em cada uma sem preço. */
export type PrecosNaBiblioteca = Readonly<Record<string, string | null>>;

/** De todas, À venda ou não, sem o ajuste. */
export function precosNaBiblioteca(
  { itens }: Inventario,
  dinheiro: Dinheiro,
  { precoDaLinha }: ItensDoInventario,
): PrecosNaBiblioteca {
  return Object.fromEntries(itens.map((linha) => [linha.id, escrever(precoDaLinha(linha), dinheiro)]));
}

const ajusteInvalido = falha(
  "dados-invalidos",
  `O ajuste de preços deve ser um número inteiro de -100 a ${numero.format(AJUSTE_MAXIMO)}.`,
);
