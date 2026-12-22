<script lang="ts">
  import { abrirMarcador } from "./abrir-marcador";
  import { obterBarra } from "./barra.svelte";
  import ListaDeItens from "./ListaDeItens.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import { tiposDeItem } from "./tipos-de-item";

  /** O item citado, de qualquer tipo. */
  let { id }: { id: string } = $props();

  const { ler } = obterRegras();
  const navegacao = obterNavegacao();
  const barra = obterBarra();
  const titulo = $props.id();
  const citacoes = $derived(ler((consultas) => consultas.citacoes(id)));
  const itens = $derived(
    citacoes.map(({ tipo, id, nome, marcador }) =>
      marcador
        ? { id: marcador.id, nome: marcador.titulo, detalhe: `Marcador no Mapa ${nome}` }
        : { id, nome, detalhe: tiposDeItem[tipo].rotulo },
    ),
  );

  function abrir(aberto: string): void {
    const achado = ler((consultas) => consultas.marcador(aberto));
    if (achado) {
      abrirMarcador(navegacao, barra, achado.mapa.id, achado.marcador);
      return;
    }
    const item = citacoes.find((citacao) => citacao.id === aberto);
    if (item) navegacao.abrir(tiposDeItem[item.tipo].tela, item.id);
  }
</script>

<section aria-labelledby={titulo}>
  <h2 id={titulo}>Citado em</h2>
  {#if itens.length > 0}
    <ListaDeItens {itens} aoAbrir={abrir} />
  {:else}
    <p>Nada tem um link para cá. Digite @ em um texto ou ligue um Marcador a este item.</p>
  {/if}
</section>

<style>
  h2,
  p {
    margin: 0 0 0.5rem;
  }

  p {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
