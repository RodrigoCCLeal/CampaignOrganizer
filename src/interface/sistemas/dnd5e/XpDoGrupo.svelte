<script lang="ts">
  import Confirmacao from "../../Confirmacao.svelte";
  import { obterNavegacao } from "../../navegacao.svelte";
  import { obterRegras } from "../../regras";
  import { abrirSubidaDeNivel } from "./subida-de-nivel";

  /** A divisão de XP entre os PCs e quem já pode subir de nível. */
  let { ids }: { ids: readonly string[] } = $props();

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const numero = new Intl.NumberFormat("pt-BR");

  let total = $state<number | null>(null);
  let fora = $state<readonly string[]>([]);
  let erro = $state("");
  let feito = $state("");
  let confirmacao: Confirmacao;

  const pcs = $derived(
    ids.map((id) => ({
      id,
      nome: ler((consultas) => consultas.personagem(id))?.nome ?? "",
      aviso: ler((consultas) => consultas.xp(id))?.aviso ?? null,
    })),
  );
  const prontos = $derived(pcs.filter(({ aviso }) => aviso !== null));
  const recebem = $derived(ids.filter((id) => !fora.includes(id)));
  const divisao = $derived.by(() => {
    if (total === null) return null;
    const aDividir = total;
    return ler((consultas) => consultas.divisaoDeXp(aDividir, recebem));
  });

  function abrir(): void {
    total = null;
    fora = [];
    erro = feito = "";
    confirmacao.abrir();
  }

  function alternar(id: string): void {
    fora = fora.includes(id) ? fora.filter((outro) => outro !== id) : [...fora, id];
    erro = "";
  }

  function confirmar(): void {
    erro = divisao ? "" : "Digite o XP a dividir.";
    // Uma divisão recusada já diz por quê.
    if (!divisao?.ok) return;
    const resultado = acoes.darXp(divisao.valores);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    if (!resultado.ok) return;
    feito = `${numero.format(divisao.cada)} de XP para cada um dos escolhidos.`;
    confirmacao.fechar();
  }

  /** Se ele ainda não puder subir, por faltar algo na Ficha, abre só ela. */
  function subirDeNivel(id: string): void {
    const pode = ler((consultas) => consultas.subidaDeNivel(id)).ok;
    navegacao.abrir("personagens", id);
    if (pode) abrirSubidaDeNivel(navegacao);
  }
</script>

<div class="xp" role="group" aria-label="XP do grupo">
  <span>XP do grupo</span>
  <button type="button" onclick={abrir}>Dividir XP</button>
  <span class="discreto" role="status">{feito}</span>
</div>
{#if prontos.length > 0}
  <ul class="aviso informacao" aria-label="Podem subir de nível">
    {#each prontos as { id, nome, aviso } (id)}
      <li>
        <span><strong>{nome}:</strong> {aviso}</span>
        <button type="button" aria-label={`Subir ${nome} de nível`} onclick={() => subirDeNivel(id)}>
          Subir de nível
        </button>
      </li>
    {/each}
  </ul>
{/if}

<Confirmacao bind:this={confirmacao} titulo="Dividir XP no grupo" acao="Dar XP" aoConfirmar={confirmar}>
  <div class="divisao">
    <label>
      XP a dividir
      <input type="number" min="1" bind:value={total} oninput={() => (erro = "")} />
    </label>
    <ul class="pcs">
      {#each pcs as { id, nome } (id)}
        {const mudanca = $derived(divisao?.ok ? divisao.mudancas.find((outra) => outra.id === id) : null)}
        <li>
          <label>
            <input type="checkbox" checked={!fora.includes(id)} onchange={() => alternar(id)} />
            <strong>{nome}</strong>
          </label>
          {#if mudanca}
            <span>{numero.format(mudanca.antes)} → <strong>{numero.format(mudanca.depois)}</strong></span>
            {#if mudanca.aviso}<p class="discreto">{mudanca.aviso}</p>{/if}
          {/if}
        </li>
      {/each}
    </ul>
    {#if divisao?.ok}
      <p role="status">
        <strong>{numero.format(divisao.cada)}</strong> para cada um.
        {#if divisao.sobra > 0}
          A divisão é arredondada para baixo: {divisao.sobra === 1 ? "sobra" : "sobram"}
          {numero.format(divisao.sobra)}, que ninguém recebe.
        {/if}
      </p>
    {:else if divisao}
      <p class="aviso" role="alert">{divisao.erro.mensagem}</p>
    {/if}
    {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
  </div>
</Confirmacao>

<style>
  .xp {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
  }

  ul {
    margin: 0;
    list-style: none;
  }

  .aviso.informacao {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.5rem;
  }

  .aviso li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .aviso li button {
    flex-shrink: 0;
  }

  /* Sem isto, o diálogo encolhe até o texto mais curto. */
  .divisao {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
    min-width: 28rem;
  }

  .pcs {
    display: grid;
    gap: 0.5rem;
    padding: 0;
  }

  .pcs li {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.25rem 1rem;
  }

  .pcs p {
    flex-basis: 100%;
  }

  p {
    margin: 0;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
