<script lang="ts">
  import type { DetalhesDoItem, TextoFormatado } from "../regras";
  import EfeitosDoItem from "./EfeitosDoItem.svelte";
  import { obterRegras } from "./regras";
  import RolagensOferecidas from "./RolagensOferecidas.svelte";
  import TextoParaLer from "./TextoParaLer.svelte";

  /** Os dados de um item da Biblioteca ou de uma Ficha simples, prontos das regras. */
  interface Props {
    /** O do item ou o do Personagem dono da Ficha. */
    id: string;
    conteudo: Pick<DetalhesDoItem, "dados" | "atributos" | "rolagens" | "texto" | "tabela" | "secoes">;
  }

  let { id, conteudo }: Props = $props();

  const { ler } = obterRegras();
</script>

{#snippet textoDoItem(texto: TextoFormatado)}
  <!-- Nem os textos da Biblioteca nem os de uma Ficha têm links. -->
  <TextoParaLer {texto} aoAbrirLink={() => undefined} />
{/snippet}

<div class="conteudo">
  <dl class="dados">
    {#each conteudo.dados as { rotulo, valor } (rotulo)}
      <div>
        <dt>{rotulo}:</dt>
        <dd>{valor}</dd>
      </div>
    {/each}
  </dl>

  {#if conteudo.atributos.length > 0}
    <dl class="atributos" aria-label={ler((consultas) => consultas.nomeDosAtributos())}>
      {#each conteudo.atributos as { nome, valor, modificador } (nome)}
        <div>
          <dt>{nome}</dt>
          <dd>{valor} ({modificador})</dd>
        </div>
      {/each}
    </dl>
  {/if}

  {#each conteudo.rolagens ?? [] as { titulo, itens } (titulo)}
    <section aria-label={titulo}>
      <h2>{titulo}</h2>
      <RolagensOferecidas de={id} grupo={titulo} rolagens={itens} />
    </section>
  {/each}

  {#if conteudo.texto.length > 0}{@render textoDoItem(conteudo.texto)}{/if}

  {#if conteudo.tabela}
    <div class="tabela">
      <table>
        <caption>{conteudo.tabela.titulo}</caption>
        <thead>
          <tr>
            {#each conteudo.tabela.colunas as coluna, indice (indice)}<th scope="col">{coluna}</th>{/each}
          </tr>
        </thead>
        <tbody>
          {#each conteudo.tabela.linhas as [primeira, ...outras], indice (indice)}
            <tr>
              <th scope="row">{primeira}</th>
              {#each outras as valor, coluna (coluna)}<td>{valor}</td>{/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}

  {#each conteudo.secoes as { titulo, texto, efeitos, itens } (titulo)}
    <section aria-label={titulo}>
      <h2>{titulo}</h2>
      {#if texto.length > 0}{@render textoDoItem(texto)}{/if}
      {#if efeitos?.length}<EfeitosDoItem {efeitos} />{/if}
      {#each itens as caracteristica, indice (indice)}
        <div>
          <h3>{caracteristica.nome}</h3>
          {@render textoDoItem(caracteristica.texto)}
          {#if caracteristica.rolagens}
            <RolagensOferecidas de={id} grupo={caracteristica.nome} rolagens={caracteristica.rolagens} />
          {/if}
          {#if caracteristica.efeitos?.length}
            <EfeitosDoItem efeitos={caracteristica.efeitos} />
          {/if}
        </div>
      {/each}
    </section>
  {/each}
</div>

<style>
  .conteudo {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
    overflow-wrap: anywhere;
  }

  h2,
  h3,
  dl,
  dd {
    margin: 0;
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
</style>
