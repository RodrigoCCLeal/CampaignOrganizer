<script module lang="ts">
  import type { Navegacao } from "./navegacao.svelte";

  interface Escolhido {
    readonly id: string;
    readonly tipo: "pc" | "npc" | "inimigo";
    quantidade: number;
    aliado: boolean;
    iniciativa: number | null;
  }

  const lembrados = (navegacao: Navegacao) =>
    navegacao.lembrar<{ escolhidos: Escolhido[] }>("reforcos", { escolhidos: [] });

  /** Ao fim do Combate, para os do próximo não começarem com estes. */
  export function esquecerReforcos(navegacao: Navegacao): void {
    lembrados(navegacao).escolhidos = [];
  }
</script>

<script lang="ts">
  import { onMount } from "svelte";
  import type { CombateDescrito, Resultado } from "../regras";
  import { obterBarra } from "./barra.svelte";
  import BotaoDeRolagem from "./BotaoDeRolagem.svelte";
  import CampoDeItens from "./CampoDeItens.svelte";
  import CampoDeNumero from "./CampoDeNumero.svelte";
  import Icone from "./Icone.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import ResumoDoItem from "./ResumoDoItem.svelte";

  /** Quem chega com a luta em andamento. Nada muda até Colocar no Combate. */
  interface Props {
    combate: CombateDescrito;
    aoFechar: () => void;
  }

  let { combate, aoFechar }: Props = $props();

  const { acoes, ler } = obterRegras();
  const barra = obterBarra();
  const base = $props.id();
  const preparo = lembrados(obterNavegacao());
  let erro = $state("");
  let secao: HTMLElement;
  let campo: CampoDeItens;

  /** Os Personagens que não podem entrar de novo e o que já foi escolhido aqui. */
  const exceto = $derived([
    ...[...combate.participantes, ...combate.sairam].flatMap(({ id, tipo }) => (tipo === "inimigo" ? [] : [id])),
    ...preparo.escolhidos.map(({ id }) => id),
  ]);
  const pcsDeFora = $derived(
    ler((consultas) => consultas.personagens({ tipo: "pc" })).filter(({ id }) => !exceto.includes(id)),
  );

  onMount(() => {
    secao.scrollIntoView({ block: "nearest" });
    campo.focar();
  });

  function acrescentar(id: string): Resultado {
    const tipo = ler((consultas) => consultas.personagem(id))?.tipo ?? "inimigo";
    preparo.escolhidos.push({ id, tipo, quantidade: 1, aliado: false, iniciativa: null });
    erro = "";
    return { ok: true };
  }

  function acrescentarPc(id: string): void {
    acrescentar(id);
    // O botão clicado some.
    campo.focar();
  }

  function retirar(id: string): void {
    preparo.escolhidos = preparo.escolhidos.filter((escolhido) => escolhido.id !== id);
    erro = "";
    campo.focar();
  }

  /** As regras conferem ao colocar. */
  function mudarQuantidade(escolhido: Escolhido, quantidade: number | null): Resultado {
    escolhido.quantidade = quantidade ?? NaN;
    return { ok: true };
  }

  function colocar(evento: SubmitEvent): void {
    evento.preventDefault();
    const { escolhidos } = preparo;
    const doTipo = (tipo: Escolhido["tipo"]) => escolhidos.filter((escolhido) => escolhido.tipo === tipo);
    const resultado = acoes.entrarNoCombate({
      pcs: doTipo("pc").map(({ id }) => id),
      npcs: doTipo("npc").map(({ id, aliado }) => ({ npc: id, aliado })),
      inimigos: doTipo("inimigo").map(({ id, quantidade }) => ({ inimigo: id, quantidade })),
      iniciativas: Object.fromEntries(escolhidos.map(({ id, iniciativa }) => [id, iniciativa])),
    });
    if (!resultado.ok) {
      erro = resultado.erro.mensagem;
      return;
    }
    preparo.escolhidos = [];
    aoFechar();
  }

  function aoTeclar(evento: KeyboardEvent): void {
    if (evento.key !== "Escape" || evento.defaultPrevented) return;
    evento.preventDefault();
    aoFechar();
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (Esc fecha a partir de qualquer controle dentro dela) -->
<section bind:this={secao} aria-labelledby={`${base}-titulo`} onkeydown={aoTeclar}>
  <header>
    <h2 id={`${base}-titulo`}>Reforços</h2>
    <button type="button" class="icone" aria-label="Fechar reforços" title="Fechar" onclick={aoFechar}>
      <Icone nome="fechar" />
    </button>
  </header>

  {#if pcsDeFora.length > 0}
    <div class="pcs" role="group" aria-label="PCs fora do Combate">
      <span class="discreto">PCs fora do Combate:</span>
      {#each pcsDeFora as { id, nome } (id)}
        <button type="button" onclick={() => acrescentarPc(id)}>{nome}</button>
      {/each}
    </div>
  {/if}
  <CampoDeItens
    bind:this={campo}
    rotulo="Acrescentar um Inimigo ou NPC"
    procurar={(busca) => ler((consultas) => consultas.sugestoesParaCombate(busca, exceto))}
    semNome="Nenhum outro Inimigo ou NPC com esse nome."
    semItens="Não há outro Inimigo ou NPC para acrescentar."
    aoEscolher={acrescentar}
  />

  <form onsubmit={colocar} novalidate>
    {#if preparo.escolhidos.length > 0}
      <ul aria-label="Quem vai entrar">
        {#each preparo.escolhidos as escolhido (escolhido.id)}
          {const nome = $derived(ler((consultas) => consultas.nomeDoLink(escolhido.id)))}
          <li>
            <button type="button" class="nome" onclick={() => barra.mostrar(ResumoDoItem, { id: escolhido.id })}>
              {nome}
            </button>
            {#if escolhido.tipo === "inimigo"}
              <div class="quantidade">
                <CampoDeNumero
                  rotulo="Quantidade"
                  valor={escolhido.quantidade}
                  minimo={1}
                  aoMudar={(quantidade) => mudarQuantidade(escolhido, quantidade)}
                />
              </div>
            {:else if escolhido.tipo === "npc"}
              <label class="aliado">
                <input type="checkbox" bind:checked={escolhido.aliado} />
                Aliado dos PCs
              </label>
            {/if}
            <div class="iniciativa">
              <label>
                Iniciativa
                <input
                  type="number"
                  aria-label={`Iniciativa de ${nome}`}
                  bind:value={() => escolhido.iniciativa, (nova) => (escolhido.iniciativa = nova ?? null)}
                />
              </label>
              <BotaoDeRolagem
                alvo={{ de: escolhido.id, chave: "iniciativa" }}
                rotulo={`Rolar a iniciativa de ${nome}`}
                aoRolar={({ total }) => (escolhido.iniciativa = total)}
              />
            </div>
            <button
              type="button"
              class="icone"
              aria-label={`Retirar ${nome}`}
              title="Retirar"
              onclick={() => retirar(escolhido.id)}
            >
              <Icone nome="fechar" />
            </button>
          </li>
        {/each}
      </ul>
    {/if}
    {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
    <div class="fim">
      <p class="discreto">
        A iniciativa vale para todos os exemplares do Inimigo. Em branco, entram no fim da ordem, até você
        defini-la na lista.
      </p>
      <button type="submit" class="principal">Colocar no Combate</button>
    </div>
  </form>
</section>

<style>
  section,
  form {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.75rem;
  }

  section {
    padding: 0.75rem 1rem 1rem;
    border: 1px solid var(--borda);
    border-radius: 4px;
    background: var(--superficie);
    /* A barra dos turnos cobre o alto da área. */
    scroll-margin: var(--sob-a-barra) 0 1rem;
  }

  header,
  .fim {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }

  h2,
  p {
    margin: 0;
  }

  .pcs {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
    overflow-wrap: anywhere;
  }

  .pcs button {
    flex-shrink: 1;
    min-width: 0;
    padding: 0.25rem 0.5rem;
  }

  ul {
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--divisoria);
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 0.5rem 1rem;
    padding: 0.5rem 0;
    border-bottom: 1px solid var(--divisoria);
  }

  .nome {
    flex: 1 1 10rem;
    min-width: 0;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .quantidade {
    width: 6rem;
  }

  .quantidade :global(input),
  .iniciativa input {
    width: 100%;
  }

  .aliado {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    padding-bottom: 0.5rem;
  }

  .iniciativa {
    display: flex;
    align-items: end;
    gap: 0.25rem;
  }

  .iniciativa label {
    width: 5.5rem;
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

  .aviso {
    margin: 0;
  }
</style>
