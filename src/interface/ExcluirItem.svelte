<script lang="ts">
  import { tick } from "svelte";
  import { obterBarra } from "./barra.svelte";
  import Confirmacao from "./Confirmacao.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import QuemCita from "./QuemCita.svelte";
  import { obterRegras } from "./regras";
  import { descreverItem } from "./tipos-de-item";

  /** De qualquer tipo da Campanha. Mostra o botão e leva o item para a Lixeira, depois de confirmar. */
  let { id }: { id: string } = $props();

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const barra = obterBarra();
  const item = $derived(ler((consultas) => consultas.item(id)));

  const combate = $derived(ler((consultas) => consultas.combate()));
  const noCombate = $derived(combate?.participantes.some((quem) => quem.item === id) ?? false);
  const saiuDoCombate = $derived(combate?.sairam.some((quem) => quem.item === id) ?? false);

  let confirmacao = $state<Confirmacao>();
  let erro = $state("");

  async function excluir(): Promise<void> {
    if (!item) return;
    // Quando a barra se esvazia, este componente sai com ela, e a propriedade deixa de valer.
    const excluido = id;
    const { tela } = descreverItem(item);
    // Depois de excluir um Mapa, não dá mais para saber de quem era o Marcador da barra.
    const base = barra.base?.props.id;
    const naBarra =
      base === excluido ||
      (typeof base === "string" && ler((c) => c.marcador(base))?.mapa.id === excluido);
    confirmacao?.fechar();
    const resultado = acoes.excluir(excluido);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    if (!resultado.ok) return;

    if (naBarra) barra.esvaziar();
    navegacao.esquecer(tela, excluido);
    await tick();
    // O botão sumiu com o item; o teclado segue na tela.
    if (document.activeElement === document.body) {
      document.querySelector("main")?.focus({ preventScroll: true });
    }
  }
</script>

{#if item}
  {const { rotulo } = $derived(descreverItem(item))}
  <button type="button" onclick={() => confirmacao?.abrir()}>Excluir {rotulo}</button>
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
  <Confirmacao
    bind:this={confirmacao}
    titulo={`Excluir “${item.nome}”?`}
    acao="Excluir"
    aoConfirmar={excluir}
  >
    <QuemCita {id} />
    {#if noCombate}
      <p>Está no Combate em andamento: continua na ordem dos turnos, mas sem os PV à vista.</p>
    {:else if saiuDoCombate}
      <p>Saiu do Combate em andamento: excluído, fica fora da divisão do XP.</p>
    {/if}
    <p>O item vai para a Lixeira, de onde pode ser restaurado com todos os links.</p>
  </Confirmacao>
{/if}

<style>
  button {
    justify-self: start;
  }
</style>
