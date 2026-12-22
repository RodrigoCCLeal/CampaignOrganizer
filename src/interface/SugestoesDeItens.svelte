<script lang="ts" module>
  /** A sugestão marcada depois de uma seta; `null` se a tecla não muda isso. */
  export function andarNasSugestoes(tecla: string, marcada: number, total: number): number | null {
    if (tecla === "ArrowDown") return (marcada + 1) % total;
    if (tecla === "ArrowUp") return (marcada || total) - 1;
    return null;
  }
</script>

<script lang="ts">
  import type { ItemParaLigar } from "../regras";
  import { descreverItem } from "./tipos-de-item";

  interface Props {
    /** O campo aponta para este id e, em `aria-activedescendant`, para `<id>-<indice>`. */
    id: string;
    rotulo: string;
    itens: readonly ItemParaLigar[];
    marcada: number;
    aoEscolher: (item: string) => void;
  }

  let { id, rotulo, itens, marcada, aoEscolher }: Props = $props();
</script>

<!-- Fica em `--x` e `--y`, dentro do elemento posicionado mais próximo. -->
<ul {id} role="listbox" aria-label={rotulo}>
  {#each itens as item, indice (item.id)}
    <!-- svelte-ignore a11y_click_events_have_key_events (o teclado escolhe a partir do campo) -->
    <li
      id={`${id}-${indice}`}
      role="option"
      aria-selected={indice === marcada}
      onmousedown={(evento) => evento.preventDefault()}
      onclick={() => aoEscolher(item.id)}
    >
      {item.nome}
      <span>{descreverItem(item).rotulo}</span>
    </li>
  {/each}
</ul>

<style>
  ul {
    position: absolute;
    top: var(--y, 0);
    left: clamp(0px, var(--x, 0px), 100% - min(20rem, 100%));
    z-index: 2;
    box-sizing: border-box;
    width: min(20rem, 100%);
    margin: 0;
    padding: 0.25rem;
    border: 1px solid var(--borda);
    border-radius: 4px;
    background: var(--superficie);
    list-style: none;
  }

  li {
    display: flex;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.375rem 0.5rem;
    border-radius: 2px;
    overflow-wrap: anywhere;
    cursor: pointer;
  }

  li:hover,
  li[aria-selected="true"] {
    background: var(--selecionado);
  }

  li span {
    flex-shrink: 0;
    max-width: 55%;
    color: var(--texto-discreto);
    font-size: 0.875rem;
    text-align: right;
  }
</style>
