<script lang="ts">
  import CampoDeNome from "./CampoDeNome.svelte";
  import CitadoEm from "./CitadoEm.svelte";
  import ExcluirItem from "./ExcluirItem.svelte";
  import { obterRegras } from "./regras";

  /** Aparece na barra lateral, para não tirar espaço do Mapa. */
  let { id }: { id: string } = $props();

  const { acoes, ler } = obterRegras();
  const mapa = $derived(ler((consultas) => consultas.mapa(id)));
</script>

{#if mapa}
  <div class="detalhes">
    <CampoDeNome
      rotulo="Nome do Mapa"
      valor={mapa.nome}
      aoMudar={(nome) => acoes.alterarMapa(id, { nome })}
    />
    <p class="medidas">Imagem de {mapa.largura} × {mapa.altura} px</p>
    <CitadoEm {id} />
    <ExcluirItem {id} />
  </div>
{:else}
  <p>Este Mapa não existe mais.</p>
{/if}

<style>
  .detalhes {
    display: grid;
    gap: 1rem;
  }

  .detalhes > :global(.aviso),
  .medidas {
    margin: 0;
  }

  .medidas {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
