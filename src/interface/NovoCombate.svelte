<script lang="ts">
  import { tick } from "svelte";
  import type { InimigoParaOCombate, NovoCombate, NpcParaOCombate, Resultado } from "../regras";
  import { obterBarra } from "./barra.svelte";
  import CampoDeItens from "./CampoDeItens.svelte";
  import CampoDeNumero from "./CampoDeNumero.svelte";
  import { recomecarTela } from "./foco";
  import Icone from "./Icone.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import ResumoDoItem from "./ResumoDoItem.svelte";

  /** Quem vai lutar, antes de iniciar. Nada daqui muda o Encontro. */
  let { encontro }: { encontro: string | null } = $props();

  interface Escolhas {
    /** Os que não participam: assim, um PC novo já entra. */
    pcsDeFora: string[];
    npcs: { -readonly [campo in keyof NpcParaOCombate]: NpcParaOCombate[campo] }[];
    inimigos: { -readonly [campo in keyof InimigoParaOCombate]: InimigoParaOCombate[campo] }[];
  }

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const barra = obterBarra();
  const base = $props.id();

  const pcs = $derived(ler((consultas) => consultas.personagens({ tipo: "pc" })));
  const preparo = $derived(ler((consultas) => consultas.preparoDoCombate(encontro ?? undefined)));

  // Se o Encontro mudar antes da volta do Mestre, o que foi escolhido recomeça dele.
  // svelte-ignore state_referenced_locally (Estrutura recria a tela a cada lugar)
  const doEncontro = encontro === null ? "" : JSON.stringify(preparo?.novo);
  const escolhas = navegacao.lembrar(`escolhas ${doEncontro}`, partida());

  let campo = $state<CampoDeItens>();
  let erro = $state("");

  const outros = $derived([
    ...escolhas.npcs.map((npc) => ({ id: npc.npc, npc, inimigo: null })),
    ...escolhas.inimigos.map((inimigo) => ({ id: inimigo.inimigo, npc: null, inimigo })),
  ]);

  function partida(): Escolhas {
    if (!preparo) return { pcsDeFora: [], npcs: [], inimigos: [] };
    const { novo } = preparo;
    return {
      pcsDeFora: pcs.map(({ id }) => id).filter((id) => !novo.pcs.includes(id)),
      npcs: novo.npcs.map((npc) => ({ ...npc })),
      inimigos: novo.inimigos.map((inimigo) => ({ ...inimigo })),
    };
  }

  function alternarPc(id: string): void {
    const { pcsDeFora } = escolhas;
    escolhas.pcsDeFora = pcsDeFora.includes(id) ? pcsDeFora.filter((pc) => pc !== id) : [...pcsDeFora, id];
  }

  function acrescentar(id: string): Resultado {
    const ehPersonagem = ler((consultas) => consultas.personagem(id)) !== null;
    if (ehPersonagem) escolhas.npcs.push({ npc: id, aliado: false });
    else escolhas.inimigos.push({ inimigo: id, quantidade: 1 });
    return { ok: true };
  }

  function retirar(id: string): void {
    escolhas.npcs = escolhas.npcs.filter(({ npc }) => npc !== id);
    escolhas.inimigos = escolhas.inimigos.filter(({ inimigo }) => inimigo !== id);
    // O botão clicado some junto com a linha.
    campo?.focar();
  }

  /** As regras conferem ao iniciar. */
  function mudarQuantidade(inimigo: Escolhas["inimigos"][number], quantidade: number | null): Resultado {
    inimigo.quantidade = quantidade ?? NaN;
    return { ok: true };
  }

  async function iniciar(): Promise<void> {
    const { pcsDeFora, npcs, inimigos } = $state.snapshot(escolhas) as Escolhas;
    const participam = pcs.map(({ id }) => id).filter((id) => !pcsDeFora.includes(id));
    const novo: NovoCombate = { encontro, pcs: participam, npcs, inimigos };
    const resultado = acoes.iniciarCombate(novo);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    if (!resultado.ok) return;
    // O próximo parte de novo do começo.
    Object.assign(escolhas, partida());
    await tick();
    recomecarTela();
  }
</script>

