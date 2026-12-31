<script lang="ts">
  import type { XpDescrito } from "../../../regras";
  import CampoDeNumero from "../../CampoDeNumero.svelte";
  import { obterNavegacao } from "../../navegacao.svelte";
  import { obterRegras } from "../../regras";

  /** O XP de um PC, na Ficha dele. */
  interface Props {
    id: string;
    xp: XpDescrito;
    aoSubirDeNivel: () => void;
  }

  let { id, xp, aoSubirDeNivel }: Props = $props();

  const { acoes } = obterRegras();
  const ganho = obterNavegacao().lembrar<{ quantidade: number | null }>("xp", { quantidade: null });
  const base = $props.id();
  let erro = $state("");

  function dar(sinal: 1 | -1): void {
    const { quantidade } = ganho;
    if (quantidade === null || quantidade <= 0) {
      erro = "Digite quanto XP, em um número inteiro maior que zero.";
      return;
    }
    const resultado = acoes.darXp({ [id]: sinal * quantidade });
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    // Em branco, um segundo clique não repete o XP.
    if (resultado.ok) ganho.quantidade = null;
  }
</script>

<section aria-labelledby={`${base}-titulo`}>
  <h3 id={`${base}-titulo`}>XP</h3>
  {#if xp.aviso}
    <p class="aviso informacao" role="status">
      {xp.aviso}
      <button type="button" class="principal" onclick={aoSubirDeNivel}>Subir de nível</button>
    </p>
  {/if}
  <div class="campos">
    <CampoDeNumero
      rotulo="XP total"
      valor={xp.xp}
      aoMudar={(total) => acoes.definirXp(id, total)}
    />
    <div class="ganho" role="group" aria-label="Dar ou retirar XP">
      <label>
        XP a dar ou retirar
        <input type="number" min="1" bind:value={ganho.quantidade} />
      </label>
      <button type="button" onclick={() => dar(1)}>Dar XP</button>
      <button type="button" onclick={() => dar(-1)}>Retirar XP</button>
    </div>
  </div>
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
  {#if xp.observacao || xp.progresso}
    <p class="discreto">{[xp.observacao, xp.progresso].filter(Boolean).join(" ")}</p>
  {/if}
</section>

<style>
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.75rem;
  }

  .campos {
    display: flex;
    flex-wrap: wrap;
    align-items: start;
    gap: 1rem;
  }

  .campos > :global(div) {
    flex: 0 1 12rem;
  }

  .campos > .ganho {
    display: flex;
    flex: 1 1 22rem;
    flex-wrap: wrap;
    align-items: end;
    gap: 0.5rem;
  }

  .ganho label {
    flex: 0 1 11rem;
    width: auto;
    white-space: nowrap;
  }

  h3,
  p {
    margin: 0;
  }

  .aviso button {
    flex-shrink: 0;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
