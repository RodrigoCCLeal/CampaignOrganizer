<script lang="ts">
  import { onMount } from "svelte";
  import type { Rascunho, TipoDaBiblioteca } from "../regras";
  import CamposDoFormulario from "./CamposDoFormulario.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { RascunhoNaTela } from "./rascunho.svelte";
  import { obterRegras } from "./regras";
  import RodapeDoFormulario from "./RodapeDoFormulario.svelte";

  /** Altera Conteúdo próprio. Cada mudança que serve é salva na hora, como no resto do aplicativo. */
  interface Props {
    id: string;
    tipo: TipoDaBiblioteca;
    aoConcluir: () => void;
  }

  let { id, tipo, aoConcluir }: Props = $props();

  const { acoes, ler } = obterRegras();
  /** Só tem valor enquanto o formulário está aberto ou o que está nele não serve. */
  const rascunho = obterNavegacao().lembrar("rascunho", new RascunhoNaTela());

  const campos = $derived(ler((consultas) => consultas.formularioDaBiblioteca(tipo)));
  // Depois de aberto, quem manda é o formulário: o que foi salvo volta sem espaços sobrando.
  const retomado = rascunho.valor !== null;
  rascunho.valor ??= ler((consultas) => consultas.rascunhoDoItem(id));
  let erro = $state("");

  // O Mestre saiu com algo que não servia: ele precisa ver de novo o que falta.
  onMount(() => {
    if (retomado) salvar();
  });

  function mudar(novos: Rascunho): void {
    rascunho.valor = novos;
    salvar();
  }

  function salvar(): boolean {
    if (!rascunho.valor) return true;
    const resultado = acoes.alterarNaBiblioteca(id, rascunho.valor);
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
    <CamposDoFormulario {campos} valores={rascunho.valor} aoMudar={mudar} />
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
  }
</style>
