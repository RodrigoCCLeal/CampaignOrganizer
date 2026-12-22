<script lang="ts">
  import { onMount, type Snippet } from "svelte";
  import { obterNavegacao } from "./navegacao.svelte";

  let { children }: { children: Snippet } = $props();

  // Estrutura.svelte recria este componente a cada lugar; a rolagem de cada um é lembrada.
  const rolagem = obterNavegacao().lembrar("rolagem", { topo: 0 });
  let area: HTMLElement;

  onMount(() => {
    area.scrollTop = rolagem.topo;
    // Se o elemento com foco saiu junto com a tela anterior, o teclado segue nesta.
    if (document.activeElement === document.body) area.focus({ preventScroll: true });
  });
</script>

<main tabindex="-1" bind:this={area} onscroll={() => (rolagem.topo = area.scrollTop)}>
  {@render children()}
</main>

<style>
  main {
    flex: 1;
    min-height: 0;
    padding: 0.5rem 2rem 2rem;
    overflow-y: auto;
  }
</style>
