<script lang="ts">
  import { tick } from "svelte";
  import ComprarDoInventario from "./ComprarDoInventario.svelte";
  import DesfazerTransferencia, { type Desfeita } from "./DesfazerTransferencia.svelte";
  import Icone from "./Icone.svelte";
  import { obterRegras } from "./regras";

  /**
   * Para comprar de um Lojista sem sair da tela: o botão, a compra, o que aconteceu e, enquanto der, o que
   * a desfaz. Monte para qualquer item, e não só para um Lojista: ele deixa de ser ao vender o último item,
   * e a compra ainda pode ser desfeita. O que não for um NPC não mostra nada.
   */
  let { id }: { id: string } = $props();

  const { ler } = obterRegras();

  const personagem = $derived(ler((consultas) => consultas.personagem(id)));
  const ehLojista = $derived(ler((consultas) => consultas.ehLojista(id)));
  /** Uma lista pode ter dezenas de Lojistas: o diálogo só existe depois de aberto. */
  let montado = $state(false);
  const inventario = $derived(montado ? ler((consultas) => consultas.ficha(id))?.inventario : null);
  /** Se a última Transferência saiu daqui e ainda pode ser desfeita. */
  const aDesfazer = $derived(ler((consultas) => consultas.transferenciaADesfazer())?.de === id);
  /** O que aconteceu, para o Mestre que já não vê o diálogo. */
  let comprado = $state("");
  let desfeito = $state("");
  /** A compra pode ser desfeita em outro lugar, como na lista com este resumo aberto. */
  const feito = $derived(aDesfazer ? comprado : desfeito);
  let recusa = $state("");
  let compra = $state<ComprarDoInventario>();
  let botao = $state<HTMLButtonElement | null>(null);
  let mensagem = $state<HTMLElement>();

  async function abrir(): Promise<void> {
    comprado = desfeito = recusa = "";
    montado = true;
    await tick();
    compra?.abrir();
  }

  async function aoComprar(texto: string): Promise<void> {
    comprado = texto;
    await tick();
    // Vendido o último item, o botão que abriu o diálogo some.
    if (!botao) mensagem?.focus();
  }

  async function aoDesfazer(resultado: Desfeita): Promise<void> {
    ({ feito: desfeito, recusa } = resultado);
    await tick();
    (botao ?? mensagem)?.focus();
  }
</script>

{#if ehLojista}
  <button type="button" bind:this={botao} aria-label={`Comprar… de ${personagem?.nome}`} onclick={abrir}>
    <Icone nome="bau" />
    <span>Comprar…</span>
  </button>
{/if}
{#if personagem?.tipo === "npc"}
  <p role="status" tabindex="-1" bind:this={mensagem}>{feito}</p>
{/if}
{#if recusa}<p class="aviso" role="alert">{recusa}</p>{/if}
{#if personagem?.tipo === "npc" && aDesfazer}<DesfazerTransferencia {id} {aoDesfazer} />{/if}

{#if inventario}
  <ComprarDoInventario bind:this={compra} {id} {inventario} {aoComprar} />
{/if}

<style>
  button {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  p {
    margin: 0;
  }

  [role="status"] {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  /* Sem ocupar um lugar entre os botões, mas já ali para o leitor de tela ouvir o que chegar. */
  [role="status"]:empty {
    position: absolute;
  }
</style>
