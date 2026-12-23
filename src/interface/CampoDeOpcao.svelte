<script lang="ts" generics="T extends string | number">
  import type { Opcao } from "../regras";

  /** Uma escolha entre várias, que pode ficar por fazer. */
  interface Props {
    rotulo: string;
    opcoes: readonly Opcao<T>[];
    /** `null` se ainda falta escolher. */
    escolhida: T | null;
    aoMudar: (nova: T | null) => void;
  }

  let { rotulo, opcoes, escolhida, aoMudar }: Props = $props();
</script>

<label>
  {rotulo}
  <select bind:value={() => escolhida, aoMudar}>
    <option value={null}>Escolha</option>
    {#each opcoes as { valor, rotulo } (valor)}
      <option value={valor}>{rotulo}</option>
    {/each}
  </select>
</label>

<style>
  /* Uma opção de nome longo não pode alargar a tela. */
  label {
    grid-template-columns: minmax(0, 1fr);
    min-width: 0;
  }
</style>
