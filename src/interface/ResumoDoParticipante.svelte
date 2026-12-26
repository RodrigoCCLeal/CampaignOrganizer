<script lang="ts">
  import AcoesDoResumo from "./AcoesDoResumo.svelte";
  import ArtigoDoResumo from "./ArtigoDoResumo.svelte";
  import ResumoDoParticipante from "./ResumoDoParticipante.svelte";
  import { ID_DA_BARRA, obterBarra } from "./barra.svelte";
  import Icone from "./Icone.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import { descreverItem } from "./tipos-de-item";

  /** `null` é quem está no turno, seja quem for: muda sozinho com ele. */
  let { participante }: { participante: string | null } = $props();

  const { ler } = obterRegras();
  const navegacao = obterNavegacao();
  const barra = obterBarra();

  const atual = $derived(ler((consultas) => consultas.combate())?.atual ?? null);
  const id = $derived(participante ?? atual);
  const resumo = $derived(id === null ? null : ler((consultas) => consultas.resumoNoCombate(id)));
  /** `null` se foi excluído ou não está na Biblioteca. */
  const item = $derived(resumo && ler((consultas) => consultas.item(resumo.item)));

  // svelte-ignore state_referenced_locally (é só o de partida)
  let mostrado = id;
  $effect(() => {
    if (id === mostrado) return;
    mostrado = id;
    // O texto de outro começa do alto.
    document.getElementById(ID_DA_BARRA)?.scrollTo({ top: 0 });
  });

  function abrirTela(): void {
    if (item) navegacao.abrir(descreverItem(item).tela, item.id);
  }
</script>

<AcoesDoResumo>
  {#if atual !== null && id !== atual}
    <button type="button" onclick={() => barra.mostrar(ResumoDoParticipante, { participante: null })}>
      <Icone nome="combate" />
      Mostrar quem está no turno
    </button>
  {/if}
  {#if item && navegacao.atual.item !== item.id}
    <button type="button" onclick={abrirTela}>
      <Icone nome="abrir" />
      Abrir tela completa
    </button>
  {/if}
</AcoesDoResumo>

{#if resumo}
  <ArtigoDoResumo de={resumo.id} nome={resumo.nome} rotulo={resumo.detalhe} conteudo={resumo.conteudo}>
    {#if resumo.saiu}
      <p class="situacao">Saiu do Combate</p>
    {:else if resumo.id === atual}
      <p class="situacao">No turno</p>
    {/if}
    {#if resumo.aviso}<p>{resumo.aviso}</p>{/if}
  </ArtigoDoResumo>
{:else}
  <p>
    {participante === null ? "Ninguém está no turno." : "Este Participante não está mais no Combate."}
  </p>
{/if}

<style>
  p {
    margin: 0;
    color: var(--texto-discreto);
  }

  .situacao {
    color: var(--destaque);
    font-weight: 600;
  }
</style>
