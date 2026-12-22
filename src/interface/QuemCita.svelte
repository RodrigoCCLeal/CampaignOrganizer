<script lang="ts">
  import { obterRegras } from "./regras";
  import { descreverCitacao } from "./tipos-de-item";

  interface Props {
    id: string;
    /** O item já está na Lixeira, e os links já não funcionam. */
    excluido?: boolean;
  }

  /** Em uma confirmação: os itens com um link que fica sem destino. */
  let { id, excluido = false }: Props = $props();

  const { ler } = obterRegras();
  const citacoes = $derived(ler((consultas) => consultas.citacoes(id)).map(descreverCitacao));
</script>

{#if citacoes.length > 0}
  <p>
    {citacoes.length === 1 ? "Há um link" : `Há links em ${citacoes.length} lugares`} para este item, e
    lá {excluido ? "continuará aparecendo" : "aparecerá"} “item excluído”:
  </p>
  <ul>
    {#each citacoes as { id, nome, detalhe } (id)}
      <li><strong>{nome}</strong> <span>{detalhe}</span></li>
    {/each}
  </ul>
{:else}
  <p>Nada {excluido ? "fora da Lixeira " : ""}tem um link para este item.</p>
{/if}

<style>
  /* Pode ser longa, e os botões precisam continuar à vista. */
  ul {
    max-height: 12rem;
    margin: 0;
    padding-left: 1.25rem;
    overflow-y: auto;
  }

  span {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
