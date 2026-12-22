<script lang="ts">
  import { onMount, tick } from "svelte";
  import type { CopiaDeSeguranca } from "../regras";
  import Confirmacao from "./Confirmacao.svelte";
  import { obterRegras } from "./regras";

  type Restauravel = Extract<CopiaDeSeguranca, { problema: null }>;

  interface Props {
    pasta: string;
    /** A Campanha não abriu: as cópias são a saída, e não há um estado atual para ver. */
    naoAbriu?: boolean;
  }

  let { pasta, naoAbriu = false }: Props = $props();

  const { acoes, ler } = obterRegras();
  const limite = $derived(ler((consultas) => consultas.limiteDeCopias()));
  const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "medium" });
  const id = $props.id();

  /** `null` até a primeira leitura terminar. */
  let copias = $state.raw<readonly CopiaDeSeguranca[] | null>(null);
  let erro = $state("");
  let confirmacao = $state<Confirmacao>();
  let escolhida = $state.raw<Restauravel | null>(null);
  let restaurando = $state(false);
  let titulo: HTMLHeadingElement;

  let naTela = true;

  onMount(() => {
    void atualizar();
    return () => (naTela = false);
  });

  async function atualizar(): Promise<void> {
    const resultado = await acoes.listarCopias(pasta);
    copias = resultado.ok ? resultado.copias : [];
    // Ao não abrir a Campanha, a tela já diz o que houve com a pasta.
    if (!resultado.ok && !naoAbriu) erro = resultado.erro.mensagem;
  }

  function confirmar(copia: Restauravel): void {
    escolhida = copia;
    confirmacao?.abrir();
  }

  /** Dando certo, a tela inteira recomeça com a Campanha restaurada. */
  async function restaurar(): Promise<void> {
    if (!escolhida) return;
    restaurando = true;
    erro = "";
    try {
      const resultado = await acoes.restaurarCopia(pasta, escolhida.id);
      // Também recomeça se a restauração parar no meio: a Campanha fecha, e o aviso fica no topo.
      if (resultado.ok || !naTela) return;
      erro = resultado.erro.mensagem;
    } catch (motivo) {
      erro = `Houve um erro inesperado: ${motivo instanceof Error ? motivo.message : String(motivo)}`;
    } finally {
      restaurando = false;
    }
    confirmacao?.fechar();
    const origem = document.activeElement;
    await atualizar();
    await tick();
    if (!origem?.isConnected) titulo?.focus();
  }

  function contar(quantos: number, um: string, varios: string): string {
    return `${quantos} ${quantos === 1 ? um : varios}`;
  }

  function resumir({ notas, personagens, mapas, encontros }: Restauravel): string {
    return [
      contar(notas, "Nota", "Notas"),
      contar(personagens, "Personagem", "Personagens"),
      contar(mapas, "Mapa", "Mapas"),
      contar(encontros, "Encontro", "Encontros"),
    ].join(", ");
  }
</script>

<section aria-labelledby={`${id}-titulo`}>
  <h2 id={`${id}-titulo`} tabindex="-1" bind:this={titulo}>Cópias de segurança</h2>
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
  {#if copias?.length === 0}
    <p class="discreto">
      {naoAbriu ? "Não há cópias de segurança nesta pasta." : "Ainda não há cópias desta Campanha."}
    </p>
  {:else if copias}
    <p class="discreto">
      {#if naoAbriu}Restaure uma cópia para recuperar a Campanha.{/if}
      Ficam guardadas as {limite} cópias mais recentes. Uma é feita ao abrir a Campanha, se algo mudou
      desde a anterior. A última da lista é a primeira a sair, e uma cópia restaurada volta ao começo.
    </p>
    <ul>
      {#each copias as copia (copia.id)}
        <li>
          {#if copia.problema === null}
            <div>
              <strong>{data.format(new Date(copia.feitaEm))}</strong>
              <span class="discreto">{copia.nome} · {resumir(copia)}</span>
            </div>
            <button
              type="button"
              aria-label={`Restaurar a cópia de ${data.format(new Date(copia.feitaEm))}`}
              onclick={() => confirmar(copia)}
            >
              Restaurar…
            </button>
          {:else}
            <span class="discreto">{copia.problema}</span>
          {/if}
        </li>
      {/each}
    </ul>
    <p class="discreto">
      As cópias não incluem as imagens. Uma imagem apagada não volta: o item que a usava mostra um aviso no
      lugar dela.
    </p>
  {/if}
</section>

<Confirmacao
  bind:this={confirmacao}
  titulo={`Restaurar a cópia de ${escolhida ? data.format(new Date(escolhida.feitaEm)) : ""}?`}
  acao={restaurando ? "Restaurando…" : "Restaurar"}
  ocupado={restaurando}
  aoConfirmar={restaurar}
>
  {#if naoAbriu}
    <p>
      A Campanha volta a ser como era nessa cópia. Os arquivos atuais, que não abrem, ficam guardados na
      pasta da Campanha, fora das cópias.
    </p>
  {:else}
    <p>
      A Campanha inteira volta a ser como era nessa cópia. O estado atual fica guardado entre as cópias,
      para você poder voltar a ele. Se já houver {limite}, sai a última da lista que não seja a escolhida.
    </p>
  {/if}
  <p>
    As imagens não fazem parte das cópias: se uma foi apagada depois dessa data, ela não volta, e um Mapa
    sem a imagem não pode ser mostrado.
  </p>
</Confirmacao>

<style>
  section {
    display: grid;
    gap: 0.75rem;
    margin-bottom: 1rem;
  }

  section :is(h2, p) {
    margin: 0;
  }

  h2:focus-visible {
    outline: none;
  }

  ul {
    display: grid;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
    padding: 0.625rem 0.75rem;
    border: 1px solid var(--divisoria);
    border-radius: 4px;
    background: var(--superficie);
  }

  li div {
    display: grid;
    flex: 1 1 10rem;
    gap: 0.25rem;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
