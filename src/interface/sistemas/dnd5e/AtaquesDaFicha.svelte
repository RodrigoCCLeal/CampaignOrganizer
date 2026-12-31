<script lang="ts">
  import type { AtaqueDaFicha } from "../../../regras";
  import ValorCalculado from "./ValorCalculado.svelte";

  /** O que o Personagem faz com cada arma equipada e sem nenhuma. */
  let { id, ataques }: { id: string; ataques: readonly AtaqueDaFicha[] } = $props();
</script>

<p class="discreto">
  Um por arma equipada no inventário. Para alterar um dano à mão, digite só o que se soma ao dado.
</p>
<div class="ataques">
  {#each ataques as { id: qual, nome, detalhe, ataque, danos } (qual)}
    <div role="group" aria-label={nome}>
      <h4>{nome}</h4>
      <p class="discreto">{detalhe}</p>
      <ValorCalculado {id} valor={ataque} rotulo="Ataque" rola />
      {#each danos as { rotulo, dado, tipo, valor } (valor.chave)}
        <!-- Um dano sem dado, como o desarmado, já é o resultado. -->
        <ValorCalculado {id} {valor} rotulo={`${rotulo} (${tipo})`} rola={dado !== null} />
      {/each}
    </div>
  {/each}
</div>

<style>
  .ataques {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
    align-items: start;
    gap: 1.25rem 1.5rem;
  }

  .ataques > div {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  h4,
  p {
    margin: 0;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
