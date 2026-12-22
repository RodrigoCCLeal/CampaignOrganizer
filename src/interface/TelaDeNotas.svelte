<script lang="ts">
  import ListaDeItens from "./ListaDeItens.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const lista = navegacao.lembrar("lista", { etiqueta: "", titulo: "" });

  const etiquetas = $derived(ler((consultas) => consultas.etiquetasDasNotas()));
  // A etiqueta lembrada pode ter saído da última Nota que a usava.
  const etiqueta = $derived(etiquetas.includes(lista.etiqueta) ? lista.etiqueta : "");
  const notas = $derived(ler((consultas) => consultas.notas(etiqueta ? { etiqueta } : {})));
  const itens = $derived(
    notas.map(({ id, titulo, etiquetas }) => ({ id, nome: titulo, detalhe: etiquetas.join(", ") })),
  );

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

  {#if itens.length > 0}
    <ListaDeItens {itens} filtro={etiqueta} aoAbrir={(id) => navegacao.abrir("notas", id)} />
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

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
