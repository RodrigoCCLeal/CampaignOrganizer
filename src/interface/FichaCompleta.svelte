<script lang="ts">
  import type { FichaCompletaDescrita, MudancaDaFichaCompleta, Opcao } from "../regras";
  import CampoDeNumero from "./CampoDeNumero.svelte";
  import EstadoAtual from "./EstadoAtual.svelte";
  import { obterRegras } from "./regras";
  import ValorCalculado from "./ValorCalculado.svelte";

  let { id, ficha }: { id: string; ficha: FichaCompletaDescrita } = $props();

  const { acoes, ler } = obterRegras();
  const opcoes = $derived(ler((consultas) => consultas.opcoesDaFichaCompleta(id)));
  const base = $props.id();
  let erro = $state("");

  function mudar(mudanca: MudancaDaFichaCompleta): void {
    const resultado = acoes.alterarFichaCompleta(id, mudanca);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
  }
</script>

{#snippet escolha<T extends string | number>(
  rotulo: string,
  lista: readonly Opcao<T>[],
  escolhida: T | null,
  aoMudar: (nova: T | null) => void,
)}
  <label>
    {rotulo}
    <select bind:value={() => escolhida, aoMudar}>
      <option value={null}>Escolha</option>
      {#each lista as { valor, rotulo } (valor)}
        <option value={valor}>{rotulo}</option>
      {/each}
    </select>
  </label>
{/snippet}

{#if ficha.descricao}<p><em>{ficha.descricao}</em></p>{/if}
{#each ficha.ausentes as ausente (ausente)}<p class="aviso">{ausente}</p>{/each}
{#if ficha.pendencias.length > 0}
  <div class="aviso informacao">
    <div>
      <p>Falta para a Ficha ficar pronta:</p>
      <ul>
        {#each ficha.pendencias as pendencia (pendencia)}<li>{pendencia}</li>{/each}
      </ul>
    </div>
  </div>
{/if}

{#if opcoes}
  <div class="escolhas">
    {@render escolha("Raça", opcoes.racas, ficha.escolhas.raca, (raca) => mudar({ raca }))}
    {#if opcoes.subRacas.length > 0}
      {@render escolha("Sub-raça", opcoes.subRacas, ficha.escolhas.subRaca, (subRaca) =>
        mudar({ subRaca }),
      )}
    {/if}
    {@render escolha("Classe", opcoes.classes, ficha.escolhas.classe, (classe) =>
      mudar({ classe }),
    )}
    {@render escolha("Nível", opcoes.niveis, ficha.escolhas.nivel, (nivel) => mudar({ nivel }))}
  </div>
{/if}
{#if erro}<p class="aviso" role="alert">{erro}</p>{/if}

<EstadoAtual {id} estado={ficha.estado} />

<section aria-labelledby={`${base}-principais`}>
  <h3 id={`${base}-principais`}>Valores principais</h3>
  <p class="discreto">Abra um valor para ver de onde ele vem.</p>
  <div class="colunas">
    {#each [ficha.pv, ficha.ca, ficha.iniciativa, ficha.proficiencia] as valor (valor.chave)}
      <ValorCalculado {valor} />
    {/each}
  </div>
</section>

<section aria-labelledby={`${base}-atributos`}>
  <h3 id={`${base}-atributos`}>Atributos e salvaguardas</h3>
  <p class="discreto">
    Digite cada valor como foi rolado ou distribuído, sem os aumentos da raça e da classe.
  </p>
  <div class="colunas atributos">
    {#each ficha.atributos as { atributo, nome, valor, modificador, salvaguarda } (atributo)}
      <div role="group" aria-label={nome}>
        <CampoDeNumero
          rotulo={`${nome}, valor digitado`}
          valor={ficha.escolhas.atributos[atributo]}
          aoMudar={(digitado) =>
            acoes.alterarFichaCompleta(id, { atributos: { [atributo]: digitado } })}
        />
        <ValorCalculado {valor} rotulo="Valor final" />
        <ValorCalculado valor={modificador} rotulo="Modificador" />
        <ValorCalculado valor={salvaguarda} rotulo="Salvaguarda" />
      </div>
    {/each}
  </div>
</section>

<section aria-labelledby={`${base}-pericias`}>
  <h3 id={`${base}-pericias`}>Perícias</h3>
  <div class="colunas">
    {#each ficha.pericias as valor (valor.chave)}<ValorCalculado {valor} />{/each}
  </div>
</section>

<section aria-labelledby={`${base}-fora`}>
  <h3 id={`${base}-fora`}>Ainda fora do cálculo</h3>
  <p class="discreto">
    A Ficha ainda não aplica o que está nesta lista, nem subclasse, antecedente, talentos, itens e
    magias. Um valor que algo da lista pode mudar aparece como “parcial”.
  </p>
  {#if ficha.foraDoCalculo.length > 0}
    <ul>
      {#each ficha.foraDoCalculo as { origem, texto }, indice (indice)}
        <li><strong>{origem}:</strong> {texto}</li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.5rem;
  }

  h3,
  p {
    margin: 0;
  }

  .escolhas {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
    gap: 1rem;
  }

  /* Uma opção de nome longo não pode alargar a tela. */
  label {
    grid-template-columns: minmax(0, 1fr);
    min-width: 0;
  }

  .colunas {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
    align-items: start;
    gap: 0 1.5rem;
  }

  .atributos {
    row-gap: 1.25rem;
  }

  ul {
    margin: 0;
    padding-left: 1.25rem;
    overflow-wrap: anywhere;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
