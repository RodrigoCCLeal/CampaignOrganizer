<script lang="ts">
  import { consultarItem } from "./abrir-resumo";
  import { obterBarra } from "./barra.svelte";
  import EfeitosDoItem from "./EfeitosDoItem.svelte";
  import Icone from "./Icone.svelte";
  import Imagem from "./Imagem.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import RolagensOferecidas from "./RolagensOferecidas.svelte";
  import TextoParaLer from "./TextoParaLer.svelte";
  import { descreverItem } from "./tipos-de-item";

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
    {const { tela } = $derived(descreverItem(resumo))}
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
      <p>{descreverItem(resumo).rotulo}</p>
      {#if resumo.descricao}<p><em>{resumo.descricao}</em></p>{/if}
    </header>
    {#if resumo.dados.length > 0}
      <dl>
        <!-- Duas armas iguais dão dois dados com o mesmo rótulo. -->
        {#each resumo.dados as { rotulo, valor }, indice (indice)}
          <div>
            <dt>{rotulo}:</dt>
            <dd>{valor}</dd>
          </div>
        {/each}
      </dl>
    {/if}
    {#if resumo.imagem}<Imagem imagem={resumo.imagem} alt={`Imagem de ${resumo.nome}`} />{/if}
    {#each resumo.secoes ?? [] as { titulo, texto, efeitos, itens } (titulo)}
      <section aria-label={titulo}>
        <h4>{titulo}</h4>
        <TextoParaLer {texto} aoAbrirLink={(link) => consultarItem(barra, link)} />
        {#if efeitos?.length}<EfeitosDoItem {efeitos} />{/if}
        {#each itens as item, indice (indice)}
          <div>
            <h5>{item.nome}</h5>
            <TextoParaLer texto={item.texto} aoAbrirLink={(link) => consultarItem(barra, link)} />
            {#if item.rolagens}
              <RolagensOferecidas de={id} grupo={item.nome} rolagens={item.rolagens} />
            {/if}
            {#if item.efeitos?.length}<EfeitosDoItem efeitos={item.efeitos} />{/if}
          </div>
        {/each}
      </section>
    {/each}
    {#if resumo.secoes?.length && resumo.texto.length > 0}
      <h4>{resumo.tituloDoTexto}</h4>
    {/if}
    <TextoParaLer texto={resumo.texto} aoAbrirLink={(link) => consultarItem(barra, link)} />
    {#if resumo.rodape?.length}
      <footer>
        {#each resumo.rodape as linha (linha)}<p>{linha}</p>{/each}
      </footer>
    {/if}
  </article>
{:else}
  <p>{ler((consultas) => consultas.avisoDoLink(id))?.mensagem}</p>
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
  h4,
  h5,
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

  section {
    display: grid;
    gap: 0.5rem;
  }

  footer {
    display: grid;
    gap: 0.375rem;
    padding-top: 0.5rem;
    border-top: 1px solid var(--divisoria);
    font-size: 0.875rem;
  }

  h4 {
    padding-bottom: 0.125rem;
    border-bottom: 1px solid var(--divisoria);
    font-size: 1.125rem;
  }

  h5 {
    font-size: 1rem;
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
