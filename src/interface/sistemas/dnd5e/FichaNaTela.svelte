<script lang="ts">
  import { tick, type Snippet } from "svelte";
  import { obterNavegacao } from "../../navegacao.svelte";
  import { obterRegras } from "../../regras";
  import CriacaoGuiada from "./CriacaoGuiada.svelte";
  import FichaDoPersonagem from "./FichaDoPersonagem.svelte";
  import { guiaDaCriacao } from "./guia-da-criacao";
  import { subidaDeNivel } from "./subida-de-nivel";
  import SubidaDeNivel from "./SubidaDeNivel.svelte";

  interface Props {
    id: string;
    /** A tela do Personagem, com o lugar da Ficha. A criação guiada e a subida de nível a tomam inteira. */
    pagina: Snippet<[ficha: Snippet]>;
  }

  let { id, pagina }: Props = $props();

  const { ler } = obterRegras();
  const navegacao = obterNavegacao();
  const guia = guiaDaCriacao(navegacao);
  const subida = subidaDeNivel(navegacao);
  const ficha = $derived(guia.aberta || subida.aberta ? ler((consultas) => consultas.ficha(id)) : null);
  let daFicha = $state<FichaDoPersonagem>();

  async function voltarAFicha(): Promise<void> {
    guia.aberta = subida.aberta = false;
    await tick();
    daFicha?.focar();
  }
</script>

{#snippet lugarDaFicha()}<FichaDoPersonagem bind:this={daFicha} {id} />{/snippet}

{#if ficha?.tipo === "completa" && subida.aberta}
  <SubidaDeNivel {id} andamento={subida} aoFechar={voltarAFicha} />
{:else if ficha?.tipo === "completa"}
  <CriacaoGuiada {id} {ficha} {guia} aoFechar={voltarAFicha} />
{:else}
  {@render pagina(lugarDaFicha)}
{/if}
