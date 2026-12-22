<script lang="ts">
  import { tick } from "svelte";
  import { consultarItem } from "./abrir-resumo";
  import { obterBarra } from "./barra.svelte";
  import Icone from "./Icone.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import SugestoesDeItens, { andarNasSugestoes } from "./SugestoesDeItens.svelte";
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

  let campo: HTMLInputElement;
  let busca = $state("");
  let aberta = $state(false);
  let marcada = $state(0);
  let erro = $state("");
  const sugestoes = $derived(
    aberta ? ler((consultas) => consultas.sugestoesParaMarcador(id, busca)) : [],
  );
  // A lista pode encolher por uma mudança em outro lugar.
  const escolhida = $derived(Math.min(marcada, sugestoes.length - 1));

  function sugerir(): void {
    aberta = true;
    marcada = 0;
    erro = "";
    void mostrarSugestoes();
  }

  /** A lista abre abaixo do campo e pode passar do pé da barra. */
  async function mostrarSugestoes(): Promise<void> {
    await tick();
    for (const alvo of [`${grupo}-sugestoes`, `${grupo}-sugestoes-${escolhida}`]) {
      document.getElementById(alvo)?.scrollIntoView({ block: "nearest" });
    }
  }

  function ligar(item: string): void {
    const resultado = acoes.ligarMarcador(id, item);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    busca = "";
    aberta = false;
  }

  function desligar(item: string): void {
    acoes.desligarMarcador(id, item);
    // O botão clicado some junto com o link.
    campo.focus();
  }

  function aoTeclar(evento: KeyboardEvent): void {
    if (evento.isComposing) return;
    const { key } = evento;
    if (!aberta) {
      if (key !== "ArrowDown") return;
      sugerir();
    } else if (key === "Escape") {
      aberta = false;
    } else if (key === "Enter" && sugestoes.length > 0) {
      ligar(sugestoes[escolhida]!.id);
    } else {
      const outra = sugestoes.length > 0 ? andarNasSugestoes(key, escolhida, sugestoes.length) : null;
      if (outra === null) return;
      marcada = outra;
      void mostrarSugestoes();
    }
    evento.preventDefault();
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
  <div class="novo">
    <input
      type="text"
      role="combobox"
      aria-label="Ligar a um item"
      placeholder="Ligar a um item…"
      autocomplete="off"
      aria-autocomplete="list"
      aria-expanded={sugestoes.length > 0}
      aria-controls={sugestoes.length > 0 ? `${grupo}-sugestoes` : undefined}
      aria-activedescendant={sugestoes.length > 0 ? `${grupo}-sugestoes-${escolhida}` : undefined}
      bind:this={campo}
      bind:value={busca}
      oninput={sugerir}
      onclick={sugerir}
      onkeydown={aoTeclar}
      onblur={() => (aberta = false)}
    />
    {#if sugestoes.length > 0}
      <SugestoesDeItens
        id={`${grupo}-sugestoes`}
        rotulo="Itens para ligar"
        itens={sugestoes}
        marcada={escolhida}
        aoEscolher={ligar}
      />
    {/if}
  </div>
  <p role="status">
    {#if aberta && sugestoes.length === 0}
      {busca.trim() ? "Nenhum outro item com esse nome." : "Não há outro item para ligar."}
    {/if}
  </p>
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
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

  small,
  p {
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

  .novo {
    --y: calc(100% + 0.25rem);

    position: relative;
  }

  input {
    width: 100%;
  }

  p {
    margin: 0;
  }

  p.aviso {
    color: inherit;
  }
</style>
