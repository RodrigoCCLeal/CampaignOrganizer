<script lang="ts">
  import { onMount } from "svelte";
  import type { Decisao, EscolhasDaSubida, MagiasDoNivel, Resultado } from "../../../regras";
  import { obterBarra } from "../../barra.svelte";
  import CampoDeOpcao from "../../CampoDeOpcao.svelte";
  import CaracteristicaDaFicha from "../../CaracteristicaDaFicha.svelte";
  import Icone from "../../Icone.svelte";
  import { obterRegras } from "../../regras";
  import ResumoDoItem from "../../ResumoDoItem.svelte";
  import CaracteristicasOpcionais from "./CaracteristicasOpcionais.svelte";
  import DecisoesDaFicha from "./DecisoesDaFicha.svelte";
  import type { SubidaEmAndamento } from "./subida-de-nivel";

  /** O que o próximo nível pede e o que ele muda. Altera o próprio `andamento`, que é reativo. */
  interface Props {
    id: string;
    andamento: SubidaEmAndamento;
    aoFechar: () => void;
  }

  let { id, andamento, aoFechar }: Props = $props();

  const { acoes, ler } = obterRegras();
  const barra = obterBarra();
  const base = $props.id();
  let titulo: HTMLElement;
  let campoDoDado = $state<HTMLInputElement>();
  let erro = $state("");

  /** Sem os PV: um dado ainda por digitar não pode tirar as escolhas da tela. */
  const escolhas = $derived(montar($state.snapshot(andamento) as SubidaEmAndamento));
  const comPv = $derived(
    andamento.usaMedia ? escolhas : { ...escolhas, pv: andamento.dado ?? Number.NaN },
  );
  const pedida = $derived(ler((consultas) => consultas.subidaDeNivel(id, escolhas)));
  const subida = $derived(pedida.ok ? pedida.subida : null);
  const prevista = $derived(ler((consultas) => consultas.subidaDeNivel(id, comPv)));
  const semEscolhas = $derived(
    subida !== null &&
      !subida.subclasse &&
      subida.caracteristicasOpcionais.length === 0 &&
      subida.decisoes.length === 0 &&
      subida.magias.length === 0,
  );
  /** O que foi escolhido e está na Biblioteca, para consultar na barra lateral. */
  const escolhidos = $derived.by(() => {
    if (!subida) return [];
    const ids = [
      subida.subclasse?.escolhida,
      ...subida.decisoes.flatMap(({ lugares }) => lugares.map(({ opcao }) => opcao)),
      ...subida.magias.flatMap(({ escolhidas }) => escolhidas),
    ];
    return [...new Set(ids)].flatMap((item) => {
      const achado = item ? ler((consultas) => consultas.item(item)) : null;
      return achado ? [achado] : [];
    });
  });

  function montar(feitas: SubidaEmAndamento): EscolhasDaSubida {
    const { subclasse, caracteristicasOpcionais, decisoes, magias } = feitas;
    return { ...(subclasse !== undefined && { subclasse }), caracteristicasOpcionais, decisoes, magias };
  }

  /** No lugar da anterior: a que faz surgir outra continua antes dela. */
  function decidir(nova: Decisao): Resultado {
    const ehEla = ({ origem, chave, nivel, vez, linha }: Decisao) =>
      origem === nova.origem &&
      chave === nova.chave &&
      nivel === nova.nivel &&
      vez === nova.vez &&
      linha === nova.linha;
    const { decisoes = [] } = escolhas;
    const novas = decisoes.some(ehEla)
      ? decisoes.map((outra) => (ehEla(outra) ? nova : outra))
      : [...decisoes, nova];
    const resultado = ler((consultas) => consultas.subidaDeNivel(id, { ...escolhas, decisoes: novas }));
    if (!resultado.ok) return resultado;
    andamento.decisoes = novas;
    return { ok: true };
  }

  function escolherMagia({ escolhidas }: MagiasDoNivel, lugar: number, nova: string | null): void {
    const antes = escolhidas[lugar];
    const { magias = [] } = escolhas;
    andamento.magias =
      antes === undefined
        ? [...magias, ...(nova === null ? [] : [nova])]
        : magias.flatMap((magia) => (magia !== antes ? [magia] : nova === null ? [] : [nova]));
  }

  function rolar(formula: string): void {
    const resultado = acoes.rolar({ formula });
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    if (!resultado.ok) return;
    andamento.dado = resultado.rolagem.total;
    andamento.usaMedia = false;
  }

  function confirmar(): void {
    // O motivo já está na tela; só o dado digitado pode não servir.
    if (!prevista.ok) return campoDoDado?.focus();
    const resultado = acoes.subirDeNivel(id, comPv);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    if (resultado.ok) aoFechar();
  }

  onMount(() => titulo.focus());
