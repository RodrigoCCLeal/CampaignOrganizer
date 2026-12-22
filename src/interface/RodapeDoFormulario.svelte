<script lang="ts">
  import type { Snippet } from "svelte";

  /** O erro e os botões de um formulário longo, sempre à vista. */
  let { erro, children }: { erro: string; children: Snippet } = $props();
</script>

<div>
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
  {@render children()}
</div>

<style>
  /* A margem desconta o espaço que a área central deixa embaixo. */
  div {
    position: sticky;
    bottom: -2rem;
    z-index: 2;
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 0.5rem 0.75rem;
    margin-bottom: -2rem;
    padding: 0.75rem 0;
    border-top: 1px solid var(--divisoria);
    background: var(--fundo);
  }

  .aviso {
    flex-basis: 100%;
    box-sizing: border-box;
    margin: 0;
  }
</style>
