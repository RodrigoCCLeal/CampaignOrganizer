<script lang="ts">
  import type { Resultado } from "../regras";

  /** Salva a cada mudança que serve. Ao sair, um valor recusado volta ao que está salvo. */
  interface Props {
    rotulo: string;
    /** `null` se ainda não há nenhum. */
    valor: number | null;
    maximo?: number | undefined;
    /** Recebe `null` com o campo em branco, que não é zero. */
    aoMudar: (valor: number | null) => Resultado;
  }

  let { rotulo, valor, maximo, aoMudar }: Props = $props();

  /** `undefined` quando o Mestre não está no campo: vale então o que está salvo. */
  let digitado = $state<number | null>();
  let erro = $state("");

  function mudar(novo: number | null | undefined): void {
    digitado = novo ?? null;
    const resultado = aoMudar(digitado);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
  }

  function sair(): void {
    digitado = undefined;
    erro = "";
  }
</script>

<div>
  <label>
    {rotulo}
    <input type="number" min="0" max={maximo} bind:value={() => (digitado === undefined ? valor : digitado), mudar} onblur={sair} />
  </label>
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
</div>

<style>
  div {
    display: grid;
    gap: 0.375rem;
  }

  .aviso {
    margin: 0;
  }
</style>
