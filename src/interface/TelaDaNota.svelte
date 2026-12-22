<script lang="ts">
  import CampoDeEtiquetas from "./CampoDeEtiquetas.svelte";
  import CampoDeImagem from "./CampoDeImagem.svelte";
  import CampoDeNome from "./CampoDeNome.svelte";
  import CitadoEm from "./CitadoEm.svelte";
  import EditorDeTexto from "./EditorDeTexto.svelte";
  import { obterRegras } from "./regras";

  let { id }: { id: string } = $props();

  const { acoes, ler } = obterRegras();
  const nota = $derived(ler((consultas) => consultas.nota(id)));
  const etiquetasEmUso = $derived(ler((consultas) => consultas.etiquetasDasNotas()));
</script>

{#if nota}
  <div class="tela">
    <h1>{nota.titulo}</h1>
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

  h1 {
    margin-bottom: 0;
    overflow-wrap: anywhere;
  }

  .tela > :global(.aviso) {
    margin: 0;
  }
</style>
