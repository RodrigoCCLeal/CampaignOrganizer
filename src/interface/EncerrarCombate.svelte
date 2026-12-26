<script lang="ts">
  import type { CombateDescrito, Resultado } from "../regras";
  import Confirmacao from "./Confirmacao.svelte";
  import { escreverPv } from "./escrever-pv";
  import { obterRegras } from "./regras";

  /** A confirmação para encerrar e, em uma Campanha por XP, a divisão dele. Nada muda antes. */
  interface Props {
    combate: CombateDescrito;
    /** Com sucesso, o Combate já não existe. */
    aoEncerrar: () => void;
  }

  let { combate, aoEncerrar }: Props = $props();

  const { acoes, ler } = obterRegras();
  const numero = new Intl.NumberFormat("pt-BR");
  const base = $props.id();

  /** Fechado, nada se calcula: o Combate muda a toda hora, e a conta passa por todas as Fichas. */
  let aberto = $state(false);
  let darXp = $state(true);
  let marcados = $state<Record<string, boolean>>({});
  /** O que o Mestre pôs no lugar da parte de um PC; `null` com o campo em branco. */
  let valores = $state<Record<string, number | null>>({});
  let erro = $state("");
  let confirmacao: Confirmacao;

  const xp = $derived.by(() => {
    if (!aberto) return null;
    const digitados = Object.entries(valores).map(([id, valor]) => [id, valor ?? Number.NaN]);
    const ajustes = { marcados: { ...marcados }, valores: Object.fromEntries(digitados) };
    return ler((consultas) => consultas.xpDoCombate(ajustes));
  });
  const daXp = $derived(xp !== null && darXp && Object.keys(xp.valores).length > 0);
  /** As Fichas só guardam os 0 PV: o resto acaba com o Combate. */
  const caidos = $derived(
    [...combate.participantes, ...combate.sairam].filter(({ morte }) => morte && morte.situacao !== "sem-testes"),
  );
  const aliadosNaDivisao = $derived(xp?.aliados.filter(({ conta }) => conta).length ?? 0);

  export function abrir(): void {
    darXp = true;
    marcados = {};
    valores = {};
    erro = "";
    aberto = true;
    confirmacao.abrir();
  }

  /** A parte de cada um muda, e um valor digitado para a divisão anterior não vale mais. */
  function marcar(id: string, marcado: boolean): void {
    marcados[id] = marcado;
    valores = {};
    erro = "";
  }

  function digitar(id: string, valor: number | null | undefined): void {
    valores[id] = valor ?? null;
    erro = "";
  }

  function encerrar(): void {
    const resultado: Resultado = acoes.encerrarCombate(daXp && xp ? xp.valores : undefined);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    if (!resultado.ok) return;
    confirmacao.fechar();
    aoEncerrar();
  }
</script>

<Confirmacao
  bind:this={confirmacao}
  titulo="Encerrar o Combate?"
  acao={daXp ? "Encerrar e dar XP" : xp ? "Encerrar sem XP" : "Encerrar"}
  aoConfirmar={encerrar}
  aoFechar={() => (aberto = false)}
