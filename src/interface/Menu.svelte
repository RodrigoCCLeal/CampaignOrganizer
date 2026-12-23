<script lang="ts">
  import Icone from "./Icone.svelte";
  import { obterNavegacao, type Tela } from "./navegacao.svelte";
  import { obterRegras } from "./regras";

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const temCampanha = $derived(ler((consultas) => consultas.campanhaAberta()) !== null);
  const outroTema = $derived(ler((consultas) => consultas.tema()) === "escuro" ? "claro" : "escuro");

  /** O cadastro é parte da Biblioteca. */
  const telaDoMenu = $derived(
    navegacao.atual.tela === "cadastro" ? "biblioteca" : navegacao.atual.tela,
  );

  const telas: { tela: Exclude<Tela, "cadastro">; rotulo: string; semCampanha?: boolean }[] = [
    { tela: "inicio", rotulo: "Início", semCampanha: true },
    { tela: "personagens", rotulo: "Personagens" },
    { tela: "mapas", rotulo: "Mapas" },
    { tela: "notas", rotulo: "Notas" },
    { tela: "encontros", rotulo: "Encontros" },
    { tela: "combate", rotulo: "Combate" },
    { tela: "biblioteca", rotulo: "Biblioteca", semCampanha: true },
  ];
</script>

<nav aria-label="Menu">
  <ul>
    {#each telas as { tela, rotulo, semCampanha } (tela)}
      <li>
        <button
          type="button"
          disabled={!semCampanha && !temCampanha}
          aria-current={telaDoMenu === tela ? "page" : undefined}
          onclick={() => navegacao.abrir(tela)}
        >
          <Icone nome={tela} />
          {rotulo}
        </button>
      </li>
    {/each}
  </ul>
  {#if !temCampanha}
    <p>Abra ou crie uma Campanha para usar Personagens, Mapas, Notas, Encontros e Combate.</p>
  {/if}
  {#if temCampanha}
    <button
      type="button"
      class="fim"
      aria-current={navegacao.atual.tela === "lixeira" ? "page" : undefined}
      onclick={() => navegacao.abrir("lixeira")}
    >
      <Icone nome="lixeira" />
      Lixeira
    </button>
  {/if}
  <button type="button" class={{ fim: !temCampanha }} onclick={() => acoes.escolherTema(outroTema)}>
    <Icone nome={outroTema} />
    Usar tema {outroTema}
  </button>
</nav>

<style>
  nav {
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    width: 13rem;
    padding: 0.75rem;
    border-right: 1px solid var(--divisoria);
    background: var(--superficie);
    overflow-y: auto;
  }

  ul {
    display: grid;
    gap: 0.25rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  button {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    width: 100%;
    border-color: transparent;
    background: none;
    text-align: left;
  }

  [aria-current="page"] {
    background: var(--selecionado);
    color: var(--destaque);
    font-weight: 600;
  }

  p {
    margin: 0.75rem;
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  /* O primeiro do pé do menu. */
  .fim {
    margin-top: auto;
  }
</style>
