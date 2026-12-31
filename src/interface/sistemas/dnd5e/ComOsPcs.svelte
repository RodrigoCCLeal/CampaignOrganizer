<script lang="ts">
  import { obterRegras } from "../../regras";
  import Descanso from "./Descanso.svelte";
  import XpDoGrupo from "./XpDoGrupo.svelte";

  /** O descanso e, em uma Campanha por XP, o que os PCs ganham juntos. */
  let { ids }: { ids: readonly string[] } = $props();

  const { ler } = obterRegras();
  const porXp = $derived(ler((consultas) => consultas.campanhaAberta())?.evolucao === "xp");
</script>

<Descanso {ids} grupo />
{#if porXp}<XpDoGrupo {ids} />{/if}
