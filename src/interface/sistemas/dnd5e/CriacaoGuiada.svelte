<script lang="ts">
  import { onMount, tick } from "svelte";
  import type { ChaveDoPasso, FichaCompletaDescrita, MudancaDaFichaCompleta, PassoDaCriacao } from "../../../regras";
  import { obterBarra } from "../../barra.svelte";
  import CampoDeOpcao from "../../CampoDeOpcao.svelte";
  import { obterRegras } from "../../regras";
  import ResumoDoItem from "../../ResumoDoItem.svelte";
  import AtributosDaCriacao from "./AtributosDaCriacao.svelte";
  import CaracteristicasOpcionais from "./CaracteristicasOpcionais.svelte";
  import DecisoesDaFicha from "./DecisoesDaFicha.svelte";
  import EquipamentoInicial from "./EquipamentoInicial.svelte";
  import type { GuiaDaCriacao } from "./guia-da-criacao";
  import InventarioDaFicha from "./InventarioDaFicha.svelte";
  import MagiasDaFicha from "./MagiasDaFicha.svelte";

  /**
   * As escolhas da Ficha completa, um passo por vez. Cada uma já vai para a Ficha: sair no meio só
   * deixa o resto pendente. Altera o próprio `guia`, que é reativo.
   */
  interface Props {
    id: string;
    ficha: FichaCompletaDescrita;
    guia: GuiaDaCriacao;
    aoFechar: () => void;
  }

  let { id, ficha, guia, aoFechar }: Props = $props();

  const { acoes, ler } = obterRegras();
  const barra = obterBarra();
  const base = $props.id();
  const opcoes = $derived(ler((consultas) => consultas.opcoesDaFichaCompleta(id)));
  const indice = $derived(Math.max(0, ficha.passos.findIndex(({ passo }) => passo === guia.passo)));
  const atual = $derived(ficha.passos[indice]!);
  const anterior = $derived(ficha.passos[indice - 1]);
  const seguinte = $derived(ficha.passos[indice + 1]);
  /** Os itens escolhidos neste passo, para consultar na barra lateral. */
  const escolhidos = $derived.by(() => {
    const { raca, subRaca, classe, subclasse, antecedente } = ficha.escolhas;
    const doPasso: Partial<Record<ChaveDoPasso, (string | null)[]>> = {
      raca: [raca, subRaca],
      classe: [classe, subclasse],
      antecedente: [antecedente],
    };
    return (doPasso[atual.passo] ?? []).flatMap((item) => {
      const achado = item === null ? null : ler((consultas) => consultas.item(item));
      return achado ? [achado] : [];
    });
  });
  let titulo: HTMLElement;
  let erro = $state("");

  const situacoes: Record<PassoDaCriacao["situacao"], string> = {
    pronto: "Pronto",
    falta: "Falta",
    espera: "Espera",
  };

  function mudar(mudanca: MudancaDaFichaCompleta): void {
    const resultado = acoes.alterarFichaCompleta(id, mudanca);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
  }

  async function ir({ passo }: PassoDaCriacao): Promise<void> {
    guia.passo = passo;
    erro = "";
    await tick();
    titulo.focus();
  }

  onMount(() => titulo.focus());
</script>

