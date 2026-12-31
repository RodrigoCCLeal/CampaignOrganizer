<script lang="ts">
  import type { MudancaDasOpcionais, OpcionalDaFicha } from "../../../regras";
  import CaracteristicaDaFicha from "../../CaracteristicaDaFicha.svelte";

  /** As que o Mestre pode ligar em um Personagem, com o que cada uma faz. */
  interface Props {
    opcionais: readonly OpcionalDaFicha[];
    aoLigar: (mudanca: MudancaDasOpcionais) => void;
  }

  let { opcionais, aoLigar }: Props = $props();

  function detalhar({ nivel, substitui }: OpcionalDaFicha): string {
    const partes = [
      nivel !== null && `${nivel}º nível`,
      substitui.length > 0 && `no lugar de ${substitui.join(", ")}`,
    ];
    return partes.filter(Boolean).join(", ");
  }
</script>

<p class="discreto">Regras que você decide se este Personagem usa. Desligadas, não são pendências.</p>
<ul>
  {#each opcionais as opcional (opcional.id)}
    {const { id, nome, ligada, texto } = $derived(opcional)}
    <li aria-label={nome}>
      <label>
        <input type="checkbox" bind:checked={() => ligada, (nova) => aoLigar({ [id]: nova })} />
        {nome}
      </label>
      <span class="discreto">{detalhar(opcional)}</span>
      {#if texto.length > 0}<CaracteristicaDaFicha nome="O que ela faz" {texto} />{/if}
    </li>
  {/each}
</ul>

<style>
  p {
    margin: 0;
  }

  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr));
    align-items: start;
    gap: 0.75rem 1.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.25rem;
    overflow-wrap: anywhere;
  }

  label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
