<script lang="ts">
  import type { AdversarioDescrito, InimigoDescrito, NpcDescrito } from "../regras";
  import { obterBarra } from "./barra.svelte";
  import CampoDeItens from "./CampoDeItens.svelte";
  import CampoDeNumero from "./CampoDeNumero.svelte";
  import Icone from "./Icone.svelte";
  import { obterRegras } from "./regras";
  import ResumoDoItem from "./ResumoDoItem.svelte";

  interface Props {
    id: string;
    inimigos: readonly InimigoDescrito[];
    npcs: readonly NpcDescrito[];
  }

  let { id, inimigos, npcs }: Props = $props();

  const { acoes, ler } = obterRegras();
  const barra = obterBarra();
  const titulo = $props.id();
  let campo: CampoDeItens;

  function retirar(item: string): void {
    acoes.retirarDoEncontro(id, item);
    // O botão clicado some junto com a linha.
    campo.focar();
  }
</script>

{#snippet identificacao({ id: item, nome, detalhe }: AdversarioDescrito)}
  {#if ler((consultas) => consultas.item(item))}
    <button type="button" class="nome" onclick={() => barra.mostrar(ResumoDoItem, { id: item })}>
      {nome}
      {#if detalhe}<small>{detalhe}</small>{/if}
    </button>
  {:else}
    <span class="nome"><em>{nome}</em></span>
  {/if}
{/snippet}

{#snippet multiplicador({ id: item, contaNoMultiplicador, xp }: AdversarioDescrito)}
  {#if xp !== null}
    <label class="opcao">
      <input
        type="checkbox"
        checked={contaNoMultiplicador}
        onchange={({ currentTarget }) =>
          acoes.alterarNoEncontro(id, item, { contaNoMultiplicador: currentTarget.checked })}
      />
      Conta no multiplicador
    </label>
  {/if}
{/snippet}

{#snippet fim({ id: item, nome, motivo, sugestao }: AdversarioDescrito)}
  <button
    type="button"
    class="icone"
    aria-label={`Retirar ${nome} do Encontro`}
    title="Retirar do Encontro"
    onclick={() => retirar(item)}
  >
    <Icone nome="fechar" />
  </button>
  {#if motivo ?? sugestao}
    <p>{motivo ? `Fora da conta. ${motivo}` : sugestao}</p>
  {/if}
{/snippet}

<section aria-labelledby={titulo}>
  <h2 id={titulo}>Inimigos e NPCs</h2>
  {#if inimigos.length + npcs.length > 0}
    <ul>
      {#each inimigos as inimigo (inimigo.id)}
        <li>
          {@render identificacao(inimigo)}
          <div class="quantidade">
            <CampoDeNumero
              rotulo="Quantidade"
              valor={inimigo.quantidade}
              minimo={1}
              aoMudar={(quantidade) =>
                acoes.alterarNoEncontro(id, inimigo.id, { quantidade: quantidade ?? NaN })}
            />
          </div>
          {@render multiplicador(inimigo)}
          {@render fim(inimigo)}
        </li>
      {/each}
      {#each npcs as npc (npc.id)}
        <li>
          {@render identificacao(npc)}
          <label class="opcao">
            <input
              type="checkbox"
              checked={npc.aliado}
              onchange={({ currentTarget }) =>
                acoes.alterarNoEncontro(id, npc.id, { aliado: currentTarget.checked })}
            />
            Aliado dos PCs
          </label>
          {@render multiplicador(npc)}
          {@render fim(npc)}
        </li>
      {/each}
    </ul>
  {/if}
  <CampoDeItens
    bind:this={campo}
    rotulo="Acrescentar um Inimigo ou NPC"
    procurar={(busca) => ler((consultas) => consultas.sugestoesParaEncontro(id, busca))}
    semNome="Nenhum outro Inimigo ou NPC com esse nome."
    semItens="Não há outro Inimigo ou NPC para acrescentar."
    aoEscolher={(item) => acoes.acrescentarAoEncontro(id, item)}
  />
</section>

<style>
  section {
    display: grid;
    gap: 0.75rem;
    min-width: 0;
  }

  h2,
  p {
    margin: 0;
  }

  ul {
    display: grid;
    gap: 0.75rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
    padding-bottom: 0.75rem;
    border-bottom: 1px solid var(--divisoria);
  }

  .nome {
    display: grid;
    flex: 1 1 12rem;
    min-width: 0;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .quantidade {
    width: 9rem;
  }

  .quantidade :global(input) {
    width: 100%;
  }

  .opcao {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    white-space: nowrap;
  }

  .icone {
    padding: 0.375rem;
    border-color: transparent;
    background: none;
  }

  small,
  p {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  p {
    flex-basis: 100%;
  }
</style>
