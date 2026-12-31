<script lang="ts">
  import type {
    FichaDescrita,
    LinhaDescrita,
    MudancaNoInventario,
    OpcoesDaFicha,
    PrecoDeVenda,
    Resultado,
  } from "../regras";
  import { obterBarra } from "./barra.svelte";
  import CampoDeItens from "./CampoDeItens.svelte";
  import CampoDeNome from "./CampoDeNome.svelte";
  import CampoDeNumero from "./CampoDeNumero.svelte";
  import CampoDePreco from "./CampoDePreco.svelte";
  import Confirmacao from "./Confirmacao.svelte";
  import DecisoesDaFicha from "./DecisoesDaFicha.svelte";
  import Icone from "./Icone.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import ResumoDoItem from "./ResumoDoItem.svelte";
  import TransferirDoInventario from "./TransferirDoInventario.svelte";

  interface Props {
    /** O do Personagem ou `INVENTARIO_DO_GRUPO`. */
    id: string;
    /** A do Personagem. O grupo não tem uma, e nada do que é dele pode ser equipado. */
    ficha?: FichaDescrita;
    /** Só com a Ficha completa: as escolhas que um item pede são dela. */
    opcoes?: OpcoesDaFicha;
    /** Na criação guiada, o que há é só o equipamento com que ele começa: nada a transferir ou vender. */
    naCriacao?: boolean;
  }

  let { id, ficha, opcoes, naCriacao = false }: Props = $props();

  const { acoes, ler } = obterRegras();
  const barra = obterBarra();
  const inventario = $derived(
    ficha ? ficha.inventario : ler((consultas) => consultas.inventarioDoGrupo()),
  );
  const bases = $derived(ler((consultas) => consultas.basesDoInventario(id)));
  /** `null` no do grupo, que não vende nada e tem sempre o dinheiro controlado. */
  const personagem = $derived(ficha ? ler((consultas) => consultas.personagem(id)) : null);
  const precos = $derived(naCriacao ? {} : ler((consultas) => consultas.precosDeVenda(id)));
  const itensSemLimite = $derived(inventario.itens.filter((linha) => linha.semLimite));
  /** As que os itens pedem; só a Ficha completa as tem. */
  const decisoes = $derived(ficha?.tipo === "completa" ? ficha.decisoes : []);
  const sintonizacao = $derived(ficha?.tipo === "completa" ? ficha.inventario.sintonizacao : null);
  let campo: CampoDeItens;
  let confirmacao = $state<Confirmacao>();
  /** O que ainda não foi acrescentado continua aqui se o Mestre sair e voltar. */
  const digitado = obterNavegacao().lembrar("item fora da Biblioteca", { nome: "" });
  let erro = $state("");
  let recusa = $state<{ linha: string; mensagem: string }>();

  const mudar = (linha: LinhaDescrita, mudanca: MudancaNoInventario): Resultado =>
    acoes.alterarNoInventario(id, linha.id, mudanca);

  /** Para o que não é um campo de texto, que mostra ele mesmo por que foi recusado. */
  function tentar(linha: LinhaDescrita, mudanca: MudancaNoInventario): void {
    const resultado = mudar(linha, mudanca);
    recusa = resultado.ok ? undefined : { linha: linha.id, mensagem: resultado.erro.mensagem };
  }

  function acrescentar(evento: SubmitEvent): void {
    evento.preventDefault();
    const resultado = acoes.acrescentarAoInventario(id, { nome: digitado.nome });
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    if (resultado.ok) digitado.nome = "";
  }

  function retirar(linha: LinhaDescrita): void {
    acoes.retirarDoInventario(id, linha.id);
    // O botão clicado some junto com a linha.
    campo.focar();
  }

  function escreverPreco({ definido, escrito, daBiblioteca, sugerido }: PrecoDeVenda): string {
    const comAjuste = sugerido === daBiblioteca ? "" : `, com o ajuste sobre ${daBiblioteca}`;
    if (!definido) return `Preço: ${escrito}, da Biblioteca${comAjuste}.`;
    return `Preço: ${escrito}.${sugerido === null ? "" : ` O da Biblioteca seria ${sugerido}${comAjuste}.`}`;
  }

  /** Deixar de controlar apaga quanto ele tem: só sem perguntar se não tem nada. */
  function controlarDinheiro(caixa: HTMLInputElement): void {
    if (caixa.checked) acoes.alterarMoedas(id, {});
    else if (inventario.moedas.every(({ quantidade }) => quantidade === 0)) acoes.alterarMoedas(id, null);
    else {
      caixa.checked = true;
      confirmacao?.abrir();
    }
  }

  function deixarDeControlar(): void {
    acoes.alterarMoedas(id, null);
    confirmacao?.fechar();
  }
