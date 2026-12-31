import type { FonteDaBusca, Procuravel } from "./busca";
import { ordemAlfabetica } from "./colecao";
import {
  camposDoItem,
  ConteudoProprio,
  copiarItem,
  desmontarItem,
  montarItem,
  type ItemProprio,
} from "./conteudo-proprio";
import {
  ehTipoDe,
  tipoDeItem,
  tiposDe,
  type Acervo,
  type BibliotecaDoSistema,
  type DefinicaoDeSistema,
  type Sistema,
  type TipoDeItem,
} from "./definicao-de-sistema";
import { completarChaves, emBranco, opcoesDe, type Campo, type Opcao, type Rascunho } from "./formulario";
import type { Gravador } from "./gravador";
import type { ItemCitado, PacoteDoItem } from "./itens-citados";
import { textosEm } from "./json";
import { MAXIMO_DE_SUGESTOES, type CondicoesDasSugestoes, type Resumo } from "./links";
import type { Portas } from "./portas";
import { nomeDaCopia } from "./nome-da-copia";
import type { Pacote } from "./pacote";
import {
  falha,
  sucesso,
  type Falha,
  type Resultado,
  type ResultadoDaCriacao,
} from "./resultado";
import { rolagemInexistente, type RolagemAchada } from "./rolagens";
import { acharPelosNomes, contem, simplificar } from "./texto";
import type { TextoFormatado } from "./texto-formatado";
import {
  chaveNaBiblioteca,
  ehChaveGerada,
  idNaBiblioteca,
  itensCitadosEm,
  PREFIXO_DO_PROPRIO,
  type ConteudoDoItem,
  type ItemGuardado,
  type Nomear,
  type TipoDaBiblioteca,
  type ValorDeFiltro,
} from "./tipos-da-biblioteca";

/** O bastante para mostrar um item da Biblioteca em uma lista e abri-lo. */
export interface ItemDaBiblioteca {
  /** O mesmo em qualquer Pacote que traga o item, porque vem do tipo e da chave dele. */
  readonly id: string;
  readonly tipo: TipoDaBiblioteca;
  readonly nome: string;
  /** Em inglês. */
  readonly nomeOriginal: string;
  /** De onde veio. No Conteúdo próprio, só se o Mestre o disse. */
  readonly livro: string | null;
  /** Se é Conteúdo próprio, em oposição ao Conteúdo base. */
  readonly proprio: boolean;
  /** O tipo e o que mais o distingue, como "Inimigo, ND 1/4". */
  readonly detalhe: string;
}

/** Tudo o que a tela mostra de um item. */
export interface DetalhesDoItem extends ItemDaBiblioteca, ConteudoDoItem {
  /** O livro e a página, como "Livro do Jogador, página 23"; `null` se não há. */
  readonly referencia: string | null;
  readonly texto: TextoFormatado;
  /** O que a licença do conteúdo exige mostrar; `null` se nada. */
  readonly atribuicao: string | null;
}

export interface AtribuicaoDePacote {
  readonly pacote: string;
  readonly texto: string;
}

export interface FiltroDaBiblioteca {
  /** Qualquer parte do nome, em português ou em inglês. */
  readonly busca?: string;
  readonly tipo?: TipoDaBiblioteca;
  readonly origem?: "base" | "proprio";
  readonly livro?: string;
  /**
   * Os filtros próprios de um tipo, pela chave que está em `OpcoesDeFiltro`, como
   * `{ nivel: 3 }`. Deixa só itens que têm todos eles.
   */
  readonly proprios?: Readonly<Record<string, ValorDeFiltro>>;
}

/** Só o que leva a algum item. */
export interface OpcoesDeFiltro {
  readonly tipos: readonly TipoNoFiltro[];
  readonly livros: readonly string[];
}

export interface TipoNoFiltro extends Opcao<TipoDaBiblioteca> {
  /** Os que só valem para itens deste tipo. */
  readonly filtros: readonly {
    readonly chave: string;
    readonly rotulo: string;
    readonly opcoes: readonly Opcao<ValorDeFiltro>[];
  }[];
}

/** Um item ainda sem o que depende dos nomes dos outros. */
interface Origem {
  readonly conteudo: ItemGuardado;
  readonly referencia: ItemProprio["referencia"];
  readonly atribuicao: string | null;
  /** `null` em Conteúdo próprio. */
  readonly pacote: PacoteDoItem | null;
  readonly proprio: ItemProprio | null;
}

