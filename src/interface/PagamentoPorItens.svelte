<script lang="ts">
  import type { Snippet } from "svelte";
  import {
    INVENTARIO_DO_GRUPO,
    type Compra,
    type InventarioDescrito,
    type PreviaDaCompra,
    type Quantia,
    type Resultado,
  } from "../regras";
  import { acharIlegivel } from "./campos";
  import Confirmacao from "./Confirmacao.svelte";
  import EscolhaDeInventario, { type GrupoDeInventarios } from "./EscolhaDeInventario.svelte";
  import { obterRegras } from "./regras";

  /** O diálogo em que um Inventário entrega itens e recebe por eles: o de comprar e o de vender. */
  interface Props {
    /** De quem vende. */
    id: string;
    inventario: InventarioDescrito;
    /** Os que podem ser marcados. */
    itens: InventarioDescrito["itens"];
    /** O que dizer do preço de cada um, pelo `id` da linha; `null` em um sem preço. */
    precos: Readonly<Record<string, string | null>>;
    titulo: string;
    /** O nome do botão que confirma. */
    acao: string;
    rotuloDosItens: string;
    /** De quem pode comprar. Sem eles, qualquer outro. */
    compradores?: readonly GrupoDeInventarios[];
    /** O que vale sem um valor final, como "total". */
    base: string;
    prever: (compra: Compra) => PreviaDaCompra;
    fazer: (compra: Compra) => Resultado;
    /** Já com o diálogo fechado. */
    aoFazer: (quemCompra: string, valor: string | null) => void;
    /** De onde vem o preço. */
    children?: Snippet;
  }

  let {
    id,
    inventario,
    itens,
    precos,
    titulo,
    acao,
    rotuloDosItens,
    compradores,
    base,
    prever,
    fazer,
    aoFazer,
    children,
  }: Props = $props();

  const { ler } = obterRegras();
  const numero = new Intl.NumberFormat("pt-BR");
  const lista = new Intl.ListFormat("pt-BR");

  let para = $state("");
  /** A quantidade de cada linha marcada; `null` com o campo em branco. */
  let linhas = $state<Record<string, number | null>>({});
  /** O valor final digitado; `null` com o campo em branco, para valer o total. */
  let quantidade = $state<number | null>(null);
  let erro = $state("");
  let confirmacao: Confirmacao;
  let escolha: HTMLElement;

  const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);
  const nomeDe = (id: string) => ler((consultas) => consultas.personagem(id))?.nome ?? "";
  const moedas = $derived(ler((consultas) => consultas.moedasDosPrecos()));
  /** A que o Mestre escolheu; antes disso, a mais usual. */
  let escolhida = $state<Quantia["moeda"]>();
  const moeda = $derived(escolhida ?? moedas[0]!.valor);
  const quem = $derived(para === INVENTARIO_DO_GRUPO ? "O grupo" : nomeDe(para));
  const compra = $derived<Compra>({
    de: id,
    para,
    linhas: Object.fromEntries(Object.entries(linhas).map(([linha, quantas]) => [linha, quantas ?? NaN])),
    valorFinal: quantidade === null ? null : { quantidade, moeda },
  });
  const previa = $derived(prever(compra));
  const marcadas = $derived(Object.keys(linhas).length);

  export function abrir(): void {
    para = erro = "";
    linhas = {};
    quantidade = null;
    escolhida = undefined;
    confirmacao.abrir();
  }

  const limparErro = () => (erro = "");

  function marcar(linha: string, marcada: boolean): void {
    if (marcada) linhas[linha] = 1;
    else delete linhas[linha];
    limparErro();
  }

  function confirmar(): void {
    if (!para) {
      erro = "Escolha quem compra.";
      return;
    }
    const ilegivel = acharIlegivel(escolha);
    if (ilegivel) {
      erro = `“${ilegivel.ariaLabel}” não tem um número.`;
      return;
    }
    const { valor } = previa;
    const resultado = fazer(compra);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    if (!resultado.ok) return;
    confirmacao.fechar();
    aoFazer(quem, valor);
  }
</script>

