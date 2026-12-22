<script lang="ts">
  import type { Campo } from "../regras";

  /** Um número por nível ou, se o campo tem colunas, um por coluna em cada nível. */
  interface Props {
    campo: Extract<Campo, { tipo: "por-nivel" }>;
    valores: readonly unknown[];
    aoMudar: (valores: readonly unknown[]) => void;
  }

  let { campo, valores, aoMudar }: Props = $props();

  function trocar(lista: readonly unknown[], posicao: number, valor: unknown): unknown[] {
    const tamanho = Math.max(lista.length, posicao + 1);
    return Array.from({ length: tamanho }, (_, indice) =>
      indice === posicao ? valor : (lista[indice] ?? 0),
    );
  }
</script>

{#snippet numero(rotulo: string, valor: unknown, mudar: (valor: unknown) => void)}
  <input
    type="number"
    min="0"
    aria-label={rotulo}
    bind:value={() => valor, (novo) => mudar(novo ?? null)}
  />
{/snippet}

{#if campo.colunas}
  <div class="tabela">
    <table>
      <thead>
        <tr>
          <th scope="col">Nível</th>
          {#each campo.colunas as coluna (coluna)}<th scope="col">{coluna}</th>{/each}
        </tr>
      </thead>
      <tbody>
        {#each valores as valor, nivel (nivel)}
          {const linha = $derived((valor ?? []) as readonly unknown[])}
          <tr>
            <th scope="row">{nivel + 1}º</th>
            {#each campo.colunas as coluna, posicao (coluna)}
              <td>
                {@render numero(
                  `Nível ${nivel + 1}, ${coluna}`,
                  linha[posicao] === undefined ? 0 : linha[posicao],
                  (novo) => aoMudar(trocar(valores, nivel, trocar(linha, posicao, novo))),
                )}
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{:else}
  <div class="niveis">
    {#each valores as valor, nivel (nivel)}
      <div>
        <span aria-hidden="true">{nivel + 1}º</span>
        {@render numero(`Nível ${nivel + 1}`, valor, (novo) => aoMudar(trocar(valores, nivel, novo)))}
      </div>
    {/each}
  </div>
{/if}

<style>
  .tabela {
    overflow-x: auto;
  }

  table {
    border-collapse: collapse;
  }

  th {
    padding: 0.125rem 0.5rem;
    font-weight: 600;
  }

  td {
    padding: 0.125rem;
  }

  input {
    width: 3.5rem;
    padding: 0.25rem 0.375rem;
  }

  .niveis {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(3.5rem, 1fr));
    gap: 0.5rem;
  }

  .niveis div {
    display: grid;
    gap: 0.125rem;
    font-size: 0.875rem;
  }
</style>
