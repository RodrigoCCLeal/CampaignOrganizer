<script lang="ts">
  import { consultarItem } from "./abrir-resumo";
  import { obterBarra } from "./barra.svelte";
  import Icone from "./Icone.svelte";
  import Imagem from "./Imagem.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import TextoParaLer from "./TextoParaLer.svelte";
  import { tiposDeItem } from "./tipos-de-item";

  /** De qualquer tipo. O que mostrar de cada um vem pronto das regras. */
  let { id }: { id: string } = $props();

  const { ler } = obterRegras();
  const navegacao = obterNavegacao();
  const barra = obterBarra();
  const resumo = $derived(ler((consultas) => consultas.resumo(id)));

  const volta = $derived.by(() => {
    const anterior = barra.anterior?.props.id;
    if (typeof anterior !== "string") return null;
    const marcador = ler((consultas) => consultas.marcador(anterior))?.marcador;
    return marcador
      ? `Voltar ao Marcador “${marcador.titulo}”`
      : `Voltar a “${ler((consultas) => consultas.nomeDoLink(anterior))}”`;
  });
</script>

<div class="acoes">
  {#if volta}
    <button type="button" onclick={() => barra.voltar()}>
      <Icone nome="voltar" />
      <span>{volta}</span>
    </button>
  {/if}
  {#if resumo}
    {const { tela } = $derived(tiposDeItem[resumo.tipo])}
    {#if navegacao.atual.tela !== tela || navegacao.atual.item !== id}
      <button type="button" onclick={() => navegacao.abrir(tela, id)}>
        <Icone nome="abrir" />
        Abrir tela completa
      </button>
    {/if}
  {/if}
</div>

{#if resumo}
  <article aria-label={resumo.nome}>
    <header>
      <h3>{resumo.nome}</h3>
      <p>{tiposDeItem[resumo.tipo].rotulo}</p>
    </header>
    {#if resumo.dados.length > 0}
      <dl>
        {#each resumo.dados as { rotulo, valor } (rotulo)}
          <div>
            <dt>{rotulo}:</dt>
            <dd>{valor}</dd>
          </div>
        {/each}
      </dl>
    {/if}
    {#if resumo.imagem}<Imagem imagem={resumo.imagem} alt={`Imagem de ${resumo.nome}`} />{/if}
    <TextoParaLer texto={resumo.texto} aoAbrirLink={(link) => consultarItem(barra, link)} />
  </article>
{:else}
  <p>Item excluído. Se ele ainda estiver na Lixeira, restaure-o para vê-lo de novo.</p>
{/if}

<style>
  /* À vista mesmo no fim de um texto longo. */
  .acoes {
    position: sticky;
    top: 0;
    z-index: 1;
    display: grid;
    gap: 0.5rem;
    padding: 0.5rem 0;
    background: var(--superficie);
  }

  .acoes button {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    text-align: left;
  }

  /* Um título enorme não pode tomar a barra. */
  .acoes span {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }

  article {
    --altura-maxima-da-imagem: 14rem;

    display: grid;
    gap: 0.75rem;
    min-width: 0;
    margin-top: 0.5rem;
  }

  article > :global(.aviso),
  h3,
  p,
  dl,
  dd {
    margin: 0;
  }

  h3 {
    font-family: "Alegreya", serif;
    font-size: 1.5rem;
    font-weight: 600;
    line-height: 1.2;
  }

  p {
    color: var(--texto-discreto);
  }

  dl {
    display: grid;
    gap: 0.25rem;
  }

  dl div {
    display: flex;
    flex-wrap: wrap;
    column-gap: 0.375rem;
  }

  dt {
    font-weight: 600;
  }

  dd {
    min-width: 0;
  }
</style>
