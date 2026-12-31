<script lang="ts">
  import DadosDigitados from "./DadosDigitados.svelte";
  import Icone from "./Icone.svelte";
  import { obterRegras } from "./regras";
  import { ID_DA_BANDEJA, obterRolador } from "./rolador.svelte";

  /** A última rolagem, a rolagem livre e o que vale para as próximas. Fica à vista em qualquer tela. */
  const { ler } = obterRegras();
  const rolador = obterRolador();
  const base = $props.id();

  const modos = $derived(ler((consultas) => consultas.modosDaRolagem()));
  const opcoes = $derived([{ valor: "normal", rotulo: "Normal" } as const, ...(modos?.opcoes ?? [])]);
  const acharModo = (modo: string) => modos?.opcoes.find(({ valor }) => valor === modo);
  const origens = [
    { digitar: false, rotulo: "Rolar no app" },
    { digitar: true, rotulo: "Digitar os dados" },
  ];

  let formula = $state("");
  let botaoDeRolar: HTMLButtonElement;

  const preparo = $derived.by(() => {
    const { alvo, modo } = rolador;
    return alvo && ler((consultas) => consultas.rolagemPreparada(alvo, modo));
  });
  const resultado = $derived(rolador.resultado);
  /** A de uma fórmula errada, por exemplo, já vem de `resultado` se ela foi rolada. */
  const erro = $derived.by(() => {
    if (resultado && !resultado.ok) return resultado.erro.mensagem;
    return preparo && !preparo.ok ? preparo.erro.mensagem : "";
  });

  function rolarLivre(evento: SubmitEvent): void {
    evento.preventDefault();
    rolador.pedir({ formula }, botaoDeRolar);
  }

  function digitar(valores: readonly number[]): boolean {
    rolador.rolar(valores);
    return rolador.resultado?.ok ?? false;
  }

  function aoTeclar(evento: KeyboardEvent): void {
    if (evento.key !== "Escape" || evento.defaultPrevented) return;
    evento.preventDefault();
    rolador.fechar();
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (Esc fecha a bandeja a partir de qualquer controle dentro dela) -->
<section id={ID_DA_BANDEJA} aria-labelledby={`${base}-titulo`} onkeydown={aoTeclar}>
  <header>
    <h2 id={`${base}-titulo`}>Rolagens</h2>
    <form class="livre" onsubmit={rolarLivre}>
      <label>
        Rolagem livre
        <input type="text" placeholder="2d6+3" autocomplete="off" spellcheck="false" bind:value={formula} />
      </label>
      <button type="submit" bind:this={botaoDeRolar}>Rolar</button>
    </form>
    <button
      type="button"
      class="fechar"
      aria-label="Fechar rolagens"
      title="Fechar rolagens"
      onclick={() => rolador.fechar()}
    >
      <Icone nome="fechar" />
    </button>
  </header>

  <div class="opcoes">
    <fieldset>
      <legend>Dados</legend>
      {#each origens as { digitar, rotulo } (rotulo)}
        <label>
          <input
            type="radio"
            name={`${base}-origem`}
            checked={rolador.digitar === digitar}
            onchange={() => rolador.escolherOrigem(digitar)}
          />
          {rotulo}
        </label>
      {/each}
    </fieldset>
    {#if modos}
      <fieldset>
        <legend>{modos.legenda}</legend>
        {#each opcoes as { valor, rotulo } (valor)}
          <label>
            <input
              type="radio"
              name={`${base}-modo`}
              checked={rolador.modo === valor}
              onchange={() => rolador.escolherModo(valor)}
            />
            {rotulo}
          </label>
        {/each}
      </fieldset>
    {/if}
  </div>

  {#if preparo?.ok}
    {const { de, rotulo, formula, campos, avisos, aceitaVantagem } = $derived(preparo.preparada)}
    <div class="pedida">
      <h3>
        {de === null ? rotulo : `${de}: ${rotulo}`}
        {#if rotulo !== formula}<span class="discreto">{formula}</span>{/if}
      </h3>
      {#if !rolador.digitar}
        <button type="button" onclick={() => rolador.rolar()}>
          {resultado ? "Rolar de novo" : "Rolar"}
        </button>
      {/if}
    </div>
    {#each avisos as aviso (aviso)}<p class="discreto">{aviso}</p>{/each}
    {const modo = $derived(acharModo(rolador.modo))}
    {#if modo && !aceitaVantagem}<p class="discreto">{modo.semEfeito}</p>{/if}
    {#if rolador.digitar}
      <!-- O que foi digitado para outra rolagem não serve a esta. -->
      {#key rolador.alvo}
        {#key rolador.modo}<DadosDigitados {campos} aoDigitar={digitar} />{/key}
      {/key}
    {/if}
  {/if}

  <div role="status">
    <!-- De novo a cada rolagem, para uma igual à anterior também ser percebida. -->
    {#key resultado}
      {#if resultado?.ok}
        {const { rolagem } = $derived(resultado)}
        {const modo = $derived(acharModo(rolagem.modo))}
        <div class="resultado">
          <strong class="total">{rolagem.total}</strong>
          <p>
            {#if modo}<span>{modo.noResultado}</span>{/if}
            {#each rolagem.dados as { dado, valores }, indice (indice)}
              <span>
                {dado}{rolagem.origem === "digitada" ? " (digitado)" : ""}:
                {#each valores as { valor, vale }, qual (qual)}{qual > 0 ? ", " : ""}{#if vale}<strong
                      >{valor}</strong
                    >{:else}<s>{valor}</s> (descartado){/if}{/each}
              </span>
            {/each}
            <span>Bônus: <strong>{rolagem.bonusEscrito}</strong></span>
            {#if rolagem.aviso}<span>{rolagem.aviso}</span>{/if}
          </p>
        </div>
      {/if}
    {/key}
  </div>
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
</section>

<style>
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    flex-shrink: 0;
    gap: 0.5rem;
    box-sizing: border-box;
    max-height: 60%;
    padding: 0.5rem 1rem 0.75rem;
    border-top: 1px solid var(--borda);
    background: var(--superficie);
    overflow-y: auto;
    overflow-wrap: anywhere;
  }

  header,
  .pedida {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .fechar {
    padding: 0.375rem;
  }

  h2,
  h3,
  p {
    margin: 0;
  }

  h3 {
    min-width: 0;
    font-size: 1.125rem;
  }

  .opcoes {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 0.5rem 1.5rem;
  }

  .livre {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: end;
    gap: 0.5rem;
  }

  .livre label {
    grid-template-columns: auto 8rem;
    align-items: center;
    width: auto;
  }

  fieldset {
    flex-wrap: wrap;
    gap: 0.25rem 1rem;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
    font-weight: 400;
  }

  .resultado {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .total {
    color: var(--destaque);
    font-family: "Alegreya", serif;
    font-size: 2.5rem;
    line-height: 1;
  }

  .resultado p {
    display: flex;
    flex-wrap: wrap;
    gap: 0.125rem 1rem;
    min-width: 0;
  }

  .aviso {
    margin: 0;
  }

  @media (prefers-reduced-motion: no-preference) {
    .total {
      animation: surgir 0.2s ease-out;
    }

    @keyframes surgir {
      from {
        transform: scale(0.7);
      }
    }
  }
</style>
