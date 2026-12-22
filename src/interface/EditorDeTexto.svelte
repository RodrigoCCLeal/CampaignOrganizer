<script lang="ts">
  import { onMount, tick } from "svelte";
  import { EdicaoDeTexto, type Selecao, type TextoFormatado } from "../regras";
  import Icone from "./Icone.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import { TextoNoDom } from "./texto-no-dom";
  import { tiposDeItem } from "./tipos-de-item";

  interface Props {
    rotulo: string;
    texto: TextoFormatado;
    /** Chamado a cada mudança. Guarde o texto recebido como está. */
    aoMudar: (texto: TextoFormatado) => void;
  }

  let { rotulo, texto, aoMudar }: Props = $props();

  /** Só para copiar e colar dentro do app; os outros programas recebem texto puro. */
  const TIPO_DA_COPIA = "application/x-campaign-organizer";

  /** Espaço, em pixels, entre o cursor e a borda da área que rola. */
  const FOLGA = 16;

  const { ler } = obterRegras();
  const navegacao = obterNavegacao();
  const id = $props.id();

  // svelte-ignore state_referenced_locally (o $effect abaixo acompanha as mudanças)
  const edicao = new EdicaoDeTexto(texto);
  // svelte-ignore state_referenced_locally
  let conhecido = texto;
  let area: HTMLElement;
  let moldura: HTMLElement;
  let formatacao: HTMLElement;
  let sugeridos = $state<HTMLElement>();
  let noDom: TextoNoDom;
  let compondo = false;

  let negrito = $state(false);
  let tipo = $state(edicao.tipo);
  let busca = $state<string | null>(null);
  let marcada = $state(0);
  const sugestoes = $derived(
    busca === null ? [] : ler((consultas) => consultas.sugestoesDeLink(busca!)),
  );
  // A lista pode encolher por uma mudança em outro lugar.
  const escolhida = $derived(Math.min(marcada, sugestoes.length - 1));

  onMount(() => {
    noDom = new TextoNoDom(area, (item) =>
      ler((consultas) => ({
        nome: consultas.nomeDoLink(item),
        existe: consultas.item(item) !== null,
      })),
    );
    noDom.desenhar(edicao.texto);
  });

  // Refaz-se a cada mudança na Campanha: um item citado pode ter mudado de nome.
  $effect(() => {
    if (texto !== conhecido) {
      conhecido = texto;
      edicao.trocar(texto);
      if (!compondo) mostrar();
    }
    if (!compondo) noDom.atualizarLinks();
  });

  function lerSelecao(): void {
    const selecao = noDom.lerSelecao();
    if (!selecao) return;
    edicao.selecionar(selecao);
    acompanhar();
  }

  /** O que os botões e as sugestões mostram. */
  function acompanhar(): void {
    negrito = edicao.negrito;
    tipo = edicao.tipo;
    if (edicao.buscaDeLink === busca) return;
    busca = edicao.buscaDeLink;
    marcada = 0;
    if (busca !== null) void posicionarSugestoes();
  }

  function mostrar(): void {
    noDom.desenhar(edicao.texto);
    if (area.contains(document.activeElement)) noDom.selecionar(edicao.selecao);
    acompanhar();
  }

  /** Toda edição passa por aqui. */
  function editar(mudanca: () => void): void {
    const antes = edicao.texto;
    mudanca();
    area.focus({ preventScroll: true });
    mostrar();
    rolarAteOCursor();
    if (edicao.texto === antes) return;
    conhecido = edicao.texto;
    aoMudar(conhecido);
  }

  /** O navegador só rola sozinho quando é ele que escreve. */
  function rolarAteOCursor(): void {
    let rolavel = area.parentElement;
    while (rolavel && !/auto|scroll/.test(getComputedStyle(rolavel).overflowY)) {
      rolavel = rolavel.parentElement;
    }
    if (!rolavel) return;
    const cursor = noDom.areaDoCursor(edicao.selecao);
    const visivel = rolavel.getBoundingClientRect();
    // A barra de formatação cobre o alto do texto.
    const acima = cursor.top - (visivel.top + formatacao.offsetHeight + FOLGA);
    const abaixo = cursor.bottom - (visivel.bottom - FOLGA);
    if (acima < 0) rolavel.scrollTop += acima;
    else if (abaixo > 0) rolavel.scrollTop += abaixo;
  }

  async function posicionarSugestoes(): Promise<void> {
    await tick();
    if (!sugeridos) return;
    const cursor = noDom.areaDoCursor(edicao.selecao);
    const origem = moldura.getBoundingClientRect();
    sugeridos.style.setProperty("--x", `${cursor.left - origem.left}px`);
    sugeridos.style.setProperty("--y", `${cursor.bottom - origem.top}px`);
    sugeridos.scrollIntoView({ block: "nearest" });
  }

  function aoEscrever(evento: InputEvent): void {
    // Acentos no Ubuntu e outros métodos de entrada: o texto só vale quando a composição termina.
    if (compondo || evento.inputType.includes("Composition")) return;
    evento.preventDefault();
    lerSelecao();
    const { inputType } = evento;
    const recebido = evento.data ?? evento.dataTransfer?.getData("text/plain") ?? "";

    if (inputType === "insertText") {
      const variasLinhas = /[\r\n]/.test(recebido);
      if (recebido) editar(() => (variasLinhas ? edicao.colar(recebido) : edicao.digitar(recebido)));
    } else if (inputType === "insertReplacementText") {
      editar(() => edicao.colar(recebido, lerAlvo(evento)));
    } else if (inputType === "insertParagraph" || inputType === "insertLineBreak") {
      editar(() => edicao.quebrar());
    } else if (inputType.startsWith("delete") && inputType !== "deleteByDrag") {
      // Uma palavra ou linha inteira: o navegador diz até onde vai.
      const alvo = inputType.startsWith("deleteContent") ? undefined : lerAlvo(evento);
      editar(() => edicao.apagar(inputType.endsWith("Forward") ? "depois" : "antes", alvo));
    }
  }

  function lerAlvo(evento: InputEvent): Selecao | undefined {
    const [alvo] = evento.getTargetRanges();
    if (!alvo) return undefined;
    const ancora = noDom.posicaoDe(alvo.startContainer, alvo.startOffset);
    const foco = noDom.posicaoDe(alvo.endContainer, alvo.endOffset);
    return ancora && foco ? { ancora, foco } : undefined;
  }

  function aoComecarComposicao(): void {
    lerSelecao();
    compondo = true;
  }

  function aoTerminarComposicao(evento: CompositionEvent): void {
    compondo = false;
    noDom.redesenhar();
    editar(() => {
      if (evento.data) edicao.digitar(evento.data);
    });
  }

  function aoTeclar(evento: KeyboardEvent): void {
    if (evento.isComposing) return;
    const link = linkDe(evento);
    if (link && evento.key === "Enter") {
      evento.preventDefault();
      abrir(link);
    } else if (sugestoes.length > 0 && !evento.ctrlKey && navegarNasSugestoes(evento.key)) {
      evento.preventDefault();
    } else if (evento.ctrlKey && !evento.altKey && atalho(evento)) {
      evento.preventDefault();
    }
  }

  function navegarNasSugestoes(tecla: string): boolean {
    if (tecla === "ArrowDown") marcada = (escolhida + 1) % sugestoes.length;
    else if (tecla === "ArrowUp") marcada = (escolhida || sugestoes.length) - 1;
    else if (tecla === "Enter") citar(sugestoes[escolhida]!.id);
    else if (tecla === "Escape") {
      edicao.dispensarSugestoes();
      acompanhar();
    } else return false;
    return true;
  }

  function atalho(evento: KeyboardEvent): boolean {
    const tecla = evento.key.toLowerCase();
    if (tecla === "z" && !evento.shiftKey) editar(() => edicao.desfazer());
    else if (tecla === "y" || tecla === "z") editar(() => edicao.refazer());
    else if (tecla === "b") formatar(() => edicao.alternarNegrito());
    else return false;
    return true;
  }

  function formatar(mudanca: () => void): void {
    lerSelecao();
    editar(mudanca);
  }

  function citar(item: string): void {
    editar(() => edicao.inserirLink(item));
  }

  function linkDe(evento: Event): string | undefined {
    const alvo = evento.target instanceof Element ? evento.target : null;
    return alvo?.closest<HTMLElement>("[data-link][role=link]")?.dataset.link;
  }

  function abrir(citado: string): void {
    const item = ler((consultas) => consultas.item(citado));
    if (item) navegacao.abrir(tiposDeItem[item.tipo].tela, item.id);
  }

  function aoClicar(evento: MouseEvent): void {
    const link = linkDe(evento);
    if (link) abrir(link);
    else if (evento.detail === 3) selecionarSoALinha();
  }

  /** O clique triplo do navegador vai até o começo da linha seguinte, que seria juntada a esta. */
  function selecionarSoALinha(): void {
    const selecao = noDom.lerSelecao();
    if (!selecao || selecao.foco.deslocamento > 0) return;
    const { bloco } = selecao.ancora;
    if (selecao.foco.bloco !== bloco + 1) return;
    edicao.selecionar({ ancora: selecao.ancora, foco: { bloco, deslocamento: Infinity } });
    noDom.selecionar(edicao.selecao);
    acompanhar();
  }

  function aoCopiar(evento: ClipboardEvent): void {
    lerSelecao();
    const copiado = edicao.selecionado;
    // Sem seleção, a área de transferência fica como está.
    if (copiado.length === 0) return;
    evento.preventDefault();
    evento.clipboardData?.setData("text/plain", ler((consultas) => consultas.textoPuro(copiado)));
    evento.clipboardData?.setData(TIPO_DA_COPIA, ler((consultas) => consultas.copia(copiado)));
    if (evento.type === "cut") editar(() => edicao.apagar("antes"));
  }

  /** De fora, só o texto puro: nenhuma marcação entra. */
  function aoColar(evento: ClipboardEvent): void {
    evento.preventDefault();
    lerSelecao();
    const copia = evento.clipboardData?.getData(TIPO_DA_COPIA) ?? "";
    const puro = evento.clipboardData?.getData("text/plain") ?? "";
    editar(() => edicao.colar(ler((consultas) => consultas.textoDaCopia(copia)) ?? puro));
  }

  /** Um clique fora do texto não pode tirar dele o foco e a seleção. */
  function manterFoco(evento: Event): void {
    evento.preventDefault();
  }
