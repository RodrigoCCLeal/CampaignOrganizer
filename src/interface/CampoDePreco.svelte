<script lang="ts">
  import type { Quantia, Resultado } from "../regras";
  import CampoDeNumero from "./CampoDeNumero.svelte";
  import { obterRegras } from "./regras";

  /** O preço que o Mestre define para um item À venda: uma quantia em uma só moeda. */
  interface Props {
    /** O do item, para quem não vê a tela. */
    nome: string;
    /** O que está salvo, em cada moeda em que é inteiro; `null` se vale o da Biblioteca. */
    definido: readonly Quantia[] | null;
    /** Recebe `null` com o campo em branco. */
    aoMudar: (preco: Quantia | null) => Resultado;
  }

  let { nome, definido, aoMudar }: Props = $props();

  const { ler } = obterRegras();
  const opcoes = $derived(ler((consultas) => consultas.moedasDosPrecos()));
  /** A moeda em que o Mestre está digitando, para 100 pp não virar 10 po no meio da conta. */
  let escolhida = $state<Quantia["moeda"]>();
  const quantia = $derived(definido?.find(({ moeda }) => moeda === escolhida) ?? definido?.[0]);
  const moeda = $derived(escolhida ?? quantia?.moeda ?? opcoes[0]!.valor);
  let erro = $state("");

  function mudarQuantidade(quantidade: number | null): Resultado {
    escolhida = moeda;
    erro = "";
    return aoMudar(quantidade === null ? null : { quantidade, moeda });
  }

  /** 0,5 po se escreve 5 pp: ao sair, a moeda passa a ser uma em que o preço é inteiro. */
  function sair(): void {
    if (quantia && quantia.moeda !== escolhida) escolhida = undefined;
  }

  /** O número fica: 15 po passam a 15 pp. */
  function mudarMoeda(nova: Quantia["moeda"]): void {
    const resultado = quantia ? aoMudar({ quantidade: quantia.quantidade, moeda: nova }) : undefined;
    erro = resultado && !resultado.ok ? resultado.erro.mensagem : "";
    if (!erro) escolhida = nova;
  }
</script>

<div class="preco" onfocusout={sair}>
  <CampoDeNumero
    rotulo="Preço definido"
    valor={quantia?.quantidade ?? null}
    decimal
    aoMudar={mudarQuantidade}
  />
  <select aria-label={`Moeda do preço de ${nome}`} bind:value={() => moeda, mudarMoeda}>
    {#each opcoes as { valor, rotulo } (valor)}<option value={valor}>{rotulo}</option>{/each}
  </select>
</div>
{#if erro}<p class="aviso" role="alert">{erro}</p>{/if}

<style>
  .preco {
    display: grid;
    grid-template-columns: 8rem auto;
    align-items: end;
    gap: 0.5rem;
  }

  .preco :global(input) {
    width: 100%;
  }

  p {
    margin: 0;
  }
</style>
