<script lang="ts">
  import type { FichaCompletaDescrita, MagiaDescrita, MudancaDasMagias } from "../../../regras";
  import { obterBarra } from "../../barra.svelte";
  import Icone from "../../Icone.svelte";
  import { obterRegras } from "../../regras";
  import ResumoDoItem from "../../ResumoDoItem.svelte";
  import EscolhaDeMagias from "./EscolhaDeMagias.svelte";
  import ValorCalculado from "./ValorCalculado.svelte";

  let { id, ficha }: { id: string; ficha: FichaCompletaDescrita } = $props();

  const { acoes, ler } = obterRegras();
  const barra = obterBarra();
  const magias = $derived(ficha.magias);
  const conjuracao = $derived(ficha.conjuracao);
  let escolha: EscolhaDeMagias;
  let escolhendo = $state(false);
  let erro = $state("");

  function mudar(mudanca: MudancaDasMagias): void {
    const resultado = acoes.alterarFichaCompleta(id, { magias: mudanca });
    erro = resultado.ok ? "" : resultado.erro.mensagem;
  }

  function retirar(magia: MagiaDescrita): void {
    mudar({ [magia.id]: null });
    // O botão clicado some junto com a linha.
    escolha.focar();
  }
</script>

{#snippet nomeDaMagia(magia: string | null, nome: string)}
  {#if magia !== null && ler((consultas) => consultas.item(magia))}
    <button type="button" class="nome" onclick={() => barra.mostrar(ResumoDoItem, { id: magia })}>
      {nome}
    </button>
  {:else}
    <span class="nome"><em>{nome}</em></span>
  {/if}
{/snippet}

{#if magias.aviso}<p class="discreto">{magias.aviso}</p>{/if}

{#if conjuracao.habilidades.length > 0}
  <div class="colunas">
    {#each conjuracao.habilidades as { atributo, cd, ataque } (atributo)}
      <ValorCalculado {id} valor={cd} />
      <ValorCalculado {id} valor={ataque} rola />
    {/each}
  </div>
{/if}

{#if conjuracao.espacos.length > 0}
  <h4>Espaços de magia</h4>
  <p class="discreto">O total de cada nível, que volta em um {conjuracao.recupera}. Os usados ficam no começo da Ficha.</p>
  <div class="colunas">
    {#each conjuracao.espacos as { nivel, total } (nivel)}<ValorCalculado {id} valor={total} />{/each}
  </div>
{/if}

{#if magias.limites.length > 0}
  <h4>Limites</h4>
  <div class="colunas">
    {#each magias.limites as { de, maximo, usadas, aviso } (de)}
      <div>
        <ValorCalculado {id} valor={maximo} />
        <p class="discreto">
          Na Ficha: <strong>{usadas} de {maximo.escrito}</strong>
        </p>
        {#if aviso}<p class="aviso">{aviso}</p>{/if}
      </div>
    {/each}
  </div>
{/if}

{#each magias.grupos as { titulo, itens } (titulo)}
  <h4>{titulo}</h4>
  <ul>
    {#each itens as magia (magia.id)}
      <li aria-label={magia.nome}>
        {@render nomeDaMagia(magia.id, magia.nome)}
        <span class="detalhe">{magia.detalhe}</span>
        {#if magia.preparada !== null}
          <label>
            <input
              type="checkbox"
              checked={magia.preparada}
              onchange={({ currentTarget }) =>
                mudar({ [magia.id]: { preparada: currentTarget.checked } })}
            />
            Preparada
          </label>
        {/if}
        <button
          type="button"
          class="icone"
          aria-label={`Retirar ${magia.nome} das magias`}
          title="Retirar das magias"
          onclick={() => retirar(magia)}
        >
          <Icone nome="fechar" />
        </button>
        {#each magia.avisos as aviso (aviso)}<p class="aviso inteira">{aviso}</p>{/each}
      </li>
    {/each}
  </ul>
{/each}
{#if erro}<p class="aviso" role="alert">{erro}</p>{/if}

<EscolhaDeMagias
  bind:this={escolha}
  bind:aberta={escolhendo}
  {id}
  temEspacos={conjuracao.espacos.length > 0}
  aoMarcar={(magia, marcada) => mudar({ [magia]: marcada ? {} : null })}
/>

{#if ficha.magiasConcedidas.length > 0}
  <h4>Magias concedidas</h4>
  <p class="discreto">Vêm da raça, da classe, de um talento ou de um item, e não contam nos limites.</p>
  <ul>
    {#each ficha.magiasConcedidas as { id: magia, nome, forma, origem }, indice (indice)}
      <li>
        {@render nomeDaMagia(magia, nome)}
        <span class="detalhe">{forma} ({origem})</span>
      </li>
    {/each}
  </ul>
{/if}

<style>
  h4,
  p {
    margin: 0;
  }

  h4 {
    margin-top: 0.5rem;
  }

  .colunas {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
    align-items: start;
    gap: 0 1.5rem;
  }

  ul {
    display: grid;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem 1rem;
    padding-bottom: 0.5rem;
    border-bottom: 1px solid var(--divisoria);
  }

  .nome {
    flex: 1 1 8rem;
    min-width: 0;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .detalhe {
    flex: 1 1 6rem;
    min-width: 0;
  }

  label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    white-space: nowrap;
  }

  .icone {
    padding: 0.375rem;
    border-color: transparent;
    background: none;
  }

  .inteira {
    flex-basis: 100%;
    min-width: 0;
  }

  .detalhe,
  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  .discreto strong {
    color: var(--texto);
  }
</style>
