<script lang="ts">
  import type { TextoFormatado } from "../regras";
  import EdicaoDoItem from "./EdicaoDoItem.svelte";
  import EfeitosDoItem from "./EfeitosDoItem.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import TextoParaLer from "./TextoParaLer.svelte";

  /** De qualquer tipo. O que mostrar de cada um vem pronto das regras. */
  let { id }: { id: string } = $props();

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const edicao = navegacao.lembrar("edicao", { aberta: false });
  const item = $derived(ler((consultas) => consultas.itemDaBiblioteca(id)));
  let erro = $state("");

  function duplicar(): void {
    const copia = acoes.duplicarNaBiblioteca(id);
    erro = copia.ok ? "" : copia.erro.mensagem;
    if (copia.ok) navegacao.abrir("biblioteca", copia.id);
  }
</script>

{#snippet textoDoItem(texto: TextoFormatado)}
  <!-- O texto da Biblioteca não tem links. -->
  <TextoParaLer {texto} aoAbrirLink={() => undefined} />
{/snippet}

{#if item}
  <article>
    <header>
      <div class="titulo">
        <h1>{item.nome}</h1>
        {#if item.proprio && !edicao.aberta}
          <button type="button" onclick={() => (edicao.aberta = true)}>Editar</button>
        {/if}
        <button type="button" onclick={duplicar}>Duplicar</button>
      </div>
      {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
      {#if item.proprio}<p class="discreto">Conteúdo próprio</p>{/if}
      {#if item.nomeOriginal !== item.nome}
        <p class="discreto" lang="en">{item.nomeOriginal}</p>
      {/if}
      <p><em>{item.descricao}</em></p>
    </header>

    {#if edicao.aberta}
      <EdicaoDoItem {id} tipo={item.tipo} aoConcluir={() => (edicao.aberta = false)} />
    {:else}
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
                {#each item.tabela.colunas as coluna, indice (indice)}<th scope="col">{coluna}</th>{/each}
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
    {/if}

    <footer>
      {#if item.referencia}<p>Referência: {item.referencia}</p>{/if}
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
    grid-template-columns: minmax(0, 1fr);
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

  .titulo {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
    margin-top: 1.25rem;
  }

  h1 {
    flex: 1 0 12rem;
    min-width: 0;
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
