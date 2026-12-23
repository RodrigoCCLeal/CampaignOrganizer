<script lang="ts">
  import CombateEmAndamento from "./CombateEmAndamento.svelte";
  import NovoCombate from "./NovoCombate.svelte";
  import { obterRegras } from "./regras";

  /** `encontro` é o de onde preparar um Combate novo; `null` se de nenhum. */
  let { encontro }: { encontro: string | null } = $props();

  const { ler } = obterRegras();
  const combate = $derived(ler((consultas) => consultas.combate()));
</script>

{#if combate}<CombateEmAndamento {combate} />{:else}<NovoCombate {encontro} />{/if}