<div class="tela">
  {#if preparo}
    <header>
      <h1>
        Novo Combate{encontro === null ? "" : `: ${ler((consultas) => consultas.nomeDoLink(encontro))}`}
      </h1>
      <button type="button" class="principal" onclick={iniciar}>Iniciar Combate</button>
    </header>
    {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}

    <fieldset>
      <legend>PCs que participam</legend>
      {#each pcs as { id, nome } (id)}
        <label>
          <input
            type="checkbox"
            checked={!escolhas.pcsDeFora.includes(id)}
            onchange={() => alternarPc(id)}
          />
          {nome}
        </label>
      {:else}
        <p class="discreto">Esta Campanha ainda não tem PCs.</p>
      {/each}
    </fieldset>

    <section aria-labelledby={`${base}-outros`}>
      <h2 id={`${base}-outros`}>Inimigos e NPCs</h2>
      {#if outros.length > 0}
        <ul>
          {#each outros as { id, npc, inimigo } (id)}
            {const nome = $derived(ler((consultas) => consultas.nomeDoLink(id)))}
            <li>
              <button type="button" class="nome" onclick={() => barra.mostrar(ResumoDoItem, { id })}>
                {nome}
              </button>
              {#if inimigo}
                <div class="quantidade">
                  <CampoDeNumero
                    rotulo="Quantidade"
                    valor={inimigo.quantidade}
                    minimo={1}
                    aoMudar={(quantidade) => mudarQuantidade(inimigo, quantidade)}
                  />
                </div>
              {:else if npc}
                <label>
                  <input type="checkbox" bind:checked={npc.aliado} />
                  Aliado dos PCs
                </label>
              {/if}
              <button
                type="button"
                class="icone"
                aria-label={`Retirar ${nome}`}
                title="Retirar"
                onclick={() => retirar(id)}
              >
                <Icone nome="fechar" />
              </button>
            </li>
          {/each}
        </ul>
      {/if}
      <CampoDeItens
        bind:this={campo}
        rotulo="Acrescentar um Inimigo ou NPC"
        procurar={(busca) =>
          ler((consultas) => consultas.sugestoesParaCombate(busca, outros.map(({ id }) => id)))}
        semNome="Nenhum outro Inimigo ou NPC com esse nome."
        semItens="Não há outro Inimigo ou NPC para acrescentar."
        aoEscolher={acrescentar}
      />
      {#if preparo.deFora.length > 0}
        <div class="fora">
          <h3>Fora do Combate</h3>
          <ul>
            {#each preparo.deFora as { id, nome, motivo } (id)}
              <li><strong>{nome}:</strong> {motivo}</li>
            {/each}
          </ul>
        </div>
      {/if}
    </section>
    {#if encontro !== null}
      <p class="discreto">O que você mudar aqui vale só para este Combate: o Encontro continua como está.</p>
    {/if}
  {:else}
    <h1>Novo Combate</h1>
    <p>Este Encontro não existe mais.</p>
    <button type="button" class="sem-encontro" onclick={() => navegacao.abrir("combate")}>
      Preparar um Combate sem Encontro
    </button>
  {/if}
</div>

<style>
  .tela,
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
    max-width: 60rem;
  }

  section {
    gap: 0.75rem;
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1rem;
  }

  h1 {
    flex: 1 0 12rem;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  h1,
  h2,
  h3,
  p,
  .aviso {
    margin: 0;
  }

  h3 {
    font-size: 1rem;
  }

  fieldset {
    flex-wrap: wrap;
    gap: 0.5rem 1.5rem;
  }

  legend {
    font-family: "Alegreya", serif;
    font-size: 1.375rem;
    font-weight: 600;
  }

  fieldset label,
  li label {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    overflow-wrap: anywhere;
  }

  ul {
    display: grid;
    gap: 0.75rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  section > ul li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
    padding-bottom: 0.75rem;
    border-bottom: 1px solid var(--divisoria);
  }

  .nome {
    flex: 1 1 12rem;
    min-width: 0;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .quantidade {
    width: 9rem;
  }

  .quantidade :global(input) {
    width: 100%;
  }

  .icone {
    padding: 0.375rem;
    border-color: transparent;
    background: none;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  .fora {
    display: grid;
    gap: 0.25rem;
    padding: 0.75rem 1rem;
    border-radius: 4px;
    background: var(--selecionado);
    overflow-wrap: anywhere;
  }

  .sem-encontro {
    justify-self: start;
  }
</style>
