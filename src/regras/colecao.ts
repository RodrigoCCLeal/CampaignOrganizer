import type { Procuravel } from "./busca";
import { ehObjeto, interpretar, serializar, type Lido } from "./formato";
import type { Gravador } from "./gravador";
import { copiarParaCampanha, mesmaImagem } from "./imagens";
import { ehItemCitado, type ItemCitado, type ItensCitados } from "./itens-citados";
import type {
  Citacao,
  ConteudoDoResumo,
  FonteDeItens,
  ItemDaCampanha,
  MarcadorDoLink,
  OrigemDeLinks,
  Resumo,
  TipoDeItem,
} from "./links";
import type { FonteDaLixeira, ItemApagado, ItemNaLixeira } from "./lixeira";
import type { Pasta, Portas } from "./portas";
import {
  falha,
  foraDaLixeira,
  nenhumaCampanhaAberta,
  sucesso,
  type Falha,
  type Resultado,
  type ResultadoDaCriacao,
} from "./resultado";
import { simplificar } from "./texto";
import type { TextoFormatado } from "./texto-formatado";

/** O que os itens da Campanha têm em comum. */
export interface Item {
  readonly id: string;
  /** Referência relativa à pasta da Campanha. O arquivo pode ter sumido de lá. */
  readonly imagem: string | null;
}

/** Um item inteiro, como estava ao ser excluído. */
interface Excluido<T extends Item> {
  /** Em ISO 8601. */
  readonly excluidoEm: string;
  readonly item: T;
}

/** O que há em um arquivo. Um item está sempre em só uma das listas. */
export interface ItensGuardados<T extends Item> {
  readonly itens: readonly T[];
  readonly lixeira: readonly Excluido<T>[];
  /** Os itens da Biblioteca citados nas duas listas: um pode não estar neste computador. */
  readonly citados: readonly ItemCitado[];
}

export const nadaGuardado: ItensGuardados<never> = { itens: [], lixeira: [], citados: [] };

/**
 * Como um tipo de item é guardado: um arquivo por tipo, na pasta da Campanha. Os
 * excluídos ficam no mesmo arquivo: assim, uma única gravação leva o item de uma
 * lista para a outra, e nenhuma falha o deixa nas duas ou em nenhuma.
 */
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
  /** O que o separa de outro de mesmo nome na busca geral; vazio se nada. Não pode ser demorado. */
  readonly distinguir: (item: T) => string;
  /** Os Marcadores do item, que a busca geral também encontra. Ausente se o tipo não os tem. */
  readonly marcadoresDe?: (
    item: T,
  ) => readonly { readonly marcador: MarcadorDoLink; readonly texto: TextoFormatado }[];
  /** O que mostrar do item na barra lateral. */
  readonly resumir: (item: T) => ConteudoDoResumo;
  readonly naoEncontrado: Falha;
}

export function interpretarItens<T extends Item>(
  { versao, campo, ehValido, migrar }: Pick<Formato<T>, "versao" | "campo" | "ehValido" | "migrar">,
  texto: string,
): Lido<ItensGuardados<T>> {
  const lido = interpretar(texto, versao);
  if (lido.situacao !== "valido") return lido;

  const ehItem = (valor: unknown): valor is T =>
    ehObjeto(valor) &&
    typeof valor.id === "string" &&
    valor.id !== "" &&
    (valor.imagem === null || typeof valor.imagem === "string") &&
    ehValido(valor);
  const ehExcluido = (valor: unknown): valor is Excluido<T> =>
    ehObjeto(valor) && ehData(valor.excluidoEm) && ehItem(valor.item);
  const atualizar = (item: unknown): unknown =>
    migrar && lido.versao < versao && ehObjeto(item) ? migrar(item, lido.versao) : item;

  const gravados = lido.conteudo[campo];
  // Os arquivos de antes da Lixeira e dos links para a Biblioteca não têm essas listas.
  const { lixeira: excluidos = [], citados = [] } = lido.conteudo;
  if (!Array.isArray(gravados) || !Array.isArray(excluidos)) return { situacao: "danificado" };
  if (!Array.isArray(citados) || !citados.every(ehItemCitado)) return { situacao: "danificado" };
  const itens = gravados.map(atualizar);
  const lixeira = excluidos.map((excluido) =>
    ehObjeto(excluido) ? { ...excluido, item: atualizar(excluido.item) } : excluido,
  );
  if (!itens.every(ehItem) || !lixeira.every(ehExcluido)) return { situacao: "danificado" };
  const todos = [...itens, ...lixeira.map(({ item }) => item)];
  if (new Set(todos.map(({ id }) => id)).size !== todos.length) return { situacao: "danificado" };
  return { situacao: "valido", conteudo: { itens, lixeira, citados } };
}

function ehData(valor: unknown): boolean {
  return typeof valor === "string" && !Number.isNaN(Date.parse(valor));
}