</script>

{#snippet marca(rotulo: string, marcada: boolean, aoMudar: (marcada: boolean) => void)}
  <label class="opcao">
    <input
      type="checkbox"
      checked={marcada}
      onchange={({ currentTarget }) => aoMudar(currentTarget.checked)}
    />
    {rotulo}
  </label>
{/snippet}

{#snippet identificacao(linha: LinhaDescrita)}
  {const { item, nome } = $derived(linha)}
  {#if item === null}
    <div class="nome">
      <CampoDeNome rotulo="Nome" valor={nome} aoMudar={(nome) => mudar(linha, { nome })} />
    </div>
  {:else if ler((consultas) => consultas.item(item))}
    <button type="button" class="nome" onclick={() => barra.mostrar(ResumoDoItem, { id: item })}>
      {nome}
    </button>
  {:else}
    <span class="nome"><em>{nome}</em></span>
  {/if}
{/snippet}

<p class="discreto">
  {#if sintonizacao}
    Sintonização: <strong>{sintonizacao.usados} de {sintonizacao.limite}</strong> itens.
  {:else if ficha}
    Equipar um item não muda os números da Ficha simples.
  {/if}
  {#if inventario.peso}
    Peso total: <strong>{inventario.peso.total}</strong>, {inventario.controlaDinheiro
      ? "com as moedas"
      : "sem o dinheiro, que não é controlado"}.
  {/if}
</p>
{#if sintonizacao?.aviso}<p class="aviso">{sintonizacao.aviso}</p>{/if}
{#if inventario.peso && inventario.peso.semPeso.length > 0}
  <p class="discreto">Fora do total, sem peso conhecido: {inventario.peso.semPeso.join(", ")}.</p>
{/if}

{#if itensSemLimite.length > 0}
  <p class="discreto">
    Fora do total, sem limite de quantidade: {itensSemLimite.map(({ nome }) => nome).join(", ")}.
  </p>
{/if}

{#if !naCriacao}<TransferirDoInventario {id} {inventario} />{/if}

{#if personagem && Object.keys(precos).length > 0}
  <div class="ajuste">
    <CampoDeNumero
      rotulo="Ajuste geral de preços, em %"
      valor={personagem.ajusteDePrecos}
      minimo={null}
      aoMudar={(ajuste) => acoes.alterarPersonagem(id, { ajusteDePrecos: ajuste ?? NaN })}
    />
    <p class="discreto">
      Como 20 ou -10. Muda os preços da Biblioteca, e não os que você definir.
    </p>
  </div>
{/if}

{#if inventario.itens.length > 0}
  <ul>
    {#each inventario.itens as linha (linha.id)}
      {const daLinha = $derived(decisoes.filter(({ alvo }) => alvo.linha === linha.id))}
      {const basesDaLinha = $derived(bases[linha.id] ?? [])}
      {const preco = $derived(precos[linha.id])}
      <li aria-label={linha.nome}>
        {@render identificacao(linha)}
        <div class="numero quantidade">
          {#if linha.semLimite}
            Sem limite
          {:else}
            <CampoDeNumero
              rotulo="Quantidade"
              valor={linha.quantidade}
              minimo={1}
              aoMudar={(quantidade) => mudar(linha, { quantidade: quantidade ?? NaN })}
            />
          {/if}
        </div>
        {#if linha.podeAnotarPeso}
          <div class="numero">
            <CampoDeNumero
              rotulo="Peso de um, em kg"
              valor={linha.pesoAnotado}
              decimal
              aoMudar={(peso) => mudar(linha, { peso })}
            />
          </div>
        {/if}
        <span class="peso">{linha.peso ?? "—"}</span>
        {#if ficha}
          {@render marca("Equipado", linha.equipado, (equipado) => tentar(linha, { equipado }))}
          {#if linha.precisaDeSintonizacao || linha.sintonizado}
            {@render marca("Sintonizado", linha.sintonizado, (sintonizado) =>
              tentar(linha, { sintonizado }),
            )}
          {/if}
          {#if !naCriacao}
            {@render marca("À venda", linha.aVenda, (aVenda) => tentar(linha, { aVenda }))}
          {/if}
        {/if}
        <button
          type="button"
          class="icone"
          aria-label={`Retirar ${linha.nome} do inventário`}
          title="Retirar do inventário"
          onclick={() => retirar(linha)}
        >
          <Icone nome="fechar" />
        </button>
        {#if preco}
          <div class="inteira venda">
            <CampoDePreco
              nome={linha.nome}
              definido={preco.definido}
              aoMudar={(novo) => mudar(linha, { preco: novo })}
            />
            {@render marca("Sem limite", linha.semLimite, (semLimite) => tentar(linha, { semLimite }))}
            {#if preco.escrito === null}
              <p class="aviso">Falta o preço.</p>
            {:else}
              <p>{escreverPreco(preco)}</p>
            {/if}
          </div>
        {/if}
        {#if basesDaLinha.length > 0}
          <label class="inteira">
            Equipamento que ele é
            <select bind:value={() => linha.base, (base) => tentar(linha, { base })}>
              <option value={null}>Escolha</option>
              {#each basesDaLinha as { valor, rotulo } (valor)}<option value={valor}>{rotulo}</option>{/each}
            </select>
          </label>
        {/if}
        {#if opcoes && daLinha.length > 0}
          <div class="inteira">
            <DecisoesDaFicha
              decisoes={daLinha}
              opcoes={opcoes.decisoes}
              aoDecidir={(decisao) => acoes.alterarFichaCompleta(id, { decisoes: [decisao] })}
            />
          </div>
        {/if}
        {#each linha.avisos as aviso (aviso)}<p class="aviso inteira">{aviso}</p>{/each}
        {#if recusa?.linha === linha.id}
          <p class="aviso inteira" role="alert">{recusa.mensagem}</p>
        {/if}
      </li>
    {/each}
  </ul>
{/if}

<CampoDeItens
  bind:this={campo}
  rotulo="Acrescentar um equipamento ou item mágico"
  procurar={(busca) => ler((consultas) => consultas.sugestoesParaInventario(busca))}
  semNome="Nenhum equipamento ou item mágico com esse nome."
  semItens="Não há equipamentos nem itens mágicos na Biblioteca."
  aoEscolher={(item) => acoes.acrescentarAoInventario(id, { item })}
/>
<form onsubmit={acrescentar}>
  <input
    type="text"
    aria-label="Item fora da Biblioteca"
    placeholder="Item fora da Biblioteca…"
    bind:value={digitado.nome}
    oninput={() => (erro = "")}
  />
  <button type="submit">Acrescentar</button>
</form>
{#if erro}<p class="aviso" role="alert">{erro}</p>{/if}

<h4>Moedas</h4>
{#if personagem?.tipo === "npc"}
  <label class="opcao">
    <input
      type="checkbox"
      checked={inventario.controlaDinheiro}
      onchange={({ currentTarget }) => controlarDinheiro(currentTarget)}
    />
    Controlar o dinheiro
  </label>
  <Confirmacao
    bind:this={confirmacao}
    titulo="Deixar de controlar o dinheiro?"
    acao="Deixar de controlar"
    aoConfirmar={deixarDeControlar}
  >
    <p>As moedas registradas deste NPC serão apagadas.</p>
  </Confirmacao>
{/if}
{#if inventario.controlaDinheiro}
  <div class="moedas">
    {#each inventario.moedas as { moeda, nome, quantidade } (moeda)}
      <CampoDeNumero
        rotulo={nome}
        valor={quantidade}
        aoMudar={(nova) => acoes.alterarMoedas(id, { [moeda]: nova ?? NaN })}
      />
    {/each}
  </div>
{:else}
  <p class="discreto">
    Não controlado: ele sempre pode pagar, e o que recebe não é somado. É diferente de não ter nada.
  </p>
{/if}

<style>
  h4,
  p {
    margin: 0;
  }

  ul {
    display: grid;
    gap: 0.75rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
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

  .numero {
    width: 9rem;
  }

  .quantidade {
    width: 6rem;
  }

  .numero :global(input),
  .moedas :global(input) {
    width: 100%;
  }

  .peso {
    min-width: 4rem;
    text-align: right;
  }

  .opcao {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    white-space: nowrap;
  }

  .icone {
    padding: 0.375rem;
    border-color: transparent;
    background: none;
  }

  .inteira {
    flex-basis: 100%;
    min-width: 0;
  }

  .venda,
  .ajuste {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 0.5rem 1rem;
  }

  .venda > :global(*) {
    min-height: 2.25rem;
  }

  .venda > p {
    flex: 1 1 14rem;
    align-content: center;
  }

  .ajuste > p {
    flex: 1 1 14rem;
  }

  .moedas {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr));
    gap: 1rem;
  }

  form {
    display: flex;
    gap: 0.5rem;
  }

  form input {
    flex: 1;
    min-width: 0;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  .discreto strong {
    color: var(--texto);
  }
</style>
