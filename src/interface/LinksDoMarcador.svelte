<script lang="ts">
  import { consultarItem } from "./abrir-resumo";
  import { obterBarra } from "./barra.svelte";
  import CampoDeItens from "./CampoDeItens.svelte";
  import Icone from "./Icone.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import { descreverItem } from "./tipos-de-item";

  /** Os itens ligados ao Marcador fora do texto das anotações. */
  let { id, links }: { id: string; links: readonly string[] } = $props();

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const barra = obterBarra();
  const grupo = $props.id();

  const ligados = $derived(
    ler((consultas) =>
      links.map((link) => ({
        link,
        nome: consultas.nomeDoLink(link),
        item: consultas.item(link),
        aviso: consultas.avisoDoLink(link),
      })),
    ),
  );

  let campo: CampoDeItens;

  function desligar(item: string): void {
    acoes.desligarMarcador(id, item);
    // O botão clicado some junto com o link.
    campo.focar();
  }
</script>

<section aria-labelledby={`${grupo}-titulo`}>
  <span id={`${grupo}-titulo`}>Links</span>
  {#if ligados.length > 0}
    <ul>
      {#each ligados as { link, nome, item, aviso } (link)}
        <li>
          {#if item}
            {const { rotulo, tela } = $derived(descreverItem(item))}
            <button
              type="button"
              class="resumo"
              data-link={link}
              onclick={({ currentTarget }) => consultarItem(barra, currentTarget)}
            >
              {nome}
              <small>{rotulo}</small>
            </button>
            <button
              type="button"
              class="icone"
              aria-label={`Abrir a tela completa de ${nome}`}
              title="Abrir tela completa"
              onclick={() => navegacao.abrir(tela, link)}
            >
              <Icone nome="abrir" />
            </button>
          {:else}
            <span
              class={["sem-item", { ausente: aviso?.situacao === "ausente" }]}
              title={aviso?.mensagem}>{nome}</span
            >
          {/if}
          <button
            type="button"
            class="icone"
            aria-label={`Retirar o link para ${nome}`}
            title="Retirar link"
            onclick={() => desligar(link)}
          >
            <Icone nome="fechar" />
          </button>
        </li>
      {/each}
    </ul>
  {/if}
  <CampoDeItens
    bind:this={campo}
    rotulo="Ligar a um item"
    procurar={(busca) => ler((consultas) => consultas.sugestoesParaMarcador(id, busca))}
    semNome="Nenhum outro item com esse nome."
    semItens="Não há outro item para ligar."
    aoEscolher={(item) => acoes.ligarMarcador(id, item)}
  />
</section>

<style>
  section {
    display: grid;
    gap: 0.375rem;
    min-width: 0;
  }

  ul {
    display: grid;
    gap: 0.375rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }

  .resumo {
    display: grid;
    flex: 1;
    min-width: 0;
    padding: 0.25rem 0.625rem;
    line-height: 1.25;
    text-align: left;
    overflow-wrap: anywhere;
  }

  small {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  .icone {
    padding: 0.375rem;
    border-color: transparent;
    background: none;
  }

  .sem-item {
    flex: 1;
    min-width: 0;
    padding: 0.5rem 0.75rem;
    color: var(--texto-discreto);
    font-style: italic;
    text-decoration: line-through;
  }

  .ausente {
    text-decoration: none;
  }
</style>
