<script lang="ts">
  import { onMount, tick } from "svelte";
  import type { PosicaoNoMapa } from "../regras";
  import { exibicaoDosMarcadores, marcadorNaBarra, vistaDoMapa } from "./abrir-marcador";
  import AreaDoMapa from "./AreaDoMapa.svelte";
  import { obterBarra } from "./barra.svelte";
  import DetalhesDoMapa from "./DetalhesDoMapa.svelte";
  import DetalhesDoMarcador from "./DetalhesDoMarcador.svelte";
  import ExibicaoDosMarcadores from "./ExibicaoDosMarcadores.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";

  type Posicionamento =
    | { readonly acao: "criar" }
    | { readonly acao: "mover"; readonly id: string };

  let { id }: { id: string } = $props();

  const { acoes, ler } = obterRegras();
  const barra = obterBarra();
  const campanha = $derived(ler((consultas) => consultas.campanhaAberta()));
  const mapa = $derived(ler((consultas) => consultas.mapa(id)));
  const preparo = $derived(ler((consultas) => consultas.preparoDoMapa(id)));
  const navegacao = obterNavegacao();
  const lembranca = vistaDoMapa(navegacao);
  const exibicao = exibicaoDosMarcadores(navegacao);

  /** O Marcador deste Mapa que a barra lateral mostra. */
  const selecionado = $derived.by(() => {
    const naBarra = marcadorNaBarra(barra);
    return mapa?.marcadores.find((marcador) => marcador.id === naBarra) ?? null;
  });

  /** Ainda não está na barra, mas já precisa aparecer para receber o foco. */
  let recemCriado = $state<string | null>(null);

  /** O que está na barra continua no Mapa, mesmo que o filtro esconda o Tipo dele. */
  const marcadores = $derived.by(() => {
    const filtro = { tipos: exibicao.tipos, aberto: recemCriado ?? selecionado?.id ?? null };
    return ler((consultas) => consultas.marcadores(id, filtro));
  });

  /** Um Marcador só é criado ou movido depois de o Mestre pedir, para um clique solto não mudar nada. */
  let posicionando = $state.raw<Posicionamento | null>(null);
  let recusa = $state("");
  let filtrando = $state(false);

  // Mover vale só para o Marcador que está na barra: o Mestre pode abrir outro ou excluí-lo.
  $effect(() => {
    if (posicionando?.acao === "mover" && posicionando.id !== selecionado?.id) posicionando = null;
  });

  let origemDoFoco: Element | null = null;

  function comecar(novo: Posicionamento): void {
    if (posicionando?.acao === novo.acao) {
      cancelar();
      return;
    }
    origemDoFoco = document.activeElement;
    recusa = "";
    // O painel do filtro cobriria a instrução.
    filtrando = false;
    posicionando = novo;
  }

  function cancelar(): void {
    posicionando = null;
    if (origemDoFoco instanceof HTMLElement && origemDoFoco.isConnected) origemDoFoco.focus();
  }

  async function posicionar(posicao: PosicaoNoMapa): Promise<void> {
    if (!posicionando) return;
    if (posicionando.acao === "criar") {
      const criacao = acoes.criarMarcador(id, posicao);
      if (!criacao.ok) {
        recusa = criacao.erro.mensagem;
        return;
      }
      posicionando = null;
      recemCriado = criacao.id;
      await focarMarcador(criacao.id);
      barra.mostrar(DetalhesDoMarcador, { id: criacao.id }, { selecionarCampo: true });
      recemCriado = null;
      return;
    }
    const movido = posicionando.id;
    const resultado = acoes.alterarMarcador(movido, { posicao });
    if (!resultado.ok) {
      recusa = resultado.erro.mensagem;
      return;
    }
    posicionando = null;
    await focarMarcador(movido);
  }

  /** O canvas deixa de receber o foco. Ao fechar a barra, ele também volta para o Marcador. */
  async function focarMarcador(marcador: string): Promise<void> {
    await tick();
    document.getElementById(`marcador-${marcador}`)?.focus({ preventScroll: true });
  }

  function aoTeclar(evento: KeyboardEvent): void {
    if (evento.key !== "Escape" || evento.defaultPrevented || !posicionando) return;
    evento.preventDefault();
    cancelar();
  }

  // Os pedaços podem sumir ou se danificar com o app aberto. Se refazê-los não bastar, insistir não adianta.
  let refeito = $state(false);
  let incompleto = $state(false);

  onMount(() => {
    if (preparo.situacao !== "pronto") acoes.prepararMapa(id);
  });

  function refazer(): void {
    if (refeito) {
      incompleto = true;
      return;
    }
    refeito = true;
    acoes.prepararMapa(id, { refazer: true });
  }

  function tentarDeNovo(): void {
    incompleto = false;
    acoes.prepararMapa(id, { refazer: true });
  }
