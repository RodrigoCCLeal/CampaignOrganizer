<script lang="ts">
  import type { TipoDePersonagem } from "../regras";
  import { tiposDePersonagem } from "./tipos-de-personagem";

  interface Props {
    tipo: TipoDePersonagem;
    aoMudar: (tipo: TipoDePersonagem) => void;
  }

  let { tipo, aoMudar }: Props = $props();

  const grupo = $props.id();
</script>

<fieldset>
  <legend>Tipo</legend>
  {#each tiposDePersonagem as { valor, rotulo } (valor)}
    <label>
      <input type="radio" name={grupo} checked={tipo === valor} onchange={() => aoMudar(valor)} />
      {rotulo}
    </label>
  {/each}
</fieldset>

<style>
  label {
    white-space: nowrap;
  }
</style>
