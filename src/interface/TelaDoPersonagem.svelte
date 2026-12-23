<script lang="ts">
  import { tick } from "svelte";
  import CampoDeImagem from "./CampoDeImagem.svelte";
  import CampoDeNome from "./CampoDeNome.svelte";
  import CitadoEm from "./CitadoEm.svelte";
  import CriacaoGuiada from "./CriacaoGuiada.svelte";
  import EditorDeTexto from "./EditorDeTexto.svelte";
  import ExcluirItem from "./ExcluirItem.svelte";
  import FichaDoPersonagem from "./FichaDoPersonagem.svelte";
  import { guiaDaCriacao } from "./guia-da-criacao";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import SubidaDeNivel from "./SubidaDeNivel.svelte";
  import { subidaDeNivel } from "./subida-de-nivel";
  import TipoDoPersonagem from "./TipoDoPersonagem.svelte";

  let { id }: { id: string } = $props();

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const personagem = $derived(ler((consultas) => consultas.personagem(id)));

  const guia = guiaDaCriacao(navegacao);
  const subida = subidaDeNivel(navegacao);
  const ficha = $derived(guia.aberta || subida.aberta ? ler((consultas) => consultas.ficha(id)) : null);
  let daFicha = $state<FichaDoPersonagem>();

  async function voltarAFicha(): Promise<void> {
    guia.aberta = subida.aberta = false;
    await tick();
    daFicha?.focar();
  }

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
    {#if ficha?.tipo === "completa" && subida.aberta}
      <SubidaDeNivel {id} andamento={subida} aoFechar={voltarAFicha} />
    {:else if ficha?.tipo === "completa"}
      <CriacaoGuiada {id} {ficha} {guia} aoFechar={voltarAFicha} />
    {:else}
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
      <FichaDoPersonagem bind:this={daFicha} {id} />
      <CitadoEm {id} />
    {/if}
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
