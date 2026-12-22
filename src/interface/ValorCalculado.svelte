<script lang="ts">
  import type { ValorDaFicha } from "../regras";

  /** Um valor da Ficha. Aberto, mostra de onde vem cada parcela e o que ainda pode mudá-lo. */
  interface Props {
    valor: ValorDaFicha;
    /** No lugar do rótulo inteiro, onde o contexto já diz o resto. */
    rotulo?: string;
  }

  let { valor, rotulo = valor.rotulo }: Props = $props();
</script>

<details>
  <summary>
    <span class="rotulo">{rotulo}</span>
    {#if valor.valor !== null && valor.ressalvas.length > 0}<small>parcial</small>{/if}
    <strong>{valor.escrito}</strong>
  </summary>
  <div class="contas">
    {#if valor.parcelas.length > 0}
      <ul aria-label={`Parcelas de ${valor.rotulo}`}>
        {#each valor.parcelas as { origem, escrito }, indice (indice)}
          <li><span>{origem}</span> <strong>{escrito}</strong></li>
        {/each}
      </ul>
    {/if}
    {#if valor.faltam.length > 0}<p>Para calcular, falta: {valor.faltam.join(", ")}.</p>{/if}
    {#each valor.ressalvas as ressalva (ressalva)}<p>{ressalva}</p>{/each}
    {#each valor.situacionais as situacional, indice (indice)}<p>À parte: {situacional}.</p>{/each}
  </div>
</details>

<style>
  details {
    min-width: 0;
    border-bottom: 1px solid var(--divisoria);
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

  li strong {
    color: var(--texto);
  }

  p {
    margin: 0;
  }
</style>
