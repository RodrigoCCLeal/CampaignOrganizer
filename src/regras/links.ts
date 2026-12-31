import type { ItemDaBiblioteca } from "./biblioteca";
import type { FonteDaBusca } from "./busca";
import { ordemAlfabetica } from "./colecao";
import type { INVENTARIO_DO_GRUPO } from "./inventario-do-grupo";
import type { ItensCitados, PacoteDoItem } from "./itens-citados";
import type { GrupoDeRolagens } from "./rolagens";
import { proximidade } from "./texto";
import type { TextoFormatado } from "./texto-formatado";
import { ehDeConteudoProprio, type SecaoDoItem } from "./tipos-da-biblioteca";

/** Os tipos de item que podem ser citados em um texto e citar outros. */
export type TipoDeItem = "nota" | "personagem" | "mapa" | "encontro";

/** O bastante para mostrar um link para um item e abri-lo. */
export interface ItemDaCampanha {
  readonly tipo: TipoDeItem;
  readonly id: string;
  readonly nome: string;
}

/** Qualquer item a que um link leva: da Campanha aberta ou da Biblioteca. */
export type ItemParaLigar = ItemDaCampanha | ItemDaBiblioteca;

/** Uma informação curta, como "CA: 15". Os textos vão prontos para a tela. */
export interface DadoDoResumo {
  readonly rotulo: string;
  readonly valor: string;
}

/** O que cada tipo de item escolhe mostrar quando o Mestre o consulta sem sair de onde está. */
export interface ConteudoDoResumo {
  /** A linha abaixo do nome, como "Humanoide Pequeno, neutro e mau". */
  readonly descricao?: string;
  /** Na ordem em que devem aparecer. */
  readonly dados: readonly DadoDoResumo[];
  /** Referência relativa à pasta da Campanha. O arquivo pode ter sumido de lá. */
  readonly imagem: string | null;
  /** As que não são de uma característica, como as salvaguardas. Só no resumo de um Participante. */
  readonly rolagens?: readonly GrupoDeRolagens[];
  /** Grupos de características, como as ações. Ausente se o item não as tem. */
  readonly secoes?: readonly SecaoDoItem[];
  readonly texto: TextoFormatado;
  /** Para separá-lo das `secoes`, quando há. */
  readonly tituloDoTexto?: string;
  /** Na Biblioteca, a Referência e o que a licença do conteúdo exige mostrar. */
  readonly rodape?: readonly string[];
}

export type Resumo = ItemParaLigar & ConteudoDoResumo;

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

/** Um item da Campanha ou, com `marcador`, um Marcador dele: o item é o Mapa. */
export interface ItemOuMarcador extends ItemDaCampanha {
  readonly marcador?: MarcadorDoLink;
}

/** O Inventário do grupo cita os itens que tem, mas não é um item: nenhum link leva a ele. */
export interface CitacaoDoGrupo {
  readonly tipo: typeof INVENTARIO_DO_GRUPO;
  readonly id: typeof INVENTARIO_DO_GRUPO;
  readonly nome: string;
}

/** O que tem um link para um item. */
export type Citacao = ItemOuMarcador | CitacaoDoGrupo;

/** O que tem links para outros itens. */
export interface FonteDeCitacoes {
  /** Uma citação por lugar com um link para este item. */
  queCitam(id: string): readonly Citacao[];
  /** A Biblioteca mudou: grava de novo o que se guarda dos itens dela, se for outro. */
  atualizarCitados(): void;
}

/** De onde vêm os itens de um tipo. `Colecao` é uma. */
export interface FonteDeItens extends FonteDaBusca, FonteDeCitacoes {
  itens(): readonly ItemDaCampanha[];
  item(id: string): ItemDaCampanha | null;
  resumo(id: string): Resumo | null;
  /** Passa a chamar `aoAlterar` com os itens que o Mestre criar ou alterar. */
  acompanharAlteracoes(aoAlterar: (ids: readonly string[]) => void): void;
}

/** Quais itens podem ser sugeridos. Sem nenhuma condição, todos. */
export interface CondicoesDasSugestoes {
  readonly exceto?: readonly string[];
  readonly serve?: (item: ItemParaLigar) => boolean;
}

