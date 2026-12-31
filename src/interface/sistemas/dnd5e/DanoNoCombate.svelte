<script module lang="ts">
  import type { TipoDeDano } from "../../../regras";
  import type { Navegacao } from "../../navegacao.svelte";

  interface Parcela {
    readonly id: number;
    valor: number | null;
    tipo: TipoDeDano | null;
    /** Para rolar. */
    formula: string;
    /** A rolagem de quem ela veio, para rolar de novo trocar o valor em vez de somar outro. */
    origem: string | null;
  }

  interface Alvo {
    metade: boolean;
    critico: boolean;
  }

  interface EmPreparo {
    efeito: "dano" | "cura";
    parcelas: Parcela[];
    /** Pelo id do Participante: os escolhidos, se recebem só a metade e se foi acerto crítico. */
    alvos: Record<string, Alvo>;
    /** O que o Mestre pôs no lugar do sugerido; `null` com o campo em branco. */
    corrigidos: Record<string, number | null>;
  }

  let proxima = 0;
  const parcelaEmBranco = (): Parcela => ({ id: proxima++, valor: null, tipo: null, formula: "", origem: null });
  const emBranco = (): EmPreparo => ({
    efeito: "dano",
    parcelas: [parcelaEmBranco()],
    alvos: {},
    corrigidos: {},
  });
  const lembrado = (navegacao: Navegacao) => navegacao.lembrar("dano-no-combate", emBranco());

  /** Ao fim do Combate: um PC escolhido como alvo pode estar também no próximo. */
  export function esquecerDano(navegacao: Navegacao): void {
    Object.assign(lembrado(navegacao), emBranco());
  }
</script>

