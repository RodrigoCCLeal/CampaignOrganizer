<script lang="ts">
  import { onMount, type Snippet } from "svelte";
  import {
    Enquadramento,
    vistaAjustada,
    type Mapa,
    type Marcador,
    type Ponto,
    type PosicaoNoMapa,
    type Vista,
  } from "../regras";
  import CamadaDeMarcadores from "./CamadaDeMarcadores.svelte";
  import Icone from "./Icone.svelte";
  import { enderecoDaImagem } from "./nativo";
  import { PintorDoMapa } from "./pintor-do-mapa";

  interface Props {
    mapa: Mapa;
    /** Os que aparecem. */
    marcadores: readonly Marcador[];
    nomes: boolean;
    /** Pasta da Campanha aberta. */
    pasta: string;
    vista: Vista;
    aoMudarVista: (vista: Vista) => void;
    /** Parte da imagem não pôde ser lida do disco. */
    aoFaltar: () => void;
    /** O Marcador que a barra lateral mostra. */
    selecionado: string | null;
    aoAbrirMarcador: (id: string) => void;
    /** Um clique no Mapa, sem arrastar, escolhe um ponto para `aoPosicionar`. */
    posicionando: "criar" | "mover" | null;
    aoPosicionar: (posicao: PosicaoNoMapa) => void;
    /** Avisos e controles por cima do Mapa. */
    children: Snippet;
  }

  let {
    mapa,
    marcadores,
    nomes,
    pasta,
    vista,
    aoMudarVista,
    aoFaltar,
    selecionado,
    aoAbrirMarcador,
    posicionando,
    aoPosicionar,
    children,
  }: Props = $props();

  const PASSO_DO_BOTAO = 1.5;
  /** Um clique da roda (100 px) amplia cerca de 16%. */
  const ZOOM_POR_PIXEL_DA_RODA = 0.0015;
  const PIXELS_POR_LINHA = 33;
  /** Até aqui, em pixels, a mão tremeu; além disso, é um arraste. */
  const TOLERANCIA_DO_CLIQUE = 4;
  /** Com Shift, um passo por pixel. */
  const PASSO_DA_SETA = 24;

  let canvas: HTMLCanvasElement;
  let pintor = $state.raw<PintorDoMapa | null>(null);
  let largura = $state(0);
  let altura = $state(0);
  /** O que está sob o cursor durante o arraste. */
  let agarrada = $state.raw<PosicaoNoMapa | null>(null);
  /** Onde o botão foi apertado, enquanto ainda pode ser um clique. */
  let clique: Ponto | null = null;

  const tela = $derived({ largura, altura });
  // Antes da primeira medida, a área tem tamanho zero, e não há o que enquadrar.
  const quadro = $derived(largura > 0 && altura > 0 ? new Enquadramento(mapa, tela, vista) : null);

  onMount(() => {
    const novo = new PintorDoMapa(
      canvas,
      (arquivo) => enderecoDaImagem(pasta, arquivo),
      () => aoFaltar(),
    );
    pintor = novo;
    return () => novo.destruir();
  });

  $effect(() => {
    if (quadro) pintor?.mostrar(quadro, tela);
  });

  // As setas e o Enter valem assim que o Mestre pede para criar ou mover.
  $effect(() => {
    if (posicionando) canvas.focus({ preventScroll: true });
  });

  function pontoDo({ clientX, clientY }: MouseEvent) {
    const { left, top } = canvas.getBoundingClientRect();
    return { x: clientX - left, y: clientY - top };
  }

  function aoGirar(evento: WheelEvent): void {
    evento.preventDefault();
    if (!quadro) return;
    const emLinhas = evento.deltaMode === WheelEvent.DOM_DELTA_LINE;
    const pixels = evento.deltaY * (emLinhas ? PIXELS_POR_LINHA : 1);
    aoMudarVista(quadro.ampliar(Math.exp(-pixels * ZOOM_POR_PIXEL_DA_RODA), pontoDo(evento)));
  }

  function agarrar(evento: PointerEvent): void {
    if (evento.button !== 0 || !quadro) return;
    canvas.setPointerCapture(evento.pointerId);
    clique = pontoDo(evento);
    agarrada = quadro.posicaoEm(clique);
  }

  function arrastar(evento: PointerEvent): void {
    if (!agarrada || !quadro) return;
    const ponto = pontoDo(evento);
    if (clique) {
      const distancia = Math.hypot(ponto.x - clique.x, ponto.y - clique.y);
      // Ao posicionar, o Mapa não pode fugir do ponto escolhido por um tremor.
      if (distancia > TOLERANCIA_DO_CLIQUE) clique = null;
      else if (posicionando) return;
    }
    aoMudarVista(quadro.levar(agarrada, ponto));
  }

  function soltar(evento: PointerEvent): void {
    if (evento.button === 0 && posicionando && clique && agarrada) aoPosicionar(agarrada);
  }

  /** Sem mouse, o ponto é o meio da tela, e as setas movem o Mapa por baixo dele. */
  function aoTeclar(evento: KeyboardEvent): void {
    if (!posicionando || !quadro) return;
    const passo = evento.shiftKey ? 1 : PASSO_DA_SETA;
    if (evento.key === "ArrowLeft") aoMudarVista(quadro.andar({ x: -passo, y: 0 }));
    else if (evento.key === "ArrowRight") aoMudarVista(quadro.andar({ x: passo, y: 0 }));
    else if (evento.key === "ArrowUp") aoMudarVista(quadro.andar({ x: 0, y: -passo }));
    else if (evento.key === "ArrowDown") aoMudarVista(quadro.andar({ x: 0, y: passo }));
    else if (evento.key === "Enter") {
      // O Enter que apertou o botão e continua apertado não escolhe o ponto.
      if (!evento.repeat) aoPosicionar(vista.centro);
    } else return;
    evento.preventDefault();
  }

  function ampliar(fator: number): void {
    if (quadro) aoMudarVista(quadro.ampliar(fator));
  }

  const porcentagem = $derived(
    quadro ? quadro.escala.toLocaleString("pt-BR", { style: "percent", maximumFractionDigits: 1 }) : "",
  );
