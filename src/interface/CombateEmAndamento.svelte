<script lang="ts">
  import { tick } from "svelte";
  import type { CombateDescrito, Resultado, ResultadoDeDesfazer } from "../regras";
  import { obterBarra } from "./barra.svelte";
  import BotaoDeRolagem from "./BotaoDeRolagem.svelte";
  import CampoDeIniciativa from "./CampoDeIniciativa.svelte";
  import Confirmacao from "./Confirmacao.svelte";
  import DanoNoCombate, { esquecerDano } from "./DanoNoCombate.svelte";
  import { escreverPv } from "./escrever-pv";
  import { recomecarTela } from "./foco";
  import Icone from "./Icone.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import ResumoDoItem from "./ResumoDoItem.svelte";

  let { combate }: { combate: CombateDescrito } = $props();

  const { acoes } = obterRegras();
  const barra = obterBarra();

  /** Uma recusa ou o que não voltou ao desfazer. */
  let erro = $state("");
  let confirmacao: Confirmacao;
  let botaoDoDano: HTMLButtonElement;
  const navegacao = obterNavegacao();
  const painel = navegacao.lembrar("painel-de-dano", { aberto: false });
  let lista: HTMLOListElement;

  const idDoAtual = $derived(combate.atual);
  const atual = $derived(combate.participantes.find(({ id }) => id === combate.atual));
  const semIniciativa = $derived(combate.participantes.filter(({ iniciativa }) => iniciativa === null));
  const faltamAoMestre = $derived(semIniciativa.some(({ tipo }) => tipo !== "pc"));

  $effect(() => {
    // Só ao mudar o turno: o resto do Combate muda com o Mestre em outro ponto da lista.
    if (idDoAtual === null) return;
    lista.querySelector('[aria-current="step"]')?.scrollIntoView({ block: "nearest" });
  });

  function mostrarErro(resultado: Resultado | ResultadoDeDesfazer): void {
    if (!resultado.ok) erro = resultado.erro.mensagem;
    else erro = ("aviso" in resultado && resultado.aviso) || "";
  }

  /** Mudar a ordem tira a linha do lugar, e o navegador, o foco do que está nela. */
  async function fazer(acao: () => Resultado | ResultadoDeDesfazer): Promise<void> {
    const foco = document.activeElement;
    mostrarErro(acao());
    await tick();
    if (document.activeElement !== document.body) return;
    const destino = foco?.isConnected ? foco : document.querySelector("main");
    if (destino instanceof HTMLElement) destino.focus({ preventScroll: true });
  }

  function desfazer(): void {
    if (combate.ultimaAcao !== null) void fazer(() => acoes.desfazerNoCombate());
  }

  function mover(id: string, posicao: number): void {
    if (posicao < 0 || posicao >= combate.participantes.length) return;
    void fazer(() => acoes.moverNoCombate(id, posicao));
  }

  function fecharDano(): void {
    painel.aberto = false;
    erro = "";
    botaoDoDano.focus({ preventScroll: true });
  }

  async function encerrar(): Promise<void> {
    confirmacao.fechar();
    painel.aberto = false;
    esquecerDano(navegacao);
    acoes.encerrarCombate();
    await tick();
    recomecarTela();
  }
</script>

