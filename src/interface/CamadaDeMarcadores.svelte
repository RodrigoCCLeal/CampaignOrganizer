<script lang="ts">
  import type { Enquadramento, Marcador, Vista } from "../regras";
  import { coresDeMarcador, tiposDeMarcador } from "./aparencia-do-marcador";
  import Icone from "./Icone.svelte";

  interface Props {
    marcadores: readonly Marcador[];
    /** Mostra o título ao lado de cada um. */
    nomes: boolean;
    quadro: Enquadramento;
    /** Outro objeto a cada mudança de tamanho. */
    tela: object;
    /** O que a barra lateral mostra. */
    selecionado: string | null;
    /** Os cliques passam direto para o Mapa, e o teclado não chega aos Marcadores. */
    inerte: boolean;
    aoAbrir: (id: string) => void;
    aoMudarVista: (vista: Vista) => void;
  }

  let {
    marcadores,
    nomes,
    quadro,
    tela,
    selecionado,
    inerte,
    aoAbrir,
    aoMudarVista,
  }: Props = $props();

  let camada: HTMLElement;
  let focado = $state<string | null>(null);

  /** Entre um Marcador trazido para a tela e a borda, em pixels. */
  const FOLGA = 32;

  // A barra lateral, ao abrir, estreita o Mapa: o Marcador que o Mestre está lendo não pode sumir
  // com isso. Se ele mesmo o tirou da tela, arrastando, a vista fica como está.
  let telaAnterior: object | null = null;
  let aparecia = false;
  $effect(() => {
    const aberto = marcadores.find(({ id }) => id === selecionado);
    const vista = aberto ? quadro.trazer(aberto.posicao, FOLGA) : null;
    const mudou = telaAnterior !== null && tela !== telaAnterior;
    telaAnterior = tela;
    if (vista && mudou && aparecia) aoMudarVista(vista);
    else aparecia = aberto !== undefined && vista === null;
  });

  // No arraste, só isto muda; os deslocamentos de cada Marcador dependem só do zoom.
  const canto = $derived(quadro.pontoDe({ x: 0, y: 0 }));

  /** A tecla Tab para em um Marcador só, e as setas passam pelos outros. */
  const parada = $derived(
    [focado, selecionado].find((id) => marcadores.some((marcador) => marcador.id === id)) ??
      marcadores[0]?.id,
  );

  function aoTeclar(evento: KeyboardEvent, indice: number): void {
    const ultimo = marcadores.length - 1;
    let destino: number;
    if (evento.key === "ArrowRight" || evento.key === "ArrowDown") destino = indice + 1;
    else if (evento.key === "ArrowLeft" || evento.key === "ArrowUp") destino = indice - 1;
    else if (evento.key === "Home") destino = 0;
    else if (evento.key === "End") destino = ultimo;
    else return;
    evento.preventDefault();
    const alvo = camada.querySelectorAll("button")[Math.min(Math.max(destino, 0), ultimo)];
    alvo?.focus({ preventScroll: true });
  }

  function aoFocar({ currentTarget }: { currentTarget: HTMLElement }, marcador: Marcador): void {
    focado = marcador.id;
    // Com o mouse, o Marcador já aparece, e mover o Mapa entre apertar e soltar perderia o clique.
    if (!currentTarget.matches(":focus-visible")) return;
    const vista = quadro.trazer(marcador.posicao, FOLGA);
    if (vista) aoMudarVista(vista);
  }
</script>

<div
  bind:this={camada}
  class="camada"
  inert={inerte}
  role="group"
  aria-label="Marcadores"
  style:transform={`translate(${canto.x}px, ${canto.y}px)`}
>
  {#each marcadores as marcador, indice (marcador.id)}
    {const { x, y } = $derived(quadro.deslocamentoDe(marcador.posicao))}
    {const cor = $derived(coresDeMarcador[marcador.cor])}
    <button
      type="button"
      id={`marcador-${marcador.id}`}
      class={{ selecionado: marcador.id === selecionado }}
      tabindex={marcador.id === parada ? 0 : -1}
      title={marcador.titulo}
      aria-label={`${marcador.titulo}, ${tiposDeMarcador[marcador.tipo]}`}
      aria-current={marcador.id === selecionado}
      style:transform={`translate(${x}px, ${y}px)`}
      style:background={cor.fundo}
      style:color={cor.tinta}
      onclick={() => aoAbrir(marcador.id)}
      onfocus={(evento) => aoFocar(evento, marcador)}
      onkeydown={(evento) => aoTeclar(evento, indice)}
    >
      <Icone nome={marcador.icone} />
    </button>
    {#if nomes}
      <!-- Do lado do meio da imagem, para não sair dela. O leitor de tela já tem o nome no botão. -->
      <span
        class={{ "a-esquerda": marcador.posicao.x > 0.5 }}
        aria-hidden="true"
        style:transform={`translate(${x}px, ${y}px)`}
      >
        {marcador.titulo}
      </span>
    {/if}
  {/each}
</div>

<style>
  .camada {
    position: absolute;
    top: 0;
    left: 0;
    width: 0;
    height: 0;
    pointer-events: none;
  }

  /* O centro do círculo é o ponto marcado. */
  button {
    position: absolute;
    top: -1rem;
    left: -1rem;
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    padding: 0;
    border: 2px solid #ffffff;
    border-radius: 50%;
    box-shadow: 0 0 0 1.5px #17181c;
    pointer-events: auto;
  }

  button:hover:not(:disabled) {
    border-color: #ffffff;
  }

  /* Os nomes ficam abaixo de todos os Marcadores, para um não esconder o outro. */
  button {
    z-index: 1;
  }

  button:is(:hover, :focus-visible, .selecionado) {
    z-index: 2;
  }

  span {
    position: absolute;
    top: 0;
    left: 0;
    box-sizing: border-box;
    width: max-content;
    max-width: 10rem;
    padding: 0.0625rem 0.375rem;
    overflow: hidden;
    border-radius: 4px;
    background: #17181c;
    color: #ffffff;
    font-size: 0.8125rem;
    text-overflow: ellipsis;
    white-space: nowrap;
    translate: 1.25rem -50%;
  }

  .a-esquerda {
    translate: calc(-100% - 1.25rem) -50%;
  }

  /* Inteiro e por cima dos outros. */
  button:is(:hover, :focus-visible, .selecionado) + span {
    z-index: 2;
    overflow-wrap: anywhere;
    white-space: normal;
  }

  .selecionado {
    box-shadow:
      0 0 0 1.5px #17181c,
      0 0 0 5px var(--destaque);
  }

  button:focus-visible {
    outline: 3px solid #ffffff;
    outline-offset: 5px;
  }
</style>
