<script lang="ts">
  import { tick } from "svelte";
  import type { ItemNaLixeira } from "../regras";
  import Confirmacao from "./Confirmacao.svelte";
  import QuemCita from "./QuemCita.svelte";
  import { obterRegras } from "./regras";
  import { tiposDeItem } from "./tipos-de-item";

  const { acoes, ler } = obterRegras();
  const itens = $derived(ler((consultas) => consultas.lixeira()));
  const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

  let lista = $state<HTMLUListElement>();
  let confirmacao: Confirmacao;
  let escolhido = $state.raw<ItemNaLixeira | null>(null);
  let apagando = $state(false);
  let feito = $state("");
  let aviso = $state("");

  async function restaurar({ id, nome }: ItemNaLixeira): Promise<void> {
    const posicao = posicaoDe(id);
    const resultado = acoes.restaurar(id);
    feito = resultado.ok ? `“${nome}” foi restaurado.` : "";
    aviso = resultado.ok ? "" : resultado.erro.mensagem;
    if (resultado.ok) await focarPerto(posicao, "restaurar");
  }

  function confirmar(item: ItemNaLixeira): void {
    escolhido = item;
    confirmacao.abrir();
  }

  async function apagar(): Promise<void> {
    if (!escolhido) return;
    const { id, nome } = escolhido;
    const posicao = posicaoDe(id);
    apagando = true;
    feito = "";
    aviso = "";
    try {
      const resultado = await acoes.apagarDeVez(id);
      if (resultado.ok) feito = `“${nome}” foi apagado de vez.`;
      aviso = (resultado.ok ? resultado.aviso : resultado.erro.mensagem) ?? "";
    } catch (motivo) {
      aviso = `Houve um erro inesperado: ${motivo instanceof Error ? motivo.message : String(motivo)}`;
    } finally {
      apagando = false;
      confirmacao.fechar();
    }
    if (posicaoDe(id) < 0) await focarPerto(posicao, "apagar");
  }

  function posicaoDe(id: string): number {
    return itens.findIndex((item) => item.id === id);
  }

  /** A linha some com o botão usado: o teclado segue na que ficou no lugar dela. */
  async function focarPerto(posicao: number, botao: "restaurar" | "apagar"): Promise<void> {
    await tick();
    const botoes = lista?.querySelectorAll<HTMLElement>(`.${botao}`) ?? [];
    const proximo = botoes[Math.min(posicao, botoes.length - 1)];
    (proximo ?? document.querySelector("main"))?.focus();
  }
</script>

<div class="tela">
  <h1>Lixeira</h1>
  <p class="discreto">
    O que está aqui não aparece no resto da Campanha. Ao restaurar um item, os links para ele voltam a
    funcionar.
  </p>
  {#if aviso}<p class="aviso" role="alert">{aviso}</p>{/if}
  <p class="feito" role="status">{feito}</p>

  {#if itens.length > 0}
    <ul bind:this={lista}>
      {#each itens as item (item.id)}
        <li>
          <div>
            <strong>{item.nome}</strong>
            <span class="discreto">
              {tiposDeItem[item.tipo].rotulo} · Exclusão: {data.format(new Date(item.excluidoEm))}
            </span>
          </div>
          <button
            type="button"
            class="restaurar"
            aria-label={`Restaurar ${item.nome}`}
            onclick={() => restaurar(item)}
          >
            Restaurar
          </button>
          <button
            type="button"
            class="apagar"
            aria-label={`Apagar ${item.nome} de vez`}
            onclick={() => confirmar(item)}
          >
            Apagar de vez…
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="discreto">A Lixeira está vazia.</p>
  {/if}
</div>

<Confirmacao
  bind:this={confirmacao}
  titulo={`Apagar “${escolhido?.nome ?? ""}” de vez?`}
  acao={apagando ? "Apagando…" : "Apagar de vez"}
  ocupado={apagando}
  aoConfirmar={apagar}
>
  {#if escolhido}<QuemCita id={escolhido.id} excluido />{/if}
  <p>
    O item será apagado do disco, com a imagem dele, se nenhum outro item a usar. Não é possível
    desfazer.
  </p>
</Confirmacao>

<style>
  .tela {
    display: grid;
    gap: 1rem;
    max-width: 60rem;
  }

  .tela :is(h1, p) {
    margin: 0;
  }

  ul {
    display: grid;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.625rem 0.75rem;
    border: 1px solid var(--divisoria);
    border-radius: 4px;
    background: var(--superficie);
  }

  li div {
    display: grid;
    flex: 1;
    gap: 0.25rem;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
