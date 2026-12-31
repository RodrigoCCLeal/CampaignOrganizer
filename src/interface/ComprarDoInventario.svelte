<script lang="ts">
  import type { InventarioDescrito } from "../regras";
  import PagamentoPorItens from "./PagamentoPorItens.svelte";
  import { obterRegras } from "./regras";

  /** O botão que abre a compra do que este Personagem tem À venda, e a compra. */
  interface Props {
    /** De quem vende. */
    id: string;
    inventario: InventarioDescrito;
    /** Recebe o que dizer ao Mestre, que já não vê o diálogo. */
    aoComprar: (mensagem: string) => void;
  }

  let { id, inventario, aoComprar }: Props = $props();

  const { acoes, ler } = obterRegras();
  let pagamento: PagamentoPorItens;

  const nome = $derived(ler((consultas) => consultas.personagem(id))?.nome ?? "");
  const itens = $derived(inventario.itens.filter(({ aVenda }) => aVenda));
  const precos = $derived(
    Object.fromEntries(
      Object.entries(ler((consultas) => consultas.precosDeVenda(id))).map(([linha, preco]) => [
        linha,
        preco.escrito,
      ]),
    ),
  );
</script>

{#if itens.length > 0}
  <button type="button" onclick={() => pagamento.abrir()}>Comprar… <small>de {nome}</small></button>
{/if}

<PagamentoPorItens
  bind:this={pagamento}
  {id}
  {inventario}
  {itens}
  {precos}
  titulo={`Comprar de ${nome}`}
  acao="Comprar"
  rotuloDosItens="Itens À venda"
  base="total"
  prever={(compra) => ler((consultas) => consultas.previaDaCompra(compra))}
  fazer={(compra) => acoes.comprar(compra)}
  aoFazer={(quem, valor) => aoComprar(`${quem} comprou por ${valor}.`)}
/>
