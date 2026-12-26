<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ConteudoDoResumo } from "../regras";
  import { consultarItem } from "./abrir-resumo";
  import { obterBarra } from "./barra.svelte";
  import EfeitosDoItem from "./EfeitosDoItem.svelte";
  import Imagem from "./Imagem.svelte";
  import RolagensOferecidas from "./RolagensOferecidas.svelte";
  import TextoParaLer from "./TextoParaLer.svelte";

  /** O que mostrar de um item ou Participante na barra lateral. Vem pronto das regras. */
  interface Props {
    /** O id de quem rola: o do item ou o do Participante. */
    de: string;
    nome: string;
    /** Como "Nota" ou "Inimigo, ND 1". */
    rotulo: string;
    conteudo: ConteudoDoResumo;
    /** Logo abaixo do nome. */
    children?: Snippet;
  }

  let { de, nome, rotulo, conteudo, children }: Props = $props();

  const barra = obterBarra();
</script>

<article aria-label={nome}>
  <header>
    <h3>{nome}</h3>
    <p>{rotulo}</p>
    {@render children?.()}
    {#if conteudo.descricao}<p><em>{conteudo.descricao}</em></p>{/if}
  </header>
  {#if conteudo.dados.length > 0}
    <dl>
      <!-- Duas armas iguais dão dois dados com o mesmo rótulo. -->
      {#each conteudo.dados as { rotulo, valor }, indice (indice)}
        <div>
          <dt>{rotulo}:</dt>
          <dd>{valor}</dd>
        </div>
      {/each}
    </dl>
  {/if}
  {#each conteudo.rolagens ?? [] as { titulo, itens } (titulo)}
    <!-- Fechadas: são muitas, e as ações vêm antes. -->
    <details>
      <summary>{titulo}</summary>
      <RolagensOferecidas {de} grupo={titulo} rolagens={itens} />
    </details>
  {/each}
  {#if conteudo.imagem}<Imagem imagem={conteudo.imagem} alt={`Imagem de ${nome}`} />{/if}
  {#each conteudo.secoes ?? [] as { titulo, texto, efeitos, itens } (titulo)}
    <section aria-label={titulo}>
      <h4>{titulo}</h4>
      <TextoParaLer {texto} aoAbrirLink={(link) => consultarItem(barra, link)} />
      {#if efeitos?.length}<EfeitosDoItem {efeitos} />{/if}
      {#each itens as item, indice (indice)}
        <div>
          <h5>{item.nome}</h5>
          <TextoParaLer texto={item.texto} aoAbrirLink={(link) => consultarItem(barra, link)} />
          {#if item.rolagens}
            <RolagensOferecidas {de} grupo={item.nome} rolagens={item.rolagens} />
          {/if}
          {#if item.efeitos?.length}<EfeitosDoItem efeitos={item.efeitos} />{/if}
        </div>
      {/each}
    </section>
  {/each}
  {#if conteudo.secoes?.length && conteudo.texto.length > 0}
    <h4>{conteudo.tituloDoTexto}</h4>
  {/if}
  <TextoParaLer texto={conteudo.texto} aoAbrirLink={(link) => consultarItem(barra, link)} />
  {#if conteudo.rodape?.length}
    <footer>
      {#each conteudo.rodape as linha (linha)}<p>{linha}</p>{/each}
    </footer>
  {/if}
</article>

<style>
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

  summary {
    font-weight: 600;
    cursor: pointer;
  }
</style>
