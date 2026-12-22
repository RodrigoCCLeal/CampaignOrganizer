<script lang="ts">
  import { onMount } from "svelte";
  import { vistaAjustada, type Vista } from "../regras";
  import AreaDoMapa from "./AreaDoMapa.svelte";
  import { obterBarra } from "./barra.svelte";
  import DetalhesDoMapa from "./DetalhesDoMapa.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";

  let { id }: { id: string } = $props();

  const { acoes, ler } = obterRegras();
  const barra = obterBarra();
  const campanha = $derived(ler((consultas) => consultas.campanhaAberta()));
  const mapa = $derived(ler((consultas) => consultas.mapa(id)));
  const preparo = $derived(ler((consultas) => consultas.preparoDoMapa(id)));
  const lembranca = obterNavegacao().lembrar<{ vista: Vista }>("vista", { vista: vistaAjustada });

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

{#if mapa && campanha}
  <div class="tela">
    <header>
      <h1>{mapa.nome}</h1>
      <button type="button" onclick={() => barra.mostrar(DetalhesDoMapa, { id })}>
        Renomear e ver detalhes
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
        pasta={campanha.pasta}
        vista={lembranca.vista}
        aoMudarVista={(vista) => (lembranca.vista = vista)}
        aoFaltar={refazer}
      />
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
    align-items: center;
    gap: 1rem;
  }

  h1 {
    flex: 1;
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
