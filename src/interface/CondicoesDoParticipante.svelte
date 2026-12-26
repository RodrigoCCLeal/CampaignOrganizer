<script lang="ts">
  import type { ParticipanteDescrito, Resultado } from "../regras";
  import { obterRegras } from "./regras";
  import TextoParaLer from "./TextoParaLer.svelte";

  /** O que ele sofre e a magia em que se concentra. Um clique abre o texto e o que fazer com cada um. */
  interface Props {
    participante: ParticipanteDescrito;
    fazer: (acao: () => Resultado) => void;
  }

  let { participante, fazer }: Props = $props();

  const { acoes, ler } = obterRegras();
  const base = $props.id();
  const { id, nome, condicoes, concentracao } = $derived(participante);

  /** Um por vez, para a linha não crescer demais. */
  let aberta = $state<string | null>(null);
  const daAberta = $derived(condicoes.find(({ condicao }) => condicao === aberta));
  const texto = $derived(
    daAberta && ler((consultas) => consultas.condicoes()).find(({ valor }) => valor === daAberta.condicao)?.texto,
  );
  const mostra = $derived(daAberta !== undefined || (aberta === "concentracao" && concentracao !== null));
</script>

{#snippet etiqueta(qual: string, rotulo: string, prazo: string | null, acabou: boolean)}
  <button
    type="button"
    class={{ acabou }}
    aria-expanded={aberta === qual}
    aria-controls={aberta === qual ? `${base}-texto` : undefined}
    onclick={() => (aberta = aberta === qual ? null : qual)}
  >
    {rotulo}{#if prazo !== null}: <strong>{prazo}</strong>{/if}
  </button>
{/snippet}

<div class="etiquetas" role="group" aria-label={`Condições de ${nome}`}>
  {#if concentracao}
    {@render etiqueta(
      "concentracao",
      concentracao.magia === null ? "Concentração" : `Concentração em ${concentracao.magia}`,
      null,
      false,
    )}
  {/if}
  {#each condicoes as { condicao, nome, prazo, acabou } (condicao)}
    {@render etiqueta(condicao, nome, prazo, acabou)}
  {/each}
</div>

{#if mostra}
  <div class="texto" id={`${base}-texto`}>
    {#if daAberta}
      <!-- O texto de uma condição não tem links. -->
      {#if texto}{#key daAberta.condicao}<TextoParaLer {texto} aoAbrirLink={() => undefined} />{/key}{/if}
      <p>Texto do SRD 5.1. A licença está na tela da Biblioteca.</p>
      <button
        type="button"
        aria-label={`Tirar de ${nome}: ${daAberta.nome}`}
        onclick={() => fazer(() => acoes.tirarCondicaoNoCombate(id, daAberta.condicao))}
      >
        Tirar a condição
      </button>
    {:else}
      <p>
        Cada dano sofrido pede um teste de resistência de Constituição para mantê-la, com CD 10 ou metade do
        dano, a que for maior. Ela também acaba com 0 PV, ao ficar incapacitado ou ao se concentrar em outra
        magia.
      </p>
      <button
        type="button"
        aria-label={`Encerrar a concentração de ${nome}`}
        onclick={() => fazer(() => acoes.encerrarConcentracao(id))}
      >
        Encerrar a concentração
      </button>
    {/if}
  </div>
{/if}

<style>
  .etiquetas {
    display: flex;
    flex: 1 0 100%;
    flex-wrap: wrap;
    gap: 0.375rem;
    min-width: 0;
  }

  .etiquetas button {
    flex-shrink: 1;
    min-width: 0;
    padding: 0.125rem 0.625rem;
    border-radius: 1rem;
    font-size: 0.9375rem;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .etiquetas [aria-expanded="true"] {
    background: var(--fundo);
  }

  .etiquetas .acabou {
    border-color: var(--destaque);
    color: var(--destaque);
  }

  strong {
    font-weight: 600;
  }

  .texto {
    display: grid;
    flex: 1 0 100%;
    justify-items: start;
    gap: 0.5rem;
    min-width: 0;
    padding: 0.25rem 0.625rem 0.5rem;
  }

  p {
    margin: 0;
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
