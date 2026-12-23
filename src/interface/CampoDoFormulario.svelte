<script lang="ts">
  import {
    valorInicial,
    type Campo,
    type Rascunho,
    type TextoFormatado,
    type ValorDeOpcao,
  } from "../regras";
  import CampoQueCita from "./CampoQueCita.svelte";
  import CamposDoFormulario from "./CamposDoFormulario.svelte";
  import EditorDeTexto from "./EditorDeTexto.svelte";
  import ListaDoFormulario from "./ListaDoFormulario.svelte";
  import NumerosPorNivel from "./NumerosPorNivel.svelte";

  /** De qualquer tipo. O que cada um pede vem das regras. */
  interface Props {
    campo: Campo;
    valor: unknown;
    aoMudar: (valor: unknown) => void;
  }

  let { campo, valor, aoMudar }: Props = $props();

  const id = $props.id();
  const rotulo = $derived(
    campo.opcional && campo.tipo !== "logico" ? `${campo.rotulo} (opcional)` : campo.rotulo,
  );
  const escolhidos = $derived((valor ?? []) as readonly ValorDeOpcao[]);

  /** O que havia antes de o Mestre desmarcar o campo, caso ele se arrependa. */
  let desmarcado: unknown = null;

  function marcar(usar: boolean): void {
    if (!usar) desmarcado = valor;
    aoMudar(usar ? (desmarcado ?? valorInicial(campo)) : null);
  }

  function alternar(opcao: ValorDeOpcao): void {
    aoMudar(
      escolhidos.includes(opcao)
        ? escolhidos.filter((outra) => outra !== opcao)
        : [...escolhidos, opcao],
    );
  }
</script>

{#snippet ajuda()}
  {#if campo.ajuda}<small id={`${id}-ajuda`}>{campo.ajuda}</small>{/if}
{/snippet}

{#snippet titulo()}
  {#if campo.opcional}
    <label class="marcar">
      <input
        type="checkbox"
        checked={valor !== null}
        onchange={(evento) => marcar(evento.currentTarget.checked)}
      />
      <span id={`${id}-rotulo`}>{campo.rotulo}</span>
    </label>
  {:else}
    <strong id={`${id}-rotulo`}>{campo.rotulo}</strong>
  {/if}
{/snippet}

{#if campo.tipo === "texto"}
  <label>
    {rotulo}
    <input
      type="text"
      aria-describedby={campo.ajuda ? `${id}-ajuda` : undefined}
      bind:value={() => valor ?? "", (novo) => aoMudar(novo)}
    />
    {@render ajuda()}
  </label>
{:else if campo.tipo === "numero"}
  <label>
    {rotulo}
    <input
      type="number"
      step={campo.decimal ? "any" : 1}
      aria-describedby={campo.ajuda ? `${id}-ajuda` : undefined}
      bind:value={() => valor, (novo) => aoMudar(novo ?? null)}
    />
    {@render ajuda()}
  </label>
{:else if campo.tipo === "opcao"}
  <label>
    {rotulo}
    <select
      aria-describedby={campo.ajuda ? `${id}-ajuda` : undefined}
      bind:value={() => valor ?? "", (novo) => aoMudar(novo === "" ? null : novo)}
    >
      <option value="">{campo.opcional ? "—" : "Escolha"}</option>
      {#each campo.opcoes as { valor, rotulo } (valor)}
        <option value={valor}>{rotulo}</option>
      {/each}
      {#if valor !== null && !campo.opcoes.some((opcao) => opcao.valor === valor)}
        <option value={valor}>{valor} (não está na Biblioteca)</option>
      {/if}
    </select>
    {@render ajuda()}
  </label>
{:else if campo.tipo === "logico"}
  <label class="marcar">
    <input
      type="checkbox"
      checked={valor === true}
      onchange={(evento) => aoMudar(evento.currentTarget.checked)}
    />
    {campo.rotulo}
  </label>
{:else if campo.tipo === "opcoes"}
  <div class="largo" role="group" aria-labelledby={`${id}-rotulo`}>
    <span id={`${id}-rotulo`}>{rotulo}</span>
    <div class="opcoes">
      {#each campo.opcoes as opcao (opcao.valor)}
        <label class="marcar">
          <input
            type="checkbox"
            checked={escolhidos.includes(opcao.valor)}
            onchange={() => alternar(opcao.valor)}
          />
          {opcao.rotulo}
        </label>
      {/each}
      {#each escolhidos.filter((outro) => !campo.opcoes.some((opcao) => opcao.valor === outro)) as ausente (ausente)}
        <label class="marcar">
          <input type="checkbox" checked onchange={() => alternar(ausente)} />
          {ausente} (não está na Biblioteca)
        </label>
      {/each}
    </div>
    {@render ajuda()}
  </div>
{:else if campo.tipo === "texto-formatado"}
  <div class="largo texto">
    <EditorDeTexto {rotulo} texto={valor as TextoFormatado} semLinks {aoMudar} />
    {@render ajuda()}
  </div>
{:else if campo.tipo === "item" || campo.tipo === "itens"}
  <div class="largo" role="group" aria-labelledby={`${id}-rotulo`}>
    <span id={`${id}-rotulo`}>{rotulo}</span>
    {#if campo.tipo === "itens"}
      <CampoQueCita
        rotulo={campo.rotulo}
        {campo}
        varios
        chaves={(valor ?? []) as readonly string[]}
        {aoMudar}
      />
    {:else}
      <CampoQueCita
        rotulo={campo.rotulo}
        {campo}
        varios={false}
        chaves={valor ? [valor as string] : []}
        aoMudar={([escolhido = null]) => aoMudar(escolhido)}
      />
    {/if}
    {@render ajuda()}
  </div>
{:else if campo.tipo === "lista"}
  <div class="largo">
    <ListaDoFormulario
      {campo}
      itens={(valor ?? []) as readonly Rascunho[]}
      {aoMudar}
    />
  </div>
{:else if campo.rotulo === "" && campo.tipo === "grupo"}
  <div class="largo">
    <CamposDoFormulario campos={campo.campos} valores={valor as Rascunho} {aoMudar} />
  </div>
{:else}
  <div class="largo" role="group" aria-labelledby={`${id}-rotulo`}>
    {@render titulo()}
    {@render ajuda()}
    {#if valor !== null}
      {#if campo.tipo === "grupo"}
        <div class="dentro">
          <CamposDoFormulario campos={campo.campos} valores={valor as Rascunho} {aoMudar} />
        </div>
      {:else if campo.tipo === "por-nivel"}
        <NumerosPorNivel {campo} valores={valor as readonly unknown[]} {aoMudar} />
      {/if}
    {/if}
  </div>
{/if}

<style>
  /* Uma opção de nome longo não pode alargar a tela. */
  label {
    grid-template-columns: minmax(0, 1fr);
    min-width: 0;
  }

  select {
    min-width: 0;
  }

  .largo {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-column: 1 / -1;
    gap: 0.5rem;
    min-width: 0;
  }

  .dentro {
    padding-left: 1rem;
    border-left: 2px solid var(--divisoria);
  }

  .texto {
    --altura-minima-do-texto: 5rem;
  }

  .marcar {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
  }

  .opcoes {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem 1.25rem;
  }

  small {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
