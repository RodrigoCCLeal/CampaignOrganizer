<script lang="ts">
  import type { Evolucao, Resultado } from "../regras";
  import CopiasDeSeguranca from "./CopiasDeSeguranca.svelte";
  import ImportarCampanha from "./ImportarCampanha.svelte";
  import { escolherPasta } from "./nativo";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";

  const { acoes, ler } = obterRegras();
  const aplicativo = $derived(ler((consultas) => consultas.aplicativo()));
  const sistemas = $derived(ler((consultas) => consultas.sistemas()));
  const recentes = $derived(ler((consultas) => consultas.campanhasRecentes()));

  /** O que já foi preenchido não se perde ao consultar outra tela. */
  const nova = obterNavegacao().lembrar<{
    nome: string;
    sistema: string | null;
    evolucao: Evolucao | null;
    pasta: string;
  }>("nova Campanha", { nome: "", sistema: null, evolucao: null, pasta: "" });
  const sistema = $derived(nova.sistema ?? sistemas[0]?.id ?? "");
  const evolucoes = $derived(ler((consultas) => consultas.evolucoesDoSistema(sistema)));
  /** A escolhida, se este Sistema também a tem; senão, a primeira dele. Se nenhuma serve, as regras recusam. */
  const evolucao = $derived(
    (evolucoes.find(({ valor }) => valor === nova.evolucao) ?? evolucoes[0])?.valor ?? "marco",
  );

  let ocupado = $state(false);
  let erroAoCriar = $state("");
  let erroAoAbrir = $state("");
  /** Uma cópia de segurança pode ser a única saída para ela. */
  let pastaQueNaoAbriu = $state("");

  const formatoDaData = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short" });

  /** Uma ação por vez; devolve a mensagem de erro ou texto vazio. */
  async function executar(acao: () => Promise<Resultado | null>): Promise<string> {
    ocupado = true;
    erroAoCriar = erroAoAbrir = pastaQueNaoAbriu = "";
    try {
      const resultado = await acao();
      return resultado && !resultado.ok ? resultado.erro.mensagem : "";
    } catch (erro) {
      return `Houve um erro inesperado: ${erro instanceof Error ? erro.message : String(erro)}`;
    } finally {
      ocupado = false;
    }
  }

  async function escolherPastaDaNova(): Promise<void> {
    erroAoCriar = await executar(async () => {
      nova.pasta = (await escolherPasta("Escolha a pasta da nova Campanha")) ?? nova.pasta;
      return null;
    });
  }

  async function criar(evento: SubmitEvent): Promise<void> {
    evento.preventDefault();
    erroAoCriar = await executar(() => acoes.criarCampanha({ ...nova, sistema, evolucao }));
  }

  async function abrirPasta(): Promise<void> {
    erroAoAbrir = await executar(async () => {
      const escolhida = await escolherPasta("Escolha a pasta da Campanha");
      return escolhida === null ? null : abrir(escolhida);
    });
  }

  async function abrirRecente(caminho: string): Promise<void> {
    erroAoAbrir = await executar(() => abrir(caminho));
  }

  async function abrir(caminho: string): Promise<Resultado> {
    const resultado = await acoes.abrirCampanha(caminho);
    if (!resultado.ok) pastaQueNaoAbriu = caminho;
    return resultado;
  }
</script>

<div class="tela">
  <h1>{aplicativo.nome}</h1>

  <div class="colunas">
    <section aria-labelledby="titulo-abrir">
      <h2 id="titulo-abrir">Abrir Campanha</h2>
      {#if erroAoAbrir}<p class="aviso" role="alert">{erroAoAbrir}</p>{/if}
      {#if pastaQueNaoAbriu}<CopiasDeSeguranca pasta={pastaQueNaoAbriu} naoAbriu />{/if}
      {#if recentes.length > 0}
        <ul>
          {#each recentes as recente (recente.pasta)}
            <li>
              <button
                type="button"
                class="recente"
                disabled={ocupado}
                onclick={() => abrirRecente(recente.pasta)}
              >
                <strong>{recente.nome}</strong>
                <span>{recente.pasta}</span>
                <span>Aberta em {formatoDaData.format(new Date(recente.abertaEm))}</span>
              </button>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="discreto">As Campanhas abertas neste computador aparecem aqui.</p>
      {/if}
      <div class="outras">
        <button type="button" disabled={ocupado} onclick={abrirPasta}>Abrir pasta…</button>
        <ImportarCampanha bind:ocupado />
      </div>
    </section>

    <section aria-labelledby="titulo-criar">
      <h2 id="titulo-criar">Nova Campanha</h2>
      <form onsubmit={criar}>
        <label>
          Nome
          <input type="text" bind:value={nova.nome} />
        </label>
        <label>
          Sistema
          <select bind:value={() => sistema, (id) => (nova.sistema = id)}>
            {#each sistemas as opcao (opcao.id)}
              <option value={opcao.id}>{opcao.nome}</option>
            {/each}
          </select>
        </label>
        {#if evolucoes.length > 1}
          <fieldset>
            <legend>Evolução dos PCs</legend>
            {#each evolucoes as { valor, rotulo } (valor)}
              <label>
                <input
                  type="radio"
                  value={valor}
                  checked={evolucao === valor}
                  onchange={() => (nova.evolucao = valor)}
                />
                {rotulo}
              </label>
            {/each}
          </fieldset>
        {/if}
        <div class="pasta">
          <span id="rotulo-pasta">Pasta</span>
          <output aria-labelledby="rotulo-pasta">{nova.pasta || "Nenhuma pasta escolhida"}</output>
          <button type="button" disabled={ocupado} onclick={escolherPastaDaNova}>Escolher pasta…</button>
        </div>
        {#if erroAoCriar}<p class="aviso" role="alert">{erroAoCriar}</p>{/if}
        <button type="submit" class="principal" disabled={ocupado}>Criar Campanha</button>
      </form>
    </section>
  </div>
</div>

<style>
  .tela {
    max-width: 60rem;
  }

  .colunas {
    display: grid;
    /* Uma coluna só quando a barra lateral deixa pouco espaço. */
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
    gap: 2rem 3rem;
  }

  section {
    min-width: 0;
  }

  ul {
    display: grid;
    gap: 0.5rem;
    margin: 0 0 1rem;
    padding: 0;
    list-style: none;
  }

  .outras {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }

  .recente {
    display: grid;
    gap: 0.25rem;
    width: 100%;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .recente span,
  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  form,
  .pasta {
    display: grid;
    gap: 1rem;
    justify-items: start;
  }

  .pasta {
    gap: 0.375rem;
  }

  output {
    overflow-wrap: anywhere;
  }
</style>
