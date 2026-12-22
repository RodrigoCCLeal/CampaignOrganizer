<script lang="ts">
  import type { PcDoEncontro } from "../regras";
  import { obterRegras } from "./regras";

  let { id, pcs }: { id: string; pcs: readonly PcDoEncontro[] } = $props();

  const { acoes } = obterRegras();
</script>

<fieldset>
  <legend>PCs que participam</legend>
  {#each pcs as { id: pc, nome, nivel, participa } (pc)}
    <label>
      <input
        type="checkbox"
        checked={participa}
        onchange={({ currentTarget }) =>
          acoes.escolherPcDoEncontro(id, pc, currentTarget.checked)}
      />
      <span>
        {nome}
        <small>{nivel === null ? "sem nível na Ficha" : `${nivel}º nível`}</small>
      </span>
    </label>
  {:else}
    <p>Esta Campanha ainda não tem PCs. Crie-os em Personagens, com o nível na Ficha.</p>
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