/** Os itens de um tipo na Campanha aberta. Toda mudança vale na hora e é gravada em segundo plano. */
export class Colecao<T extends Item> implements FonteDeItens, FonteDaLixeira {
  readonly #formato: Formato<T>;
  readonly #portas: Portas;
  readonly #gravador: Gravador;
  readonly #citados: ItensCitados;
  readonly #aoMudar: () => void;
  readonly #aoExcluir: (id: string) => void;
  #aoAlterar: (ids: readonly string[]) => void = () => undefined;
  #pasta: Pasta | null = null;
  /** Os itens da Biblioteca citados, como estão no arquivo ou a caminho dele. */
  #citadosGravados = "[]";
  #lista: readonly T[] = [];
  /** Refeito na primeira busca depois de uma mudança. */
  #procuraveis: readonly Procuravel[] | null = null;
  #lixeira: readonly Excluido<T>[] = [];
  /** Ainda está na Lixeira, mas já não vai para o disco. */
  #apagando: Excluido<T> | null = null;

  /** `aoExcluir` é para o que o tipo tiver em andamento por causa do item. */
  constructor(
    formato: Formato<T>,
    portas: Portas,
    gravador: Gravador,
    citados: ItensCitados,
    aoMudar: () => void,
    aoExcluir: (id: string) => void = () => undefined,
  ) {
    this.#formato = formato;
    this.#portas = portas;
    this.#gravador = gravador;
    this.#citados = citados;
    this.#aoMudar = aoMudar;
    this.#aoExcluir = aoExcluir;
  }

  acompanharAlteracoes(aoAlterar: (ids: readonly string[]) => void): void {
    this.#aoAlterar = aoAlterar;
  }

  /** Em ordem alfabética. */
  get lista(): readonly T[] {
    return this.#lista;
  }

  /** Passa a cuidar dos itens de outra Campanha; `null` quando nenhuma fica aberta. */
  trocarCampanha(pasta: Pasta | null, { itens, lixeira, citados }: ItensGuardados<T>): void {
    this.#pasta = pasta;
    this.#citados.lembrar(citados);
    this.#citadosGravados = JSON.stringify(citados);
    this.#substituir(itens, lixeira);
    this.atualizarCitados();
  }

