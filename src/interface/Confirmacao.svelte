<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    titulo: string;
    /** O nome do botão que confirma, como "Excluir". */
    acao: string;
    ocupado?: boolean;
    aoConfirmar: () => void;
    /** Também quando o Mestre cancela. */
    aoFechar?: () => void;
    children: Snippet;
  }

  let { titulo, acao, ocupado = false, aoConfirmar, aoFechar, children }: Props = $props();

  const id = $props.id();
  let dialogo: HTMLDialogElement;

  export function abrir(): void {
    dialogo.showModal();
  }

  /** O foco volta para o que abriu o diálogo, se ainda existir. */
  export function fechar(): void {
    dialogo.close();
  }

  /** O navegador avisa depois: o Mestre já pode tê-lo aberto de novo, ou a tela dele ter saído. */
  function aoFecharDialogo(): void {
    if (dialogo && !dialogo.open) aoFechar?.();
  }

  /** Esc fecha só o diálogo, não a barra lateral em que ele pode estar. */
  function aoTeclar(evento: KeyboardEvent): void {
    if (evento.key === "Escape") evento.stopPropagation();
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (Esc no diálogo) -->
<dialog
  bind:this={dialogo}
  aria-labelledby={`${id}-titulo`}
  aria-describedby={`${id}-texto`}
  onkeydown={aoTeclar}
  onclose={aoFecharDialogo}
  oncancel={(evento) => ocupado && evento.preventDefault()}
>
  <h2 id={`${id}-titulo`}>{titulo}</h2>
  <div class="texto" id={`${id}-texto`}>{@render children()}</div>
  <div class="botoes">
    <button type="button" aria-disabled={ocupado} onclick={() => !ocupado && aoConfirmar()}>
      {acao}
    </button>
    <!-- svelte-ignore a11y_autofocus (em um diálogo, o foco começa na opção que não perde nada) -->
    <button
      type="button"
      class="principal"
      autofocus
      aria-disabled={ocupado}
      onclick={() => !ocupado && fechar()}
    >
      Cancelar
    </button>
  </div>
</dialog>

<style>
  h2 {
    margin-top: 0;
  }

  .texto {
    margin-bottom: 1.25rem;
  }
</style>
