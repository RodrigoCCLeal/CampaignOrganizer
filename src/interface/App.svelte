<script lang="ts">
  import { onMount } from "svelte";
  import type { ModuloDeRegras } from "../regras";
  import AvisoDeGravacao from "./AvisoDeGravacao.svelte";
  import FecharComPendencias from "./FecharComPendencias.svelte";
  import { fornecerRegras, ligarNaTela } from "./regras";
  import TelaDaCampanha from "./TelaDaCampanha.svelte";
  import TelaInicial from "./TelaInicial.svelte";

  let { regras }: { regras: ModuloDeRegras } = $props();

  // svelte-ignore state_referenced_locally (o módulo de regras é o mesmo enquanto o app estiver aberto)
  const { acoes, ler } = fornecerRegras(ligarNaTela(regras));
  const campanha = $derived(ler((consultas) => consultas.campanhaAberta()));

  let avisoInicial = $state("");

  onMount(async () => {
    const resultado = await acoes.iniciar();
    if (!resultado.ok) avisoInicial = resultado.erro.mensagem;
  });
</script>

<AvisoDeGravacao />
{#if avisoInicial}
  <p class="aviso" role="alert">
    {avisoInicial}
    <button type="button" onclick={() => (avisoInicial = "")}>Entendi</button>
  </p>
{/if}

{#if campanha}
  {#key campanha.id}
    <TelaDaCampanha {campanha} />
  {/key}
{:else}
  <TelaInicial />
{/if}

<FecharComPendencias />
