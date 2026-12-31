<script module lang="ts">
  import type { Condicao } from "../../../regras";
  import type { Navegacao } from "../../navegacao.svelte";

  interface EmPreparo {
    oQue: "condicao" | "concentracao";
    condicao: Condicao | null;
    /** `null` se não tem prazo. */
    rodadas: number | null;
    /** Só da exaustão. */
    nivel: number | null;
    /** Pelo id do Participante. */
    alvos: Record<string, boolean>;
    /** `null` é quem está no turno. */
    quem: string | null;
    magia: string;
  }

  const emBranco = (): EmPreparo => ({
    oQue: "condicao",
    condicao: null,
    rodadas: null,
    nivel: null,
    alvos: {},
    quem: null,
    magia: "",
  });
  const lembrado = (navegacao: Navegacao) => navegacao.lembrar("condicoes-no-combate", emBranco());

  /** Ao fim do Combate: um PC escolhido pode estar também no próximo. */
  export function esquecerCondicoes(navegacao: Navegacao): void {
    Object.assign(lembrado(navegacao), emBranco());
  }
</script>

<script lang="ts">
  import { onMount } from "svelte";
  import type { CombateDescrito, Resultado } from "../../../regras";
  import CaracteristicaDaFicha from "../../CaracteristicaDaFicha.svelte";
  import Icone from "../../Icone.svelte";
  import { obterNavegacao } from "../../navegacao.svelte";
  import { obterRegras } from "../../regras";

  /** Marca uma condição em um ou mais Participantes, ou quem se concentra em uma magia. */
  interface Props {
    combate: CombateDescrito;
    aoFechar: () => void;
  }

  let { combate, aoFechar }: Props = $props();

  const { acoes, ler } = obterRegras();
  const base = $props.id();
  const preparo = lembrado(obterNavegacao());
  let erro = $state("");
  let secao: HTMLElement;
  let campoDasRodadas = $state<HTMLInputElement>();
  let campoDoNivel = $state<HTMLInputElement>();

  const opcoes = $derived(ler((consultas) => consultas.condicoes()));
  const escolhida = $derived(opcoes.find(({ valor }) => valor === preparo.condicao));
  const alvos = $derived(combate.participantes.filter(({ id }) => preparo.alvos[id]).map(({ id }) => id));
  /** Quem saiu depois de escolhido deixa de valer. */
  const quem = $derived(
    combate.participantes.find(({ id }) => id === (preparo.quem ?? combate.atual)) ?? combate.participantes[0],
  );
  const falta = $derived.by(() => {
    if (preparo.oQue === "concentracao") return "";
    if (!escolhida) return "Escolha a condição.";
    return alvos.length === 0 ? "Escolha os Participantes." : "";
  });

  onMount(() => {
    secao.scrollIntoView({ block: "nearest" });
    secao.querySelector<HTMLElement>("select")?.focus({ preventScroll: true });
  });

  /** Um texto que não é número chega em branco, e não pode virar "sem prazo". */
  const numeroDe = (campo: HTMLInputElement | undefined, valor: number | null) =>
    campo?.validity.badInput ? Number.NaN : valor;

  function marcar(): Resultado {
    if (preparo.oQue === "concentracao") return acoes.concentrarNoCombate(quem?.id ?? "", preparo.magia);
    return acoes.marcarCondicaoNoCombate({
      participantes: alvos,
      condicao: escolhida!.valor,
      rodadas: numeroDe(campoDasRodadas, preparo.rodadas),
      nivel: numeroDe(campoDoNivel, preparo.nivel),
    });
  }

  function confirmar(evento: SubmitEvent): void {
    evento.preventDefault();
    if (falta) return;
    const resultado = marcar();
    if (!resultado.ok) {
      erro = resultado.erro.mensagem;
      return;
    }
    Object.assign(preparo, emBranco());
    aoFechar();
  }

  function aoTeclar(evento: KeyboardEvent): void {
    if (evento.key !== "Escape" || evento.defaultPrevented) return;
    evento.preventDefault();
    aoFechar();
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (Esc fecha a partir de qualquer controle dentro dela) -->
<section bind:this={secao} aria-labelledby={`${base}-titulo`} onkeydown={aoTeclar} oninput={() => (erro = "")}>
  <header>
    <h2 id={`${base}-titulo`}>Condição ou concentração</h2>
    <button type="button" class="icone" aria-label="Fechar condição ou concentração" title="Fechar" onclick={aoFechar}>
      <Icone nome="fechar" />
    </button>
  </header>

  <form onsubmit={confirmar} novalidate>
    <fieldset>
      <legend class="escondida">O que marcar</legend>
      {#each [["condicao", "Condição"], ["concentracao", "Concentração"]] as const as [oQue, rotulo] (oQue)}
        <label>
          <input
            type="radio"
            name={`${base}-o-que`}
            checked={preparo.oQue === oQue}
            onchange={() => (preparo.oQue = oQue)}
          />
          {rotulo}
        </label>
      {/each}
    </fieldset>

    {#if preparo.oQue === "condicao"}
      <div class="campos">
        <label class="medio">
          Condição
          <select
            value={preparo.condicao ?? ""}
            onchange={({ currentTarget }) =>
              (preparo.condicao = opcoes.find(({ valor }) => valor === currentTarget.value)?.valor ?? null)}
          >
            <option value="">Escolha</option>
            {#each opcoes as { valor, rotulo } (valor)}<option value={valor}>{rotulo}</option>{/each}
          </select>
        </label>
        {#if preparo.condicao === "exausto"}
          <label class="curto">
            Nível, de 1 a 6
            <input
              type="number"
              min="1"
              max="6"
              bind:this={campoDoNivel}
              bind:value={() => preparo.nivel, (novo) => (preparo.nivel = novo ?? null)}
            />
          </label>
        {/if}
        <label class="curto">
          Rodadas
          <input
            type="number"
            min="1"
            placeholder="Sem prazo"
            aria-describedby={`${base}-duracao`}
            bind:this={campoDasRodadas}
            bind:value={() => preparo.rodadas, (novo) => (preparo.rodadas = novo ?? null)}
          />
        </label>
      </div>
      <p class="discreto" id={`${base}-duracao`}>
        Cada rodada é um turno inteiro de quem sofre: a condição acaba no fim do último. Em branco, não tem
        prazo.
      </p>
      {#if escolhida}
        <div>
          {#key escolhida.valor}<CaracteristicaDaFicha nome={escolhida.rotulo} texto={escolhida.texto} />{/key}
        </div>
      {/if}
      <ul aria-label="Em quem">
        {#each combate.participantes as { id, nome, estado, condicoes } (id)}
          <li>
            <label>
              <input
                type="checkbox"
                disabled={estado === null}
                checked={preparo.alvos[id] ?? false}
                onchange={({ currentTarget }) => (preparo.alvos[id] = currentTarget.checked)}
              />
              <span>
                {nome}
                {#if estado === null}
                  <small>sem Ficha</small>
                {:else if condicoes.length > 0}
                  <small>{condicoes.map(({ nome }) => nome).join("; ")}</small>
                {/if}
              </span>
            </label>
          </li>
        {/each}
      </ul>
    {:else}
      <div class="campos">
        <label class="medio">
          Quem se concentra
          <select value={quem?.id} onchange={({ currentTarget }) => (preparo.quem = currentTarget.value)}>
            {#each combate.participantes as { id, nome } (id)}<option value={id}>{nome}</option>{/each}
          </select>
        </label>
        <label class="medio">
          Magia, se quiser dizer
          <input type="text" autocomplete="off" bind:value={preparo.magia} />
        </label>
      </div>
      {#if quem?.concentracao}
        <p>
          A concentração de {quem.nome}{quem.concentracao.magia === null ? "" : ` em ${quem.concentracao.magia}`} acaba:
          só dá para manter uma.
        </p>
      {/if}
    {/if}

    {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
    <div class="fim">
      <p class="discreto" role="status">{falta}</p>
      <button type="submit" class="principal" aria-disabled={falta !== ""}>
        {preparo.oQue === "condicao" ? "Marcar condição" : "Marcar concentração"}
      </button>
    </div>
  </form>
</section>

<style>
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
  p,
  .aviso {
    margin: 0;
  }

  form {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.75rem;
  }

  .escondida {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .campos {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 0.5rem 0.75rem;
  }

  .campos :is(input, select) {
    width: 100%;
    min-width: 0;
  }

  .curto {
    width: 8rem;
  }

  .medio {
    width: 14rem;
  }

  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
    gap: 0.25rem 1rem;
    margin: 0;
    padding: 0.5rem 0;
    border-block: 1px solid var(--divisoria);
    list-style: none;
  }

  li label {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  small {
    display: block;
  }

  small,
  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  .icone {
    padding: 0.375rem;
    border-color: transparent;
    background: none;
  }
</style>
