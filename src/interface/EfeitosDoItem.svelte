<script lang="ts">
  import type { EfeitoDescrito } from "../regras";
  import EfeitosDoItem from "./EfeitosDoItem.svelte";
  import TextoParaLer from "./TextoParaLer.svelte";

  /** O que o aplicativo calcula por uma característica, com as opções de cada escolha. */
  let { efeitos }: { efeitos: readonly EfeitoDescrito[] } = $props();
</script>

<ul class="efeitos">
  {#each efeitos as { texto, opcoes }, indice (indice)}
    <li>
      {texto}
      {#if opcoes.length > 0}
        <ul>
          {#each opcoes as opcao, indice (indice)}
            <li>
              <strong>{opcao.nome}</strong>
              <!-- O texto de um Pacote não tem links. -->
              {#if opcao.texto.length > 0}<TextoParaLer texto={opcao.texto} aoAbrirLink={() => undefined} />{/if}
              {#if opcao.efeitos.length > 0}<EfeitosDoItem efeitos={opcao.efeitos} />{/if}
            </li>
          {/each}
        </ul>
      {/if}
    </li>
  {/each}
</ul>

<style>
  ul {
    display: grid;
    gap: 0.25rem;
    margin: 0.25rem 0 0;
    padding-left: 1.25rem;
  }

  .efeitos {
    color: var(--texto-discreto);
    font-size: 0.9375rem;
  }

  strong {
    color: var(--texto);
  }
</style>
