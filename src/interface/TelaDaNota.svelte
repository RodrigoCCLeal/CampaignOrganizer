<script lang="ts">
  import type { MudancaDeNota } from "../regras";
  import CampoDeEtiquetas from "./CampoDeEtiquetas.svelte";
  import CampoDeImagem from "./CampoDeImagem.svelte";
  import { obterRegras } from "./regras";

  let { id }: { id: string } = $props();

  const { acoes, ler } = obterRegras();
  const nota = $derived(ler((consultas) => consultas.nota(id)));
  const etiquetasEmUso = $derived(ler((consultas) => consultas.etiquetasDasNotas()));

  // O texto digitado pode estar vazio ou com espaços nas pontas antes de valer como título.
  // svelte-ignore state_referenced_locally (Estrutura recria a tela a cada Nota)
  let titulo = $state(nota?.titulo ?? "");
  let erro = $state("");

  function alterar(mudanca: MudancaDeNota): void {
    const resultado = acoes.alterarNota(id, mudanca);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
  }

  function sairDoTitulo(): void {
    titulo = nota?.titulo ?? "";
    erro = "";
  }
</script>

{#if nota}
  <div class="tela">
    <h1>{nota.titulo}</h1>
    <label>
      Título
      <input
        type="text"
        bind:value={titulo}
        oninput={() => alterar({ titulo })}
        onblur={sairDoTitulo}
      />
    </label>
    {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
    <CampoDeEtiquetas
      etiquetas={nota.etiquetas}
      sugestoes={etiquetasEmUso}
      aoMudar={(etiquetas) => alterar({ etiquetas })}
    />
    <CampoDeImagem
      imagem={nota.imagem}
      alt={`Imagem da Nota ${nota.titulo}`}
      aoEscolher={(origem) => acoes.escolherImagemDaNota(id, origem)}
      aoRetirar={() => acoes.alterarNota(id, { imagem: null })}
    />
    <label>
      Texto
      <textarea
        rows="16"
        value={nota.texto}
        oninput={(evento) => alterar({ texto: evento.currentTarget.value })}
      ></textarea>
    </label>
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

  .tela > .aviso {
    margin: 0;
  }
</style>
