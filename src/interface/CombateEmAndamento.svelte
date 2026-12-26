<script lang="ts">
  import { onMount, tick } from "svelte";
  import type { CombateDescrito, ParticipanteDescrito, Resultado, ResultadoDeDesfazer } from "../regras";
  import { obterBarra } from "./barra.svelte";
  import BotaoDeRolagem from "./BotaoDeRolagem.svelte";
  import CampoDeIniciativa from "./CampoDeIniciativa.svelte";
  import CondicoesDoParticipante from "./CondicoesDoParticipante.svelte";
  import CondicoesNoCombate, { esquecerCondicoes } from "./CondicoesNoCombate.svelte";
  import DanoNoCombate, { esquecerDano } from "./DanoNoCombate.svelte";
  import EncerrarCombate from "./EncerrarCombate.svelte";
  import { escreverPv } from "./escrever-pv";
  import { recomecarTela } from "./foco";
  import Icone from "./Icone.svelte";
  import LembretesDoCombate from "./LembretesDoCombate.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import Reforcos, { esquecerReforcos } from "./Reforcos.svelte";
  import { acompanharTurno, esquecerParticipantes, mostrarParticipante, mostrarTurno } from "./resumo-do-turno";

  let { combate }: { combate: CombateDescrito } = $props();

  const { acoes } = obterRegras();
  const barra = obterBarra();
  const base = $props.id();

  /** Uma recusa ou o que não voltou ao desfazer. */
  let erro = $state("");
  let encerramento: EncerrarCombate;
  type Painel = "dano" | "condicoes" | "reforcos";
  const botoes: Partial<Record<Painel, HTMLButtonElement>> = {};
  const navegacao = obterNavegacao();
  /** Um por vez, para a lista continuar por perto. */
  const painel = navegacao.lembrar<{ aberto: Painel | null }>("painel-do-combate", { aberto: null });
  let lista: HTMLOListElement;
  /** Da barra dos turnos, que cresce com os lembretes e cobre o alto da área. */
  let altura = $state(0);
  let barraDosTurnos: HTMLElement;

  const idDoAtual = $derived(combate.atual);
  const atual = $derived(combate.participantes.find(({ id }) => id === combate.atual));
  const semIniciativa = $derived(combate.participantes.filter(({ iniciativa }) => iniciativa === null));
  const faltamAoMestre = $derived(semIniciativa.some(({ tipo }) => tipo !== "pc"));

  $effect(() => {
    // Só ao mudar o turno: o resto do Combate muda com o Mestre em outro ponto da lista.
    if (idDoAtual === null) return;
    // A medida só se atualiza sozinha depois, e a troca de turno pode ter trazido lembretes.
    altura = barraDosTurnos.offsetHeight;
    void tick().then(() => {
      lista?.querySelector('[aria-current="step"]')?.scrollIntoView({ block: "nearest" });
    });
  });

  onMount(() => {
    // Ao reabrir o app no meio da luta. Se o Mestre já usou a barra, ela é dele.
    if (combate.atual !== null && barra.conteudo === null) acompanharTurno(barra);
  });

  function avancar(): void {
    const comeca = combate.atual === null;
    void fazer(() => acoes.avancarTurno());
    if (comeca) acompanharTurno(barra);
  }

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

  const temEtiquetas = ({ condicoes, concentracao, lendarias, morte }: ParticipanteDescrito) =>
    condicoes.length > 0 || concentracao !== null || lendarias !== null || morte !== null;

  function desfazer(): void {
    if (combate.ultimaAcao !== null) void fazer(() => acoes.desfazerNoCombate());
  }

  /** Quem está no turno, a barra acompanha; outro, ela mostra até o Mestre mudar. */
  function mostrar(id: string): void {
    if (id === combate.atual) mostrarTurno(barra);
    else mostrarParticipante(barra, id);
  }

  function mover(id: string, posicao: number): void {
    if (posicao < 0 || posicao >= combate.participantes.length) return;
    void fazer(() => acoes.moverNoCombate(id, posicao));
  }

  function fecharPainel(): void {
    const botao = painel.aberto && botoes[painel.aberto];
    painel.aberto = null;
    erro = "";
    if (botao) botao.focus({ preventScroll: true });
  }

  function alternarPainel(qual: Painel): void {
    if (painel.aberto === qual) fecharPainel();
    else painel.aberto = qual;
  }

  async function aoEncerrar(): Promise<void> {
    painel.aberto = null;
    esquecerDano(navegacao);
    esquecerCondicoes(navegacao);
    esquecerReforcos(navegacao);
    esquecerParticipantes(barra);
    await tick();
    recomecarTela();
  }
</script>