<Confirmacao bind:this={confirmacao} {titulo} {acao} aoConfirmar={confirmar}>
  <div class="escolha" bind:this={escolha}>
    <div>
      <EscolhaDeInventario
        rotulo="Quem compra"
        exceto={id}
        grupos={compradores}
        bind:valor={para}
        aoMudar={limparErro}
      />
      {#if para}
        <p class="discreto" role="status">
          {quem}
          {previa.tem === null
            ? "não controla o dinheiro: sempre pode pagar, e nada é descontado"
            : `tem ${previa.tem}`}.
        </p>
      {/if}
    </div>
    <ul aria-label={rotuloDosItens}>
      {#each itens as { id, nome, quantidade, semLimite } (id)}
        <li>
          <label class="marca">
            <input
              type="checkbox"
              checked={id in linhas}
              onchange={({ currentTarget }) => marcar(id, currentTarget.checked)}
            />
            <span>
              {nome}
              <small>{precos[id] ?? "sem preço"}</small>
            </span>
          </label>
          <span class="quantidade">
            {#if id in linhas && (quantidade > 1 || semLimite)}
              <input
                type="number"
                min="1"
                max={semLimite ? undefined : quantidade}
                aria-label={`Quantidade de ${nome}`}
                bind:value={linhas[id]}
                oninput={limparErro}
              />
            {/if}
            <small>{semLimite ? "sem limite" : `de ${numero.format(quantidade)}`}</small>
          </span>
        </li>
      {/each}
    </ul>
    <div class="valor">
      <label>
        Valor final
        <input
          type="number"
          min="0"
          step="any"
          aria-label="Valor final"
          bind:value={quantidade}
          oninput={limparErro}
        />
      </label>
      <select aria-label="Moeda do valor final" bind:value={() => moeda, (nova) => (escolhida = nova)} onchange={limparErro}>
        {#each moedas as { valor, rotulo } (valor)}<option value={valor}>{rotulo}</option>{/each}
      </select>
      <p class="discreto">Em branco, vale o {base}. Zero sai de graça.</p>
    </div>
    {#if children}<p class="discreto">{@render children()}</p>{/if}
    <div class="conta" role="status">
      <p>
        {maiuscula(base)}:
        <strong>
          {#if previa.semPreco.length > 0}
            falta o preço de {lista.format(previa.semPreco)}
          {:else}
            {previa.total ?? "—"}
          {/if}
        </strong>
      </p>
      {#if marcadas === 0}
        <p class="discreto">Marque o que {acao.toLowerCase()}.</p>
      {:else if !para}
        <p class="discreto">Escolha quem compra para ver o pagamento e o troco.</p>
      {:else if previa.recusa}
        {#if !erro}<p class="aviso">{previa.recusa}</p>{/if}
      {:else if previa.paga}
        <p>
          {quem} paga <strong>{previa.paga}</strong>
          {#if previa.troco}e recebe <strong>{previa.troco}</strong> de troco.{:else}e não há troco.{/if}
        </p>
      {:else}
        <p>Valor: <strong>{previa.valor}</strong>. Nada é descontado de quem compra.</p>
      {/if}
      {#if !inventario.controlaDinheiro}
        <p class="discreto">Quem vende não controla o dinheiro: o que recebe não é somado.</p>
      {/if}
    </div>
    {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
  </div>
</Confirmacao>

<style>
  /* Sem a largura, o diálogo encolheria até o texto mais curto. */
  .escolha {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
    min-width: 28rem;
  }

  p {
    margin: 0;
  }

  /* Podem ser dezenas: rola só a lista, e a conta continua por perto. */
  ul {
    display: grid;
    gap: 0.375rem;
    max-height: 30vh;
    margin: 0;
    padding: 0;
    overflow-y: auto;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.25rem 1rem;
    /* A altura do campo que aparece ao marcar, para a lista não pular. */
    min-height: 2.25rem;
  }

  .marca {
    display: flex;
    flex: 1 1 0;
    align-items: baseline;
    gap: 0.5rem;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  /* Sem quebrar no meio do preço: se não couber, ele inteiro vai para a linha de baixo. */
  .marca small {
    display: inline-block;
    margin-left: 0.25rem;
  }

  .quantidade {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 0.5rem;
  }

  .quantidade input {
    width: 6.5rem;
    padding-block: 0.25rem;
  }

  /* Para os campos ficarem alinhados. */
  .quantidade small {
    min-width: 4.5rem;
  }

  .valor {
    display: grid;
    grid-template-columns: 8rem auto 1fr;
    align-items: end;
    gap: 0.5rem;
  }

  .valor input {
    width: 100%;
  }

  .conta {
    display: grid;
    gap: 0.375rem;
    /* A conta em duas linhas, para os botões não pularem. */
    min-height: 3.5rem;
  }

  small,
  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
