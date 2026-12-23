<script lang="ts">
  import type { Resultado } from "../regras";
  import { foiParaUmDialogo } from "./foco";

  /** Salva a cada mudança que serve. Ao sair, um valor recusado volta ao que está salvo. */
  interface Props {
    rotulo: string;
    /** `null` se ainda não há nenhum. */
    valor: number | null;
    /** `null` se também pode ser negativo. */
    minimo?: number | null;
    maximo?: number | undefined;
    decimal?: boolean;
    /** Recebe `null` com o campo em branco, que não é zero. */
    aoMudar: (valor: number | null) => Resultado;
  }

  let { rotulo, valor, minimo = 0, maximo, decimal = false, aoMudar }: Props = $props();

  /** `undefined` quando o Mestre não está no campo: vale então o que está salvo. */
  let digitado = $state<number | null>();
  let erro = $state("");

  function mudar(novo: number | null | undefined): void {
    digitado = novo ?? null;
    const resultado = aoMudar(digitado);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
  }

  function sair(evento: FocusEvent): void {
    if (foiParaUmDialogo(evento)) return;
    digitado = undefined;
    erro = "";
  }
</script>

<div>
  <label>
    {rotulo}
    <input
      type="number"
      min={minimo}
      max={maximo}
      step={decimal ? "any" : undefined}
      bind:value={() => (digitado === undefined ? valor : digitado), mudar}
      onblur={sair}
    />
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
