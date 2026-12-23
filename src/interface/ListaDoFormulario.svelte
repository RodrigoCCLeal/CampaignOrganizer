<script lang="ts">
  import { tick } from "svelte";
  import { emBranco, temOQuePerder, type Campo, type Rascunho } from "../regras";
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

  /**
   * Os que têm resumo ficam recolhidos, menos os que o Mestre acrescenta ou abre: um item pode ter
   * dezenas de Efeitos, com outros dentro.
   */
  let abertos = $state.raw<ReadonlySet<number>>(new Set());
  const estaAberto = (identidade: number | undefined) =>
    !campo.resumir || (identidade !== undefined && abertos.has(identidade));

  function alternar(identidade: number): void {
    const novos = new Set(abertos);
    if (!novos.delete(identidade)) novos.add(identidade);
    abertos = novos;
  }

  let lista: HTMLDivElement;
  let confirmacao = $state<Confirmacao>();
  let aRetirar = $state(0);
  let botaoDeAcrescentar: HTMLButtonElement;

  async function acrescentar(): Promise<void> {
    const nova = proxima++;
    identidades = [...identidades, nova];
    abertos = new Set([...abertos, nova]);
    aoMudar([...itens, emBranco(campo.campos)]);
    // O botão fica abaixo do que ele criou: quem usa o teclado teria de voltar.
    await tick();
    const campos = lista.querySelector(`:scope > .item:nth-of-type(${itens.length}) > .campos`);
    campos?.querySelector<HTMLElement>("input, select, button")?.focus();
  }

  function pedirParaRetirar(indice: number): void {
    aRetirar = indice;
    if (temOQuePerder(campo.campos, itens[indice]!)) confirmacao?.abrir();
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

  function comResumo(indice: number): string {
    const resumo = itens[indice] && campo.resumir?.(itens[indice]);
    return resumo ? `${nomear(indice)}: ${resumo}` : nomear(indice);
  }
</script>

<div class="lista" bind:this={lista} role="group" aria-labelledby={`${id}-rotulo`}>
  <strong id={`${id}-rotulo`}>{campo.rotulo}{campo.opcional ? " (opcional)" : ""}</strong>
  {#if campo.ajuda}<small>{campo.ajuda}</small>{/if}
  {#each itens as item, indice (identidades[indice] ?? `novo ${indice}`)}
    <div class="item" role="group" aria-label={nomear(indice)}>
      <div class="topo">
        {#if campo.resumir}
          <button
            type="button"
            class="resumo"
            aria-expanded={estaAberto(identidades[indice])}
            onclick={() => alternar(identidades[indice]!)}
          >
            {comResumo(indice)}
          </button>
        {:else}
          <span>{nomear(indice)}</span>
        {/if}
        <button
          type="button"
          aria-label={`Retirar ${nomear(indice)}`}
          onclick={() => pedirParaRetirar(indice)}
        >
          Retirar
        </button>
      </div>
      {#if estaAberto(identidades[indice])}
        <CamposDoFormulario
          campos={campo.campos}
          valores={item}
          aoMudar={(novo) => aoMudar(itens.map((outro, posicao) => (posicao === indice ? novo : outro)))}
        />
      {/if}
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
  <p>Tudo o que está em “{itens[aRetirar]?.nome || comResumo(aRetirar)}” sai junto.</p>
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

  .topo .resumo {
    flex: 1;
    min-width: 0;
    border-color: transparent;
    background: none;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .resumo::before {
    content: "▸ ";
  }

  .resumo[aria-expanded="true"]::before {
    content: "▾ ";
  }

  .acrescentar {
    justify-self: start;
  }

  small {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
