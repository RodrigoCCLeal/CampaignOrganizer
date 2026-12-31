<script lang="ts">
  import { tick } from "svelte";
  import { obterBarra } from "../../barra.svelte";
  import { obterRegras } from "../../regras";
  import ResumoDoItem from "../../ResumoDoItem.svelte";

  /** A lista de onde se escolhem as magias da Ficha. Só existe na tela enquanto aberta. */
  interface Props {
    /** O Personagem. */
    id: string;
    aberta: boolean;
    /** Sem espaços, não há um nível máximo a que a lista se limite. */
    temEspacos: boolean;
    aoMarcar: (magia: string, marcada: boolean) => void;
  }

  let { id, aberta = $bindable(), temEspacos, aoMarcar }: Props = $props();

  /** Com centenas de magias, criar todas de uma vez trava a tela. */
  const PARTE = 50;

  const { ler } = obterRegras();
  const barra = obterBarra();
  const niveis = ler((consultas) => consultas.niveisDeMagia());
  let titulo: HTMLElement;
  let lista = $state<HTMLUListElement>();
  let busca = $state("");
  let nivel = $state<number | null>(null);
  let deQualquerLista = $state(false);
  let partes = $state(1);
  const achadas = $derived(
    aberta
      ? ler((consultas) =>
          consultas.magiasParaAFicha(id, { busca, deQualquerLista, ...(nivel !== null && { nivel }) }),
        )
      : [],
  );
  const restantes = $derived(achadas.length - partes * PARTE);

  export function focar(): void {
    titulo.focus();
  }

  const recomecar = () => (partes = 1);

  async function mostrarMais(): Promise<void> {
    const primeiraNova = partes * PARTE;
    partes += 1;
    await tick();
    lista?.children[primeiraNova]?.querySelector("input")?.focus();
  }
</script>

<details bind:open={aberta}>
  <summary bind:this={titulo}>Escolher magias</summary>
  {#if aberta}
    <div class="filtros">
      <label>
        Nome
        <input type="text" bind:value={busca} oninput={recomecar} />
      </label>
      <label>
        Nível
        <select bind:value={nivel} onchange={recomecar}>
          <option value={null}>{temEspacos ? "Até o maior que ele conjura" : "Todos"}</option>
          {#each niveis as { valor, rotulo } (valor)}<option value={valor}>{rotulo}</option>{/each}
        </select>
      </label>
      <label class="opcao">
        <input type="checkbox" bind:checked={deQualquerLista} onchange={recomecar} />
        Também de outras classes
      </label>
    </div>
    <p role="status">
      {#if achadas.length === 0}
        Nenhuma magia com esses filtros.
      {:else}
        {achadas.length} {achadas.length === 1 ? "magia" : "magias"}
      {/if}
    </p>
    <ul bind:this={lista}>
      {#each achadas.slice(0, partes * PARTE) as magia (magia.id)}
        <li>
          <label class="opcao">
            <input
              type="checkbox"
              aria-label={`${magia.nome} na Ficha`}
              checked={magia.naFicha}
              onchange={({ currentTarget }) => aoMarcar(magia.id, currentTarget.checked)}
            />
          </label>
          <button type="button" onclick={() => barra.mostrar(ResumoDoItem, { id: magia.id })}>
            {magia.nome}
          </button>
          <span>{magia.detalhe}</span>
        </li>
      {/each}
    </ul>
    {#if restantes > 0}
      <button type="button" onclick={mostrarMais}>
        Mostrar mais {Math.min(restantes, PARTE)} de {restantes}
        {restantes === 1 ? "restante" : "restantes"}
      </button>
    {/if}
  {/if}
</details>

<style>
  details {
    display: grid;
    min-width: 0;
  }

  summary {
    padding: 0.375rem 0;
    cursor: pointer;
  }

  .filtros {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 0.75rem 1rem;
    margin: 0.5rem 0;
  }

  .opcao {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .filtros label {
    flex: 1 1 12rem;
    grid-template-columns: minmax(0, 1fr);
    min-width: 0;
  }

  .filtros .opcao {
    padding-bottom: 0.5rem;
  }

  ul {
    display: grid;
    gap: 0.375rem;
    margin: 0.5rem 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  li button {
    flex: 1 1 10rem;
    min-width: 0;
    text-align: left;
    overflow-wrap: anywhere;
  }

  li span {
    flex: 1 1 14rem;
    min-width: 0;
  }

  p {
    margin: 0;
  }

  p,
  li span {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
