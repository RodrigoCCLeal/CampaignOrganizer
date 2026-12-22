import type { Rascunho } from "../regras";

/**
 * O que está em um formulário, para `navegacao.lembrar`. O valor é trocado inteiro a
 * cada mudança: `EditorDeTexto` reconhece o próprio texto pela identidade do objeto.
 */
export class RascunhoNaTela {
  valor = $state.raw<Rascunho | null>(null);
}
