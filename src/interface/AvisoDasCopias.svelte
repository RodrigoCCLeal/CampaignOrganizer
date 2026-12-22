<script lang="ts">
  import type { AvisoDasCopias } from "../regras";
  import { obterRegras } from "./regras";

  const { ler } = obterRegras();
  const aviso = $derived(ler((consultas) => consultas.avisoDasCopias()));

  let lido = $state.raw<AvisoDasCopias | null>(null);

  function dispensar(): void {
    lido = aviso;
    // O botão sai junto com o aviso: o teclado segue na tela.
    document.querySelector("main")?.focus();
  }
</script>

{#if aviso && aviso !== lido}
  <p
    class={{ aviso: true, informacao: aviso.tipo === "informacao" }}
    role={aviso.tipo === "problema" ? "alert" : "status"}
  >
    {aviso.mensagem}
    <button type="button" onclick={dispensar}>Entendi</button>
  </p>
{/if}
