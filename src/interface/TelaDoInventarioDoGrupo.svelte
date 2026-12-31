<script lang="ts">
  import { INVENTARIO_DO_GRUPO } from "../regras";
  import Inventario from "./Inventario.svelte";
  import { obterRegras } from "./regras";

  const { ler } = obterRegras();
  const inventario = $derived(ler((consultas) => consultas.inventarioDoGrupo()));
</script>

<div class="tela">
  <h1>Inventário do grupo</h1>
  <p class="discreto">
    O que é de todos os PCs e de nenhum em particular, como um tesouro ainda por dividir.
  </p>
  <Inventario id={INVENTARIO_DO_GRUPO} {inventario} />
</div>

<style>
  .tela {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
    max-width: 60rem;
  }

  h1 {
    margin-bottom: 0;
  }

  .discreto {
    margin: 0;
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
