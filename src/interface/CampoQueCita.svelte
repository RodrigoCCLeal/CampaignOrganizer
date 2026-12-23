<script lang="ts">
  import { chaveNaBiblioteca, type CampoQueCita } from "../regras";
  import CampoDeItens from "./CampoDeItens.svelte";
  import { obterRegras } from "./regras";

  /** Escolhe pelo nome itens da Biblioteca, que podem ser milhares. */
  interface Props {
    rotulo: string;
    campo: CampoQueCita;
    /** Sem `varios`, escolher outro troca o que há. */
    varios: boolean;
    chaves: readonly string[];
    aoMudar: (chaves: readonly string[]) => void;
  }

  let { rotulo, campo, varios, chaves, aoMudar }: Props = $props();

  const { ler } = obterRegras();
  let busca: CampoDeItens;

  const escolhidos = $derived(
    ler((consultas) =>
      chaves.map((chave) => ({ chave, ...consultas.itemCitado(campo.de, chave) })),
    ),
  );

  function escolher(id: string) {
    const chave = chaveNaBiblioteca(id);
    if (chave !== null) aoMudar(varios ? [...chaves, chave] : [chave]);
    return { ok: true } as const;
  }

  function retirar(retirada: string): void {
    aoMudar(chaves.filter((chave) => chave !== retirada));
    busca.focar();
  }
</script>

{#if escolhidos.length > 0}
  <ul>
    {#each escolhidos as { chave, nome, ausente } (chave)}
      {const escrito = $derived(ausente ? `${nome} (não está na Biblioteca)` : nome)}
      <li>
        <span>{escrito}</span>
        <button type="button" aria-label={`Retirar ${escrito}`} onclick={() => retirar(chave)}>
          Retirar
        </button>
      </li>
    {/each}
  </ul>
{/if}
<CampoDeItens
  bind:this={busca}
  rotulo={`${!varios && chaves.length > 0 ? "Trocar" : "Procurar"}: ${rotulo}`}
  procurar={(texto) => ler((consultas) => consultas.sugestoesParaCitar(campo, texto, chaves))}
  semNome="Nenhum com este nome na Biblioteca."
  semItens="Não há mais nenhum na Biblioteca."
  aoEscolher={escolher}
/>

<style>
  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem 1.25rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  button {
    padding: 0.125rem 0.5rem;
  }
</style>
