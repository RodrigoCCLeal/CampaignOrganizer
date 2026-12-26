import type { FonteDaBusca, Procuravel } from "./busca";
import { todosOsEfeitosEm } from "./caracteristicas";
import { ordemAlfabetica } from "./colecao";
import { classesConjuradoras } from "./dnd5e";
import { ESCOLHA_SEM_NOME, type Nomear } from "./efeitos";
import {
  camposDoItem,
  ConteudoProprio,
  copiarItem,
  desmontarItem,
  montarItem,
  type ItemProprio,
} from "./conteudo-proprio";
import { semRepetir } from "./escrita";
import { estadoInicial } from "./estado-atual";
import type { FichaSimples } from "./ficha-simples";
import { completarChaves, emBranco, opcoesDe, type Campo, type Opcao, type Rascunho } from "./formulario";
import { ehObjeto } from "./formato";
import {
  acharReferencias,
  comChavesNovas,
  donosDasEscolhas,
  escolhasDeOutros,
  nomeDaEscolhaEm,
  temEscolha,
} from "./formulario-dos-efeitos";
import type { Gravador } from "./gravador";
import { congelar } from "./imutavel";
import type { ItemCitado, PacoteDoItem } from "./itens-citados";
import { textosEm } from "./json";
import { MAXIMO_DE_SUGESTOES, type CondicoesDasSugestoes, type Resumo } from "./links";
import type { Portas } from "./portas";
import { nomeDaCopia } from "./nome-da-copia";
import { ehChaveGerada, PREFIXO_DO_PROPRIO } from "./pacote";
import { Pacotes } from "./pacotes";
import {
  falha,
  juntar,
  sucesso,
  type Falha,
  type Resultado,
  type ResultadoDaCriacao,
  type ResultadoComMensagem,
} from "./resultado";
import { rolagemInexistente, type RolagemAchada } from "./rolagens";
import { rolagemDoInimigo } from "./rolagens-do-inimigo";
import { sistemas } from "./sistemas";
import { acharPelosNomes, contem, simplificar } from "./texto";
import type { TextoFormatado } from "./texto-formatado";
import {
  descrever,
  destacar,
  filtrosDe,
  idNaBiblioteca,
  itensCitadosNosDados,
  pluralDe,
  resumir,
  tiposDaBiblioteca,
  valoresNoFiltro,
  type ConteudoDoItem,
  type ItemGuardado,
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

/** O único Sistema que o aplicativo conhece. */
const SISTEMA = sistemas[0]!.id;

/**
 * O conteúdo do Sistema, comum a todas as Campanhas. O Conteúdo base só muda ao importar um
 * Pacote; o próprio, só quando o Mestre o altera.
 */
export class Biblioteca implements FonteDaBusca {
  readonly #portas: Portas;
  readonly #aoMudar: () => void;
  readonly #proprio: ConteudoProprio;
  readonly #pacotes: Pacotes;
  /** Em ordem alfabética, como `#entradas`. */
  #base: readonly Entrada[] = [];
  #entradas: readonly Entrada[] = [];
  #porId: ReadonlyMap<string, Entrada> = new Map();
  #procuraveis: readonly Procuravel[] = [];
  /** O que um formulário oferece para citar, por tipo. Ele o pede a cada mudança do Mestre. */
  readonly #paraCitar = new Map<TipoDaBiblioteca, readonly Opcao<string>[]>();
  /** Os que um item pode citar, pelo identificador, já antes de haver `#porId`. */
  #citaveis: ReadonlyMap<string, ItemGuardado> = new Map();

  constructor(portas: Portas, gravador: Gravador, aoMudar: () => void) {
    this.#portas = portas;
    this.#aoMudar = aoMudar;
    this.#pacotes = new Pacotes(portas);
    this.#proprio = new ConteudoProprio(portas, gravador, SISTEMA);
  }

  /** Um Pacote recusado não impede os outros, nem o Conteúdo próprio. */
  async carregar(): Promise<Resultado> {
    const proprio = await this.#proprio.carregar();
    const pacotes = await this.#pacotes.carregar();
    this.#juntarPacotes();
    return juntar(proprio, pacotes);
  }

  /** Na ordem das `origens`. Um Pacote recusado não impede os outros. */
  async importar(origens: readonly string[]): Promise<readonly ResultadoComMensagem[]> {
    const resultados: ResultadoComMensagem[] = [];
    for (const origem of origens) resultados.push(await this.#pacotes.importar(origem));
    if (resultados.some(({ ok }) => ok)) this.#juntarPacotes();
    if (origens.length === 1) return resultados;
    return resultados.map((resultado, indice) =>
      resultado.ok
        ? resultado
        : falha(resultado.erro.codigo, `${nomeDoArquivo(origens[indice]!)}: ${resultado.erro.mensagem}`),
    );
  }

  /** Refaz o que depende dos Pacotes. */
  #juntarPacotes(): void {
    const porId = new Map<string, Origem>();
    for (const { id: idDoPacote, nome, livro, atribuicao = null, itens } of this.#pacotes.lista) {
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
    this.#entradas = comAsListasDasClasses([
      ...this.#base,
      ...proprias.map((origem) => this.#entrar(origem)).sort(porNome),
    ]).sort(porNome);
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

  #entrar(origem: Origem): Entrada {
    const { conteudo, referencia, proprio } = origem;
    const item = Object.freeze({
      id: idNaBiblioteca(conteudo),
      tipo: conteudo.tipo,
      nome: conteudo.nome,
      nomeOriginal: conteudo.nomeOriginal,
      livro: referencia.livro ?? null,
      proprio: proprio !== null,
      detalhe: resumir(conteudo, this.nomear),
    });
    const nomes = new Set([simplificar(conteudo.nome), simplificar(conteudo.nomeOriginal)]);
    return { ...origem, item, nomesParaBusca: [...nomes] };
  }

  /** O nome de um item pela chave; a própria chave, se ele não estiver aqui e ela disser algo. */
  readonly nomear: Nomear = (tipo, chave, escolha) => {
    const item = this.#citaveis.get(idNaBiblioteca({ tipo, chave }));
    if (escolha !== undefined) return nomeDaEscolhaEm(item?.dados, escolha) ?? ESCOLHA_SEM_NOME;
    return (
      item?.nome ??
      (tipo === "classe" && Object.hasOwn(classesConjuradoras, chave)
        ? classesConjuradoras[chave]
        : undefined) ??
      (ehChaveGerada(chave) ? "Item de Conteúdo próprio" : chave)
    );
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
    const montado = montarItem(this.formulario(tipo), completo, { tipo, chave: this.chaveNova() });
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
    return desmontarItem(this.formulario(achado.item.tipo), achado.item, this.#herdadosPor(achado.item));
  }

  alterar(id: string, rascunho: Rascunho): Resultado {
    const achado = this.#acharProprio(id);
    if (!achado.ok) return achado;
    const { tipo } = achado.item;
    const montado = montarItem(this.formulario(tipo), this.completar(tipo, rascunho), achado.item);
    if (!montado.ok) return montado;
    this.#proprio.trocar(achado.item, montado.item);
    this.#juntarProprio();
    return sucesso;
  }

  duplicar(id: string): ResultadoDaCriacao {
    const original = this.#porId.get(id);
    if (!original) return foraDaBiblioteca;
    const { conteudo } = original;
    const dados = comChavesNovas(conteudo.dados, this.#herdadosPor(conteudo), () => this.chaveNova());
    const nome = nomeDaCopia(conteudo.nome, this.nomesDoTipo(conteudo.tipo));
    const renovado = { ...original, conteudo: { ...conteudo, dados } as ItemGuardado };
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
    // A de um Pacote pode ser a mesma em várias classes, e o Personagem já traz a dele.
    const escolhas = escolhasDeOutros(dados).filter(ehChaveGerada);
    return [
      ...this.#proprio.itens
        .filter(
          (item) =>
            proprios.has(item.chave) || escolhas.some((escolha) => temEscolha(item.dados, escolha)),
        )
        .map(idNaBiblioteca),
      ...itensCitadosNosDados(dados).filter((id) => this.#porId.has(id)),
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

  /** Com um `rascunho`, os Efeitos também podem citar o que já está nele. */
  formulario(tipo: TipoDaBiblioteca, rascunho?: Rascunho): readonly Campo[] {
    const dados = rascunho?.dados;
    const donos = this.#donosDe(tipo, dados);
    const alheios = donosDasEscolhas(dados).flatMap((dono) => this.conteudo(idNaBiblioteca(dono)) ?? []);
    return camposDoItem({
      tipo,
      citar: (citado) => this.#opcoesPara(citado),
      nomear: this.nomear,
      referencias: acharReferencias(dados, {
        donos,
        comEscolhas: tiposDeQualquerPersonagem.includes(tipo)
          ? this.#itensComEscolhas()
          : [...new Set([...donos, ...alheios])],
      }),
    });
  }

  /** Os itens de que este faz parte, como a classe de uma subclasse: o Personagem tem os dois. */
  #donosDe(tipo: TipoDaBiblioteca, dados: unknown): readonly ItemGuardado[] {
    if (!ehObjeto(dados)) return [];
    return Object.entries(camposDosDonos[tipo] ?? {}).flatMap(([campo, doDono]) =>
      [dados[campo]].flat().flatMap((chave) => {
        const dono = typeof chave === "string" && this.conteudo(idNaBiblioteca({ tipo: doDono, chave }));
        return dono ? [dono] : [];
      }),
    );
  }

  #herdadosPor({ tipo, dados }: ItemGuardado): readonly unknown[] {
    return this.#donosDe(tipo, dados).map((dono) => dono.dados);
  }

  #itensComEscolhas(): readonly ItemGuardado[] {
    return this.#entradas
      .map(({ conteudo }) => conteudo)
      .filter(({ tipo }) => tiposComOpcoesParaOutros.includes(tipo));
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
    if (tipo !== "classe") return itens;
    // As magias citam também classes que a Biblioteca não tem.
    const ausentes = opcoesDe(classesConjuradoras).filter(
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
            valoresNoFiltro(conteudo, chave).includes(valor),
          ),
      )
      .map(({ item }) => item);
  }

  item(id: string): ItemDaBiblioteca | null {
    return this.#porId.get(id)?.item ?? null;
  }

  temPacote(id: string): boolean {
    return this.#pacotes.lista.some((pacote) => pacote.id === id);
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
        valoresNoFiltro(this.conteudo(id)!, filtro).includes(valor),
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
    const { dados, secoes } = destacar(entrada.conteudo, this.nomear);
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
      ...descrever(conteudo, this.nomear),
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

  /** `null` se o item não existir. */
  rolagem(id: string, chave: string): RolagemAchada | null {
    const item = this.conteudo(id);
    if (!item) return null;
    return item.tipo === "inimigo" ? rolagemDoInimigo(item.dados, item.nome, chave) : rolagemInexistente;
  }

  doTipo<Tipo extends TipoDaBiblioteca>(
    tipo: Tipo,
  ): readonly Extract<ItemGuardado, { tipo: Tipo }>[] {
    return this.#entradas
      .map(({ conteudo }) => conteudo)
      .filter((conteudo): conteudo is Extract<ItemGuardado, { tipo: Tipo }> => conteudo.tipo === tipo);
  }

  /** Para o NPC que nasce de um Inimigo. Os dados não mudam mais: a Ficha pode usar os mesmos. */
  copiarInimigo(id: string): { readonly ok: true; readonly ficha: FichaSimples } | Falha {
    const entrada = this.#porId.get(id);
    if (entrada?.conteudo.tipo !== "inimigo") return foraDaBiblioteca;
    const { conteudo, atribuicao } = entrada;
    const { dados, texto } = conteudo;
    return {
      ok: true,
      ficha: { dados, texto, ...(atribuicao !== null && { atribuicao }), estado: estadoInicial },
    };
  }

  /** Dos Pacotes carregados que exigem uma, na ordem em que foram carregados. */
  atribuicoes(): readonly AtribuicaoDePacote[] {
    return this.#pacotes.lista.flatMap(({ nome, atribuicao }) =>
      atribuicao === undefined ? [] : [{ pacote: nome, texto: atribuicao }],
    );
  }

  opcoes(): OpcoesDeFiltro {
    return {
      tipos: tiposDaBiblioteca.flatMap((tipo) => {
        const conteudos = this.#entradas
          .map(({ conteudo }) => conteudo)
          .filter((conteudo) => conteudo.tipo === tipo);
        if (conteudos.length === 0) return [];
        const filtros = filtrosDe(tipo).map(({ chave, rotulo, escrever, ordem }) => {
          const valores = conteudos.flatMap((conteudo) => valoresNoFiltro(conteudo, chave));
          const opcoes = [...new Set(valores)].map((valor) => ({
            valor,
            rotulo: escrever(valor, this.nomear),
          }));
          return { chave, rotulo, opcoes: opcoes.sort(comparador(ordem)) };
        });
        return [{ valor: tipo, rotulo: pluralDe(tipo), filtros }];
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

/** Dos tipos que fazem parte de outro item, os campos que dizem de qual, com o tipo dele. */
const camposDosDonos: Partial<Record<TipoDaBiblioteca, Readonly<Record<string, TipoDaBiblioteca>>>> = {
  subclasse: { classe: "classe" },
  "sub-raca": { raca: "raca" },
  "caracteristica-opcional": { classes: "classe", subclasses: "subclasse" },
};

/** Podem estar com um Personagem de qualquer raça e classe. */
const tiposDeQualquerPersonagem: readonly TipoDaBiblioteca[] = ["antecedente", "talento", "item-magico"];
/** Onde a Ficha procura as opções que um item toma de outro. */
const tiposComOpcoesParaOutros: readonly TipoDaBiblioteca[] = [
  "raca",
  "sub-raca",
  "classe",
  "subclasse",
  "antecedente",
];

const AVISO_DE_COPIA = "Este item é uma cópia e pode ter sido alterado.";

const foraDaBiblioteca = falha("item-nao-encontrado", "Este item não está mais na Biblioteca.");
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

/**
 * As magias com todas as classes que as têm na lista, também as que as trazem de outro livro. O
 * `proprio` continua como o Mestre o escreveu.
 */
function comAsListasDasClasses(entradas: readonly Entrada[]): Entrada[] {
  const classesPorMagia = new Map<string, readonly string[]>();
  for (const { conteudo } of entradas) {
    if (conteudo.tipo !== "classe") continue;
    for (const efeito of todosOsEfeitosEm(conteudo.dados)) {
      if (efeito.tipo !== "lista-de-magias") continue;
      for (const magia of efeito.magias) {
        classesPorMagia.set(magia, [...(classesPorMagia.get(magia) ?? []), conteudo.chave]);
      }
    }
  }
  return entradas.map((entrada) => {
    const { conteudo } = entrada;
    if (conteudo.tipo !== "magia") return entrada;
    const outras = classesPorMagia.get(conteudo.chave);
    if (!outras) return entrada;
    const classes = semRepetir([...conteudo.dados.classes, ...outras]);
    return { ...entrada, conteudo: congelar({ ...conteudo, dados: { ...conteudo.dados, classes } }) };
  });
}

function porNome(a: Entrada, b: Entrada): number {
  return ordemAlfabetica.compare(a.item.nome, b.item.nome);
}

function nomeDoArquivo(caminho: string): string {
  return caminho.split(/[\\/]/).at(-1)!;
}

function escreverReferencia({ livro, pagina }: ItemProprio["referencia"]): string | null {
  const partes = [livro, pagina === undefined ? undefined : `página ${pagina}`];
  return partes.filter((parte) => parte !== undefined).join(", ") || null;
}
