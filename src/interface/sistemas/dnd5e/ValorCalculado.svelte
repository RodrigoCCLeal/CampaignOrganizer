<script lang="ts">
  import type { Resultado, ValorDaFicha } from "../../../regras";
  import BotaoDeRolagem from "../../BotaoDeRolagem.svelte";
  import CampoDeNumero from "../../CampoDeNumero.svelte";
  import { obterRegras } from "../../regras";

  /**
   * Um valor da Ficha. Aberto, mostra de onde vem cada parcela e o que ainda pode mudá-lo, e
   * deixa pôr outro no lugar dele.
   */
  interface Props {
    /** O Personagem. */
    id: string;
    valor: ValorDaFicha;
    /** No lugar do rótulo inteiro, onde o contexto já diz o resto. */
    rotulo?: string;
    /** Se é o bônus de uma rolagem, que o Mestre faz dali mesmo. */
    rola?: boolean;
  }

  let { id, valor, rotulo = valor.rotulo, rola = false }: Props = $props();

  const { acoes } = obterRegras();
  const contas = $derived(valor.calculado ?? valor);
  let aberto = $state(false);
  let campo = $state<HTMLElement>();

  function fixar(novo: number | null): Resultado {
    // O campo fica em branco no meio da digitação. Quem volta ao cálculo é só o botão.
    if (novo === null) return { ok: true };
    return acoes.alterarFichaCompleta(id, { fixados: { [valor.chave]: novo } });
  }

  function voltarAoCalculo(): void {
    acoes.alterarFichaCompleta(id, { fixados: { [valor.chave]: null } });
    // O botão some, e o teclado segue do campo ao lado.
    campo?.querySelector("input")?.focus();
  }
</script>

<div class="valor">
  <details bind:open={aberto}>
    <summary>
      <span class="rotulo">{rotulo}</span>
      {#if valor.calculado}
        <small class="fixado">alterado à mão</small>
      {:else if valor.valor !== null && valor.ressalvas.length > 0}<small>parcial</small>{/if}
      <strong>{valor.escrito}</strong>
    </summary>
    <div class="contas">
      {#if valor.calculado}<p>Pelo cálculo seria <strong>{contas.escrito}</strong>:</p>{/if}
      {#if contas.parcelas.length > 0}
        <ul aria-label={`Parcelas de ${valor.rotulo}`}>
          {#each contas.parcelas as { origem, escrito }, indice (indice)}
            <li><span>{origem}</span> <strong>{escrito}</strong></li>
          {/each}
        </ul>
      {/if}
      {#if contas.faltam.length > 0}<p>Para calcular, falta: {contas.faltam.join(", ")}.</p>{/if}
      {#each contas.ressalvas as ressalva (ressalva)}<p>{ressalva}</p>{/each}
      {#each valor.situacionais as situacional, indice (indice)}<p>À parte: {situacional}.</p>{/each}
      <!-- São dezenas por Ficha: cada campo só existe enquanto o valor está aberto. -->
      {#if aberto}
        <div class="fixar" role="group" aria-label={valor.rotulo} bind:this={campo}>
          <CampoDeNumero
            rotulo="Alterar à mão"
            valor={valor.calculado ? valor.valor : null}
            minimo={null}
            decimal
            aoMudar={fixar}
          />
          {#if valor.calculado}
            <button type="button" onclick={voltarAoCalculo}>Voltar ao cálculo</button>
          {/if}
        </div>
      {/if}
    </div>
  </details>
  {#if rola && valor.valor !== null}
    <BotaoDeRolagem alvo={{ de: id, chave: valor.chave }} rotulo={`Rolar ${valor.rotulo}`} />
  {/if}
</div>

<style>
  .valor {
    display: flex;
    align-items: start;
    gap: 0.25rem;
    min-width: 0;
    border-bottom: 1px solid var(--divisoria);
  }

  details {
    flex: 1;
    min-width: 0;
  }

  summary {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    padding: 0.375rem 0;
    cursor: pointer;
  }

  summary::before {
    content: "▸";
    color: var(--texto-discreto);
  }

  details[open] > summary::before {
    content: "▾";
  }

  .rotulo {
    flex: 1;
    min-width: 0;
  }

  small {
    color: var(--destaque);
    font-size: 0.875rem;
  }

  .contas {
    display: grid;
    gap: 0.375rem;
    padding: 0 0 0.5rem 1.25rem;
    color: var(--texto-discreto);
    font-size: 0.9375rem;
    overflow-wrap: anywhere;
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .fixado {
    padding: 0 0.375rem;
    border: 1px solid currentColor;
    border-radius: 4px;
  }

  .fixar {
    display: grid;
    justify-items: start;
    gap: 0.5rem;
    color: var(--texto);
  }

  p strong,
  li strong {
    color: var(--texto);
  }

  li strong {
    flex-shrink: 0;
    white-space: nowrap;
  }

  p {
    margin: 0;
  }
</style>
