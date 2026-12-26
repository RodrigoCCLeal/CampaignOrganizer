<script lang="ts">
  import { onDestroy } from "svelte";
  import type { PreparoDoMapa } from "../regras";
  import ListaDeItens from "./ListaDeItens.svelte";
  import { escolherImagem } from "./nativo";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const novo = navegacao.lembrar("novo", { nome: "" });

  const mapas = $derived(ler((consultas) => consultas.mapas()));
  const itens = $derived(
    mapas.map(({ id, nome, largura, altura }) => ({
      id,
      nome,
      detalhe: `${largura} × ${altura} px${ler((c) => aviso(c.preparoDoMapa(id)))}`,
    })),
  );

  let ocupado = $state(false);
  let erro = $state("");
  let saiu = false;
  onDestroy(() => (saiu = true));

  function aviso(preparo: PreparoDoMapa): string {
    if (preparo.situacao === "falhou") return " · a imagem não pôde ser preparada";
    if (preparo.situacao !== "preparando" || preparo.andamento === null) return "";
    return ` · preparando a imagem (${Math.floor(preparo.andamento * 100)}%)`;
  }

  async function criar(evento: SubmitEvent): Promise<void> {
    evento.preventDefault();
    ocupado = true;
    erro = "";
    try {
      const imagem = await escolherImagem(ler((consultas) => consultas.extensoesDeMapa()));
      if (imagem === null) return;
      const criacao = await acoes.criarMapa({ nome: novo.nome, imagem });
      if (!criacao.ok) {
        erro = criacao.erro.mensagem;
        return;
      }
      novo.nome = "";
      // A cópia demora: o Mestre pode já estar em outra tela.
      if (!saiu) navegacao.abrir("mapas", criacao.id);
    } catch (motivo) {
      erro = `Houve um erro inesperado: ${motivo instanceof Error ? motivo.message : String(motivo)}`;
    } finally {
      ocupado = false;
    }
  }
</script>

<div class="tela">
  <h1>Mapas</h1>

  <form onsubmit={criar}>
    <label>
      Nome do novo Mapa (se ficar vazio, vale o do arquivo)
      <input type="text" bind:value={novo.nome} />
    </label>
    <button type="submit" class="principal" disabled={ocupado}>Criar Mapa com uma imagem…</button>
  </form>
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}

  {#if itens.length > 0}
    <ListaDeItens {itens} aoAbrir={(id) => navegacao.abrir("mapas", id)} />
  {:else}
    <p class="discreto">Esta Campanha ainda não tem Mapas.</p>
  {/if}
</div>

<style>
  .tela {
    display: grid;
    gap: 1.25rem;
    max-width: 60rem;
  }

  h1,
  .aviso {
    margin-bottom: 0;
  }

  form {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 1.25rem;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
