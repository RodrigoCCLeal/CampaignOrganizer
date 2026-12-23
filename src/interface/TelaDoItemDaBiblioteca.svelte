<script lang="ts">
  import CitadoEm from "./CitadoEm.svelte";
  import ConteudoDoItem from "./ConteudoDoItem.svelte";
  import EdicaoDoItem from "./EdicaoDoItem.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";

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
      <EdicaoDoItem
        campos={(rascunho) =>
          ler((consultas) => consultas.formularioDaBiblioteca(item.tipo, rascunho))}
        salvo={ler((consultas) => consultas.rascunhoDoItem(id))}
        completar={(rascunho) => acoes.completarRascunho(item.tipo, rascunho)}
        aoSalvar={(rascunho) => acoes.alterarNaBiblioteca(id, rascunho)}
        aoConcluir={() => (edicao.aberta = false)}
      />
    {:else}
      <ConteudoDoItem {id} conteudo={item} />
    {/if}

    <footer>
      {#if item.referencia}<p>Referência: {item.referencia}</p>{/if}
      {#if item.atribuicao}<p class="discreto">{item.atribuicao}</p>{/if}
    </footer>

    {#if ler((consultas) => consultas.campanhaAberta())}<CitadoEm {id} />{/if}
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
  p {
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