interface Entrada extends Origem {
  readonly item: ItemDaBiblioteca;
  /** Em português e em inglês, já por `simplificar`: são milhares a comparar a cada tecla. */
  readonly nomesParaBusca: readonly string[];
}

/**
 * O conteúdo de um Sistema, comum a todas as Campanhas dele. O Conteúdo base só muda ao importar um
 * Pacote; o próprio, só quando o Mestre o altera.
 */
export class Biblioteca implements FonteDaBusca {
  readonly sistema: Sistema;
  readonly #doSistema: BibliotecaDoSistema;
  readonly #portas: Portas;
  readonly #aoMudar: () => void;
  readonly #proprio: ConteudoProprio;
  /** Do que mais vale para o que menos vale; `null` antes de serem carregados. */
  #pacotes: readonly Pacote[] | null = null;
  /** Em ordem alfabética, como `#entradas`. */
  #base: readonly Entrada[] = [];
  #entradas: readonly Entrada[] = [];
  #conteudos: readonly ItemGuardado[] = [];
  #porId: ReadonlyMap<string, Entrada> = new Map();
  #procuraveis: readonly Procuravel[] = [];
  /** O que o cadastro de um item vê desta Biblioteca. */
  readonly #acervo: Acervo = {
    item: (tipo, chave) => this.conteudo(idNaBiblioteca({ tipo, chave })),
    itens: () => this.itens(),
    citar: (tipo) => this.#opcoesPara(tipo),
    nomear: (tipo, chave, parte) => this.nomear(tipo, chave, parte),
  };
  /** O que um formulário oferece para citar, por tipo. Ele o pede a cada mudança do Mestre. */
  readonly #paraCitar = new Map<TipoDaBiblioteca, readonly Opcao<string>[]>();
  /** Os que um item pode citar, pelo identificador, já antes de haver `#porId`. */
  #citaveis: ReadonlyMap<string, ItemGuardado> = new Map();

  constructor(
    portas: Portas,
    gravador: Gravador,
    definicao: DefinicaoDeSistema,
    aoMudar: () => void,
  ) {
    this.sistema = definicao.sistema;
    this.#doSistema = definicao.biblioteca;
    this.#portas = portas;
    this.#aoMudar = aoMudar;
    this.#proprio = new ConteudoProprio(portas, gravador, definicao);
  }

  /** Só passa a valer com os Pacotes, em `receberPacotes`. */
  carregarProprio(): Promise<Resultado> {
    return this.#proprio.carregar();
  }

  /** Os deste Sistema, do que mais vale para o que menos vale. Com os mesmos de antes, nada muda. */
  receberPacotes(pacotes: readonly Pacote[]): void {
    const antes = this.#pacotes;
    if (antes?.length === pacotes.length && antes.every((pacote, i) => pacote === pacotes[i])) return;
    this.#pacotes = pacotes;
    const porId = new Map<string, Origem>();
    for (const { id: idDoPacote, nome, livro, atribuicao = null, itens } of pacotes) {
      const pacote = { id: idDoPacote, nome };
      for (const conteudo of itens) {
        const id = idNaBiblioteca(conteudo);
        const referencia = { livro, ...conteudo.referencia };
        if (porId.has(id)) continue;
        porId.set(id, { conteudo, referencia, atribuicao, pacote, proprio: null });
      }
    }
    const base = [...porId.values()];
    this.#juntarCitaveis(base);
    this.#base = base.map((origem) => this.#entrar(origem)).sort(porNome);
    this.#juntarProprio();
  }

  #juntarCitaveis(origens: readonly Origem[]): void {
    this.#citaveis = new Map(origens.map(({ conteudo }) => [idNaBiblioteca(conteudo), conteudo]));
  }

  /** Refaz o que depende do Conteúdo próprio. */
  #juntarProprio(): void {
    this.#paraCitar.clear();
    const proprias = this.#proprio.itens.map(
      (proprio): Origem => ({
        conteudo: proprio,
        referencia: proprio.referencia,
        atribuicao: proprio.atribuicao ?? null,
        pacote: null,
        proprio,
      }),
    );
    this.#juntarCitaveis([...this.#base, ...proprias]);
    // Só depois deles: o resumo de um item pode citar outro.
    this.#entradas = this.#completar([
      ...this.#base,
      ...proprias.map((origem) => this.#entrar(origem)).sort(porNome),
    ]).sort(porNome);
    this.#conteudos = this.#entradas.map(({ conteudo }) => conteudo);
    this.#porId = new Map(this.#entradas.map((entrada) => [entrada.item.id, entrada]));
    this.#procuraveis = this.#entradas.map(({ item, nomesParaBusca }) => ({
      achado: item,
      nomesParaBusca,
      distinguir: () =>
        [item.proprio && "Conteúdo próprio", item.livro].filter(Boolean).join(", "),
      detalhar: () => this.resumo(item.id)!,
    }));
    this.#aoMudar();
  }

  /** Com o que uns itens acrescentam aos outros. O `proprio` continua como o Mestre o escreveu. */
  #completar(entradas: readonly Entrada[]): Entrada[] {
    const completos = this.#doSistema.completar(entradas.map(({ conteudo }) => conteudo));
    return entradas.map((entrada, indice) => {
      const conteudo = completos[indice]!;
      return conteudo === entrada.conteudo ? entrada : { ...entrada, conteudo };
    });
  }

  #tipo(tipo: TipoDaBiblioteca): TipoDeItem {
    return tipoDeItem(this.#doSistema, tipo);
  }

  #entrar(origem: Origem): Entrada {
    const { conteudo, referencia, proprio } = origem;
    const item = Object.freeze({
      id: idNaBiblioteca(conteudo),
      tipo: conteudo.tipo,
      nome: conteudo.nome,
      nomeOriginal: conteudo.nomeOriginal,
      livro: referencia.livro ?? null,
      proprio: proprio !== null,
      detalhe: this.#tipo(conteudo.tipo).resumir(conteudo.dados, this.nomear),
    });
    const nomes = new Set([simplificar(conteudo.nome), simplificar(conteudo.nomeOriginal)]);
    return { ...origem, item, nomesParaBusca: [...nomes] };
  }

  /** O nome de um item pela chave; a própria chave, se ele não estiver aqui e ela disser algo. */
  readonly nomear: Nomear = (tipo, chave, parte) => {
    const item = this.#citaveis.get(idNaBiblioteca({ tipo, chave }));
    if (parte !== undefined) return this.#doSistema.nomearParte(item?.dados, parte);
    if (item) return item.nome;
    const conhecidos = this.#doSistema.nomesConhecidos[tipo] ?? {};
    if (Object.hasOwn(conhecidos, chave)) return conhecidos[chave]!;
    return ehChaveGerada(chave) ? "Item de Conteúdo próprio" : chave;
  };

  rascunhoNovo(tipo: TipoDaBiblioteca): Rascunho {
    return emBranco(this.formulario(tipo));
  }

  /** Com uma chave no que é novo e precisa de uma. O que já tem não muda. */
  completar(tipo: TipoDaBiblioteca, rascunho: Rascunho): Rascunho {
    return completarChaves(this.formulario(tipo), rascunho, () => this.chaveNova());
  }

  cadastrar(tipo: TipoDaBiblioteca, rascunho: Rascunho): ResultadoDaCriacao {
    const completo = this.completar(tipo, rascunho);
    const identidade = { tipo, chave: this.chaveNova() };
    const montado = montarItem(this.#doSistema, this.formulario(tipo), completo, identidade);
    return montado.ok ? this.#acrescentar(montado.item) : montado;
  }

  /** Por que nada pode ser cadastrado nem alterado; `null` se pode. */
  get impedimento(): string | null {
    return this.#proprio.impedimento?.erro.mensagem ?? null;
  }

  /** `null` se o item não é Conteúdo próprio. */
  rascunhoDe(id: string): Rascunho | null {
    const achado = this.#acharProprio(id);
    if (!achado.ok) return null;
    const { item } = achado;
    const dados = this.#doSistema.cadastro.abrir(item, this.#acervo);
    return desmontarItem(this.formulario(item.tipo), item, dados);
  }

  alterar(id: string, rascunho: Rascunho): Resultado {
    const achado = this.#acharProprio(id);
    if (!achado.ok) return achado;
    const { tipo } = achado.item;
    const completo = this.completar(tipo, rascunho);
    const montado = montarItem(this.#doSistema, this.formulario(tipo), completo, achado.item);
    if (!montado.ok) return montado;
    this.#proprio.trocar(achado.item, montado.item);
    this.#juntarProprio();
    return sucesso;
  }

  duplicar(id: string): ResultadoDaCriacao {
    const original = this.#porId.get(id);
    if (!original) return foraDaBiblioteca;
    const { conteudo } = original;
    const dados = this.#doSistema.cadastro.renovarChaves(conteudo, this.#acervo, () => this.chaveNova());
    const nome = nomeDaCopia(conteudo.nome, this.nomesDoTipo(conteudo.tipo));
    const renovado = { ...original, conteudo: { ...conteudo, dados } };
    return this.#acrescentar(copiarItem(renovado, this.chaveNova(), nome));
  }

  /** Um item de Conteúdo próprio; `null` se não há ou se é de um Pacote. */
  proprio(id: string): ItemProprio | null {
    return this.#porId.get(id)?.proprio ?? null;
  }

  nomesDoTipo(tipo: TipoDaBiblioteca): readonly string[] {
    return this.#entradas.filter(({ item }) => item.tipo === tipo).map(({ item }) => item.nome);
  }

  /** Os identificadores do que um item de Conteúdo próprio cita e que está na Biblioteca. */
  citadosPor({ dados }: ItemProprio): readonly string[] {
    // As chaves de Conteúdo próprio não se repetem nem entre tipos: servem em qualquer campo.
    const proprios = new Set(textosEm(dados));
    const { usaParteDe, camposQueCitam } = this.#doSistema;
    return [
      ...this.#proprio.itens
        .filter((item) => proprios.has(item.chave) || usaParteDe(dados, item.dados))
        .map(idNaBiblioteca),
      ...itensCitadosEm(dados, camposQueCitam).filter((id) => this.#porId.has(id)),
    ];
  }

  /** O mesmo que `ConteudoProprio.receber`, já valendo na Biblioteca. */
  receberProprios(itens: readonly ItemProprio[]): (() => void) | Falha {
    if (this.#proprio.impedimento) return this.#proprio.impedimento;
    const desfazer = this.#proprio.receber(itens);
    this.#juntarProprio();
    return () => {
      desfazer();
      this.#juntarProprio();
    };
  }

  /** Diferente da chave de qualquer item de Pacote, para um nunca tomar o lugar do outro. */
  chaveNova(): string {
    return `${PREFIXO_DO_PROPRIO}${this.#portas.ids.novo()}`;
  }

  #acrescentar(item: ItemProprio): ResultadoDaCriacao {
    if (this.#proprio.impedimento) return this.#proprio.impedimento;
    this.#proprio.acrescentar(item);
    this.#juntarProprio();
    return { ok: true, id: idNaBiblioteca(item) };
  }

  #acharProprio(id: string): { readonly ok: true; readonly item: ItemProprio } | Falha {
    const entrada = this.#porId.get(id);
    if (!entrada) return foraDaBiblioteca;
    return entrada.proprio ? { ok: true, item: entrada.proprio } : conteudoBase;
  }

  /** O `rascunho` é o de agora: um campo pode depender do que já está nos outros. */
  formulario(tipo: TipoDaBiblioteca, rascunho?: Rascunho): readonly Campo[] {
    return camposDoItem(this.#tipo(tipo).campos(rascunho?.dados, this.#acervo));
  }

  /** Os itens que outro pode citar, pela chave. */
  #opcoesPara(tipo: TipoDaBiblioteca): readonly Opcao<string>[] {
    const opcoes = this.#paraCitar.get(tipo) ?? this.#juntarOpcoes(tipo);
    this.#paraCitar.set(tipo, opcoes);
    return opcoes;
  }

  #juntarOpcoes(tipo: TipoDaBiblioteca): readonly Opcao<string>[] {
    const itens = this.#entradas
      .filter(({ item }) => item.tipo === tipo)
      .map(({ conteudo }) => ({ valor: conteudo.chave, rotulo: conteudo.nome }));
    const conhecidos = this.#doSistema.nomesConhecidos[tipo];
    if (!conhecidos) return itens;
    const ausentes = opcoesDe(conhecidos).filter(
      ({ valor }) => !itens.some((item) => item.valor === valor),
    );
    return [...itens, ...ausentes].sort((a, b) => ordemAlfabetica.compare(a.rotulo, b.rotulo));
  }

  listar({ busca = "", tipo, origem, livro, proprios = {} }: FiltroDaBiblioteca = {}): readonly ItemDaBiblioteca[] {
    return this.#entradas
      .filter(
        ({ item, conteudo }) =>
          (contem(item.nome, busca) || contem(item.nomeOriginal, busca)) &&
          (tipo === undefined || item.tipo === tipo) &&
          (origem === undefined || item.proprio === (origem === "proprio")) &&
          (livro === undefined || item.livro === livro) &&
          Object.entries(proprios).every(([chave, valor]) =>
            this.#valoresNoFiltro(conteudo, chave).includes(valor),
          ),
      )
      .map(({ item }) => item);
  }

  /** Vazio se o filtro não é do tipo do item. */
  #valoresNoFiltro({ tipo, dados }: ItemGuardado, chave: string): readonly ValorDeFiltro[] {
    return this.#tipo(tipo).filtros.find((filtro) => filtro.chave === chave)?.valores(dados) ?? [];
  }

  /** Como `chaveNaBiblioteca`, mas só para os tipos deste Sistema. */
  chaveDe(id: string): string | null {
    return ehTipoDe(this.#doSistema, id.split(":")[0]) ? chaveNaBiblioteca(id) : null;
  }

  item(id: string): ItemDaBiblioteca | null {
    return this.#porId.get(id)?.item ?? null;
  }

  temPacote(id: string): boolean {
    return this.#pacotes?.some((pacote) => pacote.id === id) ?? false;
  }

  /** O que a Campanha guarda de um item que cita, com o Pacote da versão que está valendo. */
  citar(id: string): ItemCitado | null {
    const entrada = this.#porId.get(id);
    if (!entrada) return null;
    const { item, pacote } = entrada;
    return { id, nome: item.nome, ...(pacote && { pacote }) };
  }

  /** Para um campo que cita itens. `exceto` são as chaves dos que ele já tem. */
  sugestoesParaCitar(
    { de, filtros = {} }: CampoQueCita,
    busca: string,
    exceto: readonly string[],
  ): readonly ItemDaBiblioteca[] {
    const serve = ({ id, tipo }: { readonly id: string; readonly tipo: string }) =>
      tipo === de &&
      Object.entries(filtros).every(([filtro, valor]) =>
        this.#valoresNoFiltro(this.conteudo(id)!, filtro).includes(valor),
      );
    const escolhidos = exceto.map((chave) => idNaBiblioteca({ tipo: de, chave }));
    return this.sugestoes(busca, { serve, exceto: escolhidos }, MAXIMO_DE_SUGESTOES);
  }

  /** O que um campo que cita itens mostra de um já escolhido. */
  itemCitado(tipo: TipoDaBiblioteca, chave: string): NomeCitado {
    return {
      nome: this.nomear(tipo, chave),
      ausente: !this.#porId.has(idNaBiblioteca({ tipo, chave })),
    };
  }

  /** Para um link: pelo nome em português ou em inglês. */
  sugestoes(
    busca: string,
    { exceto = [], serve = () => true }: CondicoesDasSugestoes,
    maximo: number,
  ): readonly ItemDaBiblioteca[] {
    // As entradas já estão em ordem alfabética.
    return acharPelosNomes(this.#entradas, busca)
      .map(({ item }) => item)
      .filter((item) => serve(item) && !exceto.includes(item.id))
      .slice(0, maximo);
  }

  procuraveis(): readonly Procuravel[] {
    return this.#procuraveis;
  }

  /** Para a barra lateral. */
  resumo(id: string): Resumo | null {
    const entrada = this.#porId.get(id);
    const detalhes = this.achar(id);
    if (!entrada || !detalhes) return null;
    const { descricao, texto, referencia, atribuicao } = detalhes;
    const { conteudo } = entrada;
    const { destacar, descrever } = this.#tipo(conteudo.tipo);
    const { dados, secoes } = (destacar ?? descrever)(conteudo.dados, this.nomear);
    const rodape = [referencia && `Referência: ${referencia}`, atribuicao].filter(
      (linha) => linha !== null,
    );
    return {
      ...entrada.item,
      ...(!entrada.item.detalhe.startsWith(descricao) && { descricao }),
      dados,
      secoes,
      tituloDoTexto: "Descrição",
      texto,
      rodape,
      imagem: null,
    };
  }

  achar(id: string): DetalhesDoItem | null {
    const entrada = this.#porId.get(id);
    if (!entrada) return null;
    const { item, conteudo, referencia, atribuicao, proprio } = entrada;
    return {
      ...item,
      ...this.#tipo(conteudo.tipo).descrever(conteudo.dados, this.nomear),
      referencia: escreverReferencia(referencia),
      texto: conteudo.texto,
      // A licença do SRD pede que se diga que houve mudança.
      atribuicao: atribuicao && proprio ? `${atribuicao} ${AVISO_DE_COPIA}` : atribuicao,
    };
  }

  /** Os dados de jogo de um item, para o cálculo das Fichas. */
  conteudo(id: string): ItemGuardado | null {
    return this.#porId.get(id)?.conteudo ?? null;
  }

  /** Os dados de jogo de todos, em ordem alfabética. */
  itens(): readonly ItemGuardado[] {
    return this.#conteudos;
  }

  /** `null` se o item não existir. */
  rolagem(id: string, chave: string): RolagemAchada | null {
    const item = this.conteudo(id);
    if (!item) return null;
    return this.#tipo(item.tipo).rolagem?.(item.dados, item.nome, chave) ?? rolagemInexistente;
  }

  /** A atribuição como veio do Pacote, para quem copia o item. */
  atribuicaoDe(id: string): string | null {
    return this.#porId.get(id)?.atribuicao ?? null;
  }

  /** Os que podem ser cadastrados, mesmo que ainda não haja nenhum. */
  tipos(): readonly Opcao<TipoDaBiblioteca>[] {
    return tiposDe(this.#doSistema).map((tipo) => ({ valor: tipo, rotulo: this.singularDe(tipo) }));
  }

  singularDe(tipo: TipoDaBiblioteca): string {
    return this.#tipo(tipo).singular;
  }

  /** Dos Pacotes carregados que exigem uma, na ordem em que foram carregados. */
  atribuicoes(): readonly AtribuicaoDePacote[] {
    return (this.#pacotes ?? []).flatMap(({ nome, atribuicao }) =>
      atribuicao === undefined ? [] : [{ pacote: nome, texto: atribuicao }],
    );
  }

  opcoes(): OpcoesDeFiltro {
    return {
      tipos: tiposDe(this.#doSistema).flatMap((tipo) => {
        const conteudos = this.#conteudos.filter((conteudo) => conteudo.tipo === tipo);
        if (conteudos.length === 0) return [];
        const { plural, filtros: proprios } = this.#tipo(tipo);
        const filtros = proprios.map(({ chave, rotulo, escrever, ordem }) => {
          const valores = conteudos.flatMap((conteudo) => this.#valoresNoFiltro(conteudo, chave));
          const opcoes = [...new Set(valores)].map((valor) => ({
            valor,
            rotulo: escrever(valor, this.nomear),
          }));
          return { chave, rotulo, opcoes: opcoes.sort(comparador(ordem)) };
        });
        return [{ valor: tipo, rotulo: plural, filtros }];
      }),
      livros: [...new Set(this.#entradas.flatMap(({ item }) => item.livro ?? []))].sort(
        ordemAlfabetica.compare,
      ),
    };
  }
}

/** O que um campo que cita itens diz deles: o tipo e os filtros da Biblioteca que devem ter. */
export type CampoQueCita = Pick<Extract<Campo, { readonly tipo: "item" | "itens" }>, "de" | "filtros">;

export interface NomeCitado {
  readonly nome: string;
  /** Não está na Biblioteca deste computador. */
  readonly ausente: boolean;
}

const AVISO_DE_COPIA = "Este item é uma cópia e pode ter sido alterado.";

export const foraDaBiblioteca = falha("item-nao-encontrado", "Este item não está mais na Biblioteca.");
const conteudoBase = falha(
  "conteudo-base",
  "Este item é Conteúdo base e não pode ser alterado. Duplique-o e altere a cópia.",
);

function comparador(ordem: readonly ValorDeFiltro[] | undefined) {
  return (a: Opcao<ValorDeFiltro>, b: Opcao<ValorDeFiltro>): number => {
    if (ordem) return ordem.indexOf(a.valor) - ordem.indexOf(b.valor);
    if (typeof a.valor === "number" && typeof b.valor === "number") return a.valor - b.valor;
    return ordemAlfabetica.compare(a.rotulo, b.rotulo);
  };
}

function porNome(a: Entrada, b: Entrada): number {
  return ordemAlfabetica.compare(a.item.nome, b.item.nome);
}

function escreverReferencia({ livro, pagina }: ItemProprio["referencia"]): string | null {
  const partes = [livro, pagina === undefined ? undefined : `página ${pagina}`];
  return partes.filter((parte) => parte !== undefined).join(", ") || null;
}