</script>

<svelte:window onkeydown={aoTeclar} />

{#if mapa && campanha}
  <div class="tela">
    <header>
      <h1>{mapa.nome}</h1>
      {#if preparo.situacao === "pronto"}
        <button
          type="button"
          aria-pressed={posicionando?.acao === "criar"}
          onclick={() => comecar({ acao: "criar" })}
        >
          Novo Marcador
        </button>
        {#if selecionado}
          <button
            type="button"
            aria-pressed={posicionando?.acao === "mover"}
            onclick={() => comecar({ acao: "mover", id: selecionado.id })}
          >
            Mover Marcador
          </button>
        {/if}
      {/if}
      <button type="button" onclick={() => barra.mostrar(DetalhesDoMapa, { id })}>
        Detalhes do Mapa
      </button>
    </header>
    {#if incompleto}
      <p class="aviso" role="alert">
        Parte da imagem do Mapa não pôde ser lida da pasta da Campanha.
        <button type="button" onclick={tentarDeNovo}>Tentar de novo</button>
      </p>
    {/if}
    {#if preparo.situacao === "pronto"}
      <AreaDoMapa
        {mapa}
        {marcadores}
        nomes={exibicao.nomes}
        pasta={campanha.pasta}
        vista={lembranca.vista}
        aoMudarVista={(vista) => (lembranca.vista = vista)}
        aoFaltar={refazer}
        selecionado={selecionado?.id ?? null}
        aoAbrirMarcador={(marcador) => barra.mostrar(DetalhesDoMarcador, { id: marcador })}
        posicionando={posicionando?.acao ?? null}
        aoPosicionar={posicionar}
      >
        <div class="sobre-o-mapa">
          {#if mapa.marcadores.length > 0}
            <ExibicaoDosMarcadores
              {exibicao}
              aparecem={marcadores.length}
              total={mapa.marcadores.length}
              bind:aberto={filtrando}
            />
          {/if}
          {#if posicionando}
            <div class="instrucao">
              <p role="status">
                {#if recusa}<strong>{recusa}</strong>{/if}
                {posicionando.acao === "criar"
                  ? "Clique no Mapa para criar o Marcador"
                  : "Clique no novo lugar do Marcador"}, ou use as setas e Enter.
              </p>
              <button type="button" onclick={cancelar}>Cancelar</button>
            </div>
          {/if}
        </div>
      </AreaDoMapa>
    {:else if preparo.situacao === "falhou"}
      <p class="aviso" role="alert">
        {preparo.erro.mensagem}
        <button type="button" onclick={tentarDeNovo}>Tentar de novo</button>
      </p>
    {:else if preparo.situacao === "preparando" && preparo.andamento !== null}
      <div class="andamento">
        <label>
          Preparando a imagem do Mapa…
          <progress value={preparo.andamento}></progress>
        </label>
        <p>
          Uma imagem grande pode levar de alguns segundos a poucos minutos. Você pode usar outras
          telas enquanto isso.
        </p>
      </div>
    {/if}
  </div>
{:else}
  <h1>Mapa</h1>
  <p>Este Mapa não existe mais.</p>
{/if}

<style>
  /* Ocupa a área central inteira, para o Mapa aproveitar a janela. */
  .tela {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    height: 100%;
  }

  .tela > :global(.area) {
    flex: 1;
    min-height: 0;
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }

  [aria-pressed="true"] {
    background: var(--selecionado);
  }

  /* Por cima do Mapa, para ele não mudar de lugar quando o Mestre vai clicar. */
  .sobre-o-mapa {
    position: absolute;
    top: 0.75rem;
    left: 0.75rem;
    display: grid;
    justify-items: start;
    gap: 0.375rem;
    max-width: calc(100% - 1.5rem);
    pointer-events: none;
  }

  .sobre-o-mapa > :global(*) {
    pointer-events: auto;
  }

  .instrucao {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.375rem 0.375rem 0.375rem 0.75rem;
    border: 1px solid var(--divisoria);
    border-radius: 6px;
    background: var(--fundo);
  }

  .instrucao p {
    margin: 0;
  }

  .instrucao strong {
    display: block;
  }

  h1 {
    flex: auto;
    min-width: 0;
    margin: 0;
    overflow-wrap: anywhere;
  }

  .aviso {
    margin: 0;
  }

  .andamento {
    max-width: 30rem;
  }

  label {
    display: grid;
    gap: 0.5rem;
  }

  progress {
    width: 100%;
    accent-color: var(--destaque);
  }

  .andamento p {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
