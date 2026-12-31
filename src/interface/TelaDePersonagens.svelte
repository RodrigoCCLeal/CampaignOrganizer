<script lang="ts">
  import { INVENTARIO_DO_GRUPO, type TipoDePersonagem } from "../regras";
  import { lerEscolha, type FichaEscolhida } from "./escolha-da-ficha";
  import CompraDeLojista from "./CompraDeLojista.svelte";
  import Descanso from "./Descanso.svelte";
  import EscolhaDaFicha from "./EscolhaDaFicha.svelte";
  import { abrirCriacaoGuiada } from "./guia-da-criacao";
  import ListaDeItens from "./ListaDeItens.svelte";
  import { obterNavegacao } from "./navegacao.svelte";
  import { obterRegras } from "./regras";
  import TipoDoPersonagem from "./TipoDoPersonagem.svelte";
  import { tiposDePersonagem } from "./tipos-de-personagem";
  import XpDoGrupo from "./XpDoGrupo.svelte";

  const { acoes, ler } = obterRegras();
  const navegacao = obterNavegacao();
  const novo = navegacao.lembrar<{ tipo: TipoDePersonagem; nome: string }>("novo", {
    tipo: "npc",
    nome: "",
  });
  const ficha = navegacao.lembrar<FichaEscolhida>("ficha", {
    origem: "completa",
    inimigo: "",
    busca: "",
  });
  const filtro = navegacao.lembrar<{ tipo: TipoDePersonagem | ""; nome: string }>("filtro", {
    tipo: "",
    nome: "",
  });

  const personagens = $derived.by(() => {
    const { tipo, nome } = filtro;
    return ler((consultas) => consultas.personagens(tipo ? { tipo, nome } : { nome }));
  });
  const temAlgum = $derived(ler((consultas) => consultas.personagens()).length > 0);
  const pcs = $derived(
    ler((consultas) => consultas.personagens({ tipo: "pc" })).map(({ id }) => id),
  );
  const porXp = $derived(ler((consultas) => consultas.campanhaAberta())?.evolucao === "xp");
  const itens = $derived(
    personagens.map(({ id, nome, tipo }) => {
      const rotulo = tiposDePersonagem.find(({ valor }) => valor === tipo)?.rotulo ?? "";
      const xp = ler((consultas) => consultas.xp(id));
      const lojista = ler((consultas) => consultas.ehLojista(id));
      const detalhe = [rotulo, lojista && "Lojista", xp && `XP ${xp.escrito}`].filter(Boolean).join(", ");
      return { id, nome, detalhe };
    }),
  );

  let erro = $state("");

  function criar(evento: SubmitEvent): void {
    evento.preventDefault();
    const criacao = acoes.criarPersonagem({
      ...novo,
      ...(novo.tipo === "npc" && { ficha: lerEscolha(ficha) }),
    });
    erro = criacao.ok ? "" : criacao.erro.mensagem;
    if (!criacao.ok) return;
    novo.nome = "";
    ficha.busca = ficha.inimigo = "";
    navegacao.abrir("personagens", criacao.id);
    const usaCompleta = ler((consultas) => consultas.ficha(criacao.id))?.tipo === "completa";
    if (usaCompleta) abrirCriacaoGuiada(navegacao);
  }
</script>

<div class="tela">
  <header>
    <h1>Personagens</h1>
    <button type="button" onclick={() => navegacao.abrir("personagens", INVENTARIO_DO_GRUPO)}>
      Inventário do grupo
    </button>
  </header>

  <form onsubmit={criar}>
    <div class="linha">
      <label>
        Nome do novo Personagem
        <input type="text" bind:value={novo.nome} />
      </label>
      <TipoDoPersonagem tipo={novo.tipo} aoMudar={(tipo) => (novo.tipo = tipo)} />
    </div>
    {#if novo.tipo === "npc"}<EscolhaDaFicha escolha={ficha} />{/if}
    <button type="submit" class="principal">Criar Personagem</button>
  </form>
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}

  {#if pcs.length > 0}<Descanso ids={pcs} grupo />{/if}
  {#if pcs.length > 0 && porXp}<XpDoGrupo ids={pcs} />{/if}

  {#if temAlgum}
    <div class="filtros" role="group" aria-label="Filtros">
      <label>
        Mostrar
        <select bind:value={filtro.tipo}>
          <option value="">PCs e NPCs</option>
          {#each tiposDePersonagem as { valor, rotulo } (valor)}
            <option value={valor}>Só {rotulo}s</option>
          {/each}
        </select>
      </label>
      <label>
        Procurar pelo nome
        <input type="text" bind:value={filtro.nome} />
      </label>
    </div>
  {/if}

  {#if itens.length > 0}
    <ListaDeItens
      {itens}
      filtro={JSON.stringify(filtro)}
      aoAbrir={(id) => navegacao.abrir("personagens", id)}
    >
      {#snippet acao(id)}
        <CompraDeLojista {id} />
      {/snippet}
    </ListaDeItens>
  {:else if temAlgum}
    <p class="discreto" role="status">Nenhum Personagem corresponde aos filtros.</p>
  {:else}
    <p class="discreto">Esta Campanha ainda não tem Personagens.</p>
  {/if}
</div>

<style>
  .tela {
    display: grid;
    gap: 1.25rem;
    max-width: 60rem;
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.75rem 1rem;
  }

  h1 {
    flex: 1;
  }

  h1,
  .tela > .aviso {
    margin-bottom: 0;
  }

  form {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }

  form button {
    justify-self: start;
  }

  .linha {
    display: flex;
    align-items: end;
    gap: 1.25rem;
  }

  .filtros {
    display: grid;
    grid-template-columns: 12rem minmax(0, 1fr);
    gap: 0.75rem;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