</script>

<section aria-labelledby={`${base}-titulo`}>
  <header>
    <h2 id={`${base}-titulo`} tabindex="-1" bind:this={titulo}>
      {subida ? `Subir para o ${subida.nivel}º nível` : "Subir de nível"}
    </h2>
    <button type="button" onclick={aoFechar}>Cancelar</button>
  </header>

  {#if subida}
    {const { pv, subclasse, magias } = $derived(subida)}
    <p class="discreto">
      Nada muda na Ficha até você confirmar. O que ficar sem escolher continua pendente nela.
    </p>

    <fieldset>
      <legend>PV do nível</legend>
      <label class="opcao">
        <input type="radio" name={`${base}-pv`} bind:group={andamento.usaMedia} value={true} />
        Média do {pv.formula}: {pv.media}
      </label>
      <div class="dado">
        <label class="opcao">
          <input type="radio" name={`${base}-pv`} bind:group={andamento.usaMedia} value={false} />
          O dado deu
        </label>
        <input
          bind:this={campoDoDado}
          type="number"
          min="1"
          max={pv.faces}
          aria-label={`Valor do ${pv.formula}`}
          bind:value={andamento.dado}
          oninput={() => (andamento.usaMedia = false)}
        />
        <button type="button" class="rolar" onclick={() => rolar(pv.formula)}>
          <Icone nome="dado" /> Rolar {pv.formula}
        </button>
      </div>
      <p class="discreto">
        O modificador de Constituição ({pv.bonusEscrito}) é somado depois: não o inclua no valor.
      </p>
    </fieldset>

    <section aria-labelledby={`${base}-escolhas`}>
      <h3 id={`${base}-escolhas`}>Escolhas do {subida.nivel}º nível</h3>
      {#if semEscolhas}<p>Este nível não pede nenhuma escolha.</p>{/if}
      {#if subclasse}
        <div class="escolhas">
          <CampoDeOpcao
            rotulo={`Subclasse (${subclasse.nome})`}
            opcoes={subclasse.opcoes}
            escolhida={subclasse.escolhida}
            aoMudar={(nova) => (andamento.subclasse = nova)}
          />
        </div>
        {#if subclasse.opcoes.length === 0}{@render semOpcoes()}{/if}
      {/if}
      {#if subida.caracteristicasOpcionais.length > 0}
        <fieldset>
          <legend>Características opcionais</legend>
          <CaracteristicasOpcionais
            opcionais={subida.caracteristicasOpcionais}
            aoLigar={(mudanca) => {
              andamento.caracteristicasOpcionais = { ...andamento.caracteristicasOpcionais, ...mudanca };
            }}
          />
        </fieldset>
      {/if}
      {#if subida.decisoes.length > 0}
        <DecisoesDaFicha decisoes={subida.decisoes} opcoes={subida.opcoes} aoDecidir={decidir} />
      {/if}
      {#each magias as grupo (grupo.de)}
        {const { nome, ganhas, escolhidas, opcoes } = $derived(grupo)}
        <fieldset>
          <legend>{nome}: {ganhas} {ganhas === 1 ? "nova" : "novas"}</legend>
          {#if opcoes.length === 0}
            {@render semOpcoes()}
          {:else}
            <div class="escolhas">
              {#each { length: ganhas }, lugar (lugar)}
                {const escolhida = $derived(escolhidas[lugar] ?? null)}
                <CampoDeOpcao
                  rotulo={`${lugar + 1} de ${ganhas}`}
                  opcoes={opcoes.filter(({ valor }) => valor === escolhida || !escolhidas.includes(valor))}
                  {escolhida}
                  aoMudar={(nova) => escolherMagia(grupo, lugar, nova)}
                />
              {/each}
            </div>
          {/if}
        </fieldset>
      {/each}
      {#if escolhidos.length > 0}
        <div class="consultas">
          {#each escolhidos as { id: item, nome } (item)}
            <button type="button" onclick={() => barra.mostrar(ResumoDoItem, { id: item })}>
              Consultar {nome}
            </button>
          {/each}
        </div>
      {/if}
    </section>

    <section aria-labelledby={`${base}-muda`}>
      <h3 id={`${base}-muda`}>O que muda</h3>
      {#if prevista.ok}
        {const { mudancas, acrescimos, novidades, avisos, pendencias } = $derived(prevista.subida)}
        <dl>
          {#each mudancas as { nome, antes, depois }, indice (indice)}
            <div>
              <dt>{nome}</dt>
              <dd>{antes} → <strong>{depois}</strong></dd>
            </div>
          {/each}
        </dl>
        {#if acrescimos.length > 0}
          <h4>Também ganha</h4>
          <ul>
            {#each acrescimos as acrescimo (acrescimo)}<li>{acrescimo}</li>{/each}
          </ul>
        {/if}
        {#each novidades as { titulo, itens }, indice (`${indice} ${titulo}`)}
          <div>
            <h4>Características novas: {titulo}</h4>
            {#each itens as { nome, texto }, indice (`${indice} ${nome}`)}
              <CaracteristicaDaFicha {nome} {texto} />
            {/each}
          </div>
        {/each}
        {#each avisos as aviso (aviso)}<p class="aviso informacao">{aviso}</p>{/each}
        {#if pendencias.length > 0}
          <div class="aviso informacao">
            <div>
              <p>Deste nível, ainda falta:</p>
              <ul>
                {#each pendencias as pendencia, indice (indice)}<li>{pendencia}</li>{/each}
              </ul>
            </div>
          </div>
        {/if}
      {:else}
        <p class="aviso" role="alert">{prevista.erro.mensagem}</p>
      {/if}
    </section>
  {:else if !pedida.ok}
    <p class="aviso" role="alert">{pedida.erro.mensagem}</p>
  {/if}

  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
  <div class="botoes">
    <button type="button" onclick={aoFechar}>Cancelar</button>
    {#if subida}
      <button type="button" class="principal" onclick={confirmar}>
        Confirmar o {subida.nivel}º nível
      </button>
    {/if}
  </div>
</section>

{#snippet semOpcoes()}
  <p class="discreto">
    A Biblioteca não tem nenhuma que sirva. Suba assim mesmo: a escolha fica pendente na Ficha.
  </p>
{/snippet}

<style>
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
  }

  h2 {
    flex: 1 0 10rem;
  }

  h2,
  h3,
  h4,
  p,
  dl {
    margin: 0;
  }

  /* Recebe o foco só por programa. */
  h2:focus-visible {
    outline: none;
  }

  fieldset {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.5rem;
    min-width: 0;
  }

  .opcao {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .dado {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
  }

  .dado input[type="number"] {
    width: 5rem;
  }

  .rolar {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
  }

  .escolhas {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
    gap: 1rem;
  }

  .consultas {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  dl {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr));
    gap: 0 1.5rem;
  }

  dl > div {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.25rem 0;
    border-bottom: 1px solid var(--divisoria);
  }

  dt {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  dd {
    flex-shrink: 0;
    margin: 0;
  }

  ul {
    margin: 0;
    padding-left: 1.25rem;
    overflow-wrap: anywhere;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
