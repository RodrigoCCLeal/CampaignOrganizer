import type { Compra, ValoresDasLinhas } from "./compra";
import type { BibliotecaDaFicha } from "./sistemas/dnd5e/ficha-completa";
import type { Inventario } from "./inventario";
import { valorNaBiblioteca } from "./precos-de-venda";

/** Uma compra em que quem paga é um NPC. `de` é um PC ou `INVENTARIO_DO_GRUPO`, e `para`, o NPC. */
export type VendaALojista = Compra;

/** A Biblioteca não distingue o que vale o preço inteiro: fica dito, para o Mestre mudar o valor. */
export const regraDaVenda =
  "Sugestão do Livro do Jogador, página 146: metade do preço da Biblioteca. Gemas, joias, obras de arte e " +
  "bens comerciais valem o preço inteiro: mude o valor final.";

/**
 * O que o Livro do Jogador, na página 146, manda pagar por equipamento: metade do preço. O arredondamento
 * é de toda a linha, e não de cada unidade. O ajuste e os preços do Lojista não contam: dizem por quanto
 * ele vende.
 */
export function valoresSugeridos(
  { itens }: Inventario,
  linhas: VendaALojista["linhas"],
  biblioteca: BibliotecaDaFicha,
): ValoresDasLinhas {
  return Object.fromEntries(
    itens.map((linha) => {
      const preco = valorNaBiblioteca(linha, biblioteca);
      return [linha.id, preco === null ? null : Math.floor((preco * (linhas[linha.id] ?? 0)) / 2)];
    }),
  );
}
