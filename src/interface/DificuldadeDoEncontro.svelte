<script lang="ts">
  import type { DificuldadeDoEncontro, ForaDaConta } from "../regras";

  interface Props {
    dificuldade: DificuldadeDoEncontro;
    foraDaConta: readonly ForaDaConta[];
  }

  let { dificuldade, foraDaConta }: Props = $props();

  const titulo = $props.id();
  const numero = new Intl.NumberFormat("pt-BR");
</script>

<section aria-labelledby={titulo}>
  <h2 id={titulo}>Dificuldade</h2>
  {#if dificuldade.falta === null}
    <p class="resultado" role="status">{dificuldade.rotulo}</p>
    <p>{dificuldade.conta}. {dificuldade.explicacao}</p>
    <dl aria-label="XP a partir do qual o Encontro tem cada dificuldade para estes PCs">
      {#each dificuldade.limites as { nivel, rotulo, xp } (nivel)}
        <div class={{ atingido: dificuldade.nivel === nivel }}>
          <dt>{rotulo}</dt>
          <dd>{numero.format(xp)} XP</dd>
        </div>
      {/each}
    </dl>
    <p class="discreto">
      O XP ajustado só mede a dificuldade. Para os PCs, os adversários valem {numero.format(
        dificuldade.xp,
      )} XP.
    </p>
  {:else}
    <p role="status">{dificuldade.falta}</p>
  {/if}
  {#if foraDaConta.length > 0}
    <div class="fora">
      <h3>Fora da conta</h3>
      <ul>
        <!-- Um NPC que virou PC, ainda sem nível, aparece duas vezes. -->
        {#each foraDaConta as { nome, motivo }, indice (indice)}
          <li><strong>{nome}:</strong> {motivo}</li>
        {/each}
      </ul>
    </div>
  {/if}
</section>

<style>
  section {
    display: grid;
    gap: 0.5rem;
    overflow-wrap: anywhere;
  }

  h2,
  h3,
  p,
  dl,
  dd {
    margin: 0;
  }

  h3 {
    font-size: 1rem;
  }

  .resultado {
    color: var(--destaque);
    font-size: 1.5rem;
    font-weight: 600;
    line-height: 1.2;
  }

  dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr));
    gap: 0.5rem;
  }

  dl div {
    padding: 0.375rem 0.75rem;
    border: 1px solid var(--divisoria);
    border-radius: 4px;
  }

  .atingido {
    border-color: var(--destaque);
    background: var(--selecionado);
  }

  dt {
    font-weight: 600;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  .fora {
    padding: 0.75rem 1rem;
    border-radius: 4px;
    background: var(--selecionado);
  }

  ul {
    margin: 0.25rem 0 0;
    padding-left: 1.25rem;
  }
</style>
