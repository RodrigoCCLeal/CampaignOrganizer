<script lang="ts">
  import type { LembreteDoCombate } from "../regras";
  import { obterTelas, type Fazer } from "./telas-do-sistema";

  /** O que o Mestre precisa resolver. Nada espera por isso: ele pode seguir com a luta. */
  interface Props {
    lembretes: readonly LembreteDoCombate[];
    fazer: Fazer;
  }

  let { lembretes, fazer }: Props = $props();

  const { chave, Acoes } = obterTelas().combate.lembrete;
  const base = $props.id();
</script>

<!-- Sempre na tela, para o leitor de tela anunciar o que chega. -->
<div aria-live="polite">
  {#if lembretes.length > 0}
    <section>
      <h2 id={`${base}-titulo`}>{lembretes.length === 1 ? "1 lembrete" : `${lembretes.length} lembretes`}</h2>
      <ul aria-labelledby={`${base}-titulo`}>
        {#each lembretes as lembrete (chave(lembrete))}
          <li>
            <p><strong>{lembrete.nome}</strong> {lembrete.texto}</p>
            <div class="acoes">
              <Acoes {lembrete} {fazer} />
            </div>
          </li>
        {/each}
      </ul>
    </section>
  {/if}
</div>

<style>
  section {
    margin-top: 0.5rem;
    padding: 0.25rem 0.75rem;
    border-left: 4px solid var(--destaque);
    border-radius: 4px;
    background: var(--superficie);
  }

  /* Diz quantos são, porque a lista pode não caber. */
  h2 {
    margin: 0;
    color: var(--texto-discreto);
    font: inherit;
    font-size: 0.875rem;
  }

  ul {
    /* Uma bola de fogo pode trazer muitos: a lista rola, e a ordem dos turnos continua à vista. */
    max-height: 7.5rem;
    margin: 0;
    padding: 0;
    overflow-y: auto;
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.25rem 0.75rem;
    padding: 0.375rem 0;
  }

  li + li {
    border-top: 1px solid var(--divisoria);
  }

  p {
    flex: 1 1 9rem;
    min-width: 0;
    margin: 0;
    overflow-wrap: anywhere;
  }

  .acoes {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }

  .acoes :global(button) {
    padding: 0.25rem 0.625rem;
  }
</style>
