<script lang="ts">
  import { tick } from "svelte";
  import type { AchadoNaBusca } from "../regras";
  import { abrirMarcador } from "./abrir-marcador";
  import { obterBarra } from "./barra.svelte";
  import Icone from "./Icone.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import { andarNasSugestoes } from "./SugestoesDeItens.svelte";
  import { descreverAchado, descreverItem } from "./tipos-de-item";

  /** O diálogo de `Ctrl+K`, que acha e abre qualquer item. Uma vez só, em `Estrutura.svelte`. */
  const { ler } = obterRegras();
  const navegacao = obterNavegacao();
  const barra = obterBarra();
  const id = $props.id();

  let dialogo: HTMLDialogElement;
  let campo = $state<HTMLInputElement>();
  let botaoDeFechar = $state<HTMLButtonElement>();
  let aberta = $state(false);
  let busca = $state("");
  let marcada = $state(0);
  /** O navegador devolve o foco ao fechar, mas não o cursor. */
  let devolverCursor = () => {};
  /** Selecionar o texto do campo e soltar o mouse fora não fecha. */
  let apertouFora = false;

  const temCampanha = $derived(ler((consultas) => consultas.campanhaAberta()) !== null);
  const { achados, total } = $derived(ler((consultas) => consultas.buscaGeral(busca)));
  // A lista pode encolher por uma mudança que terminou agora.
  const escolhida = $derived(Math.min(marcada, achados.length - 1));

  const situacao = $derived.by(() => {
    if (!busca.trim()) {
      return temCampanha
        ? "Digite parte do nome de um Personagem, Mapa, Marcador, Nota, Encontro ou item da Biblioteca."
        : "Sem Campanha aberta, a busca só encontra itens da Biblioteca. Digite parte do nome.";
    }
    if (total === 0) {
      return temCampanha ? "Nada com esse nome." : "Nada com esse nome na Biblioteca.";
    }
    if (total > achados.length) {
      return `Os ${achados.length} primeiros de ${total} resultados. Digite mais do nome para chegar aos outros.`;
    }
    return total === 1 ? "1 resultado" : `${total} resultados`;
  });

  export async function abrir(): Promise<void> {
    devolverCursor = guardarCursor();
    busca = "";
    marcada = 0;
    aberta = true;
    await tick();
    dialogo.showModal();
  }

  function guardarCursor(): () => void {
    const dono = document.activeElement;
    if (dono instanceof HTMLInputElement) {
      const { selectionStart, selectionEnd, selectionDirection } = dono;
      // Um campo de número, por exemplo, não diz onde o cursor está.
      if (selectionStart === null) return () => {};
      return () =>
        dono.setSelectionRange(selectionStart, selectionEnd, selectionDirection ?? undefined);
    }
    const selecao = document.getSelection();
    if (!(dono instanceof HTMLElement && dono.isContentEditable) || !selecao?.anchorNode) {
      return () => {};
    }
    const { anchorNode, anchorOffset, focusNode, focusOffset } = selecao;
    return () => {
      if (!focusNode || !dono.contains(anchorNode) || !dono.contains(focusNode)) return;
      selecao.setBaseAndExtent(anchorNode, anchorOffset, focusNode, focusOffset);
    };
  }

  function fechar(): void {
    dialogo.close();
    aberta = false;
    devolverCursor();
  }

  function escolher(achado: AchadoNaBusca): void {
    // Antes, para o foco não voltar depois ao que estava aberto.
    fechar();
    const marcador = "marcador" in achado && achado.marcador;
    const noMapa = marcador && ler((consultas) => consultas.marcador(marcador.id));
    if (noMapa) {
      abrirMarcador(navegacao, barra, noMapa.mapa.id, noMapa.marcador);
      return;
    }
    navegacao.abrir(descreverItem(achado).tela, achado.id);
    // O foco pode ter ficado no menu ou na barra lateral, e o Mestre pediu para ver o item.
    void tick().then(() => document.querySelector("main")?.focus({ preventScroll: true }));
  }

  /**
   * Antes de todos: nenhum campo nem o WebView usa o atalho, e o Esc daqui não chega à tela, que
   * poderia cancelar algo em andamento.
   */
  function aoTeclarNaJanela(evento: KeyboardEvent): void {
    const { ctrlKey, altKey, shiftKey, metaKey, key } = evento;
    const ehAtalho = ctrlKey && !altKey && !shiftKey && !metaKey && key.toLowerCase() === "k";
    // Uma pergunta em outro diálogo precisa ser respondida primeiro: por cima dela, a busca não abre.
    const outroDialogo = [...document.querySelectorAll("dialog[open]")].some(
      (aberto) => aberto !== dialogo,
    );
    const podeAgir = !outroDialogo && !evento.isComposing;
    const ehDaBusca = aberta && podeAgir && (key === "Escape" || key === "Tab");
    if (!ehAtalho && !ehDaBusca) return;
    evento.preventDefault();
    evento.stopPropagation();
    if (!podeAgir) return;
    if (key === "Tab") {
      // Sozinho, o navegador ainda para uma vez fora do diálogo.
      (document.activeElement === campo ? botaoDeFechar : campo)?.focus();
    } else if (key === "Escape") {
      fechar();
    } else if (aberta) {
      campo?.select();
    } else if (!evento.repeat) {
      void abrir();
    }
  }

  function aoTeclarNoCampo(evento: KeyboardEvent): void {
    if (evento.isComposing) return;
    const outra =
      achados.length > 0 ? andarNasSugestoes(evento.key, escolhida, achados.length) : null;
    if (outra !== null) {
      evento.preventDefault();
      marcar(outra);
    } else if (evento.key === "Enter") {
      evento.preventDefault();
      const achado = achados[escolhida];
      if (achado) escolher(achado);
    }
  }

  function marcar(indice: number): void {
    marcada = indice;
    void tick().then(() =>
      document.getElementById(`${id}-${escolhida}`)?.scrollIntoView({ block: "nearest" }),
    );
  }
