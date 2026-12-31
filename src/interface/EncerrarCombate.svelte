<script lang="ts">
  import type { CombateDescrito } from "../regras";
  import Confirmacao from "./Confirmacao.svelte";
  import { obterRegras } from "./regras";
  import { obterTelas, type EncerramentoDoSistema } from "./telas-do-sistema";

  /** A confirmação para encerrar, com o que o Sistema tem a decidir. Nada muda antes. */
  interface Props {
    combate: CombateDescrito;
    /** Com sucesso, o Combate já não existe. */
    aoEncerrar: () => void;
  }

  let { combate, aoEncerrar }: Props = $props();

  const { acoes } = obterRegras();
  const { Encerramento } = obterTelas().combate;

  /** Fechado, nada se calcula: o Combate muda a toda hora, e a conta passa por todas as Fichas. */
  let aberto = $state(false);
  /** Quantas vezes já abriu: em cada uma, as decisões recomeçam, mesmo que a anterior ainda esteja fechando. */
  let vez = $state(0);
  let doSistema = $state<EncerramentoDoSistema>();
  let erro = $state("");
  let confirmacao: Confirmacao;

  export function abrir(): void {
    erro = "";
    aberto = true;
    vez += 1;
    confirmacao.abrir();
  }

  function encerrar(): void {
    const resultado = doSistema ? doSistema.encerrar() : acoes.encerrarCombate();
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    if (!resultado.ok) return;
    confirmacao.fechar();
    aoEncerrar();
  }
</script>

<Confirmacao
  bind:this={confirmacao}
  titulo="Encerrar o Combate?"
  acao={doSistema?.acao() ?? "Encerrar"}
  aoConfirmar={encerrar}
  aoFechar={() => (aberto = false)}
>
  <p>
    A ordem, a rodada e os exemplares de Inimigo são descartados. As Fichas dos PCs e NPCs ficam como estão.
    Não é possível desfazer.
  </p>
  {#if aberto && Encerramento}
    {#key vez}
      <Encerramento bind:this={doSistema} {combate} aoMudar={() => (erro = "")} />
    {/key}
  {/if}
  {#if erro}<p class="aviso erro" role="alert">{erro}</p>{/if}
</Confirmacao>

<style>
  p {
    margin: 0;
  }

  .erro {
    margin-top: 1rem;
  }
</style>
