<script lang="ts">
  import type { Resultado } from "../regras";
  import { foiParaUmDialogo } from "./foco";

  interface Props {
    rotulo: string;
    valor: string;
    aoMudar: (valor: string) => Resultado;
  }

  let { rotulo, valor, aoMudar }: Props = $props();

  // O texto digitado pode estar vazio ou com espaços nas pontas antes de valer como nome.
  // svelte-ignore state_referenced_locally (Estrutura recria a tela a cada item)
  let digitado = $state(valor);
  let erro = $state("");

  function mudar(): void {
    const resultado = aoMudar(digitado);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
  }

  function sair(evento: FocusEvent): void {
    if (foiParaUmDialogo(evento)) return;
    digitado = valor;
    erro = "";
  }
</script>

<label>
  {rotulo}
  <input type="text" bind:value={digitado} oninput={mudar} onblur={sair} />
</label>
{#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
