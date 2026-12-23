<script lang="ts">
  import type { RolagemDisponivel } from "../regras";
  import BotaoDeRolagem from "./BotaoDeRolagem.svelte";

  /** As de um grupo, como as perícias de um Inimigo ou o ataque e o dano de uma ação dele. */
  interface Props {
    /** O id do Personagem ou do Inimigo. */
    de: string;
    grupo: string;
    rolagens: readonly RolagemDisponivel[];
  }

  let { de, grupo, rolagens }: Props = $props();
</script>

<ul>
  {#each rolagens as { chave, nome, escrito } (chave)}
    <li>
      <BotaoDeRolagem alvo={{ de, chave }} rotulo={`Rolar ${nome} ${escrito} (${grupo})`}>
        <span>{nome} <strong>{escrito}</strong></span>
      </BotaoDeRolagem>
    </li>
  {/each}
</ul>

<style>
  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
    margin: 0.375rem 0 0;
    padding: 0;
    list-style: none;
  }
</style>
