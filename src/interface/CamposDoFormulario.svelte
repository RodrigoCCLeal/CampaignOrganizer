<script lang="ts">
  import { camposVisiveis, mudarCampo, type Campo, type Rascunho } from "../regras";
  import CampoDoFormulario from "./CampoDoFormulario.svelte";

  interface Props {
    campos: readonly Campo[];
    valores: Rascunho;
    /** Recebe todos os valores, com a mudança. */
    aoMudar: (valores: Rascunho) => void;
  }

  let { campos, valores, aoMudar }: Props = $props();

  const visiveis = $derived(camposVisiveis(campos, valores));
</script>

<div class="campos">
  {#each visiveis as campo (campo.chave)}
    <CampoDoFormulario
      {campo}
      valor={valores[campo.chave]}
      aoMudar={(valor) => aoMudar(mudarCampo(campos, valores, campo.chave, valor))}
    />
  {/each}
</div>

<style>
  .campos {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(11rem, 100%), 1fr));
    align-items: start;
    gap: 0.75rem 1rem;
    min-width: 0;
  }
</style>
