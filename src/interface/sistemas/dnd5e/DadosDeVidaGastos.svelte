<script lang="ts">
  import type { DadosDeVidaNoDescanso } from "../../../regras";
  import Icone from "../../Icone.svelte";
  import { obterRegras } from "../../regras";

  /** Os que um Personagem gasta em um descanso curto, um por vez, digitados ou rolados no app. */
  interface Props {
    nome: string;
    dados: DadosDeVidaNoDescanso;
    /** O que deu cada um. */
    valores: readonly number[];
    /** Devolve por que os novos valores não servem, ou nada se servem. */
    aoMudar: (valores: readonly number[]) => string;
  }

  let { nome, dados, valores, aoMudar }: Props = $props();

  const { acoes } = obterRegras();
  const semNenhum = $derived(dados.restam === 0);

  let digitado = $state<number | null>();
  let erro = $state("");

  function mudar(novos: readonly number[]): void {
    erro = aoMudar(novos);
  }

  function digitar(evento: SubmitEvent): void {
    evento.preventDefault();
    if (semNenhum) return;
    mudar([...valores, digitado ?? Number.NaN]);
    if (!erro) digitado = null;
  }

  function rolar(): void {
    const resultado = acoes.rolar({ formula: dados.formula });
    if (resultado.ok) mudar([...valores, resultado.rolagem.total]);
    else erro = resultado.erro.mensagem;
  }
</script>

<div class="gastar" role="group" aria-label={`Dados de vida de ${nome}`}>
  <div>
    Gastar dados de vida
    <span class="discreto">
      {#if semNenhum}Não resta nenhum{:else}{dados.restam === 1 ? "Resta 1" : `Restam ${dados.restam}`}, {dados.formula}
      {dados.bonusEscrito} cada{/if}
    </span>
  </div>
  {#if !semNenhum || valores.length > 0}
    <form novalidate onsubmit={digitar}>
      <button
        type="button"
        class="rolar"
        aria-disabled={semNenhum}
        onclick={() => semNenhum || rolar()}
      >
        <Icone nome="dado" /> Rolar {dados.formula}
      </button>
      <label>
        ou o dado deu
        <input type="number" min="1" max={dados.faces} bind:value={digitado} />
      </label>
      <button type="submit" aria-disabled={semNenhum}>Acrescentar</button>
    </form>
  {/if}
  {#if valores.length > 0}
    <ul aria-label="Dados gastos">
      {#each valores as valor, indice (indice)}
        <li>
          <button
            type="button"
            aria-label={`Retirar o dado que deu ${valor}`}
            title="Retirar este dado"
            onclick={() => mudar(valores.filter((_, outro) => outro !== indice))}>{valor} ×</button
          >
        </li>
      {/each}
    </ul>
  {/if}
  <p role="status">{valores.length > 0 ? `Cura: ${dados.cura} PV.` : ""}</p>
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
</div>

<style>
  .gastar {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.5rem;
  }

  .rolar {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
  }

  form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
  }

  .gastar label {
    grid-template-columns: auto 5rem;
    align-items: center;
    width: auto;
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li button {
    padding: 0.25rem 0.5rem;
  }

  p {
    margin: 0;
  }

  p:empty {
    display: none;
  }

  .discreto {
    display: block;
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
