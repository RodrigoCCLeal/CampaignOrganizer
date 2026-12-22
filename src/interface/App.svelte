<script lang="ts">
  import type { ModuloDeRegras } from "../regras";

  let { regras }: { regras: ModuloDeRegras } = $props();

  const aplicativo = $derived(regras.consultas.aplicativo());
</script>

<main>
  <h1>{aplicativo.nome}</h1>
</main>

<style>
  main {
    display: grid;
    min-height: 100vh;
    place-items: center;
  }

  h1 {
    margin: 0;
    font-size: 2rem;
    font-weight: 600;
  }
</style>
