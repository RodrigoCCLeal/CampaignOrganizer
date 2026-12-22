<script lang="ts">
  import { tick } from "svelte";
  import type { MudancaDeMarcador, TipoDeMarcador } from "../regras";
  import { abrirMarcador, exibicaoDosMarcadores } from "./abrir-marcador";
  import { consultarItem } from "./abrir-resumo";
  import {
    coresDeMarcador,
    iconesDeMarcador,
    listar,
    tiposDeMarcador,
  } from "./aparencia-do-marcador";
  import { ID_DA_BARRA, obterBarra } from "./barra.svelte";
  import CampoDeNome from "./CampoDeNome.svelte";
  import EditorDeTexto from "./EditorDeTexto.svelte";
  import Icone from "./Icone.svelte";
  import LinksDoMarcador from "./LinksDoMarcador.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";

  /** Aparece na barra lateral e continua nela em outras telas, até no Mapa errado. */
  let { id }: { id: string } = $props();

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const barra = obterBarra();
  const achado = $derived(ler((consultas) => consultas.marcador(id)));
  const noProprioMapa = $derived(
    navegacao.atual.tela === "mapas" && navegacao.atual.item === achado?.mapa.id,
  );
  // A barra continua aberta ao trocar de tela, por isso a lembrança acompanha o lugar atual.
  const exibicao = $derived(noProprioMapa ? exibicaoDosMarcadores(navegacao) : null);
  /** Ele só aparece no Mapa por estar aqui, e o Mestre não pode achar que o perdeu depois. */
  const escondido = $derived.by(() => {
    if (!exibicao || !achado) return false;
    const { tipos } = exibicao;
    const mostrados = ler((consultas) => consultas.marcadores(achado.mapa.id, { tipos }));
    return !mostrados.some((marcador) => marcador.id === id);
  });
  const grupo = $props.id();

  let dialogo = $state<HTMLDialogElement>();

  /** O aviso some com o filtro; o teclado segue na barra. */
  function limparFiltro(): void {
    if (exibicao) exibicao.tipos = [];
    document.getElementById(ID_DA_BARRA)?.focus({ preventScroll: true });
  }

  function alterar(mudanca: MudancaDeMarcador) {
    return acoes.alterarMarcador(id, mudanca);
  }

  async function excluir(): Promise<void> {
    dialogo?.close();
    acoes.excluirMarcador(id);
    barra.fechar();
    await tick();
    // O Marcador e a barra sumiram; o teclado segue na tela.
    document.querySelector("main")?.focus({ preventScroll: true });
  }

  /** Esc fecha só o diálogo, não a barra em que ele está. */
  function aoTeclarNoDialogo(evento: KeyboardEvent): void {
    if (evento.key === "Escape") evento.stopPropagation();
  }
</script>

