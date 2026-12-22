<script lang="ts">
  import { onMount } from "svelte";
  import type { TextoFormatado } from "../regras";
  import { obterRegras } from "./regras";
  import { consultaDeLink, linkDe, TextoNoDom } from "./texto-no-dom";

  interface Props {
    texto: TextoFormatado;
    /** O identificador do item está em `data-link`. */
    aoAbrirLink: (link: HTMLElement) => void;
  }

  let { texto, aoAbrirLink }: Props = $props();

  const { ler } = obterRegras();
  let area: HTMLElement;
  let noDom: TextoNoDom;

  onMount(() => {
    noDom = new TextoNoDom(area, consultaDeLink(ler));
  });

  // Refaz-se a cada mudança na Campanha: um item citado pode ter mudado de nome.
  $effect(() => {
    noDom.desenhar(texto);
    noDom.atualizarLinks();
  });

  function abrir(evento: Event): void {
    const link = linkDe(evento);
    if (link) aoAbrirLink(link);
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (os links, dentro, recebem o foco) -->
<div
  class="texto-formatado"
  bind:this={area}
  onclick={abrir}
  onkeydown={(evento) => evento.key === "Enter" && abrir(evento)}
></div>
