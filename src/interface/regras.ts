import { createContext } from "svelte";
import { createSubscriber } from "svelte/reactivity";
import type { Acoes, Consultas, ModuloDeRegras } from "../regras";

/** O módulo de regras do jeito que os componentes usam. */
export interface RegrasNaTela {
  readonly acoes: Acoes;
  /**
   * Faz uma consulta que se refaz sozinha quando algo muda. Use dentro de
   * `$derived`: `const campanha = $derived(ler((c) => c.campanhaAberta()))`.
   */
  ler<T>(consulta: (consultas: Consultas) => T): T;
}

export function ligarNaTela(regras: ModuloDeRegras): RegrasNaTela {
  const acompanhar = createSubscriber((atualizar) => regras.observar(atualizar));
  return {
    acoes: regras.acoes,
    ler(consulta) {
      acompanhar();
      return consulta(regras.consultas);
    },
  };
}

/** `App.svelte` fornece; qualquer componente abaixo dele obtém com `obterRegras()`. */
export const [obterRegras, fornecerRegras] = createContext<RegrasNaTela>();
