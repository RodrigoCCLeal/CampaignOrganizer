<script lang="ts">
  import type { EquipamentoInicialDescrito, Resultado } from "../../../regras";
  import { obterNavegacao } from "../../navegacao.svelte";
  import { obterRegras } from "../../regras";

  /** O que a classe ou o antecedente dá a um Personagem novo. */
  interface Props {
    id: string;
    equipamento: EquipamentoInicialDescrito;
  }

  let { id, equipamento }: Props = $props();

  const { acoes } = obterRegras();
  const base = $props.id();
  /** Por linha de cada origem. Só vai para a Ficha com o botão. */
  const marcadas = obterNavegacao().lembrar<Record<string, number>>("equipamento inicial", {});
  let titulo: HTMLElement;
  let erro = $state("");

  const chaveDe = (linha: number) => `${equipamento.origem} ${linha}`;

  /** O botão clicado some com a mudança. */
  function mostrar(resultado: Resultado): void {
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    if (resultado.ok) titulo.focus();
  }

  function receber(): void {
    const { origem, linhas } = equipamento;
    const opcoes = linhas.map((_, linha) => marcadas[chaveDe(linha)] ?? null);
    mostrar(acoes.receberEquipamentoInicial(id, origem, opcoes));
  }
</script>

<section aria-labelledby={`${base}-titulo`}>
  <h4 id={`${base}-titulo`} tabindex="-1" bind:this={titulo}>
    Equipamento inicial: {equipamento.nome}
  </h4>
  {#if equipamento.recebido}
    {#if equipamento.recebido.length > 0}
      <p>Já recebido:</p>
      <ul>
        {#each equipamento.recebido as texto, linha (linha)}<li>{texto}</li>{/each}
      </ul>
      <p class="discreto">
        O que o texto deixa à escolha, como “uma arma marcial”, você acrescenta ao inventário abaixo.
      </p>
    {:else}
      <p>Dispensado: nada dele foi posto no inventário por aqui.</p>
    {/if}
    <div>
      <button
        type="button"
        aria-describedby={`${base}-refazer`}
        onclick={() => mostrar(acoes.reabrirEquipamentoInicial(id, equipamento.origem))}
      >
        Escolher de novo
      </button>
      <span id={`${base}-refazer`} class="discreto">O que já está no inventário continua nele.</span>
    </div>
  {:else}
    {#each equipamento.linhas as opcoes, linha (linha)}
      {#if opcoes.length === 1}
        <p>{opcoes[0]}</p>
      {:else}
        <fieldset>
          <legend class="discreto">Linha {linha + 1}: escolha uma opção</legend>
          {#each opcoes as texto, opcao (opcao)}
            <label>
              <input
                type="radio"
                name={`${base}-${linha}`}
                checked={marcadas[chaveDe(linha)] === opcao}
                onchange={() => (marcadas[chaveDe(linha)] = opcao)}
              />
              <span>{texto}</span>
            </label>
          {/each}
        </fieldset>
      {/if}
    {/each}
    <div>
      <button type="button" onclick={receber}>Pôr no inventário</button>
      <button
        type="button"
        onclick={() => mostrar(acoes.receberEquipamentoInicial(id, equipamento.origem, null))}
      >
        Dispensar
      </button>
    </div>
  {/if}
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
</section>

<style>
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.75rem;
    padding-bottom: 1rem;
    border-bottom: 1px solid var(--divisoria);
  }

  h4,
  p {
    margin: 0;
  }

  /* Recebe o foco só por programa. */
  h4:focus-visible {
    outline: none;
  }

  ul {
    margin: 0;
    padding-left: 1.25rem;
    overflow-wrap: anywhere;
  }

  fieldset {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.375rem;
  }

  label {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
  }

  div {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
