<script lang="ts">
  import type { EncontroNoSistema } from "../regras";
  import { obterRegras } from "./regras";
  import { obterTelas } from "./telas-do-sistema";

  let { id, pcs }: { id: string; pcs: EncontroNoSistema["pcs"] } = $props();

  const { acoes } = obterRegras();
  const { detalheDoPc, semPcs } = obterTelas().encontro;
</script>

<fieldset>
  <legend>PCs que participam</legend>
  {#each pcs as descrito (descrito.id)}
    {const { id: pc, nome, participa } = $derived(descrito)}
    {const detalhe = $derived(detalheDoPc(descrito))}
    <label>
      <input
        type="checkbox"
        checked={participa}
        onchange={({ currentTarget }) =>
          acoes.escolherPcDoEncontro(id, pc, currentTarget.checked)}
      />
      <span>
        {nome}
        {#if detalhe}<small>{detalhe}</small>{/if}
      </span>
    </label>
  {:else}
    <p>{semPcs}</p>
  {/each}
</fieldset>

<style>
  fieldset {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.5rem;
  }

  legend {
    font-family: "Alegreya", serif;
    font-size: 1.375rem;
    font-weight: 600;
  }

  label {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    overflow-wrap: anywhere;
  }

  small,
  p {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  p {
    margin: 0;
  }
</style>
