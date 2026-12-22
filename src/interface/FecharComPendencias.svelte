<script lang="ts">
  import { getCurrentWindow } from "@tauri-apps/api/window";
  import { onMount } from "svelte";
  import { obterRegras } from "./regras";

  const { acoes } = obterRegras();
  const janela = getCurrentWindow();

  let dialogo: HTMLDialogElement;
  let mensagem = $state("");

  onMount(() => {
    // A janela só fecha depois que tudo estiver salvo ou se o Mestre desistir de salvar.
    const parar = janela.onCloseRequested(async (evento) => {
      const resultado = await acoes.salvarPendencias();
      if (resultado.ok) return;
      evento.preventDefault();
      mensagem = resultado.erro.mensagem;
      if (!dialogo.open) dialogo.showModal();
    });
    return () => void parar.then((cancelar) => cancelar());
  });
</script>

<dialog bind:this={dialogo} aria-labelledby="titulo-pendencias">
  <h2 id="titulo-pendencias">Há mudanças não salvas</h2>
  <p>{mensagem}</p>
  <div class="botoes">
    <button type="button" onclick={() => janela.destroy()}>Fechar sem salvar</button>
    <!-- svelte-ignore a11y_autofocus (em um diálogo, o foco começa na opção que não perde nada) -->
    <button type="button" class="principal" autofocus onclick={() => dialogo.close()}>
      Continuar no aplicativo
    </button>
  </div>
</dialog>