  atualizarCitados(): void {
    if (!this.#pasta) return;
    if (JSON.stringify(this.#citar()) !== this.#citadosGravados) this.#agendar(this.#pasta);
  }

  /** O que se sabe agora dos itens da Biblioteca citados, também na Lixeira. */
  #citar(): readonly ItemCitado[] {
    const itens = [...this.#lista, ...this.#paraGravar().map(({ item }) => item)];
    const origens = itens.flatMap(this.#formato.linksDe);
    return this.#citados.entre(origens.flatMap(({ links }) => links));
  }

  /** A Lixeira sem o que está sendo apagado de vez. */
  #paraGravar(): readonly Excluido<T>[] {
    return this.#lixeira.filter((excluido) => excluido !== this.#apagando);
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

  procuraveis(): readonly Procuravel[] {
    const { distinguir, resumir, marcadoresDe = () => [] } = this.#formato;
    this.#procuraveis ??= this.#lista.flatMap((item) => {
      const achado = this.#identificar(item);
      return [
        {
          achado,
          nomesParaBusca: [simplificar(achado.nome)],
          distinguir: () => distinguir(item),
          detalhar: () => resumir(item),
        },
        ...marcadoresDe(item).map(({ marcador, texto }) => ({
          achado: { ...achado, marcador },
          nomesParaBusca: [simplificar(marcador.titulo)],
          distinguir: () => "",
          detalhar: () => ({ texto }),
        })),
      ];
    });
    return this.#procuraveis;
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
    this.#aoAlterar([id]);
    return { ok: true, id };
  }

  /** Substitui os itens de mesmo identificador, todos de uma vez. */
  trocar(...novos: readonly T[]): Resultado {
    const resultado = this.trocarSemAvisar(...novos);
    if (resultado.ok) this.#aoAlterar(novos.map(({ id }) => id));
    return resultado;
  }

  /** Para o que muda em um item como consequência de outra coisa, e não por o Mestre mexer nele. */
  trocarSemAvisar(...novos: readonly T[]): Resultado {
    if (!this.#pasta) return nenhumaCampanhaAberta;
    this.#gravar(this.#pasta, this.#lista.map((item) => novos.find(({ id }) => id === item.id) ?? item));
    return sucesso;
  }

  /** A Campanha não pode ser trocada durante a cópia: use pela fila de ações. */
  async escolherImagem(id: string, origem: string): Promise<Resultado> {
    if (!this.#pasta) return nenhumaCampanhaAberta;
    if (!this.achar(id)) return this.#formato.naoEncontrado;
    const copia = await copiarParaCampanha(this.#portas, origem, this.#pasta);
    if (!copia.ok) return copia;

    // O item pode ter mudado ou ido para a Lixeira durante a cópia.
    if (this.#naLixeira(id)) {
      const lixeira = this.#lixeira.map((excluido) =>
        excluido.item.id === id
          ? { ...excluido, item: { ...excluido.item, imagem: copia.imagem } }
          : excluido,
      );
      this.#gravar(this.#pasta, this.#lista, lixeira);
      return sucesso;
    }
    const atual = this.localizar(id);
    if (!atual.ok) return atual;
    return this.trocar({ ...atual.item, imagem: copia.imagem });
  }

  excluidos(): readonly ItemNaLixeira[] {
    return this.#lixeira.map(({ item, excluidoEm }) => ({ ...this.#identificar(item), excluidoEm }));
  }

  excluir(id: string): Resultado {
    const achado = this.localizar(id);
    if (!achado.ok) return achado;
    if (!this.#pasta) return nenhumaCampanhaAberta;
    this.#aoExcluir(id);
    const excluidoEm = this.#portas.relogio.agora().toISOString();
    this.#gravar(
      this.#pasta,
      this.#lista.filter((item) => item !== achado.item),
      [...this.#lixeira, { excluidoEm, item: achado.item }],
    );
    return sucesso;
  }

  restaurar(id: string): Resultado {
    if (!this.#pasta) return nenhumaCampanhaAberta;
    const excluido = this.#naLixeira(id);
    if (!excluido || excluido === this.#apagando) return foraDaLixeira;
    this.#gravar(
      this.#pasta,
      [...this.#lista, excluido.item],
      this.#lixeira.filter((outro) => outro !== excluido),
    );
    return sucesso;
  }

  /** Um por vez, e sem trocar de Campanha no meio: use pela fila de ações. */
  async apagarDeVez(id: string): Promise<ItemApagado | Falha> {
    const pasta = this.#pasta;
    if (!pasta) return nenhumaCampanhaAberta;
    if (!this.#naLixeira(id)) return foraDaLixeira;
    // Antes, o resto da pasta: a imagem só pode sair depois que o disco souber quem ainda
    // a usa, e a falha de outro arquivo não pode vir com este já gravado sem o item.
    const anteriores = await this.#gravador.concluir(pasta);
    // O Mestre pode ter restaurado o item enquanto isso.
    const excluido = this.#naLixeira(id);
    if (!excluido) return foraDaLixeira;
    if (!anteriores.ok) return this.#continuaNaLixeira(excluido, anteriores);

    this.#apagando = excluido;
    this.#agendar(pasta);
    const gravacao = await this.#gravador.concluir(pasta);
    this.#apagando = null;
    if (!gravacao.ok) {
      // O que ficou pendente não tem o item: sem isto, a próxima tentativa o apagaria.
      this.#agendar(pasta);
      return this.#continuaNaLixeira(excluido, gravacao);
    }
    this.#substituir(
      this.#lista,
      this.#lixeira.filter((outro) => outro.item.id !== id),
    );
    return { ok: true, imagem: excluido.item.imagem };
  }

  #continuaNaLixeira({ item }: Excluido<T>, { erro: { codigo, mensagem } }: Falha): Falha {
    return falha(codigo, `“${this.#formato.nomeDe(item)}” continua na Lixeira. ${mensagem}`);
  }

  usaImagem(imagem: string): boolean {
    const todos = [...this.#lista, ...this.#lixeira.map(({ item }) => item)];
    return todos.some((item) => item.imagem !== null && mesmaImagem(item.imagem, imagem));
  }

  #naLixeira(id: string): Excluido<T> | null {
    return this.#lixeira.find(({ item }) => item.id === id) ?? null;
  }

  #identificar(item: T): ItemDaCampanha {
    const { tipo, nomeDe } = this.#formato;
    return { tipo, id: item.id, nome: nomeDe(item) };
  }

  #gravar(pasta: Pasta, lista: readonly T[], lixeira = this.#lixeira): void {
    this.#substituir(lista, lixeira);
    this.#agendar(pasta);
  }

  #agendar(pasta: Pasta): void {
    const { arquivo, versao, campo, descricao } = this.#formato;
    const citados = this.#citar();
    this.#citadosGravados = JSON.stringify(citados);
    this.#gravador.agendar({
      pasta,
      arquivo,
      conteudo: serializar(versao, {
        [campo]: this.#lista,
        lixeira: this.#paraGravar(),
        citados,
      }),
      descricao,
    });
  }

  #substituir(lista: readonly T[], lixeira: readonly Excluido<T>[]): void {
    this.#lixeira = lixeira;
    this.#procuraveis = null;
    const { nomeDe } = this.#formato;
    this.#lista = [...lista].sort((a, b) => ordemAlfabetica.compare(nomeDe(a), nomeDe(b)));
    this.#aoMudar();
  }
}

/** Sem separar maiúsculas e acentos, com "Sessão 2" antes de "Sessão 10". */
export const ordemAlfabetica = new Intl.Collator("pt-BR", { numeric: true });
