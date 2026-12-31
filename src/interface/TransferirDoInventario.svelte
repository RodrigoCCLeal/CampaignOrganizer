<script lang="ts">
  import { tick } from "svelte";
  import {
    INVENTARIO_DO_GRUPO,
    type InventarioDescrito,
    type Moedas,
    type TransferenciaADesfazer,
  } from "../regras";
  import { acharIlegivel } from "./campos";
  import ComprarDoInventario from "./ComprarDoInventario.svelte";
  import Confirmacao from "./Confirmacao.svelte";
  import DividirDinheiro from "./DividirDinheiro.svelte";
  import EscolhaDeInventario from "./EscolhaDeInventario.svelte";
  import { obterRegras } from "./regras";
  import VenderDoInventario from "./VenderDoInventario.svelte";

  /**
   * O botão que passa itens e dinheiro deste Inventário para outro, a escolha do que passa, a compra do
   * que está À venda, a venda a um Lojista, a divisão do dinheiro do grupo e, enquanto der, o que
   * desfaz a última Transferência ou divisão de que ele participou.
   */
  interface Props {
    /** De quem é: um Personagem ou `INVENTARIO_DO_GRUPO`. */
    id: string;
    inventario: InventarioDescrito;
  }

  let { id, inventario }: Props = $props();

  const { acoes, ler } = obterRegras();
  const numero = new Intl.NumberFormat("pt-BR");
  const lista = new Intl.ListFormat("pt-BR");
  const base = $props.id();

  let para = $state("");
  /** A quantidade de cada linha marcada; `null` com o campo em branco. */
  let linhas = $state<Record<string, number | null>>({});
  /** As moedas digitadas; em branco, nenhuma. */
  let moedas = $state<Partial<Record<keyof Moedas, number | null>>>({});
  let erro = $state("");
  /** O que aconteceu, para o Mestre que já não vê o diálogo. */
  let feito = $state("");
  /** Por que não deu para desfazer. */
  let recusa = $state("");
  let confirmacao: Confirmacao;
  let botao: HTMLButtonElement;
  let escolha: HTMLElement;

  /** O não controlado nunca falta: dá para passar qualquer moeda. */
  const dinheiro = $derived(
    inventario.moedas.filter(({ quantidade }) => quantidade > 0 || !inventario.controlaDinheiro),
  );
  /** Um PC ou o grupo. */
  const vendeALojista = $derived(ler((consultas) => consultas.personagem(id))?.tipo !== "npc");
  const vazio = $derived(inventario.itens.length + dinheiro.length === 0);
  const deTudo = $derived(ler((consultas) => consultas.tudoParaTransferir(id)));
  const haOQueMarcar = $derived(Object.keys({ ...deTudo.linhas, ...deTudo.moedas }).length > 0);
  const tudo = $derived(
    haOQueMarcar &&
      Object.entries(deTudo.linhas).every(([linha, quantidade]) => linhas[linha] === quantidade) &&
      dinheiro.every(({ moeda }) => !deTudo.moedas[moeda] || moedas[moeda] === deTudo.moedas[moeda]),
  );
  /** O que “Tudo” deixa de fora. */
  const foraDeTudo = $derived(
    [
      ...(inventario.itens.some(({ semLimite }) => semLimite) ? ["o que é sem limite"] : []),
      ...(inventario.controlaDinheiro ? [] : ["o dinheiro, que não é controlado"]),
    ].join(" nem "),
  );
  /** `null` se ainda falta escolher ou se é o grupo, que sempre o controla. */
  const destino = $derived(ler((consultas) => consultas.ficha(para)));
  const naoSoma = $derived(destino !== null && !destino.inventario.controlaDinheiro);
  const ultima = $derived.by(() => {
    const aDesfazer = ler((consultas) => consultas.transferenciaADesfazer());
    return aDesfazer && descrever(aDesfazer);
  });
  const algo = $derived(
    Object.keys(linhas).length > 0 || Object.values(moedas).some((quantidade) => quantidade),
  );

  const nomeDe = (id: string) => ler((consultas) => consultas.personagem(id))?.nome;
  const paraQuem = (id: string) =>
    id === INVENTARIO_DO_GRUPO ? "para o Inventário do grupo" : `para ${nomeDe(id)}`;

  /** O que se desfaz, de quem é e o que dizer depois. */
  function descrever(aDesfazer: TransferenciaADesfazer) {
    if ("entre" in aDesfazer) {
      const { de, entre } = aDesfazer;
      const nomes = lista.format(entre.map((id) => nomeDe(id) ?? ""));
      return {
        descricao: `a divisão do dinheiro do grupo com ${nomes}`,
        participantes: [de, ...entre],
        desfeita: "Divisão desfeita.",
      };
    }
    const { de, para } = aDesfazer;
    const deQuem = de === INVENTARIO_DO_GRUPO ? "do Inventário do grupo" : `de ${nomeDe(de)}`;
    return {
      descricao: `a Transferência ${deQuem} ${paraQuem(para)}`,
      participantes: [de, para],
      desfeita: "Transferência desfeita.",
    };
  }

  async function desfazer(): Promise<void> {
    // Depois de desfeita, já não há o que descrever.
    const desfeita = ultima?.desfeita ?? "";
    const resultado = acoes.desfazerTransferencia();
    feito = resultado.ok ? desfeita : "";
    recusa = resultado.ok ? "" : resultado.erro.mensagem;
    await tick();
    // O botão clicado some, desfeita ou não.
    botao.focus();
  }

  /** Depois de uma compra, uma venda ou uma divisão. */
  async function aoConcluir(mensagem: string): Promise<void> {
    feito = mensagem;
    recusa = "";
    await tick();
    // Passado tudo, o botão que abriu o diálogo some.
    if (document.activeElement === document.body) botao.focus();
  }

  function abrir(): void {
    recusa = "";
    if (vazio) {
      feito = "Este Inventário está vazio: não há o que passar.";
      return;
    }
    para = "";
    linhas = {};
    moedas = {};
    erro = feito = "";
    confirmacao.abrir();
  }

  function marcarTudo(marcado: boolean): void {
    linhas = marcado ? { ...deTudo.linhas } : {};
    moedas = marcado ? { ...deTudo.moedas } : {};
    erro = "";
  }

  function marcar(linha: string, quantidade: number, marcada: boolean): void {
    if (marcada) linhas[linha] = quantidade;
    else delete linhas[linha];
    erro = "";
  }

  function confirmar(): void {
    if (!para) {
      erro = "Escolha para quem passar.";
      return;
    }
    const ilegivel = acharIlegivel(escolha);
    if (ilegivel) {
      erro = `“${ilegivel.ariaLabel}” não tem um número.`;
      return;
    }
    const resultado = acoes.transferir({
      de: id,
      para,
      linhas: Object.fromEntries(Object.entries(linhas).map(([linha, quantas]) => [linha, quantas ?? NaN])),
      moedas: Object.fromEntries(Object.entries(moedas).map(([moeda, quantas]) => [moeda, quantas ?? 0])),
    });
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    if (!resultado.ok) return;
    feito = `Passado ${paraQuem(para)}.`;
    confirmacao.fechar();
  }
