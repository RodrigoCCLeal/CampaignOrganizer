<script lang="ts">
  import CampoDeImagem from "./CampoDeImagem.svelte";
  import CampoDeNome from "./CampoDeNome.svelte";
  import CitadoEm from "./CitadoEm.svelte";
  import EditorDeTexto from "./EditorDeTexto.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import TipoDoPersonagem from "./TipoDoPersonagem.svelte";

  let { id }: { id: string } = $props();

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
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
    </header>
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
    <CitadoEm {id} />
  </div>
{:else}
  <h1>Personagem</h1>
  <p>Este Personagem não existe mais.</p>
{/if}

<style>
  .tela {
    display: grid;
    gap: 1.25rem;
    max-width: 60rem;
  }

  header {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  h1 {
    flex: 1;
    min-width: 0;
    margin-bottom: 0;
    overflow-wrap: anywhere;
  }

  .tela > :global(.aviso) {
    margin: 0;
  }
</style>
