<script lang="ts">
  import type { CampoDeDado } from "../regras";

  /** O que os dados físicos deram. As regras conferem e somam o bônus. */
  interface Props {
    campos: readonly CampoDeDado[];
    /** Devolve se os valores serviram. */
    aoDigitar: (valores: readonly number[]) => boolean;
  }

  let { campos, aoDigitar }: Props = $props();

  let valores = $state<(number | null | undefined)[]>([]);
  let formulario: HTMLFormElement;

  function enviar(evento: SubmitEvent): void {
    evento.preventDefault();
    // Um campo em branco é recusado pelas regras, que dizem qual.
    const serviram = aoDigitar(campos.map((_, indice) => valores[indice] ?? NaN));
    if (serviram) valores = [];
    formulario.querySelector("input")?.focus();
  }
</script>

<form class="digitados" novalidate bind:this={formulario} onsubmit={enviar}>
  {#each campos as { rotulo, minimo, maximo }, indice (indice)}
    <label>
      {rotulo}
      <input type="number" min={minimo} max={maximo} bind:value={valores[indice]} />
    </label>
  {/each}
  <button type="submit" class="principal">Somar bônus</button>
</form>

<style>
  .digitados {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
  }

  .digitados label {
    grid-template-columns: auto 5rem;
    align-items: center;
    width: auto;
  }
</style>
