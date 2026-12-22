import type { Barra } from "./barra.svelte";
import ResumoDoItem from "./ResumoDoItem.svelte";

/** Mostra o resumo do item de `data-link` por cima do que está na barra, com volta para o link. */
export function consultarItem(barra: Barra, link: HTMLElement): void {
  barra.aprofundar(ResumoDoItem, { id: link.dataset.link! }, link);
}
