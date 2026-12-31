<script lang="ts">
  import type { FichaDescrita, OpcoesDaFicha } from "../../../regras";
  import Inventario from "../../Inventario.svelte";
  import { obterRegras } from "../../regras";
  import DecisoesDaFicha from "./DecisoesDaFicha.svelte";

  /** O do Personagem, com a sintonização e as escolhas que um item pede, que são da Ficha completa. */
  interface Props {
    id: string;
    ficha: FichaDescrita;
    /** Só com a Ficha completa. */
    opcoes?: OpcoesDaFicha;
    naCriacao?: boolean;
  }

  let { id, ficha, opcoes, naCriacao = false }: Props = $props();

  const { acoes } = obterRegras();
  const decisoes = $derived(ficha.tipo === "completa" ? ficha.decisoes : []);
  const sintonizacao = $derived(ficha.tipo === "completa" ? ficha.inventario.sintonizacao : null);
</script>

<Inventario {id} inventario={ficha.inventario} avisoDoUso={sintonizacao?.aviso ?? null} {naCriacao}>
  {#snippet uso()}
    {#if sintonizacao}
      Sintonização: <strong>{sintonizacao.usados} de {sintonizacao.limite}</strong> itens.
    {:else}
      Equipar um item não muda os números da Ficha simples.
    {/if}
  {/snippet}
  {#snippet daLinha(linha)}
    {const daLinha = $derived(decisoes.filter(({ alvo }) => alvo.linha === linha))}
    {#if opcoes && daLinha.length > 0}
      <div>
        <DecisoesDaFicha
          decisoes={daLinha}
          opcoes={opcoes.decisoes}
          aoDecidir={(decisao) => acoes.alterarFichaCompleta(id, { decisoes: [decisao] })}
        />
      </div>
    {/if}
  {/snippet}
</Inventario>

<style>
  div {
    flex-basis: 100%;
    min-width: 0;
  }
</style>
