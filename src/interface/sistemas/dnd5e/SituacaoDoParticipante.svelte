<script lang="ts">
  import type { ParticipanteDescrito } from "../../../regras";
  import type { Fazer } from "../../telas-do-sistema";
  import CondicoesDoParticipante from "./CondicoesDoParticipante.svelte";

  /** O que ele sofre. Sem nada, o texto que estava aberto se fecha, e não volta com a próxima condição. */
  let { participante, fazer }: { participante: ParticipanteDescrito; fazer: Fazer } = $props();

  const { condicoes, concentracao, lendarias, morte } = $derived(participante);
</script>

{#if condicoes.length > 0 || concentracao !== null || lendarias !== null || morte !== null}
  <CondicoesDoParticipante {participante} {fazer} />
{/if}
