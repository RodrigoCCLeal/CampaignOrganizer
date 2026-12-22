<script lang="ts">
  import { onMount } from "svelte";
  import { Enquadramento, vistaAjustada, type Mapa, type PosicaoNoMapa, type Vista } from "../regras";
  import Icone from "./Icone.svelte";
  import { enderecoDaImagem } from "./nativo";
  import { PintorDoMapa } from "./pintor-do-mapa";

  interface Props {
    mapa: Mapa;
    /** Pasta da Campanha aberta. */
    pasta: string;
    vista: Vista;
    aoMudarVista: (vista: Vista) => void;
    /** Parte da imagem não pôde ser lida do disco. */
    aoFaltar: () => void;
  }

  let { mapa, pasta, vista, aoMudarVista, aoFaltar }: Props = $props();

  const PASSO_DO_BOTAO = 1.5;
  /** Um clique da roda (100 px) amplia cerca de 16%. */
  const ZOOM_POR_PIXEL_DA_RODA = 0.0015;
  const PIXELS_POR_LINHA = 33;

  let canvas: HTMLCanvasElement;
  let pintor = $state.raw<PintorDoMapa | null>(null);
  let largura = $state(0);
  let altura = $state(0);
  /** O que está sob o cursor durante o arraste. */
  let agarrada = $state.raw<PosicaoNoMapa | null>(null);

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
    agarrada = quadro.posicaoEm(pontoDo(evento));
  }

  function arrastar(evento: PointerEvent): void {
    if (agarrada && quadro) aoMudarVista(quadro.levar(agarrada, pontoDo(evento)));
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
    class={{ agarrado: agarrada }}
    onpointerdown={agarrar}
    onpointermove={arrastar}
    onlostpointercapture={() => (agarrada = null)}
  >
    Mapa {mapa.nome}
  </canvas>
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
    overflow: hidden;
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

  canvas.agarrado {
    cursor: grabbing;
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
