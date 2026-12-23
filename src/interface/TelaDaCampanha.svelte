<script lang="ts">
  import type { Campanha, Evolucao, MudancaDeCampanha } from "../regras";
  import CopiasDeSeguranca from "./CopiasDeSeguranca.svelte";
  import { foiParaUmDialogo } from "./foco";
  import { escolherDestinoDaExportacao } from "./nativo";
  import { obterRegras } from "./regras";

  let { campanha }: { campanha: Campanha } = $props();

  const { acoes, ler } = obterRegras();
  const gravacao = $derived(ler((consultas) => consultas.gravacao()));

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

  const evolucoes: { valor: Evolucao; rotulo: string }[] = [
    { valor: "xp", rotulo: "Por XP" },
    { valor: "marco", rotulo: "Por marco" },
  ];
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

  <section aria-label="Dados da Campanha">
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
    align-items: center;
    gap: 1rem;
  }

  h1 {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  [role="status"],
  dt {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  section {
    display: grid;
    gap: 1rem;
    justify-items: start;
  }

  dl {
    margin: 0;
  }

  dd {
    margin: 0 0 1rem;
    overflow-wrap: anywhere;
  }
</style>
