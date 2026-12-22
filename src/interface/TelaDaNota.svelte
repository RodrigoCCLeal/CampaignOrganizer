<script lang="ts">
  import CampoDeEtiquetas from "./CampoDeEtiquetas.svelte";
  import CampoDeImagem from "./CampoDeImagem.svelte";
  import CampoDeNome from "./CampoDeNome.svelte";
  import CitadoEm from "./CitadoEm.svelte";
  import EditorDeTexto from "./EditorDeTexto.svelte";
  import ExcluirItem from "./ExcluirItem.svelte";
  import { obterRegras } from "./regras";

  let { id }: { id: string } = $props();

  const { acoes, ler } = obterRegras();
  const nota = $derived(ler((consultas) => consultas.nota(id)));
  const etiquetasEmUso = $derived(ler((consultas) => consultas.etiquetasDasNotas()));
</script>

{#if nota}
  <div class="tela">
    <header>
      <h1>{nota.titulo}</h1>
      <ExcluirItem {id} />
    </header>
    <CampoDeNome
      rotulo="Título"
      valor={nota.titulo}
      aoMudar={(titulo) => acoes.alterarNota(id, { titulo })}
    />
    <CampoDeEtiquetas
      etiquetas={nota.etiquetas}
      sugestoes={etiquetasEmUso}
      aoMudar={(etiquetas) => acoes.alterarNota(id, { etiquetas })}
    />
    <CampoDeImagem
      imagem={nota.imagem}
      alt={`Imagem da Nota ${nota.titulo}`}
      aoEscolher={(origem) => acoes.escolherImagemDaNota(id, origem)}
      aoRetirar={() => acoes.alterarNota(id, { imagem: null })}
    />
    <EditorDeTexto
      rotulo="Texto"
      texto={nota.texto}
      aoMudar={(texto) => acoes.alterarNota(id, { texto })}
    />
    <CitadoEm {id} />
  </div>
{:else}
  <h1>Nota</h1>
  <p>Esta Nota não existe mais.</p>
{/if}

<style>
  .tela {
    display: grid;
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
