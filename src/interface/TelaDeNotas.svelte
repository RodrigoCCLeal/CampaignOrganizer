<script lang="ts">
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const lista = navegacao.lembrar("lista", { etiqueta: "", titulo: "" });

  const etiquetas = $derived(ler((consultas) => consultas.etiquetasDasNotas()));
  // A etiqueta lembrada pode ter saído da última Nota que a usava.
  const etiqueta = $derived(etiquetas.includes(lista.etiqueta) ? lista.etiqueta : "");
  const notas = $derived(ler((consultas) => consultas.notas(etiqueta ? { etiqueta } : {})));

  let erro = $state("");

  function criar(evento: SubmitEvent): void {
    evento.preventDefault();
    const criacao = acoes.criarNota({ titulo: lista.titulo });
    erro = criacao.ok ? "" : criacao.erro.mensagem;
    if (!criacao.ok) return;
    lista.titulo = "";
    navegacao.abrir("notas", criacao.id);
  }
</script>

<div class="tela">
  <h1>Notas</h1>

  <form onsubmit={criar}>
    <label>
      Título da nova Nota
      <input type="text" bind:value={lista.titulo} />
    </label>
    <button type="submit" class="principal">Criar Nota</button>
  </form>
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}

  {#if etiquetas.length > 0}
    <label class="filtro">
      Mostrar
      <select bind:value={() => etiqueta, (escolhida) => (lista.etiqueta = escolhida)}>
        <option value="">Todas as Notas</option>
        {#each etiquetas as opcao (opcao)}
          <option value={opcao}>{opcao}</option>
        {/each}
      </select>
    </label>
  {/if}

  {#if notas.length > 0}
    <ul>
      {#each notas as nota (nota.id)}
        <li>
          <button type="button" onclick={() => navegacao.abrir("notas", nota.id)}>
            <strong>{nota.titulo}</strong>
            {#if nota.etiquetas.length > 0}<span>{nota.etiquetas.join(", ")}</span>{/if}
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="discreto">Esta Campanha ainda não tem Notas.</p>
  {/if}
</div>

<style>
  .tela {
    display: grid;
    gap: 1.25rem;
    max-width: 60rem;
  }

  h1,
  .tela > .aviso {
    margin-bottom: 0;
  }

  form {
    display: flex;
    align-items: end;
    gap: 0.75rem;
  }

  .filtro {
    max-width: 20rem;
  }

  ul {
    display: grid;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li button {
    display: grid;
    gap: 0.25rem;
    width: 100%;
    text-align: left;
    overflow-wrap: anywhere;
  }

  li span,
  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
