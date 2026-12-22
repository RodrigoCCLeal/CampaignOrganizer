<script lang="ts">
  import { enderecoDaImagem } from "./nativo";
  import { obterRegras } from "./regras";

  interface Props {
    /** Referência guardada no item, relativa à pasta da Campanha aberta. */
    imagem: string;
    alt: string;
  }

  let { imagem, alt }: Props = $props();

  const { ler } = obterRegras();
  const campanha = $derived(ler((consultas) => consultas.campanhaAberta()));

  /** Qual imagem falhou: ao trocar por outra, o aviso deixa de valer sozinho. */
  let ausente = $state("");
</script>

{#if campanha}
  {#if ausente === imagem}
    <p class="aviso">
      A imagem não está na pasta da Campanha ou não pôde ser aberta. Arquivo: {imagem}
    </p>
  {:else}
    <img src={enderecoDaImagem(campanha.pasta, imagem)} {alt} onerror={() => (ausente = imagem)} />
  {/if}
{/if}

<style>
  img {
    display: block;
    max-width: 100%;
    /* Quem mostra a imagem em pouco espaço pode reduzir. */
    max-height: var(--altura-maxima-da-imagem, 24rem);
    border-radius: 4px;
  }
</style>