<div class="tela">
  <header>
    <h1>Combate{combate.nome === null ? "" : `: ${combate.nome}`}</h1>
    <button type="button" onclick={() => confirmacao.abrir()}>Encerrar Combate</button>
  </header>

  <div class="turno">
    <p role="status">
      {#if atual}
        <strong>Rodada {combate.rodada}</strong>
        <span>Turno de {atual.nome}</span>
      {:else}
        <strong>Iniciativas</strong>
        <span>
          {semIniciativa.length === 0
            ? "Todas definidas."
            : `${semIniciativa.length === 1 ? "Falta 1" : `Faltam ${semIniciativa.length}`}. Quem ficar sem iniciativa age por último.`}
        </span>
      {/if}
    </p>
    {#if faltamAoMestre}
      <button type="button" onclick={() => fazer(() => acoes.rolarIniciativas())}>
        Rolar as que faltam, menos PCs
      </button>
    {/if}
    <button
      type="button"
      class="desfazer"
      title={combate.ultimaAcao}
      aria-disabled={combate.ultimaAcao === null}
      onclick={desfazer}
    >
      Desfazer
      {#if combate.ultimaAcao !== null}<small>{combate.ultimaAcao}</small>{/if}
    </button>
    <button
      type="button"
      aria-expanded={painel.aberto}
      bind:this={botaoDoDano}
      onclick={() => (painel.aberto ? fecharDano() : (painel.aberto = true))}
    >
      Dano ou cura
    </button>
    {#if atual}
      <button
        type="button"
        aria-disabled={!combate.podeVoltar}
        onclick={() => combate.podeVoltar && fazer(() => acoes.voltarTurno())}
      >
        Turno anterior
      </button>
    {/if}
    <button type="button" class="principal" onclick={() => fazer(() => acoes.avancarTurno())}>
      {atual ? "Próximo turno" : "Começar a 1ª rodada"}
    </button>
  </div>
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
  {#if painel.aberto}<DanoNoCombate {combate} aoFechar={fecharDano} />{/if}

  <ol aria-label="Ordem dos turnos" bind:this={lista}>
    {#each combate.participantes as { id, nome, detalhe, item, iniciativa, empatado, estado, aviso }, posicao (id)}
      <li aria-current={id === combate.atual ? "step" : undefined}>
        <button type="button" class="nome" onclick={() => barra.mostrar(ResumoDoItem, { id: item })}>
          {nome}
          <small>{detalhe}</small>
        </button>
        {#if estado}<span class="pv">{escreverPv(estado)}</span>{/if}
        <div class="iniciativa">
          <CampoDeIniciativa {id} {nome} valor={iniciativa} />
          <BotaoDeRolagem
            alvo={{ de: id, chave: "iniciativa" }}
            rotulo={`Rolar a iniciativa de ${nome}`}
            aoRolar={({ total }) => mostrarErro(acoes.definirIniciativa(id, total))}
          />
        </div>
        <div class="ordem">
          <button
            type="button"
            class="icone"
            aria-label={`Subir ${nome} na ordem`}
            title="Subir na ordem"
            aria-disabled={posicao === 0}
            onclick={() => mover(id, posicao - 1)}
          >
            <Icone nome="subir" />
          </button>
          <button
            type="button"
            class="icone"
            aria-label={`Descer ${nome} na ordem`}
            title="Descer na ordem"
            aria-disabled={posicao === combate.participantes.length - 1}
            onclick={() => mover(id, posicao + 1)}
          >
            <Icone nome="descer" />
          </button>
        </div>
        {#if empatado}<p>Empate na iniciativa: use as setas para decidir quem age antes.</p>{/if}
        {#if aviso}<p>{aviso}</p>{/if}
      </li>
    {/each}
  </ol>
</div>

<Confirmacao
  bind:this={confirmacao}
  titulo="Encerrar o Combate?"
  acao="Encerrar"
  aoConfirmar={encerrar}
>
  <p>
    A ordem, a rodada e os exemplares de Inimigo são descartados. As Fichas dos PCs e NPCs ficam como estão.
    Não é possível desfazer.
  </p>
</Confirmacao>

<style>
  .tela {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
    max-width: 60rem;
  }

  header,
  .turno {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
  }

  h1,
  [role="status"] {
    flex: 1 0 12rem;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  h1,
  p,
  .aviso {
    margin: 0;
  }

  /* Sempre à mão, mesmo no fim de uma lista longa. */
  .turno {
    position: sticky;
    top: -0.5rem;
    z-index: 1;
    padding: 0.75rem 0;
    border-bottom: 1px solid var(--divisoria);
    background: var(--fundo);
  }

  [role="status"] {
    display: grid;
  }

  [role="status"] strong {
    color: var(--destaque);
    font-family: "Alegreya", serif;
    font-size: 1.5rem;
    font-weight: 600;
    line-height: 1.2;
  }

  ol {
    display: grid;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--divisoria);
    border-left-width: 4px;
    border-radius: 4px;
    /* A barra dos turnos cobre o alto da área, e pode ter duas linhas. */
    scroll-margin: 8rem 0 1rem;
  }

  [aria-current="step"] {
    border-color: var(--destaque);
    background: var(--selecionado);
  }

  .nome {
    display: grid;
    flex: 1 1 11rem;
    min-width: 0;
    padding: 0.25rem 0.625rem;
    line-height: 1.25;
    text-align: left;
    overflow-wrap: anywhere;
  }

  /* De um tamanho só, para o rótulo não tirar os outros botões do lugar. */
  .desfazer {
    width: 10rem;
    min-height: 3.5rem;
    line-height: 1.25;
  }

  .desfazer small {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pv {
    min-width: 6rem;
  }

  .iniciativa,
  .ordem {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem;
  }

  .icone {
    padding: 0.375rem;
    border-color: transparent;
    background: none;
  }

  small,
  li p {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  li p {
    flex-basis: 100%;
  }
</style>
