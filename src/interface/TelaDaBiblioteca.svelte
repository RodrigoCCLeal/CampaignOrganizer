<script lang="ts">
  import type { FiltroDaBiblioteca, TipoDaBiblioteca } from "../regras";
  import AtribuicoesDaBiblioteca from "./AtribuicoesDaBiblioteca.svelte";
  import ListaDeItens from "./ListaDeItens.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";

  interface Escolhas {
    busca: string;
    tipo: TipoDaBiblioteca | "";
    livro: string;
    nivel: number | "";
    nd: number | "";
  }

  const { ler } = obterRegras();
  const navegacao = obterNavegacao();
  const escolhas = navegacao.lembrar<Escolhas>("filtro", {
    busca: "",
    tipo: "",
    livro: "",
    nivel: "",
    nd: "",
  });

  const opcoes = $derived(ler((consultas) => consultas.filtrosDaBiblioteca()));
  const total = $derived(ler((consultas) => consultas.biblioteca()).length);
  // Os filtros próprios de um tipo só valem enquanto aparecem.
  const filtro = $derived<FiltroDaBiblioteca>({
    busca: escolhas.busca,
    ...(escolhas.tipo !== "" && { tipo: escolhas.tipo }),
    ...(escolhas.livro !== "" && { livro: escolhas.livro }),
    ...(escolhas.tipo === "magia" && escolhas.nivel !== "" && { nivel: escolhas.nivel }),
    ...(escolhas.tipo === "inimigo" && escolhas.nd !== "" && { nd: escolhas.nd }),
  });
  const itens = $derived(
    ler((consultas) => consultas.biblioteca(filtro)).map(({ id, nome, nomeOriginal, detalhe }) => ({
      id,
      nome,
      detalhe: `${detalhe} · ${nomeOriginal}`,
    })),
  );
</script>

<div class="tela">
  <h1>Biblioteca</h1>

  {#if total > 0}
    <div class="filtros" role="group" aria-label="Filtros">
      <label class="busca">
        Procurar pelo nome, em português ou em inglês
        <input type="text" bind:value={escolhas.busca} />
      </label>
      <label>
        Tipo
        <select bind:value={escolhas.tipo}>
          <option value="">Todos</option>
          {#each opcoes.tipos as { valor, rotulo } (valor)}
            <option value={valor}>{rotulo}</option>
          {/each}
        </select>
      </label>
      <label>
        Livro
        <select bind:value={escolhas.livro}>
          <option value="">Todos</option>
          {#each opcoes.livros as livro (livro)}
            <option value={livro}>{livro}</option>
          {/each}
        </select>
      </label>
      {#if escolhas.tipo === "magia"}
        <label>
          Nível da magia
          <select bind:value={escolhas.nivel}>
            <option value="">Todos</option>
            {#each opcoes.niveis as { valor, rotulo } (valor)}
              <option value={valor}>{rotulo}</option>
            {/each}
          </select>
        </label>
      {:else if escolhas.tipo === "inimigo"}
        <label>
          Nível de desafio
          <select bind:value={escolhas.nd}>
            <option value="">Todos</option>
            {#each opcoes.niveisDeDesafio as { valor, rotulo } (valor)}
              <option value={valor}>{rotulo}</option>
            {/each}
          </select>
        </label>
      {/if}
    </div>
    <p class="discreto" role="status">
      {#if itens.length === 0}
        Nenhum item corresponde aos filtros.
      {:else}
        {itens.length} de {total} itens
      {/if}
    </p>
    <ListaDeItens {itens} aoAbrir={(id) => navegacao.abrir("biblioteca", id)} />
    <AtribuicoesDaBiblioteca />
  {:else}
    <p class="discreto">A Biblioteca está vazia.</p>
  {/if}
</div>

<style>
  .tela {
    display: grid;
    gap: 1.25rem;
    max-width: 60rem;
  }

  h1,
  p {
    margin-bottom: 0;
  }

  .filtros {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.75rem;
  }

  .busca {
    grid-column: 1 / -1;
  }

  .discreto {
    margin-top: 0;
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
