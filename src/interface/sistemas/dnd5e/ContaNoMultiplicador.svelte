<script lang="ts">
  import type { AdversarioDescrito } from "../../../regras";
  import { obterRegras } from "../../regras";

  /** Só de quem entra na conta da dificuldade. */
  interface Props {
    encontro: string;
    adversario: AdversarioDescrito;
  }

  let { encontro, adversario }: Props = $props();

  const { acoes } = obterRegras();
</script>

{#if adversario.xp !== null}
  <label>
    <input
      type="checkbox"
      checked={adversario.contaNoMultiplicador}
      onchange={({ currentTarget }) =>
        acoes.alterarNoEncontro(encontro, adversario.id, { contaNoMultiplicador: currentTarget.checked })}
    />
    Conta no multiplicador
  </label>
{/if}

<style>
  label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    white-space: nowrap;
  }
</style>