{#if achado}
  {const { mapa, marcador } = $derived(achado)}
  <div class="detalhes">
    {#if !noProprioMapa}
      <div class="caixa">
        <span>Marcador do Mapa <strong>{mapa.nome}</strong></span>
        <button type="button" onclick={() => abrirMarcador(navegacao, barra, mapa.id, marcador)}>
          Ver no Mapa
        </button>
      </div>
    {/if}
    <CampoDeNome
      rotulo="Título"
      valor={marcador.titulo}
      aoMudar={(titulo) => alterar({ titulo })}
    />
    <EditorDeTexto
      rotulo="Anotações"
      texto={marcador.anotacoes}
      aoMudar={(anotacoes) => alterar({ anotacoes })}
      aoAbrirLink={(link) => consultarItem(barra, link)}
    />
    <LinksDoMarcador {id} links={marcador.links} />
    <label>
      Tipo de marcador
      <select
        value={marcador.tipo}
        onchange={({ currentTarget }) => alterar({ tipo: currentTarget.value as TipoDeMarcador })}
      >
        {#each listar(tiposDeMarcador) as [tipo, rotulo] (tipo)}
          <option value={tipo}>{rotulo}</option>
        {/each}
      </select>
    </label>
    <fieldset>
      <legend>Ícone</legend>
      {#each listar(iconesDeMarcador) as [icone, rotulo] (icone)}
        <label class="opcao" title={rotulo}>
          <input
            type="radio"
            name={`${grupo}-icone`}
            aria-label={rotulo}
            checked={marcador.icone === icone}
            onchange={() => alterar({ icone })}
          />
          <Icone nome={icone} />
        </label>
      {/each}
    </fieldset>
    <fieldset>
      <legend>Cor</legend>
      {#each listar(coresDeMarcador) as [cor, { rotulo, fundo, tinta }] (cor)}
        <label class="opcao" title={rotulo} style:background={fundo} style:color={tinta}>
          <input
            type="radio"
            name={`${grupo}-cor`}
            aria-label={rotulo}
            checked={marcador.cor === cor}
            onchange={() => alterar({ cor })}
          />
          {#if marcador.cor === cor}<Icone nome={marcador.icone} />{/if}
        </label>
      {/each}
    </fieldset>
    <button type="button" class="excluir" onclick={() => dialogo?.showModal()}>
      Excluir Marcador
    </button>
  </div>
  <div class={["filtro", { caixa: escondido }]}>
    <p role="status">
      {#if escondido}
        O filtro do Mapa esconde este Tipo. O Marcador só aparece enquanto estiver aberto aqui.
      {/if}
    </p>
    {#if escondido}
      <button type="button" onclick={limparFiltro}>Mostrar todos os Tipos</button>
    {/if}
  </div>

  <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Esc no diálogo) -->
  <dialog bind:this={dialogo} aria-labelledby={`${grupo}-excluir`} onkeydown={aoTeclarNoDialogo}>
    <h2 id={`${grupo}-excluir`}>Excluir o Marcador “{marcador.titulo}”?</h2>
    <p>As anotações e os links dele serão apagados. Não é possível desfazer.</p>
    <div class="botoes">
      <button type="button" onclick={excluir}>Excluir</button>
      <!-- svelte-ignore a11y_autofocus (em um diálogo, o foco começa na opção que não perde nada) -->
      <button type="button" class="principal" autofocus onclick={() => dialogo?.close()}>
        Cancelar
      </button>
    </div>
  </dialog>
{:else}
  <p>Este Marcador não existe mais.</p>
{/if}

<style>
  .detalhes {
    --altura-minima-do-texto: 10rem;

    display: grid;
    gap: 1rem;
  }

  .detalhes > :global(.aviso) {
    margin: 0;
  }

  .caixa {
    display: grid;
    gap: 0.5rem;
    padding: 0.75rem;
    border: 1px solid var(--divisoria);
    border-radius: 4px;
    background: var(--fundo);
  }

  /* Sempre à vista, mesmo com anotações longas; no topo, cobriria os botões do editor. */
  .filtro {
    position: sticky;
    bottom: 0;
    z-index: 1;
  }

  .filtro.caixa {
    margin-top: 1rem;
  }

  .filtro p {
    margin: 0;
  }

  fieldset {
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .opcao {
    position: relative;
    display: grid;
    place-items: center;
    box-sizing: border-box;
    width: 2.25rem;
    height: 2.25rem;
    border: 1px solid var(--borda);
    border-radius: 4px;
    cursor: pointer;
  }

  .opcao:hover {
    border-color: var(--destaque);
  }

  .opcao:has(:checked) {
    box-shadow:
      0 0 0 1px var(--superficie),
      0 0 0 3px var(--destaque);
  }

  .opcao:has(:focus-visible) {
    outline: 2px solid var(--texto);
    outline-offset: 4px;
  }

  /* O desenho faz as vezes do botão de opção, que continua acessível. */
  .opcao input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  .excluir {
    justify-self: start;
  }
</style>
