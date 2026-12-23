import { createContext, tick } from "svelte";
import type { AlvoDaRolagem, ModoDaRolagem, ResultadoDaRolagem, Rolagem } from "../regras";
import type { RegrasNaTela } from "./regras";

export const ID_DA_BANDEJA = "bandeja-de-rolagens";

/** O que está na bandeja de rolagens, a mesma em todas as telas. Nada disso é gravado. */
export class Rolador {
  readonly #regras: RegrasNaTela;
  #aberta = $state(false);
  #alvo = $state.raw<AlvoDaRolagem | null>(null);
  #resultado = $state.raw<ResultadoDaRolagem | null>(null);
  #modo = $state<ModoDaRolagem>("normal");
  #digitar = $state(false);
  #origemDoFoco: HTMLElement | null = null;
  #aoRolar: ((rolagem: Rolagem) => void) | undefined;

  constructor(regras: RegrasNaTela) {
    this.#regras = regras;
  }

  get aberta(): boolean {
    return this.#aberta;
  }

  /** A última pedida, que pode ser rolada de novo. */
  get alvo(): AlvoDaRolagem | null {
    return this.#alvo;
  }

  /** `null` enquanto os dados físicos não foram digitados. */
  get resultado(): ResultadoDaRolagem | null {
    return this.#resultado;
  }

  get modo(): ModoDaRolagem {
    return this.#modo;
  }

  /** O modo vale para as próximas rolagens, até o Mestre mudá-lo ou fechar a bandeja. */
  escolherModo(modo: ModoDaRolagem): void {
    this.#modo = modo;
    if (this.#digitar) this.#resultado = null;
  }

  /** Se o Mestre rola dados físicos e digita o que eles deram. */
  get digitar(): boolean {
    return this.#digitar;
  }

  escolherOrigem(digitar: boolean): void {
    this.#digitar = digitar;
    if (digitar) this.#resultado = null;
  }

  abrir(origem: HTMLElement): void {
    if (!this.#aberta) this.#origemDoFoco = origem;
    this.#aberta = true;
  }

  /**
   * Rola na hora ou, com dados físicos, pede os valores deles. `origem` é o botão clicado, e
   * `aoRolar` recebe cada resultado, para o que não é só para ver.
   */
  pedir(alvo: AlvoDaRolagem, origem: HTMLElement, aoRolar?: (rolagem: Rolagem) => void): void {
    // O foco que já está na bandeja não é origem: ela precisa devolvê-lo à tela.
    if (!origem.closest(`#${ID_DA_BANDEJA}`)) this.#origemDoFoco = origem;
    this.#aberta = true;
    this.#alvo = alvo;
    this.#aoRolar = aoRolar;
    this.#resultado = null;
    if (!this.#digitar) this.rolar();
    void tick().then(() => {
      // A bandeja tira altura da tela e poderia esconder o botão.
      origem.scrollIntoView({ block: "nearest" });
      if (this.#digitar) document.querySelector<HTMLElement>(`#${ID_DA_BANDEJA} .digitados input`)?.focus();
      // O resultado pode ter mudado o botão de lugar na lista.
      else if (document.activeElement === document.body) origem.focus({ preventScroll: true });
    });
  }

  /** Faz a última pedida, com o que os dados físicos deram ou com os do app. */
  rolar(digitados?: readonly number[]): void {
    const alvo = this.#alvo;
    if (!alvo) return;
    const preparo = this.#regras.ler((consultas) => consultas.rolagemPreparada(alvo));
    // O modo escolhido fica para a próxima que o aceitar: um dano não tem vantagem.
    const modo = preparo.ok && preparo.preparada.aceitaVantagem ? this.#modo : "normal";
    this.#resultado = this.#regras.acoes.rolar(alvo, { modo, ...(digitados && { digitados }) });
    if (this.#resultado.ok) this.#aoRolar?.(this.#resultado.rolagem);
  }

  /** Volta ao modo normal, para uma vantagem esquecida não valer depois, fora da vista. */
  fechar(): void {
    this.#aberta = false;
    this.#modo = "normal";
    const origem = this.#origemDoFoco;
    this.#origemDoFoco = null;
    void tick().then(() => {
      const destino = origem?.isConnected ? origem : document.querySelector("main");
      destino?.focus({ preventScroll: true });
    });
  }
}

/** `Estrutura.svelte` fornece; qualquer componente dela obtém com `obterRolador()`. */
export const [obterRolador, fornecerRolador] = createContext<Rolador>();
