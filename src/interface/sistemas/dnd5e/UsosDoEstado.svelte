<script lang="ts">
  import type { UsosDescritos } from "../../../regras";
  import CampoDeNumero from "../../CampoDeNumero.svelte";
  import { obterRegras } from "../../regras";

  /** O que o Personagem gasta e recupera, com quantos já foram e quantos restam. */
  let { id, titulo, usos }: { id: string; titulo: string; usos: readonly UsosDescritos[] } = $props();

  const { acoes } = obterRegras();
  const base = $props.id();

  const mudar = (chave: string, gastos: number) => acoes.alterarEstado(id, { gastos: { [chave]: gastos } });
</script>

<section aria-labelledby={base}>
  <h3 id={base}>{titulo}</h3>
  <ul>
    {#each usos as { chave, nome, total, gastos, disponiveis, recupera } (chave)}
      {const semNenhum = $derived(disponiveis === 0)}
      <li aria-label={nome}>
        <div class="nome">
          {nome}
          <span class="discreto">Recuperação: {recupera}</span>
        </div>
        <div class="disponiveis" role="status">
          {#if disponiveis === null}Total ainda não calculado{:else}
            <strong>{disponiveis} de {total}</strong> {total === 1 ? "disponível" : "disponíveis"}
          {/if}
        </div>
        <button
          type="button"
          aria-label={`Usar ${nome}`}
          aria-disabled={semNenhum}
          onclick={() => semNenhum || mudar(chave, gastos + 1)}>Usar</button
        >
        <button
          type="button"
          aria-label={`Devolver ${nome}`}
          aria-disabled={gastos === 0}
          onclick={() => gastos === 0 || mudar(chave, gastos - 1)}>Devolver</button
        >
        <div class="usados">
          <CampoDeNumero
            rotulo="Usados"
            valor={gastos}
            maximo={total ?? undefined}
            aoMudar={(novo) => mudar(chave, novo ?? Number.NaN)}
          />
        </div>
      </li>
    {/each}
  </ul>
</section>

<style>
  h3 {
    margin: 0;
    font-size: 1rem;
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem 0.75rem;
    padding: 0.5rem 0;
    border-bottom: 1px solid var(--divisoria);
  }

  .nome {
    flex: 1 1 12rem;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .disponiveis {
    flex: 0 0 9rem;
  }

  .usados {
    flex: 0 0 9.5rem;
  }

  /* O nome já diz o que é: o rótulo cabe ao lado. */
  .usados :global(label) {
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
  }

  .discreto {
    display: block;
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
