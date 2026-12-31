<script lang="ts">
  import type { ParticipanteDescrito } from "../../../regras";
  import { obterRegras } from "../../regras";
  import type { Fazer } from "../../telas-do-sistema";
  import { escreverPv } from "./escrever-pv";

  interface Props {
    participante: ParticipanteDescrito;
    /** De quem deixou a luta, só os PV. */
    saiu?: boolean;
    fazer: Fazer;
  }

  let { participante, saiu = false, fazer }: Props = $props();

  const { acoes } = obterRegras();
  const { id, nome, estado, reacaoUsada } = $derived(participante);
</script>

{#if estado || !saiu}<span class="pv">{estado ? escreverPv(estado) : "PV —"}</span>{/if}
{#if !saiu}
  <button
    type="button"
    class={{ reacao: true, usada: reacaoUsada }}
    aria-pressed={reacaoUsada}
    aria-label={`Reação de ${nome} usada`}
    title={reacaoUsada ? "Reação usada: volta no começo do turno" : "Marcar a reação como usada"}
    onclick={() => fazer(() => acoes.marcarReacao(id, !reacaoUsada))}
  >
    Reação
  </button>
{/if}

<style>
  .pv {
    min-width: 6rem;
  }

  .reacao {
    padding: 0.125rem 0.5rem;
    font-size: 0.9375rem;
  }

  .usada {
    border-style: dashed;
    color: var(--texto-discreto);
    text-decoration: line-through;
  }
</style>
