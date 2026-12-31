<script lang="ts">
  import ListaDeItens from "./ListaDeItens.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import { obterTelas } from "./telas-do-sistema";

  const { acoes, ler } = obterRegras();
  const { detalhe } = obterTelas().encontro;
  const navegacao = obterNavegacao();
  const novo = navegacao.lembrar("novo", { nome: "" });

  const itens = $derived(
    ler((consultas) =>
      consultas.encontros().map(({ id, nome }) => {
        const descrito = consultas.encontroDescrito(id);
        return { id, nome, detalhe: descrito ? detalhe(descrito) : "" };
      }),
    ),
  );

  let erro = $state("");

  function criar(evento: SubmitEvent): void {
    evento.preventDefault();
    const criacao = acoes.criarEncontro({ nome: novo.nome });
    erro = criacao.ok ? "" : criacao.erro.mensagem;
    if (!criacao.ok) return;
    novo.nome = "";
    navegacao.abrir("encontros", criacao.id);
  }
</script>

<div class="tela">
  <h1>Encontros</h1>

  <form onsubmit={criar}>
    <label>
      Nome do novo Encontro
      <input type="text" bind:value={novo.nome} />
    </label>
    <button type="submit" class="principal">Criar Encontro</button>
  </form>
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}

  {#if itens.length > 0}
    <ListaDeItens {itens} aoAbrir={(id) => navegacao.abrir("encontros", id)} />
  {:else}
    <p class="discreto">Esta Campanha ainda não tem Encontros.</p>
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

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
