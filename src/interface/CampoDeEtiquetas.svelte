<script lang="ts">
  import Icone from "./Icone.svelte";
  import { obterNavegacao } from "./navegacao.svelte";

  interface Props {
    etiquetas: readonly string[];
    /** As que já existem, oferecidas enquanto o Mestre digita. */
    sugestoes: readonly string[];
    aoMudar: (etiquetas: string[]) => void;
  }

  let { etiquetas, sugestoes, aoMudar }: Props = $props();

  const id = $props.id();
  /** O que ainda não foi acrescentado continua aqui se o Mestre sair e voltar. */
  const digitada = obterNavegacao().lembrar("etiqueta", { nova: "" });
  let campo: HTMLInputElement;

  function acrescentar(evento: SubmitEvent): void {
    evento.preventDefault();
    aoMudar([...etiquetas, digitada.nova]);
    digitada.nova = "";
  }

  function retirar(etiqueta: string): void {
    aoMudar(etiquetas.filter((outra) => outra !== etiqueta));
    // O botão clicado some junto com a etiqueta.
    campo.focus();
  }
</script>

<div class="campo">
  <form onsubmit={acrescentar}>
    <label>
      Etiquetas
      <input type="text" list={id} bind:value={digitada.nova} bind:this={campo} />
    </label>
    <button type="submit">Acrescentar</button>
  </form>
  <datalist {id}>
    {#each sugestoes as sugestao (sugestao)}<option value={sugestao}></option>{/each}
  </datalist>
  {#if etiquetas.length > 0}
    <ul aria-label="Etiquetas escolhidas">
      {#each etiquetas as etiqueta (etiqueta)}
        <li>
          {etiqueta}
          <button
            type="button"
            aria-label={`Retirar a etiqueta ${etiqueta}`}
            title="Retirar"
            onclick={() => retirar(etiqueta)}
          >
            <Icone nome="fechar" />
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .campo {
    display: grid;
    gap: 0.5rem;
  }

  form {
    display: flex;
    align-items: end;
    gap: 0.75rem;
    max-width: 28rem;
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    padding-left: 0.75rem;
    border-radius: 4px;
    background: var(--selecionado);
    overflow-wrap: anywhere;
  }

  li button {
    padding: 0.375rem;
    border-color: transparent;
    background: none;
  }
</style>