</script>

<svelte:document onselectionchange={() => compondo || lerSelecao()} />

<div class="campo">
  <span id={`${id}-rotulo`}>{rotulo}</span>
  <div class="moldura" bind:this={moldura}>
    <div
      class="formatacao"
      role="group"
      aria-label={`Formatação: ${rotulo}`}
      bind:this={formatacao}
    >
      <button
        type="button"
        aria-label="Título"
        title="Título"
        aria-pressed={tipo === "titulo"}
        onmousedown={manterFoco}
        onclick={() => formatar(() => edicao.alternarTipo("titulo"))}
      >
        <Icone nome="titulo" />
      </button>
      <button
        type="button"
        aria-label="Lista"
        title="Lista"
        aria-pressed={tipo === "lista"}
        onmousedown={manterFoco}
        onclick={() => formatar(() => edicao.alternarTipo("lista"))}
      >
        <Icone nome="lista" />
      </button>
      <button
        type="button"
        aria-label="Negrito"
        title="Negrito (Ctrl+B)"
        aria-pressed={negrito}
        onmousedown={manterFoco}
        onclick={() => formatar(() => edicao.alternarNegrito())}
      >
        <Icone nome="negrito" />
      </button>
    </div>
    <div
      class="texto"
      role="textbox"
      tabindex="0"
      aria-multiline="true"
      aria-labelledby={`${id}-rotulo`}
      aria-autocomplete="list"
      aria-controls={sugestoes.length > 0 ? `${id}-sugestoes` : undefined}
      aria-activedescendant={sugestoes.length > 0 ? `${id}-${escolhida}` : undefined}
      contenteditable="true"
      bind:this={area}
      onbeforeinput={aoEscrever}
      onkeydown={aoTeclar}
      onclick={aoClicar}
      onmousedown={(evento) => linkDe(evento) && manterFoco(evento)}
      oncompositionstart={aoComecarComposicao}
      oncompositionend={aoTerminarComposicao}
      oncopy={aoCopiar}
      oncut={aoCopiar}
      onpaste={aoColar}
      ondragstart={manterFoco}
      ondrop={manterFoco}
      onblur={() => {
        edicao.dispensarSugestoes();
        acompanhar();
      }}
    ></div>
    {#if sugestoes.length > 0}
      <ul id={`${id}-sugestoes`} role="listbox" aria-label="Itens para citar" bind:this={sugeridos}>
        {#each sugestoes as { tipo, id: item, nome }, indice (item)}
          <!-- svelte-ignore a11y_click_events_have_key_events (o teclado escolhe a partir do texto) -->
          <li
            id={`${id}-${indice}`}
            role="option"
            aria-selected={indice === escolhida}
            onmousedown={manterFoco}
            onclick={() => citar(item)}
          >
            {nome}
            <span>{tiposDeItem[tipo].rotulo}</span>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</div>

<style>
  .campo {
    display: grid;
    gap: 0.375rem;
    min-width: 0;
  }

  .moldura {
    position: relative;
    min-width: 0;
    border: 1px solid var(--borda);
    border-radius: 4px;
    background: var(--superficie);
  }

  .moldura:has(.texto:focus-visible) {
    outline: 2px solid var(--destaque);
    outline-offset: 2px;
  }

  .formatacao {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    gap: 0.25rem;
    padding: 0.25rem;
    border-bottom: 1px solid var(--divisoria);
    border-radius: 4px 4px 0 0;
    background: var(--superficie);
  }

  .formatacao button {
    padding: 0.375rem;
    border-color: transparent;
  }

  .formatacao button:hover {
    border-color: var(--destaque);
  }

  [aria-pressed="true"] {
    background: var(--selecionado);
  }

  .texto {
    /* Quem mostra o editor em pouco espaço pode reduzir. */
    min-height: var(--altura-minima-do-texto, 24rem);
    padding: 0.5rem 0.75rem;
    line-height: 1.5;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    cursor: text;
  }

  .texto:focus-visible {
    outline: none;
  }

  /* O conteúdo é criado por TextoNoDom, sem a classe que o Svelte dá aos elementos. */
  .texto :global(:is(p, h2, li)) {
    margin: 0;
  }

  .texto :global(h2) {
    line-height: 1.3;
  }

  .texto :global(:not(h2) + h2) {
    margin-top: 0.75rem;
  }

  .texto :global(li) {
    margin-left: 1.25rem;
  }

  .texto :global([data-link]) {
    border-radius: 2px;
    color: var(--destaque);
    text-decoration: underline;
    text-underline-offset: 0.15em;
    cursor: pointer;
  }

  .texto :global(.negrito) {
    font-weight: bold;
  }

  .texto :global(.sem-item) {
    color: var(--texto-discreto);
    font-style: italic;
    text-decoration: line-through;
    cursor: text;
  }

  ul {
    position: absolute;
    top: var(--y, 0);
    left: clamp(0px, var(--x, 0px), 100% - min(20rem, 100%));
    z-index: 2;
    box-sizing: border-box;
    width: min(20rem, 100%);
    margin: 0;
    padding: 0.25rem;
    border: 1px solid var(--borda);
    border-radius: 4px;
    background: var(--superficie);
    list-style: none;
  }

  li {
    display: flex;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.375rem 0.5rem;
    border-radius: 2px;
    overflow-wrap: anywhere;
    cursor: pointer;
  }

  li:hover,
  li[aria-selected="true"] {
    background: var(--selecionado);
  }

  li span {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
