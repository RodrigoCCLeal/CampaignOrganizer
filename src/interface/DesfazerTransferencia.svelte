<script lang="ts" module>
  /** O que dizer ao Mestre depois; um dos dois fica vazio. */
  export interface Desfeita {
    readonly feito: string;
    /** Por que não deu para desfazer. */
    readonly recusa: string;
  }

  const lista = new Intl.ListFormat("pt-BR");
</script>

<script lang="ts">
  import { tick } from "svelte";
  import { INVENTARIO_DO_GRUPO, type TransferenciaADesfazer } from "../regras";
  import { obterRegras } from "./regras";

  /** O botão que desfaz a última Transferência ou divisão, se este Inventário participou e ainda der. */
  interface Props {
    /** De quem é: um Personagem ou `INVENTARIO_DO_GRUPO`. */
    id: string;
    /** Quando o botão já sumiu. */
    aoDesfazer: (resultado: Desfeita) => void;
  }

  let { id, aoDesfazer }: Props = $props();

  const { acoes, ler } = obterRegras();

  const ultima = $derived.by(() => {
    const aDesfazer = ler((consultas) => consultas.transferenciaADesfazer());
    return aDesfazer && descrever(aDesfazer);
  });

  const nomeDe = (id: string) => ler((consultas) => consultas.personagem(id))?.nome;
  const paraQuem = (id: string) =>
    id === INVENTARIO_DO_GRUPO ? "para o Inventário do grupo" : `para ${nomeDe(id)}`;

  /** O que se desfaz, de quem é e o que dizer depois. */
  function descrever(aDesfazer: TransferenciaADesfazer) {
    if ("entre" in aDesfazer) {
      const { de, entre } = aDesfazer;
      const nomes = lista.format(entre.map((id) => nomeDe(id) ?? ""));
      return {
        descricao: `a divisão do dinheiro do grupo com ${nomes}`,
        participantes: [de, ...entre],
        desfeita: "Divisão desfeita.",
      };
    }
    const { de, para } = aDesfazer;
    const deQuem = de === INVENTARIO_DO_GRUPO ? "do Inventário do grupo" : `de ${nomeDe(de)}`;
    return {
      descricao: `a Transferência ${deQuem} ${paraQuem(para)}`,
      participantes: [de, para],
      desfeita: "Transferência desfeita.",
    };
  }

  async function desfazer(): Promise<void> {
    // Depois de desfeita, já não há o que descrever.
    const desfeita = ultima?.desfeita ?? "";
    const resultado = acoes.desfazerTransferencia();
    await tick();
    aoDesfazer({
      feito: resultado.ok ? desfeita : "",
      recusa: resultado.ok ? "" : resultado.erro.mensagem,
    });
  }
</script>

{#if ultima?.participantes.includes(id)}
  <button type="button" onclick={desfazer}>
    <span>Desfazer <small>{ultima.descricao}</small></span>
  </button>
{/if}

<style>
  /* Nomes longos quebram em vez de passar da borda. */
  button {
    max-width: 100%;
    min-width: 0;
    text-align: left;
    overflow-wrap: anywhere;
  }

  small {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
