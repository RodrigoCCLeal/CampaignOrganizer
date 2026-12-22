<script lang="ts">
  import { onMount, type Snippet } from "svelte";
  import { obterNavegacao } from "./navegacao.svelte";

  let { children }: { children: Snippet } = $props();

  // Estrutura.svelte recria este componente a cada lugar; a rolagem de cada um é lembrada.
  const rolagem = obterNavegacao().lembrar("rolagem", { topo: 0 });
  let area: HTMLElement | null = null;

  onMount(() => {
    if (!area) return;
    area.scrollTop = rolagem.topo;
    // Se o elemento com foco saiu junto com a tela anterior, o teclado segue nesta.
    if (document.activeElement === document.body) area.focus({ preventScroll: true });
  });

  /** Ao trocar de tela, um último evento pode vir depois de a área sair. */
  function lembrarRolagem(): void {
    if (area) rolagem.topo = area.scrollTop;
  }
</script>

<main tabindex="-1" bind:this={area} onscroll={lembrarRolagem}>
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
