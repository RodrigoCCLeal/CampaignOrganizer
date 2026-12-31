<script lang="ts">
  import type { InventarioDescrito } from "../regras";
  import Confirmacao from "./Confirmacao.svelte";
  import { obterRegras } from "./regras";

  /** O botão que abre a divisão do dinheiro do grupo entre os PCs, e a divisão. */
  interface Props {
    /** O do grupo. */
    inventario: InventarioDescrito;
    /** Recebe o que dizer ao Mestre, que já não vê o diálogo. */
    aoDividir: (mensagem: string) => void;
  }

  let { inventario, aoDividir }: Props = $props();

  const { acoes, ler } = obterRegras();

  /** Os desmarcados: ao abrir, todos recebem. */
  let fora = $state<readonly string[]>([]);
  /** O mesmo motivo da prévia, dito de novo a quem confirma assim mesmo. */
  let erro = $state("");
  let confirmacao: Confirmacao;

  const pcs = $derived(ler((consultas) => consultas.personagens({ tipo: "pc" })));
  const haDinheiro = $derived(inventario.moedas.some(({ quantidade }) => quantidade > 0));
  const recebem = $derived(pcs.map(({ id }) => id).filter((id) => !fora.includes(id)));
  const previa = $derived(ler((consultas) => consultas.previaDaDivisao(recebem)));

  function abrir(): void {
    fora = [];
    erro = "";
    confirmacao.abrir();
  }

  function alternar(id: string): void {
    fora = fora.includes(id) ? fora.filter((outro) => outro !== id) : [...fora, id];
    erro = "";
  }

  function confirmar(): void {
    const feita = previa;
    const resultado = acoes.dividirDinheiro(recebem);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    if (!resultado.ok || !feita.ok) return;
    confirmacao.fechar();
    aoDividir(`Dinheiro dividido: ${feita.cada} para cada PC marcado.`);
  }
</script>

{#if haDinheiro && pcs.length > 0}
  <button type="button" onclick={abrir}>Dividir o dinheiro… <small>entre os PCs</small></button>
{/if}

<Confirmacao
  bind:this={confirmacao}
  titulo="Dividir o dinheiro do grupo"
  acao="Dividir"
  aoConfirmar={confirmar}
>
  <div class="divisao">
    <ul aria-label="PCs que recebem">
      {#each pcs as { id, nome } (id)}
        <li>
          <label>
            <input type="checkbox" checked={!fora.includes(id)} onchange={() => alternar(id)} />
            <span>{nome}</span>
          </label>
        </li>
      {/each}
    </ul>
    <div class="conta">
      <div role="status">
        {#if previa.ok}
          <p>Cada um recebe: <strong>{previa.cada}</strong></p>
          <p>Fica com o grupo: <strong>{previa.sobra ?? "nada"}</strong></p>
        {:else if !erro}
          <p class="aviso">{previa.erro.mensagem}</p>
        {/if}
      </div>
      {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
    </div>
    <p class="discreto">
      Cada tipo de moeda é dividido por si, sem trocar um por outro. O que não dá para dividir fica com o
      grupo.
    </p>
  </div>
</Confirmacao>

<style>
  /* Sem a largura, o diálogo encolheria até o texto mais curto. */
  .divisao {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
    min-width: 28rem;
  }

  /* Podem ser muitos: rola só a lista, e a conta continua por perto. */
  ul {
    display: grid;
    gap: 0.5rem;
    max-height: 35vh;
    margin: 0;
    padding: 0;
    overflow-y: auto;
    list-style: none;
  }

  label {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  p {
    margin: 0;
  }

  .conta {
    /* A conta em duas linhas, para os botões não pularem. */
    min-height: 3.5rem;
  }

  .conta p + p {
    margin-top: 0.375rem;
  }

  small,
  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
