<script lang="ts">
  import type { TextoFormatado } from "../regras";
  import EfeitosDoItem from "./EfeitosDoItem.svelte";
  import { obterRegras } from "./regras";
  import TextoParaLer from "./TextoParaLer.svelte";

  /** De qualquer tipo. O que mostrar de cada um vem pronto das regras. */
  let { id }: { id: string } = $props();

  const { ler } = obterRegras();
  const item = $derived(ler((consultas) => consultas.itemDaBiblioteca(id)));
</script>

{#snippet textoDoItem(texto: TextoFormatado)}
  <!-- O texto de um Pacote não tem links. -->
  <TextoParaLer {texto} aoAbrirLink={() => undefined} />
{/snippet}

{#if item}
  <article>
    <header>
      <h1>{item.nome}</h1>
      <p class="discreto" lang="en">{item.nomeOriginal}</p>
      <p><em>{item.descricao}</em></p>
    </header>

    <dl class="dados">
      {#each item.dados as { rotulo, valor } (rotulo)}
        <div>
          <dt>{rotulo}:</dt>
          <dd>{valor}</dd>
        </div>
      {/each}
    </dl>

    {#if item.atributos.length > 0}
      <dl class="atributos" aria-label="Atributos">
        {#each item.atributos as { nome, valor, modificador } (nome)}
          <div>
            <dt>{nome}</dt>
            <dd>{valor} ({modificador})</dd>
          </div>
        {/each}
      </dl>
    {/if}

    {#if item.texto.length > 0}{@render textoDoItem(item.texto)}{/if}

    {#if item.tabela}
      <div class="tabela">
        <table>
          <caption>{item.tabela.titulo}</caption>
          <thead>
            <tr>
              {#each item.tabela.colunas as coluna (coluna)}<th scope="col">{coluna}</th>{/each}
            </tr>
          </thead>
          <tbody>
            {#each item.tabela.linhas as [primeira, ...outras], indice (indice)}
              <tr>
                <th scope="row">{primeira}</th>
                {#each outras as valor, coluna (coluna)}<td>{valor}</td>{/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}

    {#each item.secoes as { titulo, texto, efeitos, itens } (titulo)}
      <section aria-label={titulo}>
        <h2>{titulo}</h2>
        {#if texto.length > 0}{@render textoDoItem(texto)}{/if}
        {#if efeitos?.length}<EfeitosDoItem {efeitos} />{/if}
        {#each itens as caracteristica, indice (indice)}
          <div>
            <h3>{caracteristica.nome}</h3>
            {@render textoDoItem(caracteristica.texto)}
            {#if caracteristica.efeitos?.length}
              <EfeitosDoItem efeitos={caracteristica.efeitos} />
            {/if}
          </div>
        {/each}
      </section>
    {/each}

    <footer>
      <p>Referência: {item.referencia}</p>
      {#if item.atribuicao}<p class="discreto">{item.atribuicao}</p>{/if}
    </footer>
  </article>
{:else}
  <h1>Biblioteca</h1>
  <p>Este item não está na Biblioteca.</p>
{/if}

<style>
  article {
    display: grid;
    gap: 1.25rem;
    max-width: 45rem;
    overflow-wrap: anywhere;
  }

  h1,
  h2,
  h3,
  p,
  dl,
  dd {
    margin: 0;
  }

  h1 {
    margin-top: 1.25rem;
  }

  h3 {
    font-size: 1rem;
  }

  .dados {
    display: grid;
    gap: 0.25rem;
  }

  .dados dt,
  .dados dd {
    display: inline;
  }

  dt {
    font-weight: 600;
  }

  .atributos {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(6.5rem, 1fr));
    gap: 0.75rem;
    padding: 0.75rem 0;
    border-block: 1px solid var(--divisoria);
    text-align: center;
  }

  /* Uma classe conjuradora tem mais de dez colunas: se não couberem, só a tabela rola. */
  .tabela {
    overflow-x: auto;
    overflow-wrap: normal;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.875rem;
  }

  caption {
    padding-bottom: 0.25rem;
    font-weight: 600;
    text-align: left;
  }

  th,
  td {
    padding: 0.25rem 0.375rem;
    border-bottom: 1px solid var(--divisoria);
    text-align: center;
    vertical-align: top;
  }

  /* As características do nível. */
  th:nth-child(3),
  td:nth-child(3) {
    text-align: left;
  }

  section {
    display: grid;
    gap: 0.75rem;
  }

  h2 {
    padding-bottom: 0.25rem;
    border-bottom: 1px solid var(--divisoria);
  }

  footer {
    display: grid;
    gap: 0.5rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--divisoria);
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
