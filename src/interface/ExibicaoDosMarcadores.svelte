<script lang="ts">
  import type { TipoDeMarcador } from "../regras";
  import type { Exibicao } from "./abrir-marcador";
  import { listar, tiposDeMarcador } from "./aparencia-do-marcador";

  interface Props {
    /** Alterada aqui: é preferência de vista, não um dado do Mapa. */
    exibicao: Exibicao;
    /** Quantos Marcadores o filtro deixa no Mapa. */
    aparecem: number;
    total: number;
    /** O painel com os Tipos. */
    aberto: boolean;
  }

  let { exibicao, aparecem, total, aberto = $bindable() }: Props = $props();

  const painel = $props.id();
  let botao: HTMLButtonElement;

  function escolher(tipo: TipoDeMarcador, mostrar: boolean): void {
    const outros = exibicao.tipos.filter((escolhido) => escolhido !== tipo);
    exibicao.tipos = mostrar ? [...outros, tipo] : outros;
  }

  /** O botão que limpa some com o filtro; o teclado segue ao lado. */
  function limpar(): void {
    exibicao.tipos = [];
    botao.focus();
  }

  function aoTeclar(evento: KeyboardEvent): void {
    if (evento.key !== "Escape" || !aberto) return;
    evento.preventDefault();
    aberto = false;
    botao.focus();
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (Esc fecha o painel a partir de qualquer controle) -->
<div class="exibicao" role="group" aria-label="Exibição dos Marcadores" onkeydown={aoTeclar}>
  <button
    type="button"
    bind:this={botao}
    aria-expanded={aberto}
    aria-controls={aberto ? painel : undefined}
    onclick={() => (aberto = !aberto)}
  >
    Filtrar
  </button>
  {#if aberto}
    <fieldset id={painel}>
      <legend>Mostrar só</legend>
      {#each listar(tiposDeMarcador) as [tipo, rotulo] (tipo)}
        <label>
          <input
            type="checkbox"
            checked={exibicao.tipos.includes(tipo)}
            onchange={({ currentTarget }) => escolher(tipo, currentTarget.checked)}
          />
          {rotulo}
        </label>
      {/each}
      <p>Sem nenhum marcado, todos aparecem.</p>
    </fieldset>
  {/if}
  <button
    type="button"
    aria-pressed={exibicao.nomes}
    onclick={() => (exibicao.nomes = !exibicao.nomes)}
  >
    Nomes
  </button>
  <span class="situacao" role="status">
    {#if exibicao.tipos.length > 0}Filtro: {aparecem} de {total}{/if}
  </span>
  {#if exibicao.tipos.length > 0}
    <button type="button" onclick={limpar}>Mostrar todos</button>
  {/if}
</div>

<style>
  .exibicao {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
    padding: 0.375rem;
    border: 1px solid var(--divisoria);
    border-radius: 6px;
    background: var(--fundo);
  }

  /* Cabe em uma linha na menor janela, com a barra lateral aberta. */
  button {
    padding-inline: 0.5rem;
  }

  [aria-pressed="true"],
  [aria-expanded="true"] {
    background: var(--selecionado);
  }

  [aria-pressed="true"] {
    border-color: var(--destaque);
  }

  .situacao:not(:empty) {
    padding: 0 0.25rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  fieldset {
    position: absolute;
    top: calc(100% + 0.375rem);
    left: -1px;
    z-index: 1;
    display: grid;
    gap: 0;
    width: 12rem;
    padding: 0.5rem 0.75rem 0.75rem;
    border: 1px solid var(--divisoria);
    border-radius: 6px;
    background: var(--fundo);
  }

  /* Dentro da moldura, e não sobre ela. */
  legend {
    float: left;
    margin: 0;
    font-weight: 600;
  }

  label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.25rem 0;
    cursor: pointer;
  }

  input {
    width: 1rem;
    height: 1rem;
    margin: 0;
    accent-color: var(--destaque);
  }

  p {
    margin: 0.25rem 0 0;
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