</script>

<svelte:window onkeydowncapture={aoTeclarNaJanela} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (o clique fora fecha; no teclado, Esc) -->
<dialog
  bind:this={dialogo}
  aria-label="Buscar na Campanha e na Biblioteca"
  onmousedown={({ target }) => (apertouFora = target === dialogo)}
  onclick={({ target }) => apertouFora && target === dialogo && fechar()}
  onclose={() => (aberta = dialogo.open)}
>
  {#if aberta}
    <div class="busca">
      <div class="campo">
        <!-- svelte-ignore a11y_autofocus (o diálogo é só para digitar aqui) -->
        <input
          type="text"
          role="combobox"
          autofocus
          aria-label="Buscar"
          placeholder="Buscar pelo nome, em português ou em inglês…"
          autocomplete="off"
          spellcheck="false"
          aria-autocomplete="list"
          aria-describedby={`${id}-situacao`}
          aria-expanded={achados.length > 0}
          aria-controls={achados.length > 0 ? `${id}-achados` : undefined}
          aria-activedescendant={achados.length > 0 ? `${id}-${escolhida}` : undefined}
          bind:this={campo}
          bind:value={busca}
          oninput={() => marcar(0)}
          onkeydown={aoTeclarNoCampo}
        />
        <button
          type="button"
          aria-label="Fechar busca"
          title="Fechar (Esc)"
          bind:this={botaoDeFechar}
          onclick={fechar}
        >
          <Icone nome="fechar" />
        </button>
      </div>
      <p role="status" id={`${id}-situacao`}>{situacao}</p>
      {#if achados.length > 0}
        <!-- Rola, mas o foco não sai do campo: sem o tabindex, o navegador pararia nela. -->
        <ul id={`${id}-achados`} role="listbox" aria-label="Resultados" tabindex="-1">
          {#each achados as achado, indice (descreverAchado(achado).id)}
            {const { nome, detalhe } = $derived(descreverAchado(achado))}
            <!-- svelte-ignore a11y_click_events_have_key_events (o teclado escolhe a partir do campo) -->
            <li
              id={`${id}-${indice}`}
              role="option"
              aria-selected={indice === escolhida}
              onmousedown={(evento) => evento.preventDefault()}
              onclick={() => escolher(achado)}
            >
              <strong>{nome}</strong>
              <span>{detalhe}</span>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  {/if}
</dialog>

<style>
  dialog {
    box-sizing: border-box;
    width: min(42rem, 100vw - 4rem);
    max-width: none;
    /* Sempre no mesmo lugar: a lista cresce só para baixo. */
    margin-top: 10vh;
    padding: 0;
  }

  .busca {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    box-sizing: border-box;
    max-height: 75vh;
    padding: 1rem;
  }

  .campo {
    display: flex;
    gap: 0.5rem;
  }

  input {
    flex: 1;
    min-width: 0;
  }

  p {
    margin: 0;
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  ul {
    min-height: 0;
    margin: 0;
    padding: 0;
    overflow-y: auto;
    list-style: none;
  }

  li {
    display: grid;
    padding: 0.375rem 0.75rem;
    border-radius: 4px;
    overflow-wrap: anywhere;
    cursor: pointer;
  }

  li:hover {
    background: var(--fundo);
  }

  li[aria-selected="true"] {
    background: var(--selecionado);
    /* Não só pela cor do fundo. */
    box-shadow: inset 3px 0 0 var(--destaque);
  }

  span {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