<script lang="ts">
  import { onMount } from "svelte";
  import type { CombateDescrito, DanoParaRolar, MorteDescrita, Resultado } from "../../../regras";
  import BotaoDeRolagem from "../../BotaoDeRolagem.svelte";
  import Icone from "../../Icone.svelte";
  import { obterNavegacao } from "../../navegacao.svelte";
  import { obterRegras } from "../../regras";
  import { escreverPv } from "./escrever-pv";

  /** A sugestão se refaz a cada mudança; os PV só mudam em Aplicar. */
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

  const ehDano = $derived(preparo.efeito === "dano");
  const tipos = $derived(ler((consultas) => consultas.tiposDeDano()));
  const atual = $derived(combate.participantes.find(({ id }) => id === combate.atual));
  const danosDoAtual = $derived(
    ehDano && atual ? ler((consultas) => consultas.danosNoCombate(atual.id)) : [],
  );
  const escolhidos = $derived(
    combate.participantes.flatMap(({ id, morte }) => {
      const alvo = preparo.alvos[id];
      return alvo ? [{ participante: id, metade: alvo.metade, critico: alvo.critico && fazTestes(morte) }] : [];
    }),
  );
  const sugestao = $derived.by(() => {
    const parcelas = preparo.parcelas.flatMap(({ valor, tipo }) => (valor === null ? [] : [{ valor, tipo }]));
    if (parcelas.length === 0) return null;
    return ler((consultas) =>
      consultas.sugestaoNoCombate(
        ehDano
          ? { tipo: "dano", parcelas, alvos: escolhidos }
          : { tipo: "cura", valor: parcelas[0]!.valor, alvos: escolhidos },
      ),
    );
  });
  const sugeridos = $derived(new Map(sugestao?.ok ? sugestao.alvos.map((alvo) => [alvo.participante, alvo]) : []));
  const mensagem = $derived(erro || (sugestao && !sugestao.ok ? sugestao.erro.mensagem : ""));
  const pronto = $derived(sugeridos.size > 0);

  onMount(() => {
    secao.scrollIntoView({ block: "nearest" });
    secao.querySelector<HTMLElement>('input[type="number"]')?.focus({ preventScroll: true });
  });

  /** Só neles o acerto crítico muda algo: são duas falhas. */
  const fazTestes = (morte: MorteDescrita | null) => morte?.situacao === "caido" || morte?.situacao === "estavel";

  /** Uma correção vale para o dano em que foi feita, não para outro. */
  function mudou(): void {
    preparo.corrigidos = {};
    erro = "";
  }

  function escolherEfeito(efeito: EmPreparo["efeito"]): void {
    preparo.efeito = efeito;
    // A cura é uma só, sem tipo.
    preparo.parcelas = [parcelaEmBranco()];
    mudou();
  }

  function retirar(id: number): void {
    preparo.parcelas = preparo.parcelas.filter((parcela) => parcela.id !== id);
    mudou();
  }

  function receber(parcela: Parcela, total: number): void {
    // Uma rolagem livre, como 1d4−3, pode dar menos do que 0.
    parcela.valor = Math.max(0, total);
    mudou();
  }

  function receberDe(origem: string, { tipo }: DanoParaRolar, total: number): void {
    let parcela =
      preparo.parcelas.find((outra) => outra.origem === origem) ??
      preparo.parcelas.find(({ valor, formula }) => valor === null && formula === "");
    if (!parcela) {
      preparo.parcelas.push(parcelaEmBranco());
      parcela = preparo.parcelas.at(-1)!;
    }
    Object.assign(parcela, { tipo, origem });
    receber(parcela, total);
  }

  function escolher(id: string, escolhido: boolean): void {
    if (escolhido) preparo.alvos[id] = { metade: false, critico: false };
    else delete preparo.alvos[id];
    delete preparo.corrigidos[id];
    erro = "";
  }

  function mudarMetade(id: string, alvo: Alvo, metade: boolean): void {
    alvo.metade = metade;
    delete preparo.corrigidos[id];
    erro = "";
  }

  const valorDe = (id: string): number | null =>
    id in preparo.corrigidos ? preparo.corrigidos[id]! : (sugeridos.get(id)?.valor ?? null);

  function aplicar(evento: SubmitEvent): void {
    evento.preventDefault();
    if (!pronto) return;
    const resultado: Resultado = acoes.aplicarNoCombate({
      tipo: preparo.efeito,
      alvos: escolhidos.map(({ participante, critico }) => ({
        participante,
        valor: valorDe(participante) ?? Number.NaN,
        critico: ehDano && critico,
      })),
    });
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
<section bind:this={secao} aria-labelledby={`${base}-titulo`} onkeydown={aoTeclar}>
  <header>
    <h2 id={`${base}-titulo`}>Dano ou cura</h2>
    <button type="button" class="icone" aria-label="Fechar dano ou cura" title="Fechar" onclick={aoFechar}>
      <Icone nome="fechar" />
    </button>
  </header>

  <form onsubmit={aplicar} novalidate>
    <fieldset>
      <legend class="escondida">O que aplicar</legend>
      {#each [["dano", "Dano"], ["cura", "Cura"]] as const as [efeito, rotulo] (efeito)}
        <label>
          <input
            type="radio"
            name={`${base}-efeito`}
            checked={preparo.efeito === efeito}
            onchange={() => escolherEfeito(efeito)}
          />
          {rotulo}
        </label>
      {/each}
    </fieldset>

    {#if atual && danosDoAtual.length > 0}
      <div class="do-atual" role="group" aria-label={`Rolar um dano de ${atual.nome}`}>
        <span class="discreto">Rolar de {atual.nome}:</span>
        {#each danosDoAtual as dano (dano.chave)}
          <BotaoDeRolagem
            alvo={{ de: atual.id, chave: dano.chave }}
            rotulo={`Rolar ${dano.nome}, ${dano.escrito}`}
            aoRolar={({ total }) => receberDe(`${atual.id} ${dano.chave}`, dano, total)}
          >
            <span>{dano.nome} <strong>{dano.escrito}</strong></span>
          </BotaoDeRolagem>
        {/each}
      </div>
    {/if}

    <div class="parcelas" oninput={mudou}>
      {#each preparo.parcelas as parcela, indice (parcela.id)}
        {const qual = $derived(preparo.parcelas.length > 1 ? `, ${indice + 1}º dano` : "")}
        <div class="parcela">
          <label class="curto">
            {ehDano ? "Dano" : "Cura"}
            <input
              type="number"
              min="0"
              aria-label={`${ehDano ? "Dano" : "Cura"} total${qual}`}
              bind:value={() => parcela.valor, (novo) => (parcela.valor = novo ?? null)}
            />
          </label>
          {#if ehDano}
            <label class="tipo">
              Tipo
              <select
                aria-label={`Tipo${qual}`}
                value={parcela.tipo ?? ""}
                onchange={({ currentTarget }) =>
                  (parcela.tipo = tipos.find(({ valor }) => valor === currentTarget.value)?.valor ?? null)}
              >
                <option value="">Sem tipo</option>
                {#each tipos as { valor, rotulo } (valor)}<option value={valor}>{rotulo}</option>{/each}
              </select>
            </label>
          {/if}
          <label class="curto">
            Dados a rolar
            <input
              type="text"
              placeholder={ehDano ? "8d6" : "2d4+2"}
              autocomplete="off"
              spellcheck="false"
              aria-label={`Dados a rolar${qual}`}
              bind:value={parcela.formula}
            />
          </label>
          <BotaoDeRolagem
            alvo={{ formula: parcela.formula }}
            rotulo={`Rolar ${ehDano ? "o dano" : "a cura"}${qual}`}
            aoRolar={({ total }) => receber(parcela, total)}
          />
          {#if preparo.parcelas.length > 1}
            <button
              type="button"
              class="icone"
              aria-label={`Retirar${qual}`}
              title="Retirar"
              onclick={() => retirar(parcela.id)}
            >
              <Icone nome="fechar" />
            </button>
          {/if}
        </div>
      {/each}
      {#if ehDano}
        <button type="button" onclick={() => preparo.parcelas.push(parcelaEmBranco())}>Outro tipo de dano</button>
      {/if}
    </div>

    <ul aria-label="Alvos">
      {#each combate.participantes as { id, nome, estado, morte } (id)}
        {const alvo = $derived(preparo.alvos[id])}
        {const sugerido = $derived(sugeridos.get(id))}
        <li class={{ escolhido: alvo }}>
          <label class="quem">
            <input
              type="checkbox"
              checked={alvo !== undefined}
              disabled={estado === null && !alvo}
              onchange={({ currentTarget }) => escolher(id, currentTarget.checked)}
            />
            <span>{nome} <small>{estado ? escreverPv(estado) : "sem Ficha"}</small></span>
          </label>
          {#if alvo}
            <label class="metade">
              <input
                type="checkbox"
                aria-label={`Metade para ${nome}`}
                checked={alvo.metade}
                onchange={({ currentTarget }) => mudarMetade(id, alvo, currentTarget.checked)}
              />
              Metade
            </label>
            {#if ehDano && fazTestes(morte)}
              <label class="metade">
                <input type="checkbox" aria-label={`Acerto crítico em ${nome}`} bind:checked={alvo.critico} />
                Crítico
              </label>
            {/if}
          {/if}
          {#if sugerido}
            <label class="final">
              A aplicar
              <input
                type="number"
                min="0"
                aria-label={`${ehDano ? "Dano" : "Cura"} a aplicar em ${nome}`}
                bind:value={() => valorDe(id), (novo) => (preparo.corrigidos[id] = novo ?? null)}
              />
            </label>
            {#if valorDe(id) !== sugerido.valor || sugerido.motivos.length > 0 || sugerido.avisos.length > 0}
              <div class="porque">
                {#if valorDe(id) !== sugerido.valor}<p>Sugestão: {sugerido.valor}.</p>{/if}
                {#each sugerido.motivos as motivo (motivo)}<p>{motivo}</p>{/each}
                {#each sugerido.avisos as aviso (aviso)}<p class="atencao">{aviso}</p>{/each}
              </div>
            {/if}
          {/if}
        </li>
      {/each}
    </ul>

    {#if mensagem}<p class="aviso" role="alert">{mensagem}</p>{/if}
    <div class="fim">
      <p class="discreto" role="status">
        {pronto
          ? "Nada muda até aplicar."
          : escolhidos.length === 0
            ? "Escolha os alvos."
            : `Diga o valor ${ehDano ? "do dano" : "da cura"} ou role os dados.`}
      </p>
      <button type="submit" class="principal" aria-disabled={!pronto}>
        {ehDano ? "Aplicar dano" : "Aplicar cura"}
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
  p {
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

  .do-atual {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
  }

  .parcelas {
    display: grid;
    justify-items: start;
    gap: 0.5rem;
  }

  .parcela {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 0.5rem;
  }

  label > :is(input[type="text"], input[type="number"], select) {
    width: 100%;
    min-width: 0;
  }

  .parcela .curto {
    width: 7.5rem;
  }

  .parcela .tipo {
    width: 11rem;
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
    align-items: center;
    gap: 0.25rem 1rem;
    min-height: 2.75rem;
    padding: 0.25rem 0.5rem;
    border-bottom: 1px solid var(--divisoria);
  }

  .escolhido {
    background: var(--selecionado);
  }

  .quem {
    display: flex;
    flex: 1 1 12rem;
    align-items: baseline;
    gap: 0.5rem;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .final {
    grid-template-columns: auto 5.5rem;
    align-items: center;
    width: auto;
  }

  .porque {
    flex-basis: 100%;
    padding: 0 0 0.25rem 1.625rem;
    font-size: 0.875rem;
  }

  .atencao {
    color: var(--destaque);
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

  .aviso {
    margin: 0;
  }
</style>
