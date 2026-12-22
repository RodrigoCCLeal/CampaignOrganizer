<script lang="ts">
  import { emBranco, type Campo, type Rascunho } from "../regras";
  import CamposDoFormulario from "./CamposDoFormulario.svelte";
  import Confirmacao from "./Confirmacao.svelte";

  interface Props {
    campo: Extract<Campo, { tipo: "lista" }>;
    itens: readonly Rascunho[];
    aoMudar: (itens: readonly Rascunho[]) => void;
  }

  let { campo, itens, aoMudar }: Props = $props();

  const id = $props.id();

  // Cada item leva a sua identidade: retirar um não pode passar o editor dele para o seguinte.
  let proxima = 0;
  let identidades = $state.raw<readonly number[]>([]);
  $effect.pre(() => {
    if (identidades.length !== itens.length) identidades = itens.map(() => proxima++);
  });

  let confirmacao = $state<Confirmacao>();
  let aRetirar = $state(0);
  let botaoDeAcrescentar: HTMLButtonElement;

  function acrescentar(): void {
    identidades = [...identidades, proxima++];
    aoMudar([...itens, emBranco(campo.campos)]);
  }

  /** Só pergunta quando há o que perder: um texto escrito ou Efeitos. */
  function pedirParaRetirar(indice: number): void {
    const valioso = campo.campos.some(({ tipo }) => tipo === "texto-formatado" || tipo === "efeitos");
    const vazio = JSON.stringify(itens[indice]) === JSON.stringify(emBranco(campo.campos));
    aRetirar = indice;
    if (valioso && !vazio) confirmacao?.abrir();
    else retirar();
  }

  function retirar(): void {
    confirmacao?.fechar();
    const outros = <T,>(lista: readonly T[]) => lista.filter((_, indice) => indice !== aRetirar);
    identidades = outros(identidades);
    aoMudar(outros(itens));
    botaoDeAcrescentar.focus();
  }

  function nomear(indice: number): string {
    return `${campo.item} ${indice + 1}`;
  }
</script>

<div class="lista" role="group" aria-labelledby={`${id}-rotulo`}>
  <strong id={`${id}-rotulo`}>{campo.rotulo}{campo.opcional ? " (opcional)" : ""}</strong>
  {#if campo.ajuda}<small>{campo.ajuda}</small>{/if}
  {#each itens as item, indice (identidades[indice] ?? `novo ${indice}`)}
    <div class="item" role="group" aria-label={nomear(indice)}>
      <div class="topo">
        <span>{nomear(indice)}</span>
        <button
          type="button"
          aria-label={`Retirar ${nomear(indice)}`}
          onclick={() => pedirParaRetirar(indice)}
        >
          Retirar
        </button>
      </div>
      <CamposDoFormulario
        campos={campo.campos}
        valores={item}
        aoMudar={(novo) => aoMudar(itens.map((outro, posicao) => (posicao === indice ? novo : outro)))}
      />
    </div>
  {/each}
  <button type="button" class="acrescentar" bind:this={botaoDeAcrescentar} onclick={acrescentar}>
    Acrescentar: {campo.item}
  </button>
</div>

<Confirmacao
  bind:this={confirmacao}
  titulo={`Retirar ${nomear(aRetirar)}?`}
  acao="Retirar"
  aoConfirmar={retirar}
>
  <p>O texto e os Efeitos que houver em “{itens[aRetirar]?.nome || nomear(aRetirar)}” saem junto.</p>
</Confirmacao>

<style>
  .lista {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.5rem;
    min-width: 0;
  }

  .item {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.5rem;
    min-width: 0;
    padding: 0.75rem;
    border: 1px solid var(--divisoria);
    border-radius: 4px;
  }

  .topo {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    color: var(--texto-discreto);
  }

  .topo button {
    padding: 0.25rem 0.5rem;
    color: var(--texto);
  }

  .acrescentar {
    justify-self: start;
  }

  small {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
