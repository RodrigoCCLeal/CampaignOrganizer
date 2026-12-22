import type { Biblioteca } from "./biblioteca";
import { ordemAlfabetica } from "./colecao";
import type { ItemProprio } from "./conteudo-proprio";
import { congelar } from "./imutavel";
import { mesmoJson, textosEm, trocarTextos } from "./json";
import { nomeDaCopia } from "./nome-da-copia";
import { chaveNaBiblioteca, idNaBiblioteca, singularDe } from "./tipos-da-biblioteca";

/** Um item de Conteúdo próprio que está no arquivo e, de outro jeito, neste computador. */
export interface ConteudoDiferente {
  readonly id: string;
  readonly nome: string;
  readonly nomeAqui: string;
  /** O tipo, como "Talento". */
  readonly detalhe: string;
}

/**
 * O que fazer com todos os diferentes. "substituir" muda o item em todas as Campanhas;
 * "manter-os-dois" traz o do arquivo como outro item, que só a Campanha importada usa.
 */
export type EscolhaDoConteudo = "manter" | "substituir" | "manter-os-dois";

export function conteudoDiferente(
  biblioteca: Biblioteca,
  recebidos: readonly ItemProprio[],
): readonly ConteudoDiferente[] {
  return recebidos
    .flatMap((item) => {
      const id = idNaBiblioteca(item);
      const daqui = biblioteca.proprio(id);
      if (!daqui || mesmoJson(daqui, item)) return [];
      return { id, nome: item.nome, nomeAqui: daqui.nome, detalhe: singularDe(item.tipo) };
    })
    .sort((a, b) => ordemAlfabetica.compare(a.nome, b.nome));
}

export interface ConteudoResolvido {
  /** Os itens a pôr na Biblioteca. */
  readonly itens: readonly ItemProprio[];
  /** O identificador que a Campanha importada deve usar no lugar deste. */
  readonly trocarId: (id: string) => string;
}

export function resolverConteudo(
  biblioteca: Biblioteca,
  recebidos: readonly ItemProprio[],
  escolha: EscolhaDoConteudo,
): ConteudoResolvido {
  const diferentes = new Set(conteudoDiferente(biblioteca, recebidos).map(({ id }) => id));
  const entra = (item: ItemProprio) => {
    const id = idNaBiblioteca(item);
    return !biblioteca.proprio(id) || (escolha === "substituir" && diferentes.has(id));
  };
  const chaves = new Map<string, string>();
  if (escolha === "manter-os-dois") {
    for (const chave of chavesQueMudam(recebidos, diferentes)) {
      chaves.set(chave, biblioteca.chaveNova());
    }
  }
  const trocarChave = (chave: string) => chaves.get(chave) ?? chave;

  const itens = recebidos
    .filter((item) => chaves.has(item.chave) || entra(item))
    .map((item) => {
      if (chaves.size === 0) return item;
      const dados = trocarTextos(item.dados, trocarChave);
      const chave = trocarChave(item.chave);
      // O nome diz qual é qual só onde já há um: um item novo fica como veio.
      const nome =
        chave !== item.chave && biblioteca.proprio(idNaBiblioteca(item))
          ? nomeDaCopia(item.nome, biblioteca.nomesDoTipo(item.tipo))
          : item.nome;
      return congelar({ ...item, chave, nome, dados } as ItemProprio);
    });
  return {
    itens,
    trocarId(id) {
      const chave = chaveNaBiblioteca(id);
      const nova = chave === null ? undefined : chaves.get(chave);
      // Só um identificador inteiro: um texto que apenas comece como um não é link.
      return nova !== undefined && id.endsWith(`:${chave}`) ? id.replace(/[^:]*$/, nova) : id;
    },
  };
}

/**
 * As dos diferentes e as de tudo o que os cita, mesmo igual: a subclasse que já está aqui é da
 * classe daqui, e não serviria à que veio.
 */
function chavesQueMudam(
  recebidos: readonly ItemProprio[],
  diferentes: ReadonlySet<string>,
): ReadonlySet<string> {
  const mudam = new Set(
    recebidos.filter((item) => diferentes.has(idNaBiblioteca(item))).map(({ chave }) => chave),
  );
  for (let antes = -1; antes !== mudam.size; ) {
    antes = mudam.size;
    for (const { chave, dados } of recebidos) {
      if ([...textosEm(dados)].some((texto) => mudam.has(texto))) mudam.add(chave);
    }
  }
  return mudam;
}