</script>

<div class="transferir">
  {#if id !== INVENTARIO_DO_GRUPO}<ComprarDoInventario {id} {inventario} aoComprar={aoConcluir} />{/if}
  {#if vendeALojista}<VenderDoInventario {id} {inventario} aoVender={aoConcluir} />{/if}
  {#if id === INVENTARIO_DO_GRUPO}<DividirDinheiro {inventario} aoDividir={aoConcluir} />{/if}
  <button type="button" bind:this={botao} onclick={abrir}>Transferir…</button>
  <span class="discreto" role="status">{feito}</span>
  {#if ultima?.participantes.includes(id)}
    <button type="button" class="desfazer" onclick={desfazer}>
      Desfazer <small>{ultima.descricao}</small>
    </button>
  {/if}
</div>
{#if recusa}<p class="aviso" role="alert">{recusa}</p>{/if}

<Confirmacao
  bind:this={confirmacao}
  titulo="Transferir itens e dinheiro"
  acao="Transferir"
  aoConfirmar={confirmar}
>
  <div class="escolha" bind:this={escolha}>
    <EscolhaDeInventario rotulo="Para" exceto={id} bind:valor={para} aoMudar={() => (erro = "")} />
    <label class="marca">
      <input
        type="checkbox"
        checked={tudo}
        disabled={!haOQueMarcar}
        indeterminate={algo && !tudo}
        onchange={({ currentTarget }) => marcarTudo(currentTarget.checked)}
      />
      <span>
        <strong>Tudo</strong>
        {#if foraDeTudo}<small>Não inclui {foraDeTudo}.</small>{/if}
      </span>
    </label>
    {#if inventario.itens.length > 0}
      <ul aria-label="Itens">
        {#each inventario.itens as { id, nome, quantidade, semLimite } (id)}
          <li>
            <label class="marca">
              <input
                type="checkbox"
                checked={id in linhas}
                onchange={({ currentTarget }) => marcar(id, semLimite ? 1 : quantidade, currentTarget.checked)}
              />
              <span>{nome}</span>
            </label>
            {#if quantidade > 1 || semLimite}
              <span class="quantidade">
                {#if id in linhas}
                  <input
                    type="number"
                    min="1"
                    max={semLimite ? undefined : quantidade}
                    aria-label={`Quantidade de ${nome}`}
                    bind:value={linhas[id]}
                    oninput={() => (erro = "")}
                  />
                {/if}
                <small>{semLimite ? "sem limite" : `de ${numero.format(quantidade)}`}</small>
              </span>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
    {#if dinheiro.length > 0}
      <section aria-labelledby={`${base}-moedas`}>
        <h3 id={`${base}-moedas`}>Moedas</h3>
        <ul>
          {#each dinheiro as { moeda, nome, quantidade } (moeda)}
            <li>
              <span>{nome}</span>
              <span class="quantidade">
                <input
                  type="number"
                  min="0"
                  max={inventario.controlaDinheiro ? quantidade : undefined}
                  aria-label={nome}
                  bind:value={moedas[moeda]}
                  oninput={() => (erro = "")}
                />
                {#if inventario.controlaDinheiro}<small>de {numero.format(quantidade)}</small>{/if}
              </span>
            </li>
          {/each}
        </ul>
        {#if !inventario.controlaDinheiro}
          <p class="discreto">O dinheiro daqui não é controlado: o que passar não é descontado.</p>
        {/if}
        {#if naoSoma}
          <p class="aviso">
            Quem recebe não controla o dinheiro: o que passar {inventario.controlaDinheiro
              ? "sai daqui e não é somado lá"
              : "também não é somado lá"}.
          </p>
        {/if}
      </section>
    {/if}
    <p class="discreto">
      O que passa chega desequipado, sem sintonização e fora de venda. Ao sair um item inteiro, saem
      também as escolhas e os Valores fixados dele.
    </p>
    {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
  </div>
</Confirmacao>

<style>
  .transferir {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
  }

  .desfazer {
    min-width: 0;
    text-align: left;
    overflow-wrap: anywhere;
  }

  /* Sem a largura, o diálogo encolheria até o texto mais curto. */
  .escolha,
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }

  .escolha {
    min-width: 28rem;
  }

  section {
    gap: 0.375rem;
  }

  h3,
  p {
    margin: 0;
  }

  h3 {
    font-size: 1rem;
  }

  ul {
    display: grid;
    gap: 0.375rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* Podem ser dezenas: rola só a lista, e o resto continua por perto. */
  .escolha > ul {
    max-height: 35vh;
    overflow-y: auto;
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
    align-items: baseline;
    gap: 0.5rem;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  li .marca {
    flex: 1 1 0;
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

  small,
  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
