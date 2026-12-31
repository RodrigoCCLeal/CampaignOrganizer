import type { Compra, ValoresDasLinhas } from "./compra";
import type { ItensDoInventario } from "./definicao-de-sistema";
import type { Inventario } from "./inventario";

/** Uma compra em que quem paga é um NPC. `de` é um PC ou `INVENTARIO_DO_GRUPO`, e `para`, o NPC. */
export type VendaALojista = Compra;

/** O que o Sistema manda pagar. O ajuste e os preços do Lojista não contam: dizem por quanto ele vende. */
export function valoresSugeridos(
  { itens }: Inventario,
  linhas: VendaALojista["linhas"],
  { valorSugerido }: ItensDoInventario,
): ValoresDasLinhas {
  return Object.fromEntries(itens.map((linha) => [linha.id, valorSugerido(linha, linhas[linha.id] ?? 0)]));
}