>
  <p>
    A ordem, a rodada e os exemplares de Inimigo são descartados. As Fichas dos PCs e NPCs ficam como estão.
    Não é possível desfazer.
  </p>
  {#if caidos.length > 0}
    <section class="caidos" aria-labelledby={`${base}-caidos`}>
      <h3 id={`${base}-caidos`}>Com 0 PV</h3>
      <ul>
        {#each caidos as { id, nome, morte } (id)}
          <li><span><strong>{nome}</strong> {morte?.texto}</span></li>
        {/each}
      </ul>
      <p><small>A Ficha só guarda os 0 PV. Resolva antes de encerrar ou anote o que precisar.</small></p>
    </section>
  {/if}
  {#if xp}
    <div class="xp">
      <label>
        <input type="checkbox" bind:checked={darXp} onchange={() => (erro = "")} />
        <strong>Dar XP aos PCs</strong>
      </label>
      {#if darXp}
        {#if xp.adversarios.length > 0}
          <section aria-labelledby={`${base}-adversarios`}>
            <h3 id={`${base}-adversarios`}>
              Adversários que contam ({xp.adversarios.filter(({ conta }) => conta).length} de {xp.adversarios.length})
            </h3>
            <ul class="adversarios">
              {#each xp.adversarios as { id, nome, detalhe, estado, conta, derrotado, saiu } (id)}
                <li>
                  <label>
                    <input
                      type="checkbox"
                      checked={conta}
                      onchange={({ currentTarget }) => marcar(id, currentTarget.checked)}
                    />
                    <span>{nome} <small>{detalhe}</small></span>
                  </label>
                  <small>
                    {derrotado ? "Com 0 PV" : estado ? escreverPv(estado) : ""}{saiu ? ", saiu" : ""}
                  </small>
                </li>
              {/each}
            </ul>
          </section>
        {/if}
        {#if xp.pcs.length + xp.aliados.length > 0}
          <section aria-labelledby={`${base}-divisao`}>
            <h3 id={`${base}-divisao`}>Quem divide o XP</h3>
            <ul>
              {#each xp.pcs as { id, nome, recebe, valor, antes, depois, aviso, recusa, saiu } (id)}
                <li>
                  <label>
                    <input
                      type="checkbox"
                      checked={recebe}
                      onchange={({ currentTarget }) => marcar(id, currentTarget.checked)}
                    />
                    <span>{nome}{#if saiu}{" "}<small>Saiu do Combate</small>{/if}</span>
                  </label>
                  {#if recebe}
                    <span class="valor">
                      <input
                        type="number"
                        min="0"
                        aria-label={`XP de ${nome}`}
                        bind:value={() => (id in valores ? valores[id] : valor), (novo) => digitar(id, novo)}
                      />
                      <small>{numero.format(antes)} → {numero.format(depois)}</small>
                    </span>
                    {#if recusa}<p class="aviso" role="alert">{recusa}</p>{/if}
                    {#if aviso}<p><small>{aviso}</small></p>{/if}
                  {/if}
                </li>
              {/each}
              {#each xp.aliados as { id, nome, conta, saiu } (id)}
                <li>
                  <label>
                    <input
                      type="checkbox"
                      checked={conta}
                      onchange={({ currentTarget }) => marcar(id, currentTarget.checked)}
                    />
                    <span>{nome} <small>NPC aliado{saiu ? ", saiu do Combate" : ""}</small></span>
                  </label>
                  {#if conta}<small>Fica com uma parte, sem guardar XP</small>{/if}
                </li>
              {/each}
            </ul>
          </section>
        {/if}
        <div role="status">
          {#each xp.avisos as texto (texto)}<p>{texto}</p>{/each}
          {#if xp.total > 0}
            <p>
              Total: <strong>{numero.format(xp.total)} XP</strong>{#if xp.cada > 0}, {numero.format(xp.cada)} para cada
                um{#if aliadosNaDivisao > 0}, contando {aliadosNaDivisao === 1
                    ? "o aliado"
                    : `os ${aliadosNaDivisao} aliados`}{/if}{/if}.
            </p>
          {/if}
          {#if xp.sobra > 0}
            <p>{xp.sobra === 1 ? "Sobra" : "Sobram"} {numero.format(xp.sobra)} XP, que ninguém recebe.</p>
          {:else if xp.sobra < 0}
            <p>Você está dando {numero.format(-xp.sobra)} XP a mais do que o total.</p>
          {/if}
        </div>
        {#if xp.foraDaConta.length > 0}
          <section aria-labelledby={`${base}-fora`}>
            <h3 id={`${base}-fora`}>Fora da conta</h3>
            <ul>
              {#each xp.foraDaConta as { id, nome, motivo } (id)}
                <li><small><strong>{nome}:</strong> {motivo}</small></li>
              {/each}
            </ul>
          </section>
        {/if}
      {/if}
    </div>
  {/if}
  {#if erro}<p class="aviso erro" role="alert">{erro}</p>{/if}
</Confirmacao>

<style>
  p,
  h3 {
    margin: 0;
  }

  h3 {
    font-size: 1rem;
  }

  .xp,
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }

  /* Sem a largura, o diálogo encolheria até o texto mais curto ao desmarcar. */
  .xp {
    min-width: 28rem;
    margin-top: 1rem;
  }

  section {
    gap: 0.375rem;
  }

  .caidos {
    margin-top: 1rem;
  }

  ul {
    display: grid;
    gap: 0.375rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* Podem ser dezenas: rola só a lista, e o resto continua por perto. */
  .adversarios {
    max-height: 22vh;
    overflow-y: auto;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.25rem 1rem;
  }

  li p {
    flex-basis: 100%;
  }

  label {
    display: flex;
    align-items: baseline;
    flex: 1 1 0;
    gap: 0.5rem;
    min-width: 0;
  }

  .valor {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .valor input {
    width: 6.5rem;
    padding-block: 0.25rem;
  }

  /* Para os campos ficarem alinhados. */
  .valor small {
    min-width: 7rem;
  }

  small {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  .erro {
    margin-top: 1rem;
  }
</style>