<section aria-labelledby={`${base}-guia`}>
  <header>
    <h2 id={`${base}-guia`}>Criação guiada</h2>
    <button type="button" onclick={aoFechar}>Ver a Ficha</button>
  </header>
  <p class="discreto">
    Cada escolha já vale na Ficha. O que você pular fica pendente nela, para completar depois.
  </p>

  <nav aria-label="Passos da criação">
    <ol>
      {#each ficha.passos as passo (passo.passo)}
        <li>
          <button
            type="button"
            aria-current={passo === atual ? "step" : undefined}
            onclick={() => ir(passo)}
          >
            {passo.nome}
            <small class={{ falta: passo.situacao === "falta" }}>{situacoes[passo.situacao]}</small>
          </button>
        </li>
      {/each}
    </ol>
  </nav>

  <h3 tabindex="-1" bind:this={titulo}>
    {atual.nome} <small>Passo {indice + 1} de {ficha.passos.length}</small>
  </h3>
  {#if ficha.descricao}<p><em>{ficha.descricao}</em></p>{/if}
  {#each ficha.ausentes as ausente (ausente)}<p class="aviso">{ausente}</p>{/each}
  {#if atual.aviso}<p class="aviso informacao">{atual.aviso}</p>{/if}

  {#if opcoes}
    {#if atual.passo === "raca"}
      <div class="escolhas">
        <CampoDeOpcao
          rotulo="Raça"
          opcoes={opcoes.racas}
          escolhida={ficha.escolhas.raca}
          aoMudar={(raca) => mudar({ raca })}
        />
        {#if opcoes.subRacas.length > 0}
          <CampoDeOpcao
            rotulo="Sub-raça"
            opcoes={opcoes.subRacas}
            escolhida={ficha.escolhas.subRaca}
            aoMudar={(subRaca) => mudar({ subRaca })}
          />
        {/if}
      </div>
    {:else if atual.passo === "classe"}
      <div class="escolhas">
        <CampoDeOpcao
          rotulo="Classe"
          opcoes={opcoes.classes}
          escolhida={ficha.escolhas.classe}
          aoMudar={(classe) => mudar({ classe })}
        />
        <CampoDeOpcao
          rotulo="Nível"
          opcoes={opcoes.niveis}
          escolhida={ficha.escolhas.nivel}
          aoMudar={(nivel) => mudar({ nivel })}
        />
        {#if opcoes.subclasses.length > 0}
          <CampoDeOpcao
            rotulo="Subclasse"
            opcoes={opcoes.subclasses}
            escolhida={ficha.escolhas.subclasse}
            aoMudar={(subclasse) => mudar({ subclasse })}
          />
        {/if}
      </div>
    {:else if atual.passo === "atributos"}
      <AtributosDaCriacao {id} {ficha} {guia} />
    {:else if atual.passo === "antecedente"}
      <div class="escolhas">
        <CampoDeOpcao
          rotulo="Antecedente"
          opcoes={opcoes.antecedentes}
          escolhida={ficha.escolhas.antecedente}
          aoMudar={(antecedente) => mudar({ antecedente })}
        />
      </div>
    {/if}
    {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
    {#if escolhidos.length > 0}
      <div class="consultas">
        {#each escolhidos as { id: item, nome } (item)}
          <button type="button" onclick={() => barra.mostrar(ResumoDoItem, { id: item })}>
            Consultar {nome}
          </button>
        {/each}
      </div>
    {/if}

    {#if atual.passo === "classe" && ficha.caracteristicasOpcionais.length > 0}
      <h4>Características opcionais</h4>
      <CaracteristicasOpcionais
        opcionais={ficha.caracteristicasOpcionais}
        aoLigar={(caracteristicasOpcionais) => mudar({ caracteristicasOpcionais })}
      />
    {/if}
    {#if atual.passo === "equipamento"}
      {#each ficha.equipamentoInicial as equipamento (equipamento.origem)}
        <EquipamentoInicial {id} {equipamento} />
      {/each}
      <h4>Inventário</h4>
      <!-- As decisões deste passo são de itens do inventário, que as mostra junto deles. -->
      <InventarioDaFicha {id} {ficha} {opcoes} naCriacao />
    {:else if atual.decisoes.length > 0}
      <DecisoesDaFicha
        decisoes={atual.decisoes}
        opcoes={opcoes.decisoes}
        aoDecidir={(decisao) => acoes.alterarFichaCompleta(id, { decisoes: [decisao] })}
      />
    {/if}
    {#if atual.passo === "magias"}<MagiasDaFicha {id} {ficha} />{/if}
  {/if}

  {#if atual.pendencias.length > 0}
    <div class="aviso informacao">
      <div>
        <p>Falta neste passo:</p>
        <ul>
          {#each atual.pendencias as pendencia, indice (indice)}<li>{pendencia}</li>{/each}
        </ul>
      </div>
    </div>
  {/if}

  <div class="botoes">
    {#if anterior}<button type="button" onclick={() => ir(anterior)}>Anterior</button>{/if}
    {#if seguinte}
      <button type="button" class="principal" onclick={() => ir(seguinte)}>
        {atual.situacao === "pronto" ? "Próximo" : "Pular por enquanto"}
      </button>
    {:else}
      <button type="button" class="principal" onclick={aoFechar}>Concluir</button>
    {/if}
  </div>
</section>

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
  p {
    margin: 0;
  }

  /* Recebe o foco só por programa. */
  h3:focus-visible {
    outline: none;
  }

  h3 small {
    margin-left: 0.5rem;
    font-weight: normal;
  }

  ol {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(6.25rem, 1fr));
    gap: 0.25rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  ol button {
    display: grid;
    width: 100%;
    height: 100%;
    padding: 0.375rem 0.25rem;
  }

  [aria-current="step"] {
    border-color: var(--destaque);
    background: var(--selecionado);
    font-weight: 600;
  }

  small,
  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  small.falta {
    color: var(--destaque);
  }

  .escolhas {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
    gap: 1rem;
  }

  .consultas {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  ul {
    margin: 0;
    padding-left: 1.25rem;
    overflow-wrap: anywhere;
  }
</style>
