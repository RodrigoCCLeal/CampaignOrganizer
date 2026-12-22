<script lang="ts">
  import type { Condicao, EstadoDescrito } from "../regras";
  import CampoDeNumero from "./CampoDeNumero.svelte";
  import { obterRegras } from "./regras";

  /** O que muda em jogo na Ficha de um Personagem. */
  let { id, estado }: { id: string; estado: EstadoDescrito } = $props();

  const { acoes, ler } = obterRegras();
  const condicoes = $derived(ler((consultas) => consultas.condicoes()));

  function alternar(condicao: Condicao): void {
    const marcadas = estado.condicoes;
    acoes.alterarEstado(id, {
      condicoes: marcadas.includes(condicao)
        ? marcadas.filter((outra) => outra !== condicao)
        : [...marcadas, condicao],
    });
  }
</script>

<section aria-label="Estado atual">
  <div class="pv">
    <CampoDeNumero
      rotulo={estado.pvMaximos === null ? "PV atuais" : `PV atuais, de ${estado.pvMaximos}`}
      valor={estado.pvAtuais}
      maximo={estado.pvMaximos ?? undefined}
      aoMudar={(pvAtuais) => acoes.alterarEstado(id, { pvAtuais: pvAtuais ?? Number.NaN })}
    />
    <CampoDeNumero
      rotulo="PV temporários"
      valor={estado.pvTemporarios}
      aoMudar={(pvTemporarios) =>
        acoes.alterarEstado(id, { pvTemporarios: pvTemporarios ?? Number.NaN })}
    />
  </div>
  <fieldset>
    <legend>Condições</legend>
    {#each condicoes as { valor, rotulo } (valor)}
      <label>
        <input
          type="checkbox"
          checked={estado.condicoes.includes(valor)}
          onchange={() => alternar(valor)}
        />
        {rotulo}
      </label>
    {/each}
  </fieldset>
</section>

<style>
  section {
    display: grid;
    gap: 1rem;
    padding: 0.75rem 1rem 1rem;
    border: 1px solid var(--divisoria);
    border-radius: 4px;
    background: var(--superficie);
  }

  .pv {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(10rem, 14rem));
    align-items: start;
    gap: 1rem;
  }

  fieldset {
    flex-wrap: wrap;
    gap: 0.375rem 1.25rem;
  }

  label {
    white-space: nowrap;
  }
</style>
