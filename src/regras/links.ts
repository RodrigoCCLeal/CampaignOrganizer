import { ordemAlfabetica } from "./colecao";
import { proximidade } from "./texto";
import type { TextoFormatado } from "./texto-formatado";
import type { SecaoDoItem } from "./tipos-da-biblioteca";

/** Os tipos de item que podem ser citados em um texto e citar outros. */
export type TipoDeItem = "nota" | "personagem" | "mapa";

/** O bastante para mostrar um link para um item e abri-lo. */
export interface ItemDaCampanha {
  readonly tipo: TipoDeItem;
  readonly id: string;
  readonly nome: string;
}

/** Uma informação curta, como "CA: 15". Os textos vão prontos para a tela. */
export interface DadoDoResumo {
  readonly rotulo: string;
  readonly valor: string;
}

/** O que cada tipo de item escolhe mostrar quando o Mestre o consulta sem sair de onde está. */
export interface ConteudoDoResumo {
  /** Na ordem em que devem aparecer. */
  readonly dados: readonly DadoDoResumo[];
  /** Referência relativa à pasta da Campanha. O arquivo pode ter sumido de lá. */
  readonly imagem: string | null;
  /** Grupos de características, como as ações. Ausente se o item não as tem. */
  readonly secoes?: readonly SecaoDoItem[];
  readonly texto: TextoFormatado;
}

export interface Resumo extends ItemDaCampanha, ConteudoDoResumo {}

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
  itens(): readonly ItemDaCampanha[];
  item(id: string): ItemDaCampanha | null;
  resumo(id: string): Resumo | null;
  /** Uma citação por lugar com um link para este item. */
  queCitam(id: string): readonly Citacao[];
}

const MAXIMO_DE_SUGESTOES = 8;

/** Liga os itens da Campanha entre si. As citações saem sempre dos links, sem ser gravadas. */
export class Links {
  readonly #fontes: readonly FonteDeItens[];

  /** Uma por tipo, para nenhum ficar de fora ao ser criado. */
  constructor(fontes: Readonly<Record<TipoDeItem, FonteDeItens>>) {
    this.#fontes = Object.values(fontes);
  }

  item(id: string): ItemDaCampanha | null {
    return this.#procurar((fonte) => fonte.item(id));
  }

  resumo(id: string): Resumo | null {
    return this.#procurar((fonte) => fonte.resumo(id));
  }

  nomeDoLink(id: string): string {
    return this.item(id)?.nome ?? "item excluído";
  }

  sugestoes(busca: string, exceto: readonly string[] = []): readonly ItemDaCampanha[] {
    return this.#fontes
      .flatMap((fonte) => fonte.itens())
      .filter(({ id }) => !exceto.includes(id))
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

  /** Cada link vira o nome atual do item. */
  semLinks(texto: TextoFormatado): TextoFormatado {
    return texto.map((bloco) => ({
      ...bloco,
      trechos: bloco.trechos.map((trecho) => {
        if (!("link" in trecho)) return trecho;
        const { link, ...formatacao } = trecho;
        return { ...formatacao, texto: this.nomeDoLink(link) };
      }),
    }));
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

  #procurar<T>(em: (fonte: FonteDeItens) => T | null): T | null {
    for (const fonte of this.#fontes) {
      const achado = em(fonte);
      if (achado) return achado;
    }
    return null;
  }
}

/** O que identifica a citação para o Mestre. */
function tituloDe({ nome, marcador }: Citacao): string {
  return marcador?.titulo ?? nome;
}

function porNome(a: ItemDaCampanha, b: ItemDaCampanha): number {
  return ordemAlfabetica.compare(a.nome, b.nome);
}
