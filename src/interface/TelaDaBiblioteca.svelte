<script lang="ts">
  import type { FiltroDaBiblioteca, TipoDaBiblioteca, ValorDeFiltro } from "../regras";
  import AtribuicoesDaBiblioteca from "./AtribuicoesDaBiblioteca.svelte";
  import ListaDeItens from "./ListaDeItens.svelte";
  import { escolherPacotes } from "./nativo";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";

  interface Escolhas {
    busca: string;
    tipo: TipoDaBiblioteca | "";
    origem: "base" | "proprio" | "";
    livro: string;
    /** Os filtros próprios dos tipos, pela chave. */
    proprios: Record<string, ValorDeFiltro>;
  }

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const escolhas = navegacao.lembrar<Escolhas>("filtro", {
    busca: "",
    tipo: "",
    origem: "",
    livro: "",
    proprios: {},
  });

  const tipos = $derived(ler((consultas) => consultas.tiposDaBiblioteca()));
  // svelte-ignore state_referenced_locally (é só o de partida, e o Sistema não muda com a tela aberta)
  const novo = navegacao.lembrar<{ tipo: TipoDaBiblioteca }>("novo", { tipo: tipos[0]!.valor });
  const impedimento = $derived(ler((consultas) => consultas.impedimentoDaBiblioteca()));

  function cadastrar(evento: SubmitEvent): void {
    evento.preventDefault();
    navegacao.abrir("cadastro", novo.tipo);
  }

  let importando = $state(false);
  let importados = $state<readonly string[]>([]);
  let errosAoImportar = $state<readonly string[]>([]);

  async function importar(): Promise<void> {
    importando = true;
    importados = errosAoImportar = [];
    try {
      const resultados = await acoes.importarPacotes(await escolherPacotes());
      importados = resultados.flatMap((resultado) => (resultado.ok ? [resultado.mensagem] : []));
      errosAoImportar = resultados.flatMap((resultado) =>
        resultado.ok ? [] : [resultado.erro.mensagem],
      );
      if (importados.length > 0) soltarFiltrosSemOpcao();
    } catch (erro) {
      errosAoImportar = [
        `Houve um erro inesperado: ${erro instanceof Error ? erro.message : String(erro)}`,
      ];
    } finally {
      importando = false;
    }
  }

  const opcoes = $derived(ler((consultas) => consultas.filtrosDaBiblioteca()));
  const total = $derived(ler((consultas) => consultas.biblioteca()).length);
  // Os filtros próprios de um tipo só valem enquanto aparecem.
  const filtrosDoTipo = $derived(
    opcoes.tipos.find(({ valor }) => valor === escolhas.tipo)?.filtros ?? [],
  );
  const filtro = $derived<FiltroDaBiblioteca>({
    busca: escolhas.busca,
    ...(escolhas.tipo !== "" && { tipo: escolhas.tipo }),
    ...(escolhas.origem !== "" && { origem: escolhas.origem }),
    ...(escolhas.livro !== "" && { livro: escolhas.livro }),
    proprios: Object.fromEntries(
      filtrosDoTipo.flatMap(({ chave }) => {
        const valor = escolhas.proprios[chave] ?? "";
        return valor === "" ? [] : [[chave, valor]];
      }),
    ),
  });
  /** Uma importação pode tirar da Biblioteca o que estava escolhido, e a lista ficaria vazia. */
  function soltarFiltrosSemOpcao(): void {
    if (!opcoes.livros.includes(escolhas.livro)) escolhas.livro = "";
    if (!opcoes.tipos.some(({ valor }) => valor === escolhas.tipo)) escolhas.tipo = "";
    for (const { chave, opcoes } of filtrosDoTipo) {
      if (!opcoes.some(({ valor }) => valor === escolhas.proprios[chave])) {
        escolhas.proprios[chave] = "";
      }
    }
  }

  const itens = $derived(
    ler((consultas) => consultas.biblioteca(filtro)).map((item) => ({
      id: item.id,
      nome: item.nome,
      detalhe: [
        item.proprio && "Conteúdo próprio",
        item.detalhe,
        item.nomeOriginal !== item.nome && item.nomeOriginal,
      ]
        .filter(Boolean)
        .join(" · "),
    })),
  );
</script>

<div class="tela">
  <header>
    <div class="titulo">
      <h1>Biblioteca</h1>
      <button type="button" disabled={importando} onclick={importar}>Importar Pacotes…</button>
    </div>
    <!-- Sempre presente, para o leitor de tela anunciar o que entrar nela. -->
    <div role="status">
      {#if importados.length > 0}
        <div class="aviso informacao">
          {#each importados as importado, indice (indice)}<p>{importado}</p>{/each}
        </div>
      {/if}
    </div>
    {#if errosAoImportar.length > 0}
      <div class="aviso" role="alert">
        {#each errosAoImportar as erro, indice (indice)}<p>{erro}</p>{/each}
      </div>
    {/if}
  </header>

  {#if impedimento}
    <p class="aviso">{impedimento}</p>
  {:else}
    <form onsubmit={cadastrar}>
      <label>
        Cadastrar Conteúdo próprio
        <select bind:value={novo.tipo}>
          {#each tipos as { valor, rotulo } (valor)}
            <option value={valor}>{rotulo}</option>
          {/each}
        </select>
      </label>
      <button type="submit" class="principal">Cadastrar</button>
    </form>
  {/if}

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
        Origem
        <select bind:value={escolhas.origem}>
          <option value="">Todas</option>
          <option value="base">Conteúdo base</option>
          <option value="proprio">Conteúdo próprio</option>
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
      {#each filtrosDoTipo as { chave, rotulo, opcoes } (chave)}
        <label>
          {rotulo}
          <select
            bind:value={
              () => escolhas.proprios[chave] ?? "",
              (valor) => (escolhas.proprios[chave] = valor)
            }
          >
            <option value="">Todos</option>
            {#each opcoes as { valor, rotulo } (valor)}
              <option value={valor}>{rotulo}</option>
            {/each}
          </select>
        </label>
      {/each}
    </div>
    <p class="discreto" role="status">
      {#if itens.length === 0}
        Nenhum item corresponde aos filtros.
      {:else}
        {itens.length} de {total} itens
      {/if}
    </p>
    <ListaDeItens
      {itens}
      filtro={JSON.stringify(filtro)}
      aoAbrir={(id) => navegacao.abrir("biblioteca", id)}
    />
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

  .titulo {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }

  /* Uma mensagem por linha: são tantas quantos os Pacotes escolhidos. */
  header .aviso {
    display: grid;
    gap: 0.25rem;
    margin-top: 0.75rem;
  }

  header .aviso p {
    margin: 0;
  }

  form {
    display: grid;
    grid-template-columns: 16rem auto;
    justify-content: start;
    align-items: end;
    gap: 0.75rem;
  }

  .filtros {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.75rem;
  }

  /* Um livro de nome longo não pode alargar a tela. */
  .filtros label {
    grid-template-columns: minmax(0, 1fr);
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