/** O que os links usam da Biblioteca. Ela não cita ninguém: os textos dela não têm links. */
export interface BibliotecaParaLinks {
  item(id: string): ItemDaBiblioteca | null;
  resumo(id: string): Resumo | null;
  temPacote(id: string): boolean;
  /** Do identificador de um item dela, esteja lá ou não; `null` se não é o de um. */
  chaveDe(id: string): string | null;
  /** Até `maximo`, do nome mais próximo da busca para o menos. */
  sugestoes(
    busca: string,
    condicoes: CondicoesDasSugestoes,
    maximo: number,
  ): readonly ItemDaBiblioteca[];
}

/** Por que um link não abre nada, e o que fazer. */
export interface AvisoDoLink {
  /** `ausente` é o item da Biblioteca que não está neste computador. */
  readonly situacao: "excluido" | "ausente";
  readonly mensagem: string;
}

interface ItemAusente {
  /** A chave, se nada foi gravado sobre ele. */
  readonly nome: string;
  readonly proprio: boolean;
  readonly pacote: PacoteDoItem | null;
}

const ITEM_EXCLUIDO = "item excluído";
export const MAXIMO_DE_SUGESTOES = 8;
/** Lugares que a Campanha deixa à Biblioteca quando as duas têm muitos itens com o nome. */
const RESERVA_DA_BIBLIOTECA = 3;

/** Liga os itens da Campanha entre si e aos da Biblioteca. As citações saem sempre dos links, sem ser gravadas. */
export class Links {
  readonly #fontes: readonly FonteDeItens[];
  /** As `#fontes` e o Inventário do grupo. */
  readonly #fontesDeCitacoes: readonly FonteDeCitacoes[];
  readonly #bibliotecaAtual: () => BibliotecaParaLinks;
  readonly #citados: ItensCitados;

  /** Uma fonte por tipo, para nenhum ficar de fora ao ser criado. */
  constructor(
    fontes: Readonly<Record<TipoDeItem, FonteDeItens>>,
    inventarioDoGrupo: FonteDeCitacoes,
    /** A da Campanha aberta. */
    bibliotecaAtual: () => BibliotecaParaLinks,
    citados: ItensCitados,
  ) {
    this.#fontes = Object.values(fontes);
    this.#fontesDeCitacoes = [...this.#fontes, inventarioDoGrupo];
    this.#bibliotecaAtual = bibliotecaAtual;
    this.#citados = citados;
  }

