<script lang="ts">
  import { tick } from "svelte";
  import { INVENTARIO_DO_GRUPO, type Campanha, type TipoDaBiblioteca } from "../regras";
  import AreaCentral from "./AreaCentral.svelte";
  import { Barra, fornecerBarra, ID_DA_BARRA } from "./barra.svelte";
  import BandejaDeRolagens from "./BandejaDeRolagens.svelte";
  import BarraLateral from "./BarraLateral.svelte";
  import BuscaGeral from "./BuscaGeral.svelte";
  import Icone from "./Icone.svelte";
  import Menu from "./Menu.svelte";
  import { fornecerNavegacao, Navegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import { fornecerRolador, ID_DA_BANDEJA, Rolador } from "./rolador.svelte";
  import { telasDe } from "./sistemas";
  import TelaDaBiblioteca from "./TelaDaBiblioteca.svelte";
  import TelaDaCampanha from "./TelaDaCampanha.svelte";
  import TelaDaLixeira from "./TelaDaLixeira.svelte";
  import TelaDaNota from "./TelaDaNota.svelte";
  import TelaDeCadastro from "./TelaDeCadastro.svelte";
  import TelaDeCombate from "./TelaDeCombate.svelte";
  import TelaDeEncontros from "./TelaDeEncontros.svelte";
  import TelaDeMapas from "./TelaDeMapas.svelte";
  import TelaDeNotas from "./TelaDeNotas.svelte";
  import TelaDePersonagens from "./TelaDePersonagens.svelte";
  import TelaDoEncontro from "./TelaDoEncontro.svelte";
  import TelaDoInventarioDoGrupo from "./TelaDoInventarioDoGrupo.svelte";
  import TelaDoItemDaBiblioteca from "./TelaDoItemDaBiblioteca.svelte";
  import TelaDoMapa from "./TelaDoMapa.svelte";
  import TelaDoPersonagem from "./TelaDoPersonagem.svelte";
  import TelaInicial from "./TelaInicial.svelte";
  import { fornecerTelas } from "./telas-do-sistema";

  // App.svelte recria a estrutura a cada Campanha; a navegação, a barra e as rolagens recomeçam com ela.
  let { campanha }: { campanha: Campanha | null } = $props();

  const navegacao = fornecerNavegacao(new Navegacao());
  const barra = fornecerBarra(new Barra());
  const regras = obterRegras();
  const rolador = fornecerRolador(new Rolador(regras));
  // Sem Campanha, valem as do primeiro Sistema, como nas regras.
  // svelte-ignore state_referenced_locally (App recria a estrutura a cada Campanha)
  fornecerTelas(telasDe(campanha?.sistema ?? regras.ler((consultas) => consultas.sistemas())[0]!));

  // Só a página de um item conta como abri-lo; um resumo na barra, não. O que não é um item, como o
  // tipo de um cadastro ou o Inventário do grupo, é recusado.
  $effect(() => {
    const { item } = navegacao.atual;
    if (item !== null) regras.acoes.marcarComoAberto(item);
  });

  let alternador: HTMLButtonElement;
  let busca: BuscaGeral;

  /** Fecha a partir da própria barra: o foco não pode sumir com ela. */
  async function sairDaBarra(): Promise<void> {
    const origem = barra.fechar();
    await tick();
    origem?.focus();
    // A origem pode ter saído com a barra, como um Marcador que o filtro esconde.
    if (!origem || document.activeElement !== origem) alternador.focus();
  }
</script>

<div class="estrutura">
  <Menu />
  <div class="centro">
    <div class="topo">
      <!-- aria-disabled, e não disabled, para o foco não se perder ao chegar à primeira tela. -->
      <button
        type="button"
        aria-disabled={!navegacao.podeVoltar}
        onclick={() => navegacao.voltar()}
      >
        <Icone nome="voltar" />
        Voltar
      </button>
      <button type="button" aria-keyshortcuts="Control+K" onclick={() => busca.abrir()}>
        <Icone nome="buscar" />
        Buscar
        <kbd>Ctrl+K</kbd>
      </button>
      <button
        type="button"
        aria-expanded={rolador.aberta}
        aria-controls={rolador.aberta ? ID_DA_BANDEJA : undefined}
        onclick={(evento) =>
          rolador.aberta ? rolador.fechar() : rolador.abrir(evento.currentTarget)}
      >
        <Icone nome="dado" />
        Rolagens
      </button>
      <button
        type="button"
        bind:this={alternador}
        aria-expanded={barra.aberta}
        aria-controls={barra.aberta ? ID_DA_BARRA : undefined}
        onclick={() => (barra.aberta ? barra.fechar() : barra.abrir())}
      >
        <Icone nome="barra" />
        Resumo
      </button>
    </div>
    {#key navegacao.chave}
      <AreaCentral>
        {#if navegacao.atual.tela === "inicio"}
          {#if campanha}<TelaDaCampanha {campanha} />{:else}<TelaInicial />{/if}
        {:else if navegacao.atual.tela === "personagens"}
          {#if navegacao.atual.item === INVENTARIO_DO_GRUPO}
            <TelaDoInventarioDoGrupo />
          {:else if navegacao.atual.item}
            <TelaDoPersonagem id={navegacao.atual.item} />
          {:else}
            <TelaDePersonagens />
          {/if}
        {:else if navegacao.atual.tela === "mapas"}
          {#if navegacao.atual.item}
            <TelaDoMapa id={navegacao.atual.item} />
          {:else}
            <TelaDeMapas />
          {/if}
        {:else if navegacao.atual.tela === "notas"}
          {#if navegacao.atual.item}
            <TelaDaNota id={navegacao.atual.item} />
          {:else}
            <TelaDeNotas />
          {/if}
        {:else if navegacao.atual.tela === "encontros"}
          {#if navegacao.atual.item}
            <TelaDoEncontro id={navegacao.atual.item} />
          {:else}
            <TelaDeEncontros />
          {/if}
        {:else if navegacao.atual.tela === "combate"}
          <TelaDeCombate encontro={navegacao.atual.item} />
        {:else if navegacao.atual.tela === "lixeira"}
          <TelaDaLixeira />
        {:else if navegacao.atual.tela === "cadastro"}
          <TelaDeCadastro tipo={navegacao.atual.item as TipoDaBiblioteca} />
        {:else if navegacao.atual.item}
          <TelaDoItemDaBiblioteca id={navegacao.atual.item} />
        {:else}
          <TelaDaBiblioteca />
        {/if}
      </AreaCentral>
    {/key}
    {#if rolador.aberta}<BandejaDeRolagens />{/if}
  </div>
  {#if barra.aberta}
    <BarraLateral aoFechar={sairDaBarra} />
  {/if}
</div>

<BuscaGeral bind:this={busca} />

<style>
  .estrutura {
    display: grid;
    flex: 1;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-rows: minmax(0, 1fr);
    min-height: 0;
  }

  .centro {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .topo {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.75rem 1rem 0.5rem;
    container-type: inline-size;
  }

  /* Com a barra aberta em uma janela de 1024 px, os botões não caberiam em uma linha. */
  @container (max-width: 32rem) {
    kbd {
      display: none;
    }
  }

  .topo button {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  kbd {
    color: var(--texto-discreto);
    font: inherit;
    font-size: 0.875rem;
  }

  [aria-expanded="true"] {
    background: var(--selecionado);
  }
</style>
