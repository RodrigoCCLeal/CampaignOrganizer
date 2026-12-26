<script lang="ts">
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import { descreverItem } from "./tipos-de-item";

  /** Os últimos itens que o Mestre abriu ou alterou, para voltar a eles. */
  const { ler } = obterRegras();
  const navegacao = obterNavegacao();
  const recentes = $derived(ler((consultas) => consultas.itensRecentes()));
  const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short" });
</script>

<section aria-labelledby="titulo-dos-recentes">
  <h2 id="titulo-dos-recentes">Itens recentes</h2>
  {#if recentes.length > 0}
    <ul>
      {#each recentes as item (item.id)}
        {const { rotulo, tela } = $derived(descreverItem(item))}
        <li>
          <button type="button" onclick={() => navegacao.abrir(tela, item.id)}>
            <strong>{item.nome}</strong>
            <span>{rotulo}</span>
            <span><time datetime={item.em}>{data.format(new Date(item.em))}</time></span>
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <p>
      O que você abrir ou alterar nesta Campanha aparece aqui: Personagens, Mapas, Notas, Encontros e
      itens da Biblioteca. Para começar, escolha uma tela no menu à esquerda ou procure um item com
      Ctrl+K.
    </p>
  {/if}
</section>

<style>
  h2 {
    margin: 0 0 0.75rem;
  }

  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  button {
    display: grid;
    align-content: start;
    gap: 0.25rem;
    width: 100%;
    height: 100%;
    text-align: left;
    overflow-wrap: anywhere;
  }

  p {
    max-width: 40rem;
    margin: 0;
  }

  p,
  span {
    color: var(--texto-discreto);
  }

  span {
    font-size: 0.875rem;
  }
</style>
