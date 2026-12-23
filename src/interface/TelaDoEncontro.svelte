<script lang="ts">
  import CampoDeNome from "./CampoDeNome.svelte";
  import CitadoEm from "./CitadoEm.svelte";
  import DificuldadeDoEncontro from "./DificuldadeDoEncontro.svelte";
  import EditorDeTexto from "./EditorDeTexto.svelte";
  import ExcluirItem from "./ExcluirItem.svelte";
  import IniciarCombate from "./IniciarCombate.svelte";
  import PcsDoEncontro from "./PcsDoEncontro.svelte";
  import QuemEstaNoEncontro from "./QuemEstaNoEncontro.svelte";
  import { obterRegras } from "./regras";

  let { id }: { id: string } = $props();

  const { acoes, ler } = obterRegras();
  const encontro = $derived(ler((consultas) => consultas.encontro(id)));
  const descrito = $derived(ler((consultas) => consultas.encontroDescrito(id)));
</script>

{#if encontro && descrito}
  <div class="tela">
    <header>
      <h1>{encontro.nome}</h1>
      <IniciarCombate encontros={[encontro]} />
      <ExcluirItem {id} />
    </header>
    <CampoDeNome
      rotulo="Nome"
      valor={encontro.nome}
      aoMudar={(nome) => acoes.alterarEncontro(id, { nome })}
    />
    <DificuldadeDoEncontro dificuldade={descrito.dificuldade} foraDaConta={descrito.foraDaConta} />
    <QuemEstaNoEncontro {id} inimigos={descrito.inimigos} npcs={descrito.npcs} />
    <PcsDoEncontro {id} pcs={descrito.pcs} />
    <EditorDeTexto
      rotulo="Anotações"
      texto={encontro.anotacoes}
      aoMudar={(anotacoes) => acoes.alterarEncontro(id, { anotacoes })}
    />
    <CitadoEm {id} />
  </div>
{:else}
  <h1>Encontro</h1>
  <p>Este Encontro não existe mais.</p>
{/if}

<style>
  .tela {
    --altura-minima-do-texto: 10rem;

    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
    max-width: 60rem;
  }

  /* Com a barra lateral aberta, os botões podem descer para o título não ficar espremido. */
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1rem;
  }

  h1 {
    flex: 1 0 12rem;
    min-width: 0;
    margin-bottom: 0;
    overflow-wrap: anywhere;
  }

  .tela > :global(.aviso) {
    margin: 0;
  }
</style>
