<script lang="ts">
  import type { Atributo, FichaCompletaDescrita, MetodoDeDistribuicao } from "../../../regras";
  import CampoDeNumero from "../../CampoDeNumero.svelte";
  import CampoDeOpcao from "../../CampoDeOpcao.svelte";
  import { obterRegras } from "../../regras";
  import type { GuiaDaCriacao } from "./guia-da-criacao";

  /** Os valores dos atributos, por um dos métodos. Altera o próprio `guia`, que é reativo. */
  interface Props {
    id: string;
    ficha: FichaCompletaDescrita;
    guia: GuiaDaCriacao;
  }

  let { id, ficha, guia }: Props = $props();

  const { acoes, ler } = obterRegras();
  const grupo = $props.id();
  const metodos = ler((consultas) => consultas.metodosDeAtributos());
  let erro = $state("");

  function distribuir(metodo: MetodoDeDistribuicao, atributo: Atributo, valor: number | null): void {
    const resultado = acoes.distribuirAtributo(id, metodo, atributo, valor);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
  }
</script>

{#snippet final(atributo: Atributo)}
  {const daFicha = $derived(ficha.atributos.find((outro) => outro.atributo === atributo))}
  {#if daFicha}
    <p class="discreto">
      Na Ficha: <strong>{daFicha.valor.escrito}</strong>, modificador
      <strong>{daFicha.modificador.escrito}</strong>
    </p>
  {/if}
{/snippet}

<fieldset>
  <legend>Como dar os valores</legend>
  {#each metodos as { valor, rotulo } (valor)}
    <label>
      <input
        type="radio"
        name={grupo}
        checked={guia.metodo === valor}
        onchange={() => {
          guia.metodo = valor;
          erro = "";
        }}
      />
      {rotulo}
    </label>
  {/each}
</fieldset>

{#if guia.metodo === "digitados"}
  <p class="discreto">
    Digite cada valor como foi rolado, sem os aumentos da raça, da classe e dos talentos.
  </p>
  <div class="colunas">
    {#each ficha.atributos as { atributo, nome } (atributo)}
      <div>
        <CampoDeNumero
          rotulo={nome}
          valor={ficha.escolhas.atributos[atributo]}
          aoMudar={(digitado) =>
            acoes.alterarFichaCompleta(id, { atributos: { [atributo]: digitado } })}
        />
        {@render final(atributo)}
      </div>
    {/each}
  </div>
{:else}
  {const metodo = $derived(guia.metodo)}
  {const distribuicao = $derived(ler((consultas) => consultas.distribuicaoDeAtributos(id, metodo)))}
  {#if distribuicao}
    <p class="discreto">{distribuicao.explicacao}</p>
    {#if distribuicao.pontos}
      <p role="status">
        Pontos restantes:
        <strong>{distribuicao.pontos.restantes} de {distribuicao.pontos.total}</strong>
      </p>
    {/if}
    {#each distribuicao.avisos as aviso (aviso)}<p class="aviso">{aviso}</p>{/each}
    <div class="colunas">
      {#each distribuicao.atributos as { atributo, nome, valor, opcoes } (atributo)}
        <div>
          <CampoDeOpcao
            rotulo={nome}
            {opcoes}
            escolhida={valor}
            aoMudar={(novo) => distribuir(metodo, atributo, novo)}
          />
          {@render final(atributo)}
        </div>
      {/each}
    </div>
  {/if}
{/if}
{#if erro}<p class="aviso" role="alert">{erro}</p>{/if}

<style>
  fieldset {
    flex-wrap: wrap;
    gap: 0.5rem 1.5rem;
  }

  p {
    margin: 0;
  }

  .colunas {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
    align-items: start;
    gap: 1.25rem 1.5rem;
  }

  .colunas > div {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.375rem;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  .discreto strong {
    color: var(--texto);
  }
</style>
