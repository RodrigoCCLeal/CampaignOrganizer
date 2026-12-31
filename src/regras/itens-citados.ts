import type { Sistema } from "./definicao-de-sistema";
import { ehObjeto } from "./formato";

/**
 * O que se guarda na Campanha de um item da Biblioteca que ela cita, para dizer qual é
 * quando ele não está neste computador.
 */
export interface ItemCitado {
  readonly id: string;
  readonly nome: string;
  /** O que o trazia. Ausente em Conteúdo próprio. */
  readonly pacote?: PacoteDoItem;
}

export interface PacoteDoItem {
  readonly id: string;
  readonly nome: string;
}

interface BibliotecaQueCita {
  readonly sistema: Sistema;
  citar(id: string): ItemCitado | null;
}

/**
 * Os itens da Biblioteca citados pela Campanha, também os ausentes. O que se soube de um
 * vale para qualquer arquivo e qualquer Campanha do mesmo Sistema, porque o identificador é o mesmo
 * em todas: assim, recortar um link ausente de uma Nota e colá-lo em um Marcador não perde o nome.
 */
export class ItensCitados {
  readonly #biblioteca: () => BibliotecaQueCita;
  /** Por Sistema: o mesmo identificador pode ser o de outro item em cada um. */
  readonly #porSistema = new Map<string, Map<string, ItemCitado>>();

  /** `biblioteca` é a da Campanha aberta. */
  constructor(biblioteca: () => BibliotecaQueCita) {
    this.#biblioteca = biblioteca;
  }

  get #conhecidos(): Map<string, ItemCitado> {
    const { id } = this.#biblioteca().sistema;
    const conhecidos = this.#porSistema.get(id) ?? new Map<string, ItemCitado>();
    this.#porSistema.set(id, conhecidos);
    return conhecidos;
  }

  /** O que estava gravado em um arquivo que foi aberto. */
  lembrar(itens: readonly ItemCitado[]): void {
    const conhecidos = this.#conhecidos;
    for (const item of itens) conhecidos.set(item.id, item);
  }

  /** O que gravar junto com estes links: cada item da Biblioteca uma vez. */
  entre(links: readonly string[]): readonly ItemCitado[] {
    const citados = [...new Set(links)].flatMap((id) => this.achar(id) ?? []);
    this.lembrar(citados);
    return citados;
  }

  /** `null` se não é da Biblioteca ou se nunca se soube nada dele. */
  achar(id: string): ItemCitado | null {
    return this.#biblioteca().citar(id) ?? this.#conhecidos.get(id) ?? null;
  }
}

export function ehItemCitado(valor: unknown): valor is ItemCitado {
  return (
    ehObjeto(valor) &&
    ehTexto(valor.id) &&
    ehTexto(valor.nome) &&
    (valor.pacote === undefined ||
      (ehObjeto(valor.pacote) && ehTexto(valor.pacote.id) && ehTexto(valor.pacote.nome)))
  );
}

function ehTexto(valor: unknown): boolean {
  return typeof valor === "string" && valor !== "";
}
