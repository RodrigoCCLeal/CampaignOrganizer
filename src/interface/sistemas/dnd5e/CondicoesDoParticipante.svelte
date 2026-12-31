<script lang="ts">
  import type { ParticipanteDescrito } from "../../../regras";
  import { obterRegras } from "../../regras";
  import type { Fazer } from "../../telas-do-sistema";
  import TextoParaLer from "../../TextoParaLer.svelte";
  import AcoesLendarias from "./AcoesLendarias.svelte";
  import TestesContraAMorte from "./TestesContraAMorte.svelte";

  /**
   * O que ele sofre, a magia em que se concentra, as ações lendárias e os testes contra a morte. Um
   * clique abre o texto e o que fazer com cada um.
   */
  interface Props {
    participante: ParticipanteDescrito;
    fazer: Fazer;
  }

  let { participante, fazer }: Props = $props();

  const { acoes, ler } = obterRegras();
  const base = $props.id();
  const { id, nome, condicoes, concentracao, lendarias, morte } = $derived(participante);

  /** Um por vez, para a linha não crescer demais. */
  let aberta = $state<string | null>(null);
  const daAberta = $derived(condicoes.find(({ condicao }) => condicao === aberta));
  const texto = $derived(
    daAberta && ler((consultas) => consultas.condicoes()).find(({ valor }) => valor === daAberta.condicao)?.texto,
  );
  const mostra = $derived(
    daAberta !== undefined ||
      (aberta === "concentracao" && concentracao !== null) ||
      (aberta === "lendarias" && lendarias !== null) ||
      (aberta === "morte" && morte !== null),
  );
</script>

{#snippet etiqueta(qual: string, rotulo: string, prazo: string | null, destacada: boolean)}
  <button
    type="button"
    class={{ destacada }}
    aria-expanded={aberta === qual}
    aria-controls={aberta === qual ? `${base}-texto` : undefined}
    onclick={() => (aberta = aberta === qual ? null : qual)}
  >
    {rotulo}{#if prazo !== null}: <strong>{prazo}</strong>{/if}
  </button>
{/snippet}

<div class="etiquetas" role="group" aria-label={`Condições de ${nome}`}>
  {#if morte}
    {const { situacao, texto } = $derived(morte)}
    {@render etiqueta("morte", texto || "Com 0 PV", null, situacao === "caido" || situacao === "morto")}
  {/if}
  {#if lendarias}
    {const { usadas, quantidade } = $derived(lendarias)}
    {@render etiqueta("lendarias", "Ações lendárias", `${usadas} de ${quantidade} usadas`, false)}
  {/if}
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
    {:else if aberta === "lendarias" && lendarias}
      <AcoesLendarias participante={id} {nome} {lendarias} {fazer} />
    {:else if aberta === "morte" && morte}
      {#if morte.situacao === "sem-testes"}
        <p>Pela regra, um NPC morre com 0 PV. Para um NPC importante, o Mestre pode usar os testes dos PCs.</p>
        <button
          type="button"
          aria-label={`Usar testes contra a morte para ${nome}`}
          onclick={() => fazer(() => acoes.usarTestesContraAMorte(id))}
        >
          Usar testes contra a morte
        </button>
      {:else if morte.situacao === "morto"}
        <p>Uma cura comum não o levanta. Se algo o trouxer de volta à vida, aplique os PV em “Dano ou cura”.</p>
      {:else if morte.situacao === "estavel"}
        <p>Continua inconsciente e volta com 1 PV depois de 1d4 horas. Se sofrer dano, volta aos testes.</p>
      {:else}
        <p>
          Está inconsciente. No começo de cada turno dele, um d20: 10 ou mais é um sucesso. 3 sucessos o
          estabilizam, e 3 falhas o matam. O 1 são duas falhas, e o 20 o levanta com 1 PV.
        </p>
        <div class="testes">
          <TestesContraAMorte participante={id} {nome} rolagem={morte.rolagem} {fazer} />
          <button
            type="button"
            aria-label={`Estabilizar ${nome} sem rolar`}
            onclick={() => fazer(() => acoes.estabilizarNoCombate(id))}
          >
            Estabilizar
          </button>
        </div>
      {/if}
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

  .etiquetas .destacada {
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
    box-sizing: border-box;
    min-width: 0;
    padding: 0.25rem 0.625rem 0.5rem;
  }

  .testes {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }

  p {
    margin: 0;
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
