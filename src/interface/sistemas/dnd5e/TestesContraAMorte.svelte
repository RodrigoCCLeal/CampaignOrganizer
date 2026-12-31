<script lang="ts">
  import type { AlvoDaRolagem, ResultadoDoTeste, Rolagem } from "../../../regras";
  import BotaoDeRolagem from "../../BotaoDeRolagem.svelte";
  import { obterRegras } from "../../regras";
  import type { Fazer } from "../../telas-do-sistema";

  /** O teste de quem está caído. Rolar não registra: o Mestre pode rolar de novo antes de confirmar. */
  interface Props {
    participante: string;
    nome: string;
    rolagem: AlvoDaRolagem;
    fazer: Fazer;
  }

  let { participante, nome, rolagem, fazer }: Props = $props();

  const { acoes, ler } = obterRegras();
  const nomes: Record<ResultadoDoTeste, string> = {
    sucesso: "sucesso",
    falha: "falha",
    "falha-dupla": "2 falhas",
    volta: "volta com 1 PV",
  };
  /** "Deu" é o dado, sem nada somado. */
  const botoes: { resultado: ResultadoDoTeste; rotulo: string }[] = [
    { resultado: "sucesso", rotulo: "Sucesso" },
    { resultado: "falha", rotulo: "Falha" },
    { resultado: "falha-dupla", rotulo: "Deu 1" },
    { resultado: "volta", rotulo: "Deu 20" },
  ];

  let rolada = $state.raw<Rolagem | null>(null);
  const daRolada = $derived(rolada && ler((consultas) => consultas.testeContraAMorte(rolada!)));

  function registrar(resultado: ResultadoDoTeste): void {
    rolada = null;
    fazer(() => acoes.registrarTesteContraAMorte(participante, resultado));
  }
</script>

<BotaoDeRolagem
  alvo={rolagem}
  rotulo={`Rolar o teste contra a morte de ${nome}`}
  aoRolar={(rolagem) => (rolada = rolagem)}
>
  Rolar
</BotaoDeRolagem>
{#if rolada && daRolada}
  <button type="button" class="principal" onclick={() => registrar(daRolada)}>
    Registrar {rolada.total}: {nomes[daRolada]}
  </button>
{:else}
  {#each botoes as { resultado, rotulo } (resultado)}
    <button
      type="button"
      title={`Registrar: ${nomes[resultado]}`}
      aria-label={`${rotulo}, ${nomes[resultado]} no teste contra a morte de ${nome}`}
      onclick={() => registrar(resultado)}
    >
      {rotulo}
    </button>
  {/each}
{/if}
