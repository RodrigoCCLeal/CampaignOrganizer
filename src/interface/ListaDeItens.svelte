<script lang="ts">
  import { tick, type Snippet } from "svelte";
  import { obterNavegacao } from "./navegacao.svelte";

  interface Props {
    itens: readonly { readonly id: string; readonly nome: string; readonly detalhe: string }[];
    aoAbrir: (id: string) => void;
    /** O filtro em vigor: com outro, a lista recomeça da primeira parte. */
    filtro?: string;
    /** Ao lado de cada um, como um botão que não o abre. */
    acao?: Snippet<[id: string]>;
  }

  let { itens, aoAbrir, filtro = "", acao }: Props = $props();

  /** Com milhares de itens, criar todos de uma vez trava a tela. */
  const PARTE = 100;

  // Ao voltar para a lista, a rolagem lembrada precisa dos mesmos itens.
  const partes = obterNavegacao().lembrar("partes", { filtro: "", mostrados: PARTE });
  const mostrados = $derived(partes.filtro === filtro ? partes.mostrados : PARTE);
  const restantes = $derived(itens.length - mostrados);

  let lista: HTMLUListElement;

  async function mostrarMais(): Promise<void> {
    const primeiroNovo = mostrados;
    Object.assign(partes, { filtro, mostrados: mostrados + PARTE });
    await tick();
    lista.children[primeiroNovo]?.querySelector("button")?.focus();
  }
</script>

<ul bind:this={lista}>
  {#each itens.slice(0, mostrados) as { id, nome, detalhe } (id)}
    <li>
      <button type="button" onclick={() => aoAbrir(id)}>
        <strong>{nome}</strong>
        {#if detalhe}<span>{detalhe}</span>{/if}
      </button>
      {@render acao?.(id)}
    </li>
  {/each}
</ul>
{#if restantes > 0}
  <button type="button" class="mais" onclick={mostrarMais}>
    Mostrar mais {Math.min(restantes, PARTE)} de {restantes} {restantes === 1 ? "restante" : "restantes"}
  </button>
{/if}

<style>
  ul {
    display: grid;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }

  li button {
    display: grid;
    flex: 1;
    gap: 0.25rem;
    /* O que a ação disser depois vai para a linha de baixo. */
    min-width: 60%;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .mais {
    justify-self: center;
    margin-top: 0.75rem;
  }

  span {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
