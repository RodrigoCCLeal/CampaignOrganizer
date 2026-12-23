<script lang="ts">
  import { onMount } from "svelte";
  import type { Campo, Rascunho, Resultado } from "../regras";
  import CamposDoFormulario from "./CamposDoFormulario.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { RascunhoNaTela } from "./rascunho.svelte";
  import RodapeDoFormulario from "./RodapeDoFormulario.svelte";

  /**
   * Altera Conteúdo próprio ou uma Ficha simples. Cada mudança que serve é salva na hora, como
   * no resto do aplicativo.
   */
  interface Props {
    /** Alguns oferecem o que já está no formulário, por isso dependem do que há nele. */
    campos: (rascunho: Rascunho) => readonly Campo[];
    /** Os valores de agora. Só contam ao abrir o formulário. */
    salvo: Rascunho | null;
    /** O que o aplicativo acrescenta ao que o Mestre preencheu. */
    completar?: (rascunho: Rascunho) => Rascunho;
    aoSalvar: (rascunho: Rascunho) => Resultado;
    aoConcluir: () => void;
  }

  let { campos, salvo, completar = (novos) => novos, aoSalvar, aoConcluir }: Props = $props();

  /** Só tem valor enquanto o formulário está aberto ou o que está nele não serve. */
  const rascunho = obterNavegacao().lembrar("rascunho", new RascunhoNaTela());

  // Depois de aberto, quem manda é o formulário: o que foi salvo volta sem espaços sobrando.
  const retomado = rascunho.valor !== null;
  // svelte-ignore state_referenced_locally
  rascunho.valor ??= salvo;
  let erro = $state("");

  // O Mestre saiu com algo que não servia: ele precisa ver de novo o que falta.
  onMount(() => {
    if (retomado) salvar();
  });

  function mudar(novos: Rascunho): void {
    rascunho.valor = completar(novos);
    salvar();
  }

  function salvar(): boolean {
    if (!rascunho.valor) return true;
    const resultado = aoSalvar(rascunho.valor);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    return resultado.ok;
  }

  function concluir(): void {
    if (!salvar()) return;
    rascunho.valor = null;
    aoConcluir();
  }

  function descartar(): void {
    rascunho.valor = null;
    aoConcluir();
  }
</script>

<div class="edicao">
  {#if rascunho.valor}
    <CamposDoFormulario campos={campos(rascunho.valor)} valores={rascunho.valor} aoMudar={mudar} />
  {/if}
  <RodapeDoFormulario erro={erro && `A última mudança ainda não foi salva. ${erro}`}>
    {#if erro}
      <button type="button" onclick={descartar}>Descartar o que não foi salvo</button>
    {/if}
    <button type="button" class="principal" onclick={concluir}>Concluir</button>
  </RodapeDoFormulario>
</div>

<style>
  .edicao {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
    /* O rodapé avança sobre o que vem depois, pensado para o fim da tela. Aqui há mais. */
    padding-bottom: 2rem;
  }
</style>
