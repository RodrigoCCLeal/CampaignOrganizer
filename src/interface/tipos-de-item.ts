import type { Citacao, TipoDeItem } from "../regras";
import type { Tela } from "./navegacao.svelte";

/** Como cada tipo de item aparece em links e citações, e a tela que o abre. */
export const tiposDeItem: Readonly<Record<TipoDeItem, { rotulo: string; tela: Tela }>> = {
  nota: { rotulo: "Nota", tela: "notas" },
  personagem: { rotulo: "Personagem", tela: "personagens" },
  mapa: { rotulo: "Mapa", tela: "mapas" },
};

/** Como uma citação aparece em uma lista. O `id` é o do Marcador, se o link estiver em um. */
export function descreverCitacao({ tipo, id, nome, marcador }: Citacao) {
  return marcador
    ? { id: marcador.id, nome: marcador.titulo, detalhe: `Marcador no Mapa ${nome}` }
    : { id, nome, detalhe: tiposDeItem[tipo].rotulo };
}
