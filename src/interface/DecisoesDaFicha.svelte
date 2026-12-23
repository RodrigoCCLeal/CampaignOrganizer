<script lang="ts">
  import type { DecisaoDescrita, OpcoesDaFicha, Resultado } from "../regras";
  import { obterRegras } from "./regras";

  /** As escolhas que os Efeitos pedem, como as perícias da classe, com um campo para cada opção. */
  interface Props {
    id: string;
    decisoes: readonly DecisaoDescrita[];
    opcoes: OpcoesDaFicha["decisoes"];
  }

  let { id, decisoes, opcoes }: Props = $props();

  const { acoes } = obterRegras();
  const base = $props.id();
  let recusa = $state<{ decisao: string; mensagem: string }>();

  function escolher({ id: decisao, alvo, lugares }: DecisaoDescrita, lugar: number, nova: string | null): void {
    const escolhidas = lugares.map(({ opcao }, indice) => (indice === lugar ? nova : opcao));
    const resultado: Resultado = acoes.alterarFichaCompleta(id, {
      decisoes: [{ ...alvo, opcoes: escolhidas }],
    });
    recusa = resultado.ok ? undefined : { decisao, mensagem: resultado.erro.mensagem };
  }
</script>

<div class="decisoes">
  {#each decisoes as decisao, ordem (decisao.id)}
    {const { alvo, nome, origem, nivel, lugares, faltam, avisos } = $derived(decisao)}
    <fieldset aria-describedby={`${base}-${ordem}`}>
      <legend>{nome}</legend>
      <p id={`${base}-${ordem}`} class="discreto">
        {origem}.
        <!-- Um item do inventário não vem com um nível. -->
        {#if alvo.linha === undefined}{nivel}º nível.{/if}
        {#if faltam > 0}<strong>Falta escolher {faltam}.</strong>{/if}
      </p>
      {#each lugares as { opcao }, lugar (lugar)}
        <select
          aria-label={lugares.length > 1 ? `${nome}, ${lugar + 1} de ${lugares.length}` : nome}
          bind:value={() => opcao, (nova) => escolher(decisao, lugar, nova)}
        >
          <option value={null}>Escolha</option>
          {#each opcoes[decisao.id]?.[lugar] ?? [] as { valor, rotulo } (valor)}
            <option value={valor}>{rotulo}</option>
          {/each}
        </select>
      {/each}
      {#each avisos as aviso (aviso)}<p class="aviso">{aviso}</p>{/each}
      {#if recusa?.decisao === decisao.id}<p class="aviso" role="alert">{recusa.mensagem}</p>{/if}
    </fieldset>
  {/each}
</div>

<style>
  .decisoes {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
    align-items: start;
    gap: 1rem;
  }

  fieldset {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.375rem;
    min-width: 0;
  }

  p {
    margin: 0;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  strong {
    color: var(--destaque);
  }
</style>
