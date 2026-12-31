<script lang="ts">
  import type { LendariasNoCombate } from "../../../regras";
  import { obterRegras } from "../../regras";
  import type { Fazer } from "../../telas-do-sistema";

  /** Um clique soma o custo da ação. Passar do limite não é impedido. */
  interface Props {
    participante: string;
    nome: string;
    lendarias: LendariasNoCombate;
    fazer: Fazer;
  }

  let { participante, nome, lendarias, fazer }: Props = $props();

  const { acoes } = obterRegras();
  const { quantidade, usadas, opcoes } = $derived(lendarias);

  const marcar = (total: number) => fazer(() => acoes.marcarAcoesLendarias(participante, total));
</script>

<p>
  Uma por vez, no fim do turno de outra criatura. Voltam no começo do turno dele.
  {#if usadas > quantidade}<strong>Passou do limite de {quantidade}.</strong>{/if}
</p>
<div role="group" aria-label={`Usar uma ação lendária de ${nome}`}>
  <!-- A ordem é a do Inimigo, e dois nomes podem ser iguais. -->
  {#each opcoes as { nome, custo }, indice (indice)}
    <button type="button" onclick={() => marcar(usadas + custo)}>
      {nome}{#if custo > 1}{" "}<small>custa {custo}</small>{/if}
    </button>
  {/each}
  {#if usadas > 0}
    <button type="button" aria-label={`Devolver uma ação lendária de ${nome}`} onclick={() => marcar(usadas - 1)}>
      Devolver 1
    </button>
  {/if}
</div>

<style>
  p {
    margin: 0;
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  strong {
    color: var(--destaque);
    font-weight: 600;
  }

  div {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }

  button {
    padding: 0.25rem 0.625rem;
  }

  small {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
