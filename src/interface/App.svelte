<script lang="ts">
  import type { ModuloDeRegras } from "../regras";
  import AvisoDaAbertura from "./AvisoDaAbertura.svelte";
  import AvisoDeGravacao from "./AvisoDeGravacao.svelte";
  import Estrutura from "./Estrutura.svelte";
  import FecharComPendencias from "./FecharComPendencias.svelte";
  import { fornecerRegras, ligarNaTela } from "./regras";

  interface Props {
    regras: ModuloDeRegras;
    /** O que o Mestre precisa saber sobre a abertura do app; vazio se correu tudo bem. */
    avisoInicial: string;
  }

  let { regras, avisoInicial }: Props = $props();

  // svelte-ignore state_referenced_locally (o módulo de regras é o mesmo enquanto o app estiver aberto)
  const { ler } = fornecerRegras(ligarNaTela(regras));
  const campanha = $derived(ler((consultas) => consultas.campanhaAberta()));
  const abertura = $derived(ler((consultas) => consultas.abertura()));
  const tema = $derived(ler((consultas) => consultas.tema()));

  let avisoLido = $state(false);

  $effect(() => {
    document.documentElement.dataset.tema = tema;
  });
</script>

<div class="app">
  <AvisoDeGravacao />
  <AvisoDaAbertura />
  {#if avisoInicial && !avisoLido}
    <p class="aviso" role="alert">
      {avisoInicial}
      <button type="button" onclick={() => (avisoLido = true)}>Entendi</button>
    </p>
  {/if}

  <!-- Ao restaurar uma cópia, a Campanha é a mesma, mas o que a tela lembrava pode não existir. -->
  {#key abertura}
    <Estrutura {campanha} />
  {/key}
</div>

<FecharComPendencias />

<style>
  .app {
    display: flex;
    flex-direction: column;
    height: 100vh;
  }

  /* No topo da janela, de ponta a ponta. */
  .app > :global(.aviso) {
    margin: 0;
    border-radius: 0;
  }
</style>