<div class="tela" style:--sob-a-barra={`${altura + 16}px`}>
  <header>
    <h1>Combate{combate.nome === null ? "" : `: ${combate.nome}`}</h1>
    <button
      type="button"
      aria-expanded={painel.aberto === "reforcos"}
      bind:this={botoes.reforcos}
      onclick={() => alternarPainel("reforcos")}
    >
      Reforços
    </button>
    <button type="button" onclick={() => encerramento.abrir()}>Encerrar Combate</button>
  </header>

  <div class="barra" bind:this={barraDosTurnos} bind:offsetHeight={altura}>
    <div class="turno">
      <p role="status" class={{ "no-turno": atual }}>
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
        aria-expanded={painel.aberto === "condicoes"}
        bind:this={botoes.condicoes}
        onclick={() => alternarPainel("condicoes")}
      >
        Condições
      </button>
      <button
        type="button"
        aria-expanded={painel.aberto === "dano"}
        bind:this={botoes.dano}
        onclick={() => alternarPainel("dano")}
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
      <button type="button" class="principal" onclick={avancar}>
        {atual ? "Próximo turno" : "Começar a 1ª rodada"}
      </button>
    </div>
    <LembretesDoCombate lembretes={combate.lembretes} {fazer} />
  </div>
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
  {#if painel.aberto === "dano"}<DanoNoCombate {combate} aoFechar={fecharPainel} />{/if}
  {#if painel.aberto === "condicoes"}<CondicoesNoCombate {combate} aoFechar={fecharPainel} />{/if}
  {#if painel.aberto === "reforcos"}<Reforcos {combate} aoFechar={fecharPainel} />{/if}

  <ol aria-label="Ordem dos turnos" bind:this={lista}>
    {#each combate.participantes as participante, posicao (participante.id)}
      {const { id, nome, detalhe, iniciativa, empatado, estado, reacaoUsada, aviso } = $derived(participante)}
      <li aria-current={id === combate.atual ? "step" : undefined}>
        <button type="button" class="nome" onclick={() => mostrar(id)}>
          {nome}
          <small>{detalhe}</small>
        </button>
        <span class="pv">{estado ? escreverPv(estado) : "PV —"}</span>
        <button
          type="button"
          class={{ reacao: true, usada: reacaoUsada }}
          aria-pressed={reacaoUsada}
          aria-label={`Reação de ${nome} usada`}
          title={reacaoUsada ? "Reação usada: volta no começo do turno" : "Marcar a reação como usada"}
          onclick={() => fazer(() => acoes.marcarReacao(id, !reacaoUsada))}
        >
          Reação
        </button>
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
          <button
            type="button"
            class="icone"
            aria-label={`Tirar ${nome} do Combate`}
            title="Tirar do Combate"
            onclick={() => fazer(() => acoes.tirarDoCombate(id))}
          >
            <Icone nome="fechar" />
          </button>
        </div>
        {#if temEtiquetas(participante)}
          <CondicoesDoParticipante {participante} {fazer} />
        {/if}
        {#if empatado}<p>Empate na iniciativa: use as setas para decidir quem age antes.</p>{/if}
        {#if aviso}<p>{aviso}</p>{/if}
      </li>
    {/each}
  </ol>

  {#if combate.sairam.length > 0}
    <section aria-labelledby={`${base}-sairam`}>
      <h2 id={`${base}-sairam`}>Saíram do Combate</h2>
      <ul>
        {#each combate.sairam as { id, nome, detalhe, estado, aviso } (id)}
          <li>
            <button type="button" class="nome" onclick={() => mostrar(id)}>
              {nome}
              <small>{detalhe}</small>
            </button>
            {#if estado}<span class="pv">{escreverPv(estado)}</span>{/if}
            <button
              type="button"
              aria-label={`Trazer ${nome} de volta`}
              onclick={() => fazer(() => acoes.trazerDeVolta(id))}
            >
              Trazer de volta
            </button>
            {#if aviso}<p>{aviso}</p>{/if}
          </li>
        {/each}
      </ul>
    </section>
  {/if}
</div>

<EncerrarCombate bind:this={encerramento} {combate} {aoEncerrar} />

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

  /* Com a barra lateral aberta em 1024 px, os botões ainda cabem ao lado. */
  h1,
  .no-turno.no-turno {
    flex-basis: 8rem;
  }

  h1,
  h2,
  p,
  .aviso {
    margin: 0;
  }

  /* Sempre à mão, mesmo no fim de uma lista longa. */
  .barra {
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

  section {
    display: grid;
    gap: 0.5rem;
  }

  ol,
  ul {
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
    scroll-margin: var(--sob-a-barra) 0 1rem;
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

  .reacao {
    padding: 0.125rem 0.5rem;
    font-size: 0.9375rem;
  }

  .usada {
    border-style: dashed;
    color: var(--texto-discreto);
    text-decoration: line-through;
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
