<script lang="ts">
  import type { CombateDescrito } from "../regras";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";

  /** O Combate em andamento na tela Início, com a volta a ele. */
  let { combate }: { combate: CombateDescrito } = $props();

  const { ler } = obterRegras();
  const navegacao = obterNavegacao();
  const ordem = $derived(ler((consultas) => consultas.combateNaTela()).ordem);
  const atual = $derived(combate.participantes.find(({ id }) => id === combate.atual));
</script>

<section aria-labelledby="titulo-do-combate">
  <div>
    <h2 id="titulo-do-combate">
      Combate em andamento{combate.nome === null ? "" : `: ${combate.nome}`}
    </h2>
    <p>
      {#if atual}
        <strong>Rodada {combate.rodada}</strong> · Turno de {atual.nome}
      {:else}
        <strong>{ordem.antesDoPrimeiroTurno}</strong> · O primeiro turno ainda não começou.
      {/if}
    </p>
  </div>
  <button type="button" class="principal" onclick={() => navegacao.abrir("combate")}>
    Retomar Combate
  </button>
</section>

<style>
  section {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1.5rem;
    padding: 1rem 1.25rem;
    border: 2px solid var(--destaque);
    border-radius: 6px;
    background: var(--superficie);
  }

  div {
    display: grid;
    flex: 1 1 16rem;
    gap: 0.25rem;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  h2,
  p {
    margin: 0;
  }
</style>
