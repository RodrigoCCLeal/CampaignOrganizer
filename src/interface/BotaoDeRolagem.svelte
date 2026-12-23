<script lang="ts">
  import type { Snippet } from "svelte";
  import type { AlvoDaRolagem, Rolagem } from "../regras";
  import Icone from "./Icone.svelte";
  import { obterRolador } from "./rolador.svelte";

  /** Um clique rola ou, se o Mestre usa dados físicos, pede o que eles deram. */
  interface Props {
    alvo: AlvoDaRolagem;
    /** Como "Rolar Furtividade". */
    rotulo: string;
    /** O que fazer com o resultado, também se a mesma for rolada de novo. */
    aoRolar?: (rolagem: Rolagem) => void;
    /** O que mostrar ao lado do dado. */
    children?: Snippet;
  }

  let { alvo, rotulo, aoRolar, children }: Props = $props();

  const rolador = obterRolador();
</script>

<button
  type="button"
  class={{ "so-icone": !children }}
  aria-label={rotulo}
  title={rotulo}
  onclick={(evento) => rolador.pedir(alvo, evento.currentTarget, aoRolar)}
>
  <Icone nome="dado" />
  {@render children?.()}
</button>

<style>
  button {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.25rem 0.5rem;
    text-align: left;
  }

  .so-icone {
    padding: 0.375rem;
    border-color: transparent;
    background: none;
    color: var(--texto-discreto);
  }

  .so-icone:hover {
    color: var(--destaque);
  }
</style>
