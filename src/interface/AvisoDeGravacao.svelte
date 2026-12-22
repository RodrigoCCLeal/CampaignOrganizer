<script lang="ts">
  import { obterRegras } from "./regras";

  const { acoes, ler } = obterRegras();
  const gravacao = $derived(ler((consultas) => consultas.gravacao()));
</script>

{#if gravacao.situacao === "falhou"}
  <p class="aviso" role="alert">
    {gravacao.erro.mensagem}
    <button type="button" onclick={() => acoes.salvarPendencias()}>Tentar de novo</button>
  </p>
{/if}
