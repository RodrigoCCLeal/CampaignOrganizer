<script lang="ts">
  import type { Resultado } from "../regras";
  import Imagem from "./Imagem.svelte";
  import { escolherImagem } from "./nativo";
  import { obterRegras } from "./regras";

  interface Props {
    imagem: string | null;
    alt: string;
    /** Recebe o caminho escolhido no diálogo do sistema. */
    aoEscolher: (origem: string) => Promise<Resultado>;
    aoRetirar: () => Resultado;
  }

  let { imagem, alt, aoEscolher, aoRetirar }: Props = $props();

  const { ler } = obterRegras();
  const extensoes = $derived(ler((consultas) => consultas.extensoesDeImagem()));

  let ocupado = $state(false);
  let erro = $state("");

  async function escolher(): Promise<void> {
    ocupado = true;
    erro = "";
    try {
      const origem = await escolherImagem(extensoes);
      if (origem !== null) mostrarErro(await aoEscolher(origem));
    } catch (motivo) {
      erro = `Houve um erro inesperado: ${motivo instanceof Error ? motivo.message : String(motivo)}`;
    } finally {
      ocupado = false;
    }
  }

  function mostrarErro(resultado: Resultado): void {
    erro = resultado.ok ? "" : resultado.erro.mensagem;
  }
</script>

<div class="campo" role="group" aria-label="Imagem">
  <span>Imagem</span>
  {#if imagem}<Imagem {imagem} {alt} />{/if}
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
  <div class="acoes">
    <button type="button" disabled={ocupado} onclick={escolher}>
      {imagem ? "Trocar imagem…" : "Escolher imagem…"}
    </button>
    {#if imagem}
      <button type="button" disabled={ocupado} onclick={() => mostrarErro(aoRetirar())}>
        Retirar imagem
      </button>
    {/if}
  </div>
</div>

<style>
  .campo {
    display: grid;
    gap: 0.375rem;
    justify-items: start;
  }

  .campo :global(.aviso) {
    margin: 0;
  }

  .acoes {
    display: flex;
    gap: 0.75rem;
  }
</style>
