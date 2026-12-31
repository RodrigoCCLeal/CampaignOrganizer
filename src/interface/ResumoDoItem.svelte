<script lang="ts">
  import AcoesDoResumo from "./AcoesDoResumo.svelte";
  import ArtigoDoResumo from "./ArtigoDoResumo.svelte";
  import { obterBarra } from "./barra.svelte";
  import CompraDeLojista from "./CompraDeLojista.svelte";
  import Icone from "./Icone.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import { descreverItem } from "./tipos-de-item";

  /** De qualquer tipo. O que mostrar de cada um vem pronto das regras. */
  let { id }: { id: string } = $props();

  const { ler } = obterRegras();
  const navegacao = obterNavegacao();
  const barra = obterBarra();
  const resumo = $derived(ler((consultas) => consultas.resumo(id)));

  const volta = $derived.by(() => {
    const { id: anterior, participante } = barra.anterior?.props ?? {};
    if (participante === null) return "Voltar a quem está no turno";
    if (typeof participante === "string") {
      const nome = ler((consultas) => consultas.resumoNoCombate(participante))?.nome;
      return `Voltar a “${nome ?? "um Participante"}”`;
    }
    if (typeof anterior !== "string") return null;
    const marcador = ler((consultas) => consultas.marcador(anterior))?.marcador;
    return marcador
      ? `Voltar ao Marcador “${marcador.titulo}”`
      : `Voltar a “${ler((consultas) => consultas.nomeDoLink(anterior))}”`;
  });
</script>

<AcoesDoResumo>
  {#if volta}
    <button type="button" onclick={() => barra.voltar()}>
      <Icone nome="voltar" />
      <span>{volta}</span>
    </button>
  {/if}
  {#if resumo}
    {const { tela } = $derived(descreverItem(resumo))}
    {#if navegacao.atual.tela !== tela || navegacao.atual.item !== id}
      <button type="button" onclick={() => navegacao.abrir(tela, id)}>
        <Icone nome="abrir" />
        Abrir tela completa
      </button>
      <CompraDeLojista {id} />
    {/if}
  {/if}
</AcoesDoResumo>

{#if resumo}
  <ArtigoDoResumo de={id} nome={resumo.nome} rotulo={descreverItem(resumo).rotulo} conteudo={resumo} />
{:else}
  <p>{ler((consultas) => consultas.avisoDoLink(id))?.mensagem}</p>
{/if}

<style>
  p {
    margin: 0;
    color: var(--texto-discreto);
  }
</style>
