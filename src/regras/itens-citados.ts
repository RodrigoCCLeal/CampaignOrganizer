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

/**
 * Os itens da Biblioteca citados pela Campanha, também os ausentes. O que se soube de um
 * vale para qualquer arquivo e qualquer Campanha, porque o identificador é o mesmo em todas:
 * assim, recortar um link ausente de uma Nota e colá-lo em um Marcador não perde o nome.
 */
export class ItensCitados {
  readonly #naBiblioteca: (id: string) => ItemCitado | null;
  readonly #conhecidos = new Map<string, ItemCitado>();

  constructor(naBiblioteca: (id: string) => ItemCitado | null) {
    this.#naBiblioteca = naBiblioteca;
  }

  /** O que estava gravado em um arquivo que foi aberto. */
  lembrar(itens: readonly ItemCitado[]): void {
    for (const item of itens) this.#conhecidos.set(item.id, item);
  }

  /** O que gravar junto com estes links: cada item da Biblioteca uma vez. */
  entre(links: readonly string[]): readonly ItemCitado[] {
    const citados = [...new Set(links)].flatMap((id) => this.achar(id) ?? []);
    this.lembrar(citados);
    return citados;
  }

  /** `null` se não é da Biblioteca ou se nunca se soube nada dele. */
  achar(id: string): ItemCitado | null {
    return this.#naBiblioteca(id) ?? this.#conhecidos.get(id) ?? null;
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
