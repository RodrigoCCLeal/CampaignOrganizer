import { ehObjeto, interpretar, serializar, type Lido } from "./formato";
import type { Gravador } from "./gravador";
import { copiarParaCampanha } from "./imagens";
import type {
  Citacao,
  ConteudoDoResumo,
  FonteDeItens,
  ItemDaCampanha,
  OrigemDeLinks,
  Resumo,
  TipoDeItem,
} from "./links";
import type { Pasta, Portas } from "./portas";
import {
  nenhumaCampanhaAberta,
  sucesso,
  type Falha,
  type Resultado,
  type ResultadoDaCriacao,
} from "./resultado";

/** O que os itens da Campanha têm em comum. */
export interface Item {
  readonly id: string;
  /** Referência relativa à pasta da Campanha. O arquivo pode ter sumido de lá. */
  readonly imagem: string | null;
}

/** Como um tipo de item é guardado: um arquivo por tipo, na pasta da Campanha. */
export interface Formato<T extends Item> {
  readonly tipo: TipoDeItem;
  readonly arquivo: string;
  readonly versao: number;
  /** Nome da lista dentro do JSON. */
  readonly campo: string;
  /** Confere só o que é próprio do tipo; `id` e `imagem` são conferidos aqui. */
  readonly ehValido: (item: Readonly<Record<string, unknown>>) => boolean;
  /** Passa um item, ainda não conferido, de uma versão anterior para a atual. */
  readonly migrar?: (
    item: Readonly<Record<string, unknown>>,
    versao: number,
  ) => Readonly<Record<string, unknown>>;
  /** Para o aviso de gravação, como "as Notas". */
  readonly descricao: string;
  /** O nome pelo qual a lista é ordenada. */
  readonly nomeDe: (item: T) => string;
  /** Os links de todos os textos do item, separados pelo lugar em que estão. */
  readonly linksDe: (item: T) => readonly OrigemDeLinks[];
  /** O que mostrar do item na barra lateral. */
  readonly resumir: (item: T) => ConteudoDoResumo;
  readonly naoEncontrado: Falha;
}

export function interpretarItens<T extends Item>(
  { versao, campo, ehValido, migrar }: Formato<T>,
  texto: string,
): Lido<readonly T[]> {
  const lido = interpretar(texto, versao);
  if (lido.situacao !== "valido") return lido;

  const ehItem = (valor: unknown): valor is T =>
    ehObjeto(valor) &&
    typeof valor.id === "string" &&
    valor.id !== "" &&
    (valor.imagem === null || typeof valor.imagem === "string") &&
    ehValido(valor);
  const gravados = lido.conteudo[campo];
  if (!Array.isArray(gravados)) return { situacao: "danificado" };
  const itens =
    migrar && lido.versao < versao
      ? gravados.map((item) => (ehObjeto(item) ? migrar(item, lido.versao) : item))
      : gravados;
  if (!itens.every(ehItem)) return { situacao: "danificado" };
  const ids = new Set(itens.map(({ id }) => id));
  if (ids.size !== itens.length) return { situacao: "danificado" };
  return { situacao: "valido", conteudo: itens };
}

/** Os itens de um tipo na Campanha aberta. Toda mudança vale na hora e é gravada em segundo plano. */
export class Colecao<T extends Item> implements FonteDeItens {
  readonly #formato: Formato<T>;
  readonly #portas: Portas;
  readonly #gravador: Gravador;
  readonly #aoMudar: () => void;
  #pasta: Pasta | null = null;
  #lista: readonly T[] = [];

  constructor(formato: Formato<T>, portas: Portas, gravador: Gravador, aoMudar: () => void) {
    this.#formato = formato;
    this.#portas = portas;
    this.#gravador = gravador;
    this.#aoMudar = aoMudar;
  }

  /** Em ordem alfabética. */
  get lista(): readonly T[] {
    return this.#lista;
  }

  /** Passa a cuidar dos itens de outra Campanha; `null` quando nenhuma fica aberta. */
  trocarCampanha(pasta: Pasta | null, lista: readonly T[]): void {
    this.#pasta = pasta;
    this.#substituir(lista);
  }

  achar(id: string): T | null {
    return this.#lista.find((item) => item.id === id) ?? null;
  }

  itens(): readonly ItemDaCampanha[] {
    return this.#lista.map((item) => this.#identificar(item));
  }

  item(id: string): ItemDaCampanha | null {
    const item = this.achar(id);
    return item && this.#identificar(item);
  }

  resumo(id: string): Resumo | null {
    const item = this.achar(id);
    return item && { ...this.#identificar(item), ...this.#formato.resumir(item) };
  }

  queCitam(id: string): readonly Citacao[] {
    const { linksDe } = this.#formato;
    return this.#lista.flatMap((item) =>
      linksDe(item)
        .filter(({ links }) => links.includes(id))
        .map(({ marcador }) => ({ ...this.#identificar(item), ...(marcador && { marcador }) })),
    );
  }

  /** Como `achar`, para as ações: a falha já explica por que não dá para mudar o item. */
  localizar(id: string): { readonly ok: true; readonly item: T } | Falha {
    if (!this.#pasta) return nenhumaCampanhaAberta;
    const item = this.achar(id);
    return item ? { ok: true, item } : this.#formato.naoEncontrado;
  }

  acrescentar(montar: (id: string) => T): ResultadoDaCriacao {
    if (!this.#pasta) return nenhumaCampanhaAberta;
    const id = this.#portas.ids.novo();
    this.#gravar(this.#pasta, [...this.#lista, montar(id)]);
    return { ok: true, id };
  }

  /** Substitui o item de mesmo identificador. */
  trocar(novo: T): Resultado {
    if (!this.#pasta) return nenhumaCampanhaAberta;
    this.#gravar(this.#pasta, this.#lista.map((item) => (item.id === novo.id ? novo : item)));
    return sucesso;
  }

  /** A Campanha não pode ser trocada durante a cópia: use pela fila de ações. */
  async escolherImagem(id: string, origem: string): Promise<Resultado> {
    if (!this.#pasta) return nenhumaCampanhaAberta;
    if (!this.achar(id)) return this.#formato.naoEncontrado;
    const copia = await copiarParaCampanha(this.#portas, origem, this.#pasta);
    if (!copia.ok) return copia;

    // O item pode ter mudado durante a cópia.
    const atual = this.localizar(id);
    if (!atual.ok) return atual;
    return this.trocar({ ...atual.item, imagem: copia.imagem });
  }

  #identificar(item: T): ItemDaCampanha {
    const { tipo, nomeDe } = this.#formato;
    return { tipo, id: item.id, nome: nomeDe(item) };
  }

  #gravar(pasta: Pasta, lista: readonly T[]): void {
    this.#substituir(lista);
    const { arquivo, versao, campo, descricao } = this.#formato;
    this.#gravador.agendar({
      pasta,
      arquivo,
      conteudo: serializar(versao, { [campo]: this.#lista }),
      descricao,
    });
  }

  #substituir(lista: readonly T[]): void {
    const { nomeDe } = this.#formato;
    this.#lista = [...lista].sort((a, b) => ordemAlfabetica.compare(nomeDe(a), nomeDe(b)));
    this.#aoMudar();
  }
}

/** Sem separar maiúsculas e acentos, com "Sessão 2" antes de "Sessão 10". */
export const ordemAlfabetica = new Intl.Collator("pt-BR", { numeric: true });