  get #biblioteca(): BibliotecaParaLinks {
    return this.#bibliotecaAtual();
  }

  item(id: string): ItemParaLigar | null {
    return this.#procurar((fonte) => fonte.item(id)) ?? this.#biblioteca.item(id);
  }

  resumo(id: string): Resumo | null {
    return this.#procurar((fonte) => fonte.resumo(id)) ?? this.#biblioteca.resumo(id);
  }

  nomeDoLink(id: string): string {
    const item = this.item(id);
    if (item) return item.nome;
    const ausente = this.#ausente(id);
    if (!ausente) return ITEM_EXCLUIDO;
    const { nome, proprio, pacote } = ausente;
    if (proprio) return `${nome} (ausente: Conteúdo próprio)`;
    return pacote ? `${nome} (ausente: Pacote “${pacote.nome}”)` : `${nome} (ausente da Biblioteca)`;
  }

  /** `null` se o link leva a um item. */
  avisoDoLink(id: string): AvisoDoLink | null {
    if (this.item(id)) return null;
    const ausente = this.#ausente(id);
    return ausente
      ? { situacao: "ausente", mensagem: this.#explicar(ausente) }
      : {
          situacao: "excluido",
          mensagem: "Item excluído. Se ele ainda estiver na Lixeira, restaure-o para vê-lo de novo.",
        };
  }

  #explicar({ nome, proprio, pacote }: ItemAusente): string {
    const volta = "Se ele voltar, o link volta a funcionar.";
    if (proprio) {
      return `“${nome}” é Conteúdo próprio e não está na Biblioteca deste computador. ${volta}`;
    }
    const falta = `“${nome}” não está na Biblioteca deste computador.`;
    if (!pacote) return `${falta} ${volta}`;
    return this.#biblioteca.temPacote(pacote.id)
      ? `${falta} O Pacote “${pacote.nome}” importado aqui não traz este item. ${volta}`
      : `${falta} Ele vem do Pacote “${pacote.nome}”: importe-o, e o link volta a funcionar.`;
  }

  /** O que se sabe de um item da Biblioteca que não está nela; `null` se o link não é para uma. */
  #ausente(id: string): ItemAusente | null {
    const chave = this.#biblioteca.chaveDe(id);
    if (chave === null) return null;
    const citado = this.#citados.achar(id);
    return {
      nome: citado?.nome ?? chave,
      proprio: ehDeConteudoProprio(id),
      pacote: citado?.pacote ?? null,
    };
  }

  /** Para um texto sem links: só o nome, mesmo que o item não esteja aqui. */
  #nomeSemLink(id: string): string {
    return this.item(id)?.nome ?? this.#ausente(id)?.nome ?? ITEM_EXCLUIDO;
  }

  /** Primeiro os da Campanha, que são poucos perto dos milhares da Biblioteca. */
  sugestoes(busca: string, condicoes: CondicoesDasSugestoes = {}): readonly ItemParaLigar[] {
    const daCampanha = this.#daCampanha(busca, condicoes);
    const daBiblioteca = this.#biblioteca.sugestoes(busca, condicoes, MAXIMO_DE_SUGESTOES);
    // Sem nada digitado, os da Biblioteca seriam só os primeiros do alfabeto.
    const reserva = busca.trim() ? Math.min(daBiblioteca.length, RESERVA_DA_BIBLIOTECA) : 0;
    return [...daCampanha.slice(0, MAXIMO_DE_SUGESTOES - reserva), ...daBiblioteca].slice(
      0,
      MAXIMO_DE_SUGESTOES,
    );
  }

  #daCampanha(
    busca: string,
    { exceto = [], serve = () => true }: CondicoesDasSugestoes,
  ): readonly ItemDaCampanha[] {
    return this.#fontes
      .flatMap((fonte) => fonte.itens())
      .filter((item) => !exceto.includes(item.id) && serve(item))
      .flatMap((item) => {
        const distancia = proximidade(item.nome, busca);
        return distancia === null ? [] : [{ item, distancia }];
      })
      .sort((a, b) => a.distancia - b.distancia || porNome(a.item, b.item))
      .map(({ item }) => item);
  }

  citacoes(id: string): readonly Citacao[] {
    return this.#fontesDeCitacoes
      .flatMap((fonte) => fonte.queCitam(id))
      .filter((item) => item.id !== id)
      .sort((a, b) => ordemAlfabetica.compare(nomeDaCitacao(a), nomeDaCitacao(b)));
  }

  /** Quando a Biblioteca muda. */
  atualizarCitados(): void {
    for (const fonte of this.#fontesDeCitacoes) fonte.atualizarCitados();
  }

  /** Cada link vira o nome atual do item. */
  semLinks(texto: TextoFormatado): TextoFormatado {
    return texto.map((bloco) => ({
      ...bloco,
      trechos: bloco.trechos.map((trecho) => {
        if (!("link" in trecho)) return trecho;
        const { link, ...formatacao } = trecho;
        return { ...formatacao, texto: this.#nomeSemLink(link) };
      }),
    }));
  }

  textoPuro(texto: TextoFormatado): string {
    return texto
      .map(({ trechos }) =>
        trechos
          .map((trecho) => ("link" in trecho ? this.#nomeSemLink(trecho.link) : trecho.texto))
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

/** O que a identifica para o Mestre. */
export function nomeDaCitacao({ nome, marcador }: Pick<ItemOuMarcador, "nome" | "marcador">): string {
  return marcador?.titulo ?? nome;
}

function porNome(a: ItemDaCampanha, b: ItemDaCampanha): number {
  return ordemAlfabetica.compare(a.nome, b.nome);
}
