import { ordemAlfabetica } from "./colecao";
import { proximidade } from "./texto";
import type { TextoFormatado } from "./texto-formatado";

/** Os tipos de item que podem ser citados em um texto e citar outros. */
export type TipoDeItem = "nota" | "personagem" | "mapa";

/** O bastante para mostrar um link para um item e abri-lo. */
export interface ItemDaCampanha {
  readonly tipo: TipoDeItem;
  readonly id: string;
  readonly nome: string;
}

/** O Marcador em que um link está. */
export interface MarcadorDoLink {
  readonly id: string;
  readonly titulo: string;
}

/** Links que estão no mesmo lugar: direto no item ou em um Marcador dele. */
export interface OrigemDeLinks {
  readonly marcador?: MarcadorDoLink;
  readonly links: readonly string[];
}

/** Um item que tem um link para outro. Se o link está em um Marcador, o item é o Mapa. */
export interface Citacao extends ItemDaCampanha {
  readonly marcador?: MarcadorDoLink;
}

/** De onde vêm os itens de um tipo. `Colecao` é uma. */
export interface FonteDeItens {
  resumos(): readonly ItemDaCampanha[];
  resumo(id: string): ItemDaCampanha | null;
  /** Uma citação por lugar com um link para este item. */
  queCitam(id: string): readonly Citacao[];
}

const MAXIMO_DE_SUGESTOES = 8;

/** Liga os itens da Campanha entre si. As citações saem sempre dos links, sem ser gravadas. */
export class Links {
  readonly #fontes: readonly FonteDeItens[];

  constructor(fontes: readonly FonteDeItens[]) {
    this.#fontes = fontes;
  }

  item(id: string): ItemDaCampanha | null {
    for (const fonte of this.#fontes) {
      const item = fonte.resumo(id);
      if (item) return item;
    }
    return null;
  }

  nomeDoLink(id: string): string {
    return this.item(id)?.nome ?? "item não encontrado";
  }

  sugestoes(busca: string): readonly ItemDaCampanha[] {
    return this.#fontes
      .flatMap((fonte) => fonte.resumos())
      .flatMap((item) => {
        const distancia = proximidade(item.nome, busca);
        return distancia === null ? [] : [{ item, distancia }];
      })
      .sort((a, b) => a.distancia - b.distancia || porNome(a.item, b.item))
      .slice(0, MAXIMO_DE_SUGESTOES)
      .map(({ item }) => item);
  }

  citacoes(id: string): readonly Citacao[] {
    return this.#fontes
      .flatMap((fonte) => fonte.queCitam(id))
      .filter((item) => item.id !== id)
      .sort((a, b) => ordemAlfabetica.compare(tituloDe(a), tituloDe(b)));
  }

  textoPuro(texto: TextoFormatado): string {
    return texto
      .map(({ trechos }) =>
        trechos
          .map((trecho) => ("link" in trecho ? this.nomeDoLink(trecho.link) : trecho.texto))
          .join(""),
      )
      .join("\n");
  }
}

/** O que identifica a citação para o Mestre. */
function tituloDe({ nome, marcador }: Citacao): string {
  return marcador?.titulo ?? nome;
}

function porNome(a: ItemDaCampanha, b: ItemDaCampanha): number {
  return ordemAlfabetica.compare(a.nome, b.nome);
}
