import {
  INVENTARIO_DO_GRUPO,
  type AchadoNaBusca,
  type Citacao,
  type ItemParaLigar,
  type TipoDeItem,
} from "../regras";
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

/** Como `tiposDeItem`, também para o Inventário do grupo, que não é um item. */
export const tiposDeCitacao: Readonly<Record<Citacao["tipo"], { rotulo: string; tela: Tela }>> = {
  ...tiposDeItem,
  [INVENTARIO_DO_GRUPO]: { rotulo: "Campanha", tela: "personagens" },
};

/** Como uma citação aparece em uma lista. O `id` é o do Marcador, se o link estiver em um. */
export function descreverCitacao(citacao: Citacao) {
  const { tipo, id, nome } = citacao;
  const marcador = "marcador" in citacao && citacao.marcador;
  return marcador
    ? { id: marcador.id, nome: marcador.titulo, detalhe: `Marcador no Mapa ${nome}` }
    : { id, nome, detalhe: tiposDeCitacao[tipo].rotulo };
}

/** Como um resultado da busca geral aparece. O `id` é o do Marcador, se for um. */
export function descreverAchado(achado: AchadoNaBusca) {
  const { id, nome, detalhe } = "detalhe" in achado ? achado : descreverCitacao(achado);
  const original = "nomeOriginal" in achado && achado.nomeOriginal !== nome && achado.nomeOriginal;
  const detalhes = [detalhe, original, achado.distincao].filter(Boolean);
  return { id, nome, detalhe: detalhes.join(" · ") };
}