</script>

<!--
  O arraste começa só no canvas, e a roda vale na área toda: o que for posto por cima do
  canvas, dentro da área, recebe os próprios cliques sem arrastar o Mapa.
-->
<div class="area" bind:clientWidth={largura} bind:clientHeight={altura} onwheel={aoGirar}>
  <canvas
    bind:this={canvas}
    class={{ posicionando: posicionando !== null, agarrado: agarrada }}
    role={posicionando ? "application" : undefined}
    aria-label={posicionando ? "Escolher o ponto do Marcador" : undefined}
    tabindex={posicionando ? 0 : undefined}
    onpointerdown={agarrar}
    onpointermove={arrastar}
    onpointerup={soltar}
    onlostpointercapture={() => (agarrada = null)}
    onkeydown={aoTeclar}
  >
    Mapa {mapa.nome}
  </canvas>
  {#if posicionando}<div class="mira"></div>{/if}
  {#if quadro}
    <CamadaDeMarcadores
      {marcadores}
      {nomes}
      {quadro}
      {tela}
      {selecionado}
      inerte={posicionando !== null}
      aoAbrir={aoAbrirMarcador}
      {aoMudarVista}
    />
  {/if}
  {@render children()}
  <!-- aria-disabled, e não disabled, para o foco não se perder ao chegar ao limite. -->
  <div class="zoom" role="group" aria-label="Zoom">
    <button
      type="button"
      aria-label="Afastar"
      title="Afastar"
      aria-disabled={!quadro?.podeAfastar}
      onclick={() => ampliar(1 / PASSO_DO_BOTAO)}
    >
      <Icone nome="afastar" />
    </button>
    <span title="Tamanho em relação à imagem original">{porcentagem}</span>
    <button
      type="button"
      aria-label="Aproximar"
      title="Aproximar"
      aria-disabled={!quadro?.podeAproximar}
      onclick={() => ampliar(PASSO_DO_BOTAO)}
    >
      <Icone nome="aproximar" />
    </button>
    <button type="button" class="ajustar" onclick={() => aoMudarVista(vistaAjustada)}>
      <Icone nome="ajustar" />
      Ajustar à tela
    </button>
  </div>
</div>

<style>
  .area {
    position: relative;
    /* `clip`, e não `hidden`: o foco em um Marcador fora da tela não pode rolar a área. */
    overflow: clip;
    border-radius: 4px;
    background: var(--superficie);
  }

  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    cursor: grab;
    touch-action: none;
  }

  canvas.posicionando {
    cursor: crosshair;
  }

  canvas.agarrado {
    cursor: grabbing;
  }

  canvas:focus-visible {
    outline-offset: -2px;
  }

  /* Só para quem posiciona pelo teclado. */
  .mira {
    position: absolute;
    top: 50%;
    left: 50%;
    display: none;
    width: 2.5rem;
    height: 2.5rem;
    translate: -50% -50%;
    background:
      linear-gradient(#ffffff, #ffffff) center / 2px 100% no-repeat,
      linear-gradient(#ffffff, #ffffff) center / 100% 2px no-repeat;
    filter: drop-shadow(0 0 1px #000000) drop-shadow(0 0 1px #000000);
    pointer-events: none;
  }

  canvas:focus-visible + .mira {
    display: block;
  }

  .zoom {
    position: absolute;
    right: 0.75rem;
    bottom: 0.75rem;
    display: flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.375rem;
    border: 1px solid var(--divisoria);
    border-radius: 6px;
    background: var(--fundo);
  }

  span {
    min-width: 4rem;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }

  .ajustar {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
</style>
