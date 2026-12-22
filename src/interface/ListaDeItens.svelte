<script lang="ts">
  interface Props {
    itens: readonly { readonly id: string; readonly nome: string; readonly detalhe: string }[];
    aoAbrir: (id: string) => void;
  }

  let { itens, aoAbrir }: Props = $props();
</script>

<ul>
  {#each itens as { id, nome, detalhe } (id)}
    <li>
      <button type="button" onclick={() => aoAbrir(id)}>
        <strong>{nome}</strong>
        {#if detalhe}<span>{detalhe}</span>{/if}
      </button>
    </li>
  {/each}
</ul>

<style>
  ul {
    display: grid;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  button {
    display: grid;
    gap: 0.25rem;
    width: 100%;
    text-align: left;
    overflow-wrap: anywhere;
  }

  span {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
