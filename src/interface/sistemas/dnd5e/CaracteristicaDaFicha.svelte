<script lang="ts">
  import type { TextoDaFicha } from "../../../regras";
  import TextoParaLer from "../../TextoParaLer.svelte";

  /** Uma Ficha de nível alto tem dezenas: o texto só é desenhado quando aberto. */
  let { nome, texto, aberta = $bindable(false) }: TextoDaFicha & { aberta?: boolean } = $props();
</script>

<details bind:open={aberta}>
  <summary>{nome}</summary>
  <!-- O texto de um item da Biblioteca não tem links. -->
  {#if aberta}<TextoParaLer {texto} aoAbrirLink={() => undefined} />{/if}
</details>

<style>
  details {
    min-width: 0;
    padding: 0.25rem 0;
    border-bottom: 1px solid var(--divisoria);
    overflow-wrap: anywhere;
  }

  summary {
    cursor: pointer;
  }
</style>
