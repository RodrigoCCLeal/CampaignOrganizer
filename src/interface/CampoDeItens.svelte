<script lang="ts">
  import { tick } from "svelte";
  import type { ItemParaLigar, Resultado } from "../regras";
  import SugestoesDeItens, { andarNasSugestoes } from "./SugestoesDeItens.svelte";

  /** Acha um item pelo nome e o entrega a `aoEscolher`; depois, fica pronto para o próximo. */
  interface Props {
    rotulo: string;
    /** Refaz-se sozinha se usar `ler`. */
    procurar: (busca: string) => readonly ItemParaLigar[];
    /** O que dizer quando nenhum tem o nome digitado e, sem nada digitado, quando não há nenhum. */
    semNome: string;
    semItens: string;
    aoEscolher: (item: string) => Resultado;
  }

  let { rotulo, procurar, semNome, semItens, aoEscolher }: Props = $props();

  const grupo = $props.id();
  let campo: HTMLInputElement;
  let busca = $state("");
  let aberta = $state(false);
  let marcada = $state(0);
  let erro = $state("");
  const sugestoes = $derived(aberta ? procurar(busca) : []);
  // A lista pode encolher por uma mudança em outro lugar.
  const escolhida = $derived(Math.min(marcada, sugestoes.length - 1));

  export function focar(): void {
    campo.focus();
  }

  function sugerir(): void {
    aberta = true;
    marcada = 0;
    erro = "";
    void mostrarSugestoes();
  }

  /** A lista abre abaixo do campo e pode passar do pé da área. */
  async function mostrarSugestoes(): Promise<void> {
    await tick();
    for (const alvo of [`${grupo}-sugestoes`, `${grupo}-sugestoes-${escolhida}`]) {
      document.getElementById(alvo)?.scrollIntoView({ block: "nearest" });
    }
  }

  function escolher(item: string): void {
    const resultado = aoEscolher(item);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    busca = "";
    aberta = false;
  }

  function aoTeclar(evento: KeyboardEvent): void {
    if (evento.isComposing) return;
    const { key } = evento;
    if (!aberta) {
      if (key !== "ArrowDown") return;
      sugerir();
    } else if (key === "Escape") {
      aberta = false;
    } else if (key === "Enter" && sugestoes.length > 0) {
      escolher(sugestoes[escolhida]!.id);
    } else {
      const outra = sugestoes.length > 0 ? andarNasSugestoes(key, escolhida, sugestoes.length) : null;
      if (outra === null) return;
      marcada = outra;
      void mostrarSugestoes();
    }
    evento.preventDefault();
  }
</script>

<div>
  <input
    type="text"
    role="combobox"
    aria-label={rotulo}
    placeholder={`${rotulo}…`}
    autocomplete="off"
    aria-autocomplete="list"
    aria-expanded={sugestoes.length > 0}
    aria-controls={sugestoes.length > 0 ? `${grupo}-sugestoes` : undefined}
    aria-activedescendant={sugestoes.length > 0 ? `${grupo}-sugestoes-${escolhida}` : undefined}
    bind:this={campo}
    bind:value={busca}
    oninput={sugerir}
    onclick={sugerir}
    onkeydown={aoTeclar}
    onblur={() => (aberta = false)}
  />
  {#if sugestoes.length > 0}
    <SugestoesDeItens
      id={`${grupo}-sugestoes`}
      {rotulo}
      itens={sugestoes}
      marcada={escolhida}
      aoEscolher={escolher}
    />
  {/if}
</div>
<p role="status">
  {#if aberta && sugestoes.length === 0}{busca.trim() ? semNome : semItens}{/if}
</p>
{#if erro}<p class="aviso" role="alert">{erro}</p>{/if}

<style>
  div {
    --y: calc(100% + 0.25rem);

    position: relative;
  }

  input {
    width: 100%;
  }

  p {
    margin: 0;
  }

  p:not(.aviso) {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
