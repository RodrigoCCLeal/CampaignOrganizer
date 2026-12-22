<script lang="ts">
  import { obterRegras } from "./regras";

  const { ler } = obterRegras();
  const atribuicoes = $derived(ler((consultas) => consultas.atribuicoesDaBiblioteca()));
</script>

{#if atribuicoes.length > 0}
  <section aria-label="Licenças do conteúdo">
    <h2>Licenças do conteúdo</h2>
    {#each atribuicoes as { pacote, texto }, indice (indice)}
      <p><strong>{pacote}:</strong> {texto}</p>
    {/each}
  </section>
{/if}

<style>
  section {
    padding-top: 0.75rem;
    border-top: 1px solid var(--divisoria);
    color: var(--texto-discreto);
    font-size: 0.875rem;
    overflow-wrap: anywhere;
  }

  h2 {
    margin: 0;
    font-size: 1.125rem;
  }

  p {
    margin: 0.5rem 0 0;
  }
</style>
