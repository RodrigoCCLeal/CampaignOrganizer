<script lang="ts">
  import type { NovaFicha } from "../regras";
  import ConteudoDoItem from "./ConteudoDoItem.svelte";
  import EdicaoDoItem from "./EdicaoDoItem.svelte";
  import { lerEscolha, type FichaEscolhida } from "./escolha-da-ficha";
  import EscolhaDaFicha from "./EscolhaDaFicha.svelte";
  import EstadoAtual from "./EstadoAtual.svelte";
  import FichaCompleta from "./FichaCompleta.svelte";
  import { abrirCriacaoGuiada } from "./guia-da-criacao";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";

  let { id }: { id: string } = $props();

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const edicao = navegacao.lembrar("edicao", { aberta: false });
  const escolha = navegacao.lembrar<FichaEscolhida>("ficha", {
    origem: "do-zero",
    inimigo: "",
    busca: "",
  });

  const ficha = $derived(ler((consultas) => consultas.ficha(id)));
  const ehNpc = $derived(ler((consultas) => consultas.personagem(id))?.tipo === "npc");
  const titulo = $props.id();
  let cabecalho = $state<HTMLElement>();
  let erro = $state("");

  /** Para quem volta da criação guiada, que toma o lugar da Ficha. */
  export function focar(): void {
    cabecalho?.scrollIntoView();
    cabecalho?.focus({ preventScroll: true });
  }

  function usar(nova: NovaFicha): void {
    const resultado = acoes.escolherFicha(id, nova);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
  }
</script>

{#if ficha}
  <section aria-labelledby={titulo}>
    <header>
      <h2 id={titulo} tabindex="-1" bind:this={cabecalho}>
        {ficha.tipo === "simples" ? "Ficha simples" : "Ficha completa"}
      </h2>
      {#if ficha.tipo === "simples" && !edicao.aberta}
        <button type="button" onclick={() => (edicao.aberta = true)}>Editar Ficha</button>
        <button type="button" onclick={() => usar({ tipo: "completa" })}>Usar Ficha completa</button>
      {:else if ficha.tipo === "completa"}
        <button type="button" onclick={() => abrirCriacaoGuiada(navegacao)}>Criação guiada</button>
      {/if}
    </header>

    {#if ficha.tipo === "simples"}
      <p><em>{ficha.descricao}</em></p>
      <EstadoAtual {id} estado={ficha.estado} />
      {#if edicao.aberta}
        <EdicaoDoItem
          campos={() => ler((consultas) => consultas.formularioDaFicha())}
          salvo={ler((consultas) => consultas.rascunhoDaFicha(id))}
          aoSalvar={(rascunho) => acoes.alterarFichaSimples(id, rascunho)}
          aoConcluir={() => (edicao.aberta = false)}
        />
      {:else}
        <ConteudoDoItem {id} conteudo={ficha} />
      {/if}
      {#if ficha.atribuicao}<p class="discreto">{ficha.atribuicao}</p>{/if}
    {:else}
      <FichaCompleta {id} {ficha} />
      {#if ficha.simplesGuardada}
        <p>
          A Ficha simples dele está guardada, como estava.
          {#if !ehNpc}Para usá-la de novo, volte o Tipo para NPC.{/if}
        </p>
        {#if ehNpc}
          <button type="button" onclick={() => usar({ tipo: "simples" })}>
            Usar a Ficha simples guardada
          </button>
        {/if}
      {:else if ehNpc}
        <EscolhaDaFicha {escolha} soSimples />
        <button type="button" onclick={() => usar(lerEscolha(escolha))}>Criar Ficha simples</button>
      {/if}
    {/if}
    {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
  </section>
{/if}

<style>
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
    padding-top: 1rem;
    border-top: 1px solid var(--divisoria);
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
  }

  h2 {
    flex: 1 0 10rem;
    scroll-margin-top: 1rem;
  }

  /* Recebe o foco só por programa. */
  h2:focus-visible {
    outline: none;
  }

  h2,
  p {
    margin: 0;
  }

  section > button {
    justify-self: start;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
