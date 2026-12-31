<script lang="ts">
  import { tick } from "svelte";
  import { foiParaUmDialogo } from "./foco";
  import { obterRegras } from "./regras";

  /**
   * O total, já com o bônus. Só vale ao sair do campo ou com Enter: a cada tecla, o Participante
   * mudaria de lugar na ordem.
   */
  interface Props {
    id: string;
    nome: string;
    valor: number | null;
  }

  let { id, nome, valor }: Props = $props();

  const { acoes, ler } = obterRegras();
  const ordem = $derived(ler((consultas) => consultas.combateNaTela()).ordem);

  /** `undefined` quando não há nada digitado para salvar. */
  let digitado = $state<number | null>();
  let erro = $state("");
  let campo: HTMLInputElement;

  function salvar(): boolean {
    if (digitado === undefined) return true;
    // Um texto que não é número chega em branco, e não pode apagar a iniciativa.
    const resultado = acoes.definirIniciativa(id, campo.validity.badInput ? NaN : digitado);
    erro = resultado.ok ? "" : resultado.erro.mensagem;
    if (resultado.ok) digitado = undefined;
    return resultado.ok;
  }

  function sair(evento: FocusEvent): void {
    // Um valor recusado volta ao que está salvo, mas espera se o Mestre só abriu a busca.
    if (!salvar() && !foiParaUmDialogo(evento)) digitado = undefined;
  }

  function aoTeclar(evento: KeyboardEvent): void {
    if (evento.key === "Enter") {
      salvar();
      // A linha pode ter mudado de lugar, e o foco se perde com isso.
      void tick().then(() => campo.focus({ preventScroll: true }));
    } else if (evento.key === "Escape" && digitado !== undefined) {
      digitado = undefined;
      erro = "";
    } else return;
    evento.preventDefault();
  }
</script>

<label class="campo">
  <span>{ordem.nome}</span>
  <input
    type="number"
    aria-label={ordem.de(nome)}
    bind:this={campo}
    bind:value={() => (digitado === undefined ? valor : digitado), (novo) => (digitado = novo ?? null)}
    onkeydown={aoTeclar}
    onblur={sair}
  />
</label>
{#if erro}<p class="aviso" role="alert">{erro}</p>{/if}

<style>
  .campo.campo {
    grid-template-columns: auto 4.5rem;
    align-items: center;
    width: auto;
  }

  span {
    color: var(--texto-discreto);
    font-size: 0.875rem;
  }

  .aviso {
    order: 1;
    flex-basis: 100%;
    margin: 0;
  }
</style>
