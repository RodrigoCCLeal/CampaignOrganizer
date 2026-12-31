<script lang="ts">
  import type { Campanha, MudancaDeCampanha } from "../regras";
  import CombateNoInicio from "./CombateNoInicio.svelte";
  import CopiasDeSeguranca from "./CopiasDeSeguranca.svelte";
  import { foiParaUmDialogo } from "./foco";
  import ItensRecentes from "./ItensRecentes.svelte";
  import { escolherDestinoDaExportacao } from "./nativo";
  import { obterRegras } from "./regras";

  let { campanha }: { campanha: Campanha } = $props();

  const { acoes, ler } = obterRegras();
  const gravacao = $derived(ler((consultas) => consultas.gravacao()));
  const combate = $derived(ler((consultas) => consultas.combate()));
  const evolucoes = $derived(
    ler((consultas) => consultas.evolucoesDoSistema(campanha.sistema.id)),
  );

  // O texto digitado pode estar vazio ou com espaços nas pontas antes de valer como nome.
  // svelte-ignore state_referenced_locally (App recria a tela a cada Campanha)
  let nome = $state(campanha.nome);
  let erro = $state("");
  let naoSalvo = $state(false);
  let ocupado = $state(false);

  const textoDaGravacao = { salva: "Tudo salvo", gravando: "Salvando…", falhou: "Não salvo" };

  function alterar(mudanca: MudancaDeCampanha): void {
    const resultado = acoes.alterarCampanha(mudanca);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
  }

  function sairDoNome(evento: FocusEvent): void {
    if (foiParaUmDialogo(evento)) return;
    nome = campanha.nome;
    erro = "";
  }

  async function fechar(descartarNaoSalvo: boolean): Promise<void> {
    ocupado = true;
    const resultado = await acoes.fecharCampanha({ descartarNaoSalvo });
    ocupado = false;
    naoSalvo = !resultado.ok;
  }

  let exportando = $state(false);
  let exportada = $state("");
  let erroAoExportar = $state("");

  async function exportar(): Promise<void> {
    ocupado = true;
    exportada = erroAoExportar = "";
    try {
      const destino = await escolherDestinoDaExportacao(
        ler((consultas) => consultas.nomeParaExportar()),
      );
      if (destino === null) return;
      exportando = true;
      const resultado = await acoes.exportarCampanha(destino);
      if (resultado.ok) exportada = resultado.mensagem;
      else erroAoExportar = resultado.erro.mensagem;
    } catch (motivo) {
      erroAoExportar = `Houve um erro inesperado: ${motivo instanceof Error ? motivo.message : String(motivo)}`;
    } finally {
      ocupado = exportando = false;
    }
  }
</script>

<div class="tela">
  <header>
    <h1>{campanha.nome}</h1>
    <span role="status">{textoDaGravacao[gravacao.situacao]}</span>
    <button type="button" disabled={ocupado} onclick={exportar}>
      {exportando ? "Exportando…" : "Exportar Campanha…"}
    </button>
    <button type="button" disabled={ocupado} onclick={() => fechar(false)}>Fechar Campanha</button>
  </header>

  {#if naoSalvo && gravacao.situacao === "falhou"}
    <p class="aviso" role="alert">
      A Campanha continua aberta porque há mudanças não salvas.
      <button type="button" disabled={ocupado} onclick={() => fechar(true)}>Fechar sem salvar</button>
    </p>
  {/if}

  {#if exportada}<p class="aviso informacao" role="status">{exportada}</p>{/if}
  {#if erroAoExportar}<p class="aviso" role="alert">{erroAoExportar}</p>{/if}

  <div class="retomar">
    {#if combate}<CombateNoInicio {combate} />{/if}
    <ItensRecentes />
  </div>

  <section aria-labelledby="titulo-dos-dados">
    <h2 id="titulo-dos-dados">Dados da Campanha</h2>
    <label>
      Nome
      <input
        type="text"
        bind:value={nome}
        oninput={() => alterar({ nome })}
        onblur={sairDoNome}
      />
    </label>
    {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
    {#if evolucoes.length > 1}
      <fieldset>
        <legend>Evolução dos PCs</legend>
        {#each evolucoes as { valor, rotulo } (valor)}
          <label>
            <input
              type="radio"
              name="evolucao"
              checked={campanha.evolucao === valor}
              onchange={() => alterar({ evolucao: valor })}
            />
            {rotulo}
          </label>
        {/each}
      </fieldset>
    {/if}
    <dl>
      <dt>Sistema</dt>
      <dd>{campanha.sistema.nome}</dd>
      <dt>Pasta</dt>
      <dd>{campanha.pasta}</dd>
    </dl>
  </section>

  <CopiasDeSeguranca pasta={campanha.pasta} />
</div>

<style>
  .tela {
    max-width: 60rem;
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
    margin-bottom: 1.5rem;
  }

  h1 {
    /* Com a barra lateral aberta, os botões descem, em vez de espremer o nome. */
    flex: 1 1 16rem;
    min-width: 0;
    margin: 0.75rem 0;
    overflow-wrap: anywhere;
  }

  [role="status"],
  dt {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  .retomar {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.5rem;
    margin-bottom: 2rem;
  }

  section {
    display: grid;
    gap: 1rem;
    justify-items: start;
  }

  h2 {
    margin: 0;
  }

  dl {
    margin: 0;
  }

  dd {
    margin: 0 0 1rem;
    overflow-wrap: anywhere;
  }
</style>
