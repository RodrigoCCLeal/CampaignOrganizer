<script lang="ts">
  import type { LembreteDoCombate, Resultado } from "../regras";
  import BotaoDeRolagem from "./BotaoDeRolagem.svelte";
  import { obterRegras } from "./regras";
  import TestesContraAMorte from "./TestesContraAMorte.svelte";

  /** O que o Mestre precisa resolver. Nada espera por isso: ele pode seguir com a luta. */
  interface Props {
    lembretes: readonly LembreteDoCombate[];
    fazer: (acao: () => Resultado) => void;
  }

  let { lembretes, fazer }: Props = $props();

  const { acoes } = obterRegras();
  const base = $props.id();

  function chaveDe(lembrete: LembreteDoCombate): string {
    const { participante, tipo, texto } = lembrete;
    if (lembrete.tipo === "teste-de-concentracao") return [participante, tipo, lembrete.teste].join(" ");
    // O texto do teste contra a morte muda a cada resultado, e o lembrete é o mesmo.
    return [participante, tipo, lembrete.tipo === "teste-contra-a-morte" ? "" : texto].join(" ");
  }
</script>

<!-- Sempre na tela, para o leitor de tela anunciar o que chega. -->
<div aria-live="polite">
  {#if lembretes.length > 0}
    <section>
      <h2 id={`${base}-titulo`}>{lembretes.length === 1 ? "1 lembrete" : `${lembretes.length} lembretes`}</h2>
      <ul aria-labelledby={`${base}-titulo`}>
        {#each lembretes as lembrete (chaveDe(lembrete))}
          {const { participante, nome } = $derived(lembrete)}
          <li>
            <p><strong>{nome}</strong> {lembrete.texto}</p>
            <div class="acoes">
              {#if lembrete.tipo === "condicao"}
                {const { condicao } = $derived(lembrete)}
                <button
                  type="button"
                  aria-label={`Tirar de ${nome}. ${lembrete.texto}`}
                  onclick={() => fazer(() => acoes.tirarCondicaoNoCombate(participante, condicao))}
                >
                  Tirar
                </button>
                <button
                  type="button"
                  aria-label={`Manter sem prazo em ${nome}. ${lembrete.texto}`}
                  onclick={() =>
                    fazer(() =>
                      acoes.marcarCondicaoNoCombate({ participantes: [participante], condicao, rodadas: null }),
                    )}
                >
                  Manter sem prazo
                </button>
              {:else if lembrete.tipo === "teste-contra-a-morte"}
                <TestesContraAMorte {participante} {nome} rolagem={lembrete.rolagem} {fazer} />
              {:else if lembrete.tipo === "teste-de-concentracao"}
                {const { teste, rolagem } = $derived(lembrete)}
                <BotaoDeRolagem alvo={rolagem} rotulo={`Rolar a salvaguarda de Constituição de ${nome}`}>
                  Rolar
                </BotaoDeRolagem>
                <button
                  type="button"
                  aria-label={`${nome} manteve a concentração`}
                  onclick={() => fazer(() => acoes.manterConcentracao(participante, teste))}
                >
                  Manteve
                </button>
                <button
                  type="button"
                  aria-label={`${nome} perdeu a concentração`}
                  onclick={() => fazer(() => acoes.encerrarConcentracao(participante))}
                >
                  Perdeu
                </button>
              {:else}
                <button
                  type="button"
                  aria-label={`Encerrar a concentração de ${nome}`}
                  onclick={() => fazer(() => acoes.encerrarConcentracao(participante))}
                >
                  Encerrar
                </button>
              {/if}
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
