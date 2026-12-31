<script lang="ts">
  import type { Snippet } from "svelte";

  /** Os botões do alto de um resumo. O texto que pode ser longo vai em um `span`. */
  let { children }: { children: Snippet } = $props();
</script>

<div class="acoes">{@render children()}</div>

<style>
  /* À vista mesmo no fim de um texto longo. */
  .acoes {
    position: sticky;
    top: 0;
    z-index: 1;
    display: grid;
    gap: 0.5rem;
    padding: 0.5rem 0;
    background: var(--superficie);
  }

  .acoes > :global(button) {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    text-align: left;
  }

  /* Um título enorme não pode tomar a barra. */
  .acoes > :global(button > span) {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
</style>
