<script lang="ts">
  import type { FichaEscolhida } from "./escolha-da-ficha";
  import { obterRegras } from "./regras";

  /** Com que Ficha um NPC fica. Altera o próprio `escolha`, que precisa ser reativo. */
  interface Props {
    escolha: FichaEscolhida;
    /** Se o NPC já tem a completa, só cabe escolher de onde vem a simples. */
    soSimples?: boolean;
  }

  let { escolha, soSimples = false }: Props = $props();

  const { ler } = obterRegras();
  const grupo = $props.id();

  const origens = $derived<readonly { valor: FichaEscolhida["origem"]; rotulo: string; ajuda: string }[]>([
    {
      valor: "completa",
      rotulo: "Completa",
      ajuda: ler((consultas) => consultas.fichaCompletaEmPoucasPalavras()),
    },
    { valor: "do-zero", rotulo: "Simples, do zero", ajuda: "Começa como uma pessoa comum." },
    {
      valor: "de-inimigo",
      rotulo: "Simples, a partir de um Inimigo",
      ajuda: "Uma cópia: mudar o NPC não muda o Inimigo, nem o contrário.",
    },
  ]);

  /** A Biblioteca pode ter milhares: o que não couber aqui, o Mestre acha pelo nome. */
  const MAXIMO = 100;

  const inimigos = $derived(
    escolha.origem === "de-inimigo"
      ? ler((consultas) => consultas.biblioteca({ tipo: "inimigo", busca: escolha.busca }))
      : [],
  );
  const escolhido = $derived(
    escolha.inimigo ? ler((consultas) => consultas.itemDaBiblioteca(escolha.inimigo)) : null,
  );
</script>

<fieldset>
  <legend>{soSimples ? "Ficha simples" : "Ficha"}</legend>
  {#each origens.filter(({ valor }) => !soSimples || valor !== "completa") as { valor, rotulo, ajuda } (valor)}
    <label>
      <input
        type="radio"
        name={grupo}
        aria-describedby={`${grupo}-${valor}`}
        checked={escolha.origem === valor}
        onchange={() => (escolha.origem = valor)}
      />
      <span>{rotulo} <small id={`${grupo}-${valor}`}>{ajuda}</small></span>
    </label>
  {/each}
</fieldset>
{#if escolha.origem === "de-inimigo"}
  <div class="inimigo">
    <label>
      Procurar Inimigo, em português ou em inglês
      <input type="text" bind:value={escolha.busca} />
    </label>
    <label>
      Inimigo
      <select size="6" bind:value={escolha.inimigo}>
        {#each inimigos.slice(0, MAXIMO) as { id, nome, detalhe, proprio } (id)}
          <option value={id}>{nome} — {detalhe}{proprio ? ", Conteúdo próprio" : ""}</option>
        {/each}
      </select>
    </label>
    <p role="status">
      {#if escolhido}Escolhido: <strong>{escolhido.nome}</strong>.{/if}
      {#if inimigos.length === 0}
        Nenhum Inimigo com esse nome.
      {:else if inimigos.length > MAXIMO}
        Aparecem {MAXIMO} de {inimigos.length}: procure pelo nome para ver os outros.
      {/if}
    </p>
  </div>
{/if}

<style>
  fieldset {
    display: grid;
    gap: 0.375rem;
  }

  fieldset label {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
  }

  .inimigo {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.75rem;
    max-width: 30rem;
    padding-left: 1rem;
    border-left: 2px solid var(--divisoria);
  }

  select {
    width: 100%;
    min-width: 0;
  }

  small,
  p {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  p {
    margin: 0;
  }
</style>
