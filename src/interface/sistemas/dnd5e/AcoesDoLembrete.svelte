<script lang="ts">
  import type { LembreteDoCombate } from "../../../regras";
  import BotaoDeRolagem from "../../BotaoDeRolagem.svelte";
  import { obterRegras } from "../../regras";
  import type { Fazer } from "../../telas-do-sistema";
  import TestesContraAMorte from "./TestesContraAMorte.svelte";

  let { lembrete, fazer }: { lembrete: LembreteDoCombate; fazer: Fazer } = $props();

  const { acoes } = obterRegras();
  const { participante, nome } = $derived(lembrete);
</script>

{#if lembrete.tipo === "condicao"}
  {const { condicao } = $derived(lembrete)}
  <button
    type="button"
    aria-label={`Tirar de ${nome}. ${lembrete.texto}`}
    onclick={() => fazer(() => acoes.tirarCondicaoNoCombate(participante, condicao))}
  >
    Tirar
  </button>
  <button
    type="button"
    aria-label={`Manter sem prazo em ${nome}. ${lembrete.texto}`}
    onclick={() =>
      fazer(() =>
        acoes.marcarCondicaoNoCombate({ participantes: [participante], condicao, rodadas: null }),
      )}
  >
    Manter sem prazo
  </button>
{:else if lembrete.tipo === "teste-contra-a-morte"}
  <TestesContraAMorte {participante} {nome} rolagem={lembrete.rolagem} {fazer} />
{:else if lembrete.tipo === "teste-de-concentracao"}
  {const { teste, rolagem } = $derived(lembrete)}
  <BotaoDeRolagem alvo={rolagem} rotulo={`Rolar a salvaguarda de Constituição de ${nome}`}>
    Rolar
  </BotaoDeRolagem>
  <button
    type="button"
    aria-label={`${nome} manteve a concentração`}
    onclick={() => fazer(() => acoes.manterConcentracao(participante, teste))}
  >
    Manteve
  </button>
  <button
    type="button"
    aria-label={`${nome} perdeu a concentração`}
    onclick={() => fazer(() => acoes.encerrarConcentracao(participante))}
  >
    Perdeu
  </button>
{:else}
  <button
    type="button"
    aria-label={`Encerrar a concentração de ${nome}`}
    onclick={() => fazer(() => acoes.encerrarConcentracao(participante))}
  >
    Encerrar
  </button>
{/if}
