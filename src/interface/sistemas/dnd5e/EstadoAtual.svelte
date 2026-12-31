<script lang="ts">
  import type { Condicao, EstadoDescrito, UsosDaFicha } from "../../../regras";
  import CampoDeNumero from "../../CampoDeNumero.svelte";
  import CaracteristicaDaFicha from "../../CaracteristicaDaFicha.svelte";
  import { obterNavegacao } from "../../navegacao.svelte";
  import { obterRegras } from "../../regras";
  import Descanso from "./Descanso.svelte";
  import UsosDoEstado from "./UsosDoEstado.svelte";

  /** O que muda em jogo na Ficha de um Personagem. */
  interface Props {
    id: string;
    estado: EstadoDescrito;
    /** Só a Ficha completa tem. */
    usos?: UsosDaFicha;
  }

  let { id, estado, usos }: Props = $props();

  const { acoes, ler } = obterRegras();
  const condicoes = $derived(ler((consultas) => consultas.condicoes()));
  /** A exaustão tem nível, em um campo próprio. */
  const semNivel = $derived(condicoes.filter(({ valor }) => valor !== "exausto"));
  const marcadas = $derived(condicoes.filter(({ valor }) => estado.condicoes.includes(valor)));
  const golpe = obterNavegacao().lembrar<{ quantidade: number | null }>("dano-ou-cura", {
    quantidade: null,
  });
  let erro = $state("");

  function aplicar(acao: "receberDano" | "receberCura"): void {
    const resultado = acoes[acao](id, golpe.quantidade ?? Number.NaN);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    // Em branco, um segundo clique não repete o dano.
    if (resultado.ok) golpe.quantidade = null;
  }

  function alternar(condicao: Condicao): void {
    const marcadas = estado.condicoes;
    acoes.alterarEstado(id, {
      condicoes: marcadas.includes(condicao)
        ? marcadas.filter((outra) => outra !== condicao)
        : [...marcadas, condicao],
    });
  }
</script>

<section aria-label="Estado atual">
  <div class="pv">
    <CampoDeNumero
      rotulo={estado.pvMaximos === null ? "PV atuais" : `PV atuais, de ${estado.pvMaximos}`}
      valor={estado.pvAtuais}
      maximo={estado.pvMaximos ?? undefined}
      aoMudar={(pvAtuais) => acoes.alterarEstado(id, { pvAtuais: pvAtuais ?? Number.NaN })}
    />
    <CampoDeNumero
      rotulo="PV temporários"
      valor={estado.pvTemporarios}
      aoMudar={(pvTemporarios) =>
        acoes.alterarEstado(id, { pvTemporarios: pvTemporarios ?? Number.NaN })}
    />
    <div class="golpe" role="group" aria-label="Dano ou cura">
      <label>
        Dano ou cura
        <input type="number" min="0" bind:value={golpe.quantidade} />
      </label>
      <button type="button" onclick={() => aplicar("receberDano")}>Aplicar dano</button>
      <button type="button" onclick={() => aplicar("receberCura")}>Curar</button>
    </div>
  </div>
  {#if erro}<p class="aviso" role="alert">{erro}</p>{/if}
  <p class="discreto">
    O dano sai primeiro dos PV temporários, que não se somam: ao receber outros, fique com os antigos ou
    com os novos.
  </p>

  {#if usos}<Descanso ids={[id]} />{/if}
  {#if usos?.dadosDeVida}
    <UsosDoEstado {id} titulo="Dados de vida" usos={[usos.dadosDeVida]} />
  {/if}
  {#if usos && usos.espacos.length > 0}
    <UsosDoEstado {id} titulo="Espaços de magia" usos={usos.espacos} />
  {/if}
  {#if usos && usos.recursos.length > 0}
    <UsosDoEstado {id} titulo="Recursos" usos={usos.recursos} />
  {/if}

  <fieldset>
    <legend>Condições</legend>
    {#each semNivel as { valor, rotulo } (valor)}
      <label>
        <input
          type="checkbox"
          checked={estado.condicoes.includes(valor)}
          onchange={() => alternar(valor)}
        />
        {rotulo}
      </label>
    {/each}
  </fieldset>
  <div class="exaustao">
    <CampoDeNumero
      rotulo="Nível de exaustão, de 0 a 6"
      valor={estado.exaustao}
      maximo={6}
      aoMudar={(exaustao) => acoes.alterarEstado(id, { exaustao: exaustao ?? Number.NaN })}
    />
  </div>
  {#if marcadas.length > 0}
    <div>
      {#each marcadas as { valor, rotulo, texto } (valor)}
        <CaracteristicaDaFicha nome={rotulo} {texto} aberta />
      {/each}
      <p class="discreto">Textos do SRD 5.1. A licença está na tela da Biblioteca.</p>
    </div>
  {/if}
</section>

<style>
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
    padding: 0.75rem 1rem 1rem;
    border: 1px solid var(--divisoria);
    border-radius: 4px;
    background: var(--superficie);
  }

  .pv {
    display: flex;
    flex-wrap: wrap;
    align-items: start;
    gap: 1rem;
  }

  .pv > :global(div) {
    flex: 0 1 12rem;
  }

  .pv > .golpe {
    display: flex;
    flex: 1 1 22rem;
    flex-wrap: wrap;
    align-items: end;
    gap: 0.5rem;
  }

  .golpe label {
    flex: 0 1 9rem;
    width: auto;
  }

  fieldset {
    flex-wrap: wrap;
    gap: 0.375rem 1.25rem;
  }

  label {
    white-space: nowrap;
  }

  .exaustao {
    max-width: 14rem;
  }

  p {
    margin: 0;
  }

  .discreto {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }
</style>
