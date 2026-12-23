<script lang="ts">
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";

  /** Leva à preparação do Combate de cada Encontro ou, se já há um em andamento, a ele. */
  interface Props {
    encontros: readonly { readonly id: string; readonly nome: string }[];
    /** Onde a tela não diz qual é o Encontro. */
    comNome?: boolean;
  }

  let { encontros, comNome = false }: Props = $props();

  const { ler } = obterRegras();
  const navegacao = obterNavegacao();
  const emAndamento = $derived(ler((consultas) => consultas.combate()) !== null);
</script>

{#if emAndamento && encontros.length > 0}
  <button type="button" onclick={() => navegacao.abrir("combate")}>Ir para o Combate em andamento</button>
{:else}
  {#each encontros as { id, nome } (id)}
    <button type="button" class="principal" onclick={() => navegacao.abrir("combate", id)}>
      Iniciar Combate{comNome ? `: ${nome}` : ""}
    </button>
  {/each}
{/if}

<style>
  button {
    min-width: 0;
    overflow-wrap: anywhere;
  }
</style>
