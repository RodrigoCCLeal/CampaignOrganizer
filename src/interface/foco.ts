/**
 * Para o `onblur` de um campo que desfaz um valor recusado: se o foco só foi para um diálogo, como
 * o da busca geral, ele volta ao campo, e o que o Mestre digitou ainda deve estar lá.
 */
export function foiParaUmDialogo({ target, relatedTarget }: FocusEvent): boolean {
  const dialogoDe = (alvo: EventTarget | null) =>
    alvo instanceof Element ? alvo.closest("dialog") : null;
  const destino = dialogoDe(relatedTarget);
  return destino !== null && destino !== dialogoDe(target);
}
