import { numero } from "./escrita";
import { acharDaLinha } from "./equipados";
import { inteiro, problemasDe, type Regra } from "./esquema";
import type { BibliotecaDaFicha } from "./sistemas/dnd5e/ficha-completa";
import type { Inventario, LinhaDoInventario, Venda } from "./inventario";
import { falha, sucesso, type Resultado } from "./resultado";
import { escreverValor, quantiasDe, valorDe, type Quantia } from "./valor-em-moedas";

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
  biblioteca: BibliotecaDaFicha,
): PrecosDeVenda {
  return Object.fromEntries(
    itens.flatMap((linha) => (linha.venda ? [[linha.id, precoDe(linha, linha.venda, ajuste, biblioteca)]] : [])),
  );
}

function precoDe(
  linha: LinhaDoInventario,
  { preco }: Venda,
  ajuste: number,
  biblioteca: BibliotecaDaFicha,
): PrecoDeVenda {
  const naBiblioteca = valorNaBiblioteca(linha, biblioteca);
  const sugerido = naBiblioteca === null ? null : ajustar(naBiblioteca, ajuste);
  const valor = preco ?? sugerido;
  return {
    valor,
    escrito: escrever(valor),
    definido: preco === null ? null : quantiasDe(preco),
    daBiblioteca: escrever(naBiblioteca),
    sugerido: escrever(sugerido),
  };
}

function escrever(valor: number | null): string | null {
  return valor === null ? null : escreverValor(valor);
}

/** Para o inteiro mais próximo; a metade sobe. Só um ajuste de -100% faz algo sair de graça. */
function ajustar(valor: number, ajuste: number): number {
  if (ajuste === -100) return 0;
  return Math.max(1, Math.round((valor * (100 + ajuste)) / 100));
}

/** Como se escrevem, pelo `id` da linha; `null` em cada uma sem preço. */
export type PrecosNaBiblioteca = Readonly<Record<string, string | null>>;

/** De todas, À venda ou não, sem o ajuste. */
export function precosNaBiblioteca({ itens }: Inventario, biblioteca: BibliotecaDaFicha): PrecosNaBiblioteca {
  return Object.fromEntries(itens.map((linha) => [linha.id, escrever(valorNaBiblioteca(linha, biblioteca))]));
}

/** O de um item mágico não é o do equipamento que ele é: a Biblioteca não o diz. */
export function valorNaBiblioteca(linha: LinhaDoInventario, biblioteca: BibliotecaDaFicha): number | null {
  const { magico, equipamento } = acharDaLinha(linha, biblioteca);
  const preco = magico ? undefined : equipamento?.dados.preco;
  return preco ? valorDe(preco) : null;
}

const ajusteInvalido = falha(
  "dados-invalidos",
  `O ajuste de preços deve ser um número inteiro de -100 a ${numero.format(AJUSTE_MAXIMO)}.`,
);
