import type { Citacao, ItemParaLigar, TipoDeItem } from "../regras";
import type { Tela } from "./navegacao.svelte";

/** Como cada tipo de item da Campanha aparece em links e citações, e a tela que o abre. */
export const tiposDeItem: Readonly<Record<TipoDeItem, { rotulo: string; tela: Tela }>> = {
  nota: { rotulo: "Nota", tela: "notas" },
  personagem: { rotulo: "Personagem", tela: "personagens" },
  mapa: { rotulo: "Mapa", tela: "mapas" },
  encontro: { rotulo: "Encontro", tela: "encontros" },
};

/** O mesmo, para um item da Campanha ou da Biblioteca, que já vem com o que o distingue. */
export function descreverItem(item: ItemParaLigar): { rotulo: string; tela: Tela } {
  return "detalhe" in item ? { rotulo: item.detalhe, tela: "biblioteca" } : tiposDeItem[item.tipo];
}

/** Como uma citação aparece em uma lista. O `id` é o do Marcador, se o link estiver em um. */
export function descreverCitacao({ tipo, id, nome, marcador }: Citacao) {
  return marcador
    ? { id: marcador.id, nome: marcador.titulo, detalhe: `Marcador no Mapa ${nome}` }
    : { id, nome, detalhe: tiposDeItem[tipo].rotulo };
}
