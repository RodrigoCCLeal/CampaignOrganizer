<script lang="ts">
  import CampoDeImagem from "./CampoDeImagem.svelte";
  import CampoDeNome from "./CampoDeNome.svelte";
  import CitadoEm from "./CitadoEm.svelte";
  import EditorDeTexto from "./EditorDeTexto.svelte";
  import ExcluirItem from "./ExcluirItem.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import { obterTelas } from "./telas-do-sistema";
  import TipoDoPersonagem from "./TipoDoPersonagem.svelte";

  let { id }: { id: string } = $props();

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const { Ficha } = obterTelas().personagem;
  const personagem = $derived(ler((consultas) => consultas.personagem(id)));

  function duplicar(): void {
    const copia = acoes.duplicarPersonagem(id);
    if (copia.ok) navegacao.abrir("personagens", copia.id);
  }
</script>

{#if personagem}
  <div class="tela">
    <header>
      <h1>{personagem.nome}</h1>
      <button type="button" onclick={duplicar}>Duplicar Personagem</button>
      <ExcluirItem {id} />
    </header>
    <Ficha {id}>
      {#snippet pagina(ficha)}
        <CampoDeNome
          rotulo="Nome"
          valor={personagem.nome}
          aoMudar={(nome) => acoes.alterarPersonagem(id, { nome })}
        />
        <TipoDoPersonagem
          tipo={personagem.tipo}
          aoMudar={(tipo) => acoes.alterarPersonagem(id, { tipo })}
        />
        <CampoDeImagem
          imagem={personagem.imagem}
          alt={`Imagem de ${personagem.nome}`}
          aoEscolher={(origem) => acoes.escolherImagemDoPersonagem(id, origem)}
          aoRetirar={() => acoes.alterarPersonagem(id, { imagem: null })}
        />
        <EditorDeTexto
          rotulo="Anotações"
          texto={personagem.anotacoes}
          aoMudar={(anotacoes) => acoes.alterarPersonagem(id, { anotacoes })}
        />
        {@render ficha()}
        <CitadoEm {id} />
      {/snippet}
    </Ficha>
  </div>
{:else}
  <h1>Personagem</h1>
  <p>Este Personagem não existe mais.</p>
{/if}

<style>
  .tela {
    /* A Ficha vem logo depois das anotações. */
    --altura-minima-do-texto: 10rem;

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
