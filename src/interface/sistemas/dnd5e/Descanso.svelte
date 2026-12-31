<script lang="ts">
  import type { Descanso, PedidoDeDescanso } from "../../../regras";
  import Confirmacao from "../../Confirmacao.svelte";
  import { obterRegras } from "../../regras";
  import DadosDeVidaGastos from "./DadosDeVidaGastos.svelte";

  /** Os dois botões de descanso e o diálogo com o que cada um recupera antes de confirmar. */
  interface Props {
    /** De um Personagem ou, com `grupo`, dos que podem descansar juntos. */
    ids: readonly string[];
    grupo?: boolean;
  }

  let { ids, grupo = false }: Props = $props();

  const { acoes, ler } = obterRegras();
  const nomes = { curto: "Descanso curto", longo: "Descanso longo" } as const;

  let tipo = $state<Descanso | null>(null);
  let fora = $state<readonly string[]>([]);
  /** O que deu cada dado de vida gasto, por Personagem. */
  let dados = $state.raw<Readonly<Record<string, readonly number[]>>>({});
  let erro = $state("");
  let feito = $state("");
  let confirmacao: Confirmacao;

  const pessoas = $derived(
    ids.map((id) => ({ id, nome: ler((consultas) => consultas.personagem(id))?.nome ?? "" })),
  );
  const participam = $derived(ids.filter((id) => !fora.includes(id)));
  const previsto = $derived.by(() => {
    if (tipo === null || participam.length === 0) return null;
    const pedido = montar(tipo, dados);
    return ler((consultas) => consultas.descanso(pedido));
  });
  const descansos = $derived(previsto?.ok ? previsto.descansos : []);

  function montar(tipo: Descanso, dadosDeVida: typeof dados): PedidoDeDescanso {
    return { tipo, de: participam, ...(tipo === "curto" && { dadosDeVida }) };
  }

  function abrir(novo: Descanso): void {
    tipo = novo;
    fora = [];
    dados = {};
    erro = feito = "";
    confirmacao.abrir();
  }

  function alternar(id: string): void {
    fora = fora.includes(id) ? fora.filter((outro) => outro !== id) : [...fora, id];
    erro = "";
  }

  /** Só fica com os valores que as regras aceitam. Devolve a mensagem da recusa, se houver. */
  function gastar(id: string, valores: readonly number[]): string {
    const novos = { ...dados, [id]: valores };
    const resultado = ler((consultas) => consultas.descanso(montar("curto", novos)));
    if (!resultado.ok) return resultado.erro.mensagem;
    dados = novos;
    return "";
  }

  function confirmar(): void {
    if (tipo === null) return;
    const resultado = acoes.descansar(montar(tipo, dados));
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    if (!resultado.ok) return;
    feito = `${nomes[tipo]} aplicado.`;
    confirmacao.fechar();
  }
</script>

<div class="descanso" role="group" aria-label={grupo ? "Descanso do grupo" : "Descanso"}>
  {#if grupo}<span>Descanso do grupo</span>{/if}
  <button type="button" onclick={() => abrir("curto")}>{nomes.curto}</button>
  <button type="button" onclick={() => abrir("longo")}>{nomes.longo}</button>
  <span class="discreto" role="status">{feito}</span>
</div>

<Confirmacao
  bind:this={confirmacao}
  titulo={`${tipo ? nomes[tipo] : ""} ${grupo ? "do grupo" : `de ${pessoas[0]?.nome ?? ""}`}`}
  acao="Aplicar descanso"
  aoConfirmar={confirmar}
>
  {#if tipo}
    <ul>
      {#each pessoas as { id, nome } (id)}
        {const descanso = $derived(descansos.find((outro) => outro.id === id))}
        <li aria-label={nome}>
          {#if grupo}
            <label>
              <input type="checkbox" checked={!fora.includes(id)} onchange={() => alternar(id)} />
              <strong>{nome}</strong>
            </label>
          {/if}
          {#if descanso}
            {#if descanso.impedimento}
              <p>{descanso.impedimento}</p>
            {:else}
              {#if descanso.dadosDeVida}
                <DadosDeVidaGastos
                  {nome}
                  dados={descanso.dadosDeVida}
                  valores={dados[id] ?? []}
                  aoMudar={(valores) => gastar(id, valores)}
                />
              {/if}
              {#if descanso.mudancas.length > 0}
                <dl>
                  {#each descanso.mudancas as { nome, antes, depois } (nome)}
                    <div>
                      <dt>{nome}</dt>
                      <dd>{antes} → <strong>{depois}</strong></dd>
                    </div>
                  {/each}
                </dl>
              {:else}
                <p class="discreto">Nada a recuperar.</p>
              {/if}
            {/if}
            {#each descanso.avisos as aviso (aviso)}<p class="discreto">{aviso}</p>{/each}
          {/if}
        </li>
      {/each}
    </ul>
    {#if tipo === "longo"}
      <p class="discreto">
        A exaustão só diminui para quem também comeu e bebeu. Se não foi o caso, volte o nível na Ficha.
      </p>
    {/if}
    {#if previsto && !previsto.ok}<p class="aviso" role="alert">{previsto.erro.mensagem}</p>{/if}
    {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
  {/if}
</Confirmacao>

<style>
  .descanso {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
  }

  /* Sem isto, o diálogo encolhe até o texto mais curto. */
  ul {
    min-width: 28rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.5rem;
  }

  li + li {
    margin-top: 0.75rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--divisoria);
  }

  dl {
    margin: 0;
  }

  dl > div {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
  }

  dd {
    flex-shrink: 0;
    margin: 0;
  }

  p {
    margin: 0;
  }

  ul + p,
  p + p {
    margin-top: 0.5rem;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
