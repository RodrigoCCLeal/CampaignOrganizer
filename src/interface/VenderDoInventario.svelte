<script lang="ts">
  import { INVENTARIO_DO_GRUPO, type InventarioDescrito } from "../regras";
  import PagamentoPorItens from "./PagamentoPorItens.svelte";
  import { obterRegras } from "./regras";

  /** O botão que abre a venda do que este PC, ou o grupo, tem a um Lojista, e a venda. */
  interface Props {
    /** De quem vende: um PC ou `INVENTARIO_DO_GRUPO`. */
    id: string;
    inventario: InventarioDescrito;
    /** Recebe o que dizer ao Mestre, que já não vê o diálogo. */
    aoVender: (mensagem: string) => void;
  }

  let { id, inventario, aoVender }: Props = $props();

  const { acoes, ler } = obterRegras();
  let pagamento: PagamentoPorItens;

  const deQuem = $derived(
    id === INVENTARIO_DO_GRUPO ? "do grupo" : `de ${ler((consultas) => consultas.personagem(id))?.nome}`,
  );
  const compradores = $derived(ler((consultas) => consultas.compradoresDaVenda()));
  const grupos = $derived([
    { rotulo: "Lojistas", personagens: compradores.filter(({ lojista }) => lojista) },
    { rotulo: "Outros NPCs", personagens: compradores.filter(({ lojista }) => !lojista) },
  ]);
  const precos = $derived(
    Object.fromEntries(
      Object.entries(ler((consultas) => consultas.precosNaBiblioteca(id))).map(([linha, preco]) => [
        linha,
        preco && `preço ${preco}`,
      ]),
    ),
  );
</script>

{#if inventario.itens.length > 0 && compradores.length > 0}
  <button type="button" onclick={() => pagamento.abrir()}>Vender… <small>a um Lojista</small></button>
{/if}

<PagamentoPorItens
  bind:this={pagamento}
  {id}
  {inventario}
  itens={inventario.itens}
  {precos}
  titulo={`Vender itens ${deQuem} a um Lojista`}
  acao="Vender"
  rotuloDosItens={`Itens ${deQuem}`}
  compradores={grupos}
  base="valor sugerido"
  prever={(venda) => ler((consultas) => consultas.previaDaVenda(venda))}
  fazer={(venda) => acoes.vender(venda)}
  aoFazer={(quem, valor) => aoVender(`Vendido a ${quem} por ${valor}.`)}
>
  {ler((consultas) => consultas.regraDaVenda())}
</PagamentoPorItens>
