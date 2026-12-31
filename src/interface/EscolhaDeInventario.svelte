<script lang="ts">
  import { INVENTARIO_DO_GRUPO } from "../regras";
  import { obterRegras } from "./regras";

  /** Quem recebe em uma Transferência: o grupo ou um Personagem. */
  interface Props {
    rotulo: string;
    /** O outro lado da Transferência, que não aparece. */
    exceto: string;
    /** Vazio se ainda não foi escolhido. */
    valor: string;
    aoMudar: () => void;
  }

  let { rotulo, exceto, valor = $bindable(), aoMudar }: Props = $props();

  const { ler } = obterRegras();
  const grupos = $derived([
    { rotulo: "PCs", personagens: ler((consultas) => consultas.personagens({ tipo: "pc" })) },
    { rotulo: "NPCs", personagens: ler((consultas) => consultas.personagens({ tipo: "npc" })) },
  ]);
</script>

<label>
  {rotulo}
  <select bind:value={valor} onchange={aoMudar}>
    <option value="">Escolha</option>
    {#if exceto !== INVENTARIO_DO_GRUPO}
      <option value={INVENTARIO_DO_GRUPO}>Inventário do grupo</option>
    {/if}
    {#each grupos as { rotulo, personagens } (rotulo)}
      {const outros = $derived(personagens.filter(({ id }) => id !== exceto))}
      {#if outros.length > 0}
        <optgroup label={rotulo}>
          {#each outros as { id, nome } (id)}<option value={id}>{nome}</option>{/each}
        </optgroup>
      {/if}
    {/each}
  </select>
</label>

<style>
  select {
    width: 100%;
  }
</style>
