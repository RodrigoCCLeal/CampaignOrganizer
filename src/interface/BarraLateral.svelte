<script lang="ts">
  import { ID_DA_BARRA, obterBarra } from "./barra.svelte";
  import Icone from "./Icone.svelte";

  let { aoFechar }: { aoFechar: () => void } = $props();

  const barra = obterBarra();

  function aoTeclar(evento: KeyboardEvent): void {
    if (evento.key !== "Escape" || evento.defaultPrevented) return;
    evento.preventDefault();
    aoFechar();
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (Esc fecha a barra a partir de qualquer controle dentro dela) -->
<aside id={ID_DA_BARRA} aria-label="Resumo" tabindex="-1" onkeydown={aoTeclar}>
  <header>
    <h2>Resumo</h2>
    <button type="button" aria-label="Fechar resumo" title="Fechar resumo" onclick={aoFechar}>
      <Icone nome="fechar" />
    </button>
  </header>
  {#key barra.conteudo}
    {#if barra.conteudo}
      <barra.conteudo.componente {...barra.conteudo.props} />
    {:else}
      <p>Nenhum resumo aberto. O que você consultar nas telas aparece aqui.</p>
    {/if}
  {/key}
</aside>

<style>
  aside {
    box-sizing: border-box;
    width: 20rem;
    padding: 0.75rem 1rem 1rem;
    border-left: 1px solid var(--divisoria);
    background: var(--superficie);
    overflow-y: auto;
    overflow-wrap: anywhere;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  h2 {
    margin: 0;
  }

  p {
    color: var(--texto-discreto);
  }
</style>
