import { ehOpcionalDe } from "./caracteristica-opcional";
import {
  escreverNiveis,
  todosOsEfeitosEm,
  type CaracteristicaComEfeitos,
  type CaracteristicaPorNivel,
} from "./caracteristicas";
import { pericias, type Pericia } from "./dnd5e";
import {
  donoDaOutraEscolha,
  escolhasDe,
  type Efeito,
  type Escolha,
  type Proficiencias,
} from "./efeitos";
import { chavesDe, comObservacao, semRepetir } from "./escrita";
import { acharDaLinha, estaAtivo, nomeDaLinha } from "./equipados";
import type { BibliotecaDaFicha, FichaCompleta, ItensDaFicha } from "./ficha-completa";
import type { Opcao } from "./formulario";
import { nivelDaOpcional, opcionaisLigadas, type CaracteristicaOpcional } from "./opcionais-da-ficha";
import { ehChaveGerada, ehDeConteudoProprio } from "./pacote";
import type { TextoFormatado } from "./texto-formatado";
import { chaveNaBiblioteca, idNaBiblioteca, type ItemGuardado } from "./tipos-da-biblioteca";

/**
 * Qual é a escolha. A mesma `chave` pode voltar em outros níveis, e um item que se recebe duas
 * vezes no mesmo nível, como um talento repetível, tem a `vez` 1 e a 2.
 */
export interface AlvoDaDecisao {
  /** O identificador, na Biblioteca, do item que pede a escolha. */
  readonly origem: string;
  readonly chave: string;
  readonly nivel: number;
  readonly vez: number;
  /** Só de um item do inventário: a linha em que ele está. */
  readonly linha?: string;
}

/** O que o Mestre escolheu. Continua guardado enquanto o Personagem não tem mais a escolha. */
export interface Decisao extends AlvoDaDecisao {
  /**
   * Chaves de opções ou de perícias, ou identificadores de magias ou talentos. `null` é um lugar
   * ainda vazio antes de um preenchido.
   */
  readonly opcoes: readonly (string | null)[];
}

/** O que resta de uma escolha é o que ela dá. */
export type EfeitoDireto = Exclude<Efeito, { readonly tipo: "escolha" }>;

/** Um Efeito que já vale no nível do Personagem. */
export interface EfeitoDaFicha {
  readonly efeito: EfeitoDireto;
  /** Como "Anão, Resiliência Anã". */
  readonly origem: string;
  /** O nível em que o Personagem o recebeu. */
  readonly nivel: number;
  /** Só de um item do inventário: a linha em que ele está. */
  readonly linha?: string | undefined;
}

/** Uma escolha que o Personagem já tem para fazer, feita ou não. */
export interface EscolhaDaFicha {
  readonly alvo: AlvoDaDecisao;
  readonly escolha: Escolha;
  /** De que parte da Ficha ela veio, mesmo que por um talento ou uma opção. */
  readonly dono: TipoDeDono;
  /** De onde saem as opções; `null` se são as de outra escolha, que não foi achada. */
  readonly raiz: Raiz | null;
  /** De onde vem, como "Guerreiro, Perícias". */
  readonly origem: string;
  /** Um por opção a escolher. */
  readonly lugares: readonly Lugar[];
  /** Falso na de um item do inventário que não está em uso: já pode ser feita, mas ainda não conta. */
  readonly ativa: boolean;
  /** Os nomes das que foram escolhidas quando ela pedia mais. */
  readonly sobras: readonly string[];
}

export type TipoDeDono = NonNullable<ItensDaFicha[keyof ItensDaFicha]>["tipo"] | "item-magico";

/** A escolha de onde saem as opções; quase sempre, a própria. */
export interface Raiz {
  readonly item: ItemComEfeitos;
  readonly chave: string;
  readonly entre: Fonte;
}

type EntreOpcoes = Extract<Escolha["entre"], { readonly de: "opcoes" }>;

export type Fonte =
  | Exclude<Escolha["entre"], { readonly de: "escolha" | "opcoes" }>
  /** As do próprio item e as que outros acrescentam a elas. */
  | { readonly de: "opcoes"; readonly opcoes: readonly OpcaoDaFonte[] };

type OpcaoDaFonte = EntreOpcoes["opcoes"][number] & {
  /** O item que a acrescenta; a `chave` é o identificador dele. */
  readonly item?: CaracteristicaOpcional;
};

export interface Lugar {
  readonly opcao: string | null;
  /** `null` se vazio, ou se dela só resta uma chave que nada diz ao Mestre. */
  readonly nome: string | null;
  readonly situacao:
    | "vazio"
    | "vale"
    /** Já foi escolhida, e só conta uma vez. */
    | "repetida"
    /** O item não está na Biblioteca; a escolha volta a valer com ele. */
    | "ausente"
    /** O item que pede a escolha mudou, e ela não está mais entre as opções. */
    | "retirada";
  /** O que ela dá diretamente, em uma escolha de perícia. */
  readonly efeito?: EfeitoDireto;
}

/** O texto de uma característica. Só ele diz o que é situacional, por isso vêm todas. */
export interface TextoDaFicha {
  readonly nome: string;
  readonly texto: TextoFormatado;
}

/** As de um item, como as da classe. */
export interface GrupoDeTextos {
  readonly titulo: string;
  readonly itens: readonly TextoDaFicha[];
}

export interface Reunido {
  readonly efeitos: readonly EfeitoDaFicha[];
  readonly escolhas: readonly EscolhaDaFicha[];
  readonly caracteristicas: readonly GrupoDeTextos[];
  /** A de uma escolha que o Personagem ainda não tem, por estar dentro de uma opção do `item`. */
  readonly acharRaiz: (escolha: Escolha, item: ItemComEfeitos) => Raiz | null;
}

type Caracteristica = CaracteristicaComEfeitos | CaracteristicaPorNivel;

/** Um item que dá Efeitos à Ficha. */
type ItemComEfeitos =
  | NonNullable<ItensDaFicha[keyof ItensDaFicha]>
  | Extract<ItemGuardado, { tipo: "talento" | "item-magico" }>
  | CaracteristicaOpcional;

/** De onde sai o que se recebe em um ponto do percurso. */
interface Contexto {
  readonly item: ItemComEfeitos;
  readonly de: "item" | "caracteristica" | "opcao";
  /** O que vai na origem de cada Efeito. */
  readonly origem: string;
  /** Em uma opção, a origem da escolha mais de fora: as do meio só alongariam o texto. */
  readonly base: string;
  /** Onde entram os textos. */
  readonly textos: TextoDaFicha[];
  readonly desde: number;
  /** Só de um item do inventário. */
  readonly linha?: string | undefined;
  /** Ausente, vale. */
  readonly ativo?: boolean;
}

/** Da Ficha, o que diz quais Efeitos o Personagem recebe. */
type FichaQueReune = Pick<
  FichaCompleta,
  "nivel" | "decisoes" | "inventario" | "caracteristicasOpcionais"
>;

/** O que os itens do Personagem dão a ele até o nível atual, com o que o Mestre escolheu. */
export function reunirEfeitos(
  ficha: FichaQueReune,
  itens: ItensDaFicha,
  biblioteca: BibliotecaDaFicha,
): Reunido {
  const { nivel, decisoes, inventario } = ficha;
  const { raca, subRaca, classe, subclasse, antecedente } = itens;
  const nivelAtual = nivel ?? 1;
  const principais = [raca, subRaca, classe, subclasse, antecedente].filter((item) => item !== null);
  const opcionais = biblioteca.doTipo("caracteristica-opcional");
  const ligadas = opcionaisLigadas(ficha, itens, biblioteca);
  const substituidas = new Set(ligadas.flatMap(({ dados }) => dados.substitui ?? []));
  const efeitos: EfeitoDaFicha[] = [];
  const escolhas: EscolhaDaFicha[] = [];
  const tomadas = new Tomadas();
  const tomadasDosGuardados = new Map<string, Tomadas>();
  const vezes = new Map<string, number>();
  /** O do item que está sendo percorrido, com tudo o que vem dentro dele. */
  let dono: TipoDeDono = "item-magico";

  const dosTalentos: TextoDaFicha[] = [];
  const caracteristicas = principais.map((item) => {
    const itens: TextoDaFicha[] = [];
    dono = item.tipo;
    receberItem(item, 1, itens);
    return { titulo: item.nome, itens };
  });
  const dasOpcionais: TextoDaFicha[] = [];
  dono = "classe";
  for (const item of ligadas) receberItem(item, nivelDaOpcional(item), dasOpcionais);
  const dosItensMagicos: TextoDaFicha[] = [];
  dono = "item-magico";
  for (const linha of inventario.itens) {
    const { magico: item } = acharDaLinha(linha, biblioteca);
    if (!item) continue;
    const ativo = estaAtivo(linha, item);
    const textos = ativo ? dosItensMagicos : [];
    if (item.texto.length > 0) textos.push({ nome: item.nome, texto: item.texto });
    const nome = nomeDaLinha(linha, biblioteca);
    receber(item.dados.efeitos, {
      item,
      de: "item",
      origem: nome,
      base: nome,
      textos,
      desde: 1,
      linha: linha.id,
      ativo,
    });
  }
  return {
    efeitos,
    escolhas,
    caracteristicas: [
      ...caracteristicas,
      { titulo: "Opcionais", itens: dasOpcionais },
      { titulo: "Talentos", itens: dosTalentos },
      { titulo: "Itens mágicos", itens: dosItensMagicos },
    ].filter(({ itens }) => itens.length > 0),
    acharRaiz,
  };

  function receberItem(
    item: ItemComEfeitos,
    desde: number,
    textos: TextoDaFicha[],
    doInventario: Pick<Contexto, "linha" | "ativo"> = {},
  ): void {
    const { dados } = item;
    // Um talento repetível pode vir duas vezes: o nível diz qual é qual.
    const repetivel = item.tipo === "talento" && item.dados.repetivel;
    const nome = comObservacao(item.nome, repetivel ? escreverNiveis([desde]) : undefined);
    if (item.tipo === "talento" || item.tipo === "caracteristica-opcional") {
      textos.push({ nome, texto: item.texto });
    }
    if (item.tipo === "antecedente" && item.dados.idiomas !== undefined) {
      const trechos = [{ texto: item.dados.idiomas }];
      textos.push({ nome: "Idiomas", texto: [{ tipo: "paragrafo", trechos }] });
    }
    receber(dados.efeitos, { item, de: "item", origem: nome, base: nome, textos, desde, ...doInventario });
    if (!("caracteristicas" in dados)) return;
    const daClasse = item.tipo === "classe" || item.tipo === "subclasse";
    for (const caracteristica of dados.caracteristicas as readonly Caracteristica[]) {
      if (daClasse && substituidas.has(caracteristica.nome)) continue;
      const niveis = niveisDe(caracteristica);
      const recebida = niveis.filter((nivel) => nivel <= nivelAtual);
      if (recebida.length === 0) continue;
      const quando = niveis.length > 1 ? escreverNiveis(recebida) : undefined;
      textos.push({ nome: comObservacao(caracteristica.nome, quando), texto: caracteristica.texto });
      for (const nivel of recebida) {
        const quando = niveis.length > 1 ? escreverNiveis([nivel]) : undefined;
        const origem = comObservacao(`${nome}, ${caracteristica.nome}`, quando);
        receber(caracteristica.efeitos, {
          item,
          de: "caracteristica",
          origem,
          base: origem,
          textos,
          desde: nivel,
          ...doInventario,
        });
      }
    }
  }

  function receber(dados: readonly Efeito[] | undefined, contexto: Contexto): void {
    for (const efeito of dados ?? []) {
      const nivel = Math.max(contexto.desde, efeito.nivel ?? 1);
      if (nivel > nivelAtual) continue;
      if (efeito.tipo === "escolha") receberEscolha(efeito, { ...contexto, desde: nivel });
      else dar(efeito, contexto.origem, nivel, contexto);
    }
  }

  /** Um item guardado não toma a opção de um em uso: as escolhas dele só se comparam entre si. */
  function tomadasDe({ linha, ativo = true }: Contexto): Tomadas {
    if (ativo || linha === undefined) return tomadas;
    const daLinha = tomadasDosGuardados.get(linha) ?? new Tomadas();
    tomadasDosGuardados.set(linha, daLinha);
    return daLinha;
  }

  function dar(efeito: EfeitoDireto, origem: string, nivel: number, { linha, ativo = true }: Contexto): void {
    if (ativo) efeitos.push({ efeito, origem, nivel, ...(linha !== undefined && { linha }) });
  }

  function receberEscolha(escolha: Escolha, contexto: Contexto): void {
    const { item, de, base, textos, desde: nivel, linha, ativo = true } = contexto;
    // O nome de uma característica já diz qual é a escolha.
    const origem = de === "caracteristica" ? base : `${base}, ${escolha.nome}`;
    const semVez = {
      origem: idNaBiblioteca(item),
      chave: escolha.chave,
      nivel,
      ...(linha !== undefined && { linha }),
    };
    const vez = (vezes.get(escreverAlvo(semVez)) ?? 0) + 1;
    vezes.set(escreverAlvo(semVez), vez);
    const alvo = { ...semVez, vez };
    const raiz = acharRaiz(escolha, item);
    const feitas = decisoes.find((decisao) => ehOAlvo(decisao, alvo))?.opcoes ?? [];
    const lugares: Lugar[] = [];
    const sobras = feitas.slice(escolha.quantidade).flatMap((opcao) => {
      if (opcao === null) return [];
      const achada = raiz && acharOpcao(raiz.entre, opcao, biblioteca);
      if (achada && achada !== "ausente") return [achada.nome];
      return [escreverOpcao(opcao, biblioteca) ?? OPCAO_PERDIDA];
    });
    // Antes do que vem dentro dela, para as escolhas ficarem na ordem em que são feitas.
    escolhas.push({ alvo, escolha, dono, raiz, origem, lugares, ativa: ativo, sobras });

    for (let indice = 0; indice < escolha.quantidade; indice++) {
      const opcao = feitas[indice] ?? null;
      if (opcao === null) {
        lugares.push({ opcao, nome: null, situacao: "vazio" });
        continue;
      }
      const achada = raiz && acharOpcao(raiz.entre, opcao, biblioteca);
      if (!raiz || !achada || achada === "ausente") {
        const situacao = achada === "ausente" ? "ausente" : "retirada";
        lugares.push({ opcao, nome: escreverOpcao(opcao, biblioteca), situacao });
        continue;
      }
      const repetida = !tomadasDe(contexto).tomar({ escolha, raiz, opcao, achada, linha });
      lugares.push({
        opcao,
        nome: achada.nome,
        situacao: repetida ? "repetida" : "vale",
        ...(achada.efeito && { efeito: achada.efeito }),
      });
      if (repetida) continue;
      if (achada.efeito) dar(achada.efeito, origem, nivel, contexto);
      else if (achada.talento) receberItem(achada.talento, nivel, ativo ? dosTalentos : [], { linha, ativo });
      else {
        if (achada.texto) textos.push({ nome: `${escolha.nome}: ${achada.nome}`, texto: achada.texto });
        const daOpcao = de === "opcao" ? base : origem;
        receber(achada.efeitos, {
          ...contexto,
          item: achada.item ?? raiz.item,
          de: "opcao",
          origem: `${daOpcao}, ${achada.nome}`,
          base: daOpcao,
        });
      }
    }
  }

  /** Segue de uma escolha à outra até a que tem as opções. */
  function acharRaiz(escolha: Escolha, item: ItemComEfeitos): Raiz | null {
    let atual = escolha;
    let dono = item;
    const vistas = new Set<Escolha>();
    while (atual.entre.de === "escolha") {
      const { entre } = atual;
      if (vistas.has(atual)) return null;
      vistas.add(atual);
      const achada = ondeProcurar(entre, dono).flatMap((candidato) =>
        escolhasDe(todosOsEfeitosEm(candidato.dados))
          .filter((outra) => outra.chave === entre.escolha)
          .map((outra) => ({ outra, candidato })),
      )[0];
      if (!achada) return null;
      atual = achada.outra;
      dono = achada.candidato;
    }
    const { chave, entre } = atual;
    return { item: dono, chave, entre: entre.de === "opcoes" ? comAsOpcionais(entre, chave, dono) : entre };
  }

  /** Os itens que podem ter a outra escolha. Sem dizer de quem ela é, primeiro o próprio item. */
  function ondeProcurar(entre: Escolha["entre"], item: ItemComEfeitos): readonly ItemComEfeitos[] {
    const alheio = donoDaOutraEscolha(entre);
    if (!alheio) return [item, ...principais];
    const achado = biblioteca.conteudo(idNaBiblioteca(alheio));
    return achado?.tipo === "classe" || achado?.tipo === "subclasse" ? [achado] : [];
  }

  function comAsOpcionais({ de, opcoes }: EntreOpcoes, chave: string, dono: ItemComEfeitos): Fonte {
    const outras = opcionais.filter(({ dados }) => dados.escolha === chave && ehOpcionalDe(dados, dono));
    return {
      de,
      opcoes: [
        ...opcoes,
        ...outras.map((item) => {
          const { nome, texto, dados } = item;
          const comEfeitos = dados.efeitos && { efeitos: dados.efeitos };
          return { chave: idNaBiblioteca(item), nome, texto, item, ...comEfeitos };
        }),
      ],
    };
  }
}

interface OpcaoAchada {
  readonly nome: string;
  readonly texto?: TextoFormatado;
  readonly efeitos?: readonly Efeito[];
  /** No lugar de `efeitos`, quando o que ela dá é um só. */
  readonly efeito?: EfeitoDireto;
  readonly talento?: Extract<ItemGuardado, { tipo: "talento" }>;
  /** De quem são os Efeitos, se não são do item da escolha. */
  readonly item?: CaracteristicaOpcional;
}

/** `null` se ela não está entre as opções. */
function acharOpcao(
  entre: Fonte,
  opcao: string,
  biblioteca: BibliotecaDaFicha,
): OpcaoAchada | "ausente" | null {
  switch (entre.de) {
    case "opcoes": {
      const achada = entre.opcoes.find(({ chave }) => chave === opcao);
      if (!achada) return ehDaBiblioteca(opcao) && !biblioteca.conteudo(opcao) ? "ausente" : null;
      const { nome, texto, efeitos = [], item } = achada;
      return { nome, efeitos, ...(texto && { texto }), ...(item && { item }) };
    }
    case "pericias": {
      if (!(periciasEntre(entre) as readonly string[]).includes(opcao)) return null;
      const pericia = opcao as Pericia;
      return { nome: pericias[pericia].nome, efeito: { tipo: entre.efeito, pericias: [pericia] } };
    }
    case "magias": {
      const item = biblioteca.conteudo(opcao);
      if (!item) return ehDaBiblioteca(opcao) ? "ausente" : null;
      if (!ehMagiaEntre(item, entre)) return null;
      const { atributo, usos, preparada } = entre;
      return {
        nome: item.nome,
        efeito: {
          tipo: "magia",
          magia: item.chave,
          ...(atributo && { atributo }),
          ...(usos && { usos }),
          ...(preparada && { preparada }),
        },
      };
    }
    case "talentos": {
      const item = biblioteca.conteudo(opcao);
      if (!item) return ehDaBiblioteca(opcao) ? "ausente" : null;
      return item.tipo === "talento" ? { nome: item.nome, talento: item } : null;
    }
  }
}

export function ehOpcaoDe(
  { raiz }: EscolhaDaFicha,
  opcao: string,
  biblioteca: BibliotecaDaFicha,
): boolean {
  const achada = raiz && acharOpcao(raiz.entre, opcao, biblioteca);
  return achada !== null && achada !== "ausente";
}

function periciasEntre({ pericias: quais }: Extract<Fonte, { de: "pericias" }>): readonly Pericia[] {
  return quais ?? chavesDe(pericias);
}

function ehMagiaEntre(
  item: ItemGuardado,
  { classe, nivelDaMagia }: Extract<Fonte, { de: "magias" }>,
): boolean {
  return (
    item.tipo === "magia" && item.dados.nivel === nivelDaMagia && item.dados.classes.includes(classe)
  );
}

const OPCAO_PERDIDA = "Opção que não existe mais";

export interface DecisaoSolta {
  readonly decisao: Decisao;
  readonly origem: string;
  /** O nome da escolha, se o item ainda a pede em outro nível. */
  readonly nome: string | null;
  readonly opcoes: readonly string[];
}

/**
 * As decisões que um item em uso não pede mais no nível em que foram feitas, porque ele mudou. As
 * que só esperam por uma opção, um nível ou um item trocado não entram.
 */
export function decisoesSoltas(
  ficha: FichaQueReune,
  itens: ItensDaFicha,
  biblioteca: BibliotecaDaFicha,
): readonly DecisaoSolta[] {
  const { decisoes, inventario } = ficha;
  const emUso = new Set<unknown>([
    ...Object.values(itens).flatMap((item: ItemGuardado | null) => (item ? [idNaBiblioteca(item)] : [])),
    ...opcionaisLigadas(ficha, itens, biblioteca).map(idNaBiblioteca),
    ...decisoes.flatMap(({ opcoes }) => opcoes),
  ]);
  return decisoes.flatMap((decisao): DecisaoSolta[] => {
    const { origem, chave, nivel, linha } = decisao;
    const item = biblioteca.conteudo(origem);
    if (!item) return [];
    if (linha === undefined ? !emUso.has(origem) : !inventario.itens.some(({ id }) => id === linha)) return [];
    const pedidas = escolhasPorNivel(item as ItemComEfeitos).filter(({ escolha }) => escolha.chave === chave);
    // As do que é escolhido são do nível em que o Personagem o recebe.
    const eEscolhido = item.tipo === "talento" || (item.tipo === "caracteristica-opcional" && item.dados.escolha);
    if (pedidas.some(({ niveis }) => eEscolhido || niveis.includes(nivel))) return [];
    const { entre, nome = null } = pedidas[0]?.escolha ?? {};
    const daEscolha = entre?.de === "opcoes" ? entre.opcoes : [];
    return [
      {
        decisao,
        origem: item.nome,
        nome,
        opcoes: decisao.opcoes.flatMap((opcao) => {
          if (opcao === null) return [];
          const achada = daEscolha.find((outra) => outra.chave === opcao);
          return [achada?.nome ?? escreverOpcao(opcao, biblioteca) ?? OPCAO_PERDIDA];
        }),
      },
    ];
  });
}

/** Todas as escolhas de um item, também as de dentro das opções, com os níveis em que são feitas. */
function escolhasPorNivel(
  item: ItemComEfeitos,
): readonly { readonly escolha: Escolha; readonly niveis: readonly number[] }[] {
  const { dados } = item;
  const juntar = (
    efeitos: readonly Efeito[] = [],
    niveis: readonly number[],
  ): { readonly escolha: Escolha; readonly niveis: readonly number[] }[] =>
    efeitos.flatMap((efeito) => {
      if (efeito.tipo !== "escolha") return [];
      const dela = niveis.map((nivel) => Math.max(nivel, efeito.nivel ?? 1));
      const opcoes = efeito.entre.de === "opcoes" ? efeito.entre.opcoes : [];
      return [
        { escolha: efeito, niveis: dela },
        ...opcoes.flatMap((opcao) => juntar(opcao.efeitos, dela)),
      ];
    });
  const caracteristicas: readonly Caracteristica[] = "caracteristicas" in dados ? dados.caracteristicas : [];
  return [
    ...juntar(dados.efeitos, [item.tipo === "caracteristica-opcional" ? nivelDaOpcional(item) : 1]),
    ...caracteristicas.flatMap((uma) => juntar(uma.efeitos, niveisDe(uma))),
  ];
}

/** O nome do que foi escolhido, mesmo que não sirva mais. `null` se não há como saber. */
function escreverOpcao(opcao: string, biblioteca: BibliotecaDaFicha): string | null {
  if (ehDaBiblioteca(opcao)) return biblioteca.nomeDoLink(opcao);
  if (Object.hasOwn(pericias, opcao)) return pericias[opcao as Pericia].nome;
  return ehChaveGerada(opcao) ? null : opcao;
}

/** Se é um item, como uma magia, e não a chave de uma opção. */
export function ehDaBiblioteca(opcao: string): boolean {
  return chaveNaBiblioteca(opcao) !== null;
}

interface Tomada {
  readonly escolha: Escolha;
  readonly raiz: Raiz;
  readonly opcao: string;
  readonly achada: OpcaoAchada;
  readonly linha: string | undefined;
}

/**
 * O que já foi escolhido, para nada contar duas vezes. Uma opção não se repete na mesma escolha,
 * também em outro nível, nem entre ela e outra que usa as opções dela, nem um talento no Personagem
 * inteiro. As que podem repetir, como os aumentos de atributo, dizem isso com `repetir`.
 */
class Tomadas {
  readonly #feitas: Tomada[] = [];

  /** `false` se repete outra e não pode. */
  tomar(nova: Tomada): boolean {
    const repete = this.#feitas.some((outra) => outra.opcao === nova.opcao && seExcluem(outra, nova));
    const pode = nova.escolha.repetir || nova.achada.talento?.dados.repetivel;
    if (repete && !pode) return false;
    this.#feitas.push(nova);
    return true;
  }
}

function seExcluem(a: Pick<Tomada, "raiz" | "linha">, b: Pick<Tomada, "raiz" | "linha">): boolean {
  if (a.raiz.entre.de === "talentos" && b.raiz.entre.de === "talentos") return true;
  // Dois itens iguais no inventário são escolhas à parte.
  if (a.linha !== b.linha) return false;
  return a.raiz.chave === b.raiz.chave && idNaBiblioteca(a.raiz.item) === idNaBiblioteca(b.raiz.item);
}

/**
 * O que oferecer em cada lugar de cada escolha, pelo `escreverAlvo` dela: o que já está nele e o
 * que ainda não foi escolhido em outro.
 */
export function opcoesDasEscolhas(
  escolhas: readonly EscolhaDaFicha[],
  biblioteca: BibliotecaDaFicha,
): Readonly<Record<string, readonly (readonly Opcao<string>[])[]>> {
  const comOpcoes = escolhas.map((daFicha) => {
    const { escolha, alvo, raiz, lugares } = daFicha;
    const todas = raiz ? opcoesDaFonte(raiz.entre, biblioteca) : [];
    const deOutras = escolhas
      .filter((outra) => outra !== daFicha && raiz && outra.raiz)
      .filter((outra) => outra.ativa || outra.alvo.linha === alvo.linha)
      .filter((outra) =>
        seExcluem(
          { raiz: outra.raiz!, linha: outra.alvo.linha },
          { raiz: raiz!, linha: alvo.linha },
        ),
      )
      .flatMap((outra) => outra.lugares.map(({ opcao }) => opcao));
    const porLugar = lugares.map(({ opcao: atual, nome }, lugar) => {
      const daqui = lugares.filter((_, outro) => outro !== lugar).map(({ opcao }) => opcao);
      const tomadas = new Set(escolha.repetir ? [] : [...deOutras, ...daqui]);
      const livres = todas.filter(
        ({ valor, repetivel }) => valor === atual || repetivel || !tomadas.has(valor),
      );
      // A que não serve mais continua à vista, para o Mestre saber o que está trocando.
      const fora = atual !== null && !livres.some(({ valor }) => valor === atual);
      return [
        ...(fora ? [{ valor: atual, rotulo: nome ?? OPCAO_PERDIDA }] : []),
        ...livres.map(({ valor, rotulo }) => ({ valor, rotulo })),
      ];
    });
    return [escreverAlvo(alvo), porLugar] as const;
  });
  return Object.fromEntries(comOpcoes);
}

/** Para uma lista de itens da Biblioteca. */
export function opcaoDoItem(item: ItemGuardado): Opcao<string> {
  const valor = idNaBiblioteca(item);
  const observacao = ehDeConteudoProprio(valor) ? "Conteúdo próprio" : undefined;
  return { valor, rotulo: comObservacao(item.nome, observacao) };
}

function opcoesDaFonte(
  entre: Fonte,
  biblioteca: BibliotecaDaFicha,
): readonly (Opcao<string> & { readonly repetivel?: true | undefined })[] {
  switch (entre.de) {
    case "opcoes":
      return entre.opcoes.map(({ chave, nome, item }) =>
        item ? opcaoDoItem(item) : { valor: chave, rotulo: nome },
      );
    case "pericias":
      return periciasEntre(entre).map((pericia) => ({ valor: pericia, rotulo: pericias[pericia].nome }));
    case "magias":
      return biblioteca.doTipo("magia").filter((magia) => ehMagiaEntre(magia, entre)).map(opcaoDoItem);
    case "talentos":
      return biblioteca
        .doTipo("talento")
        .map((talento) => ({ ...opcaoDoItem(talento), repetivel: talento.dados.repetivel }));
  }
}

export function ehOAlvo(a: AlvoDaDecisao, b: AlvoDaDecisao): boolean {
  return escreverAlvo(a) === escreverAlvo(b);
}

export function escreverAlvo(alvo: Omit<AlvoDaDecisao, "vez"> & { readonly vez?: number }): string {
  const { origem, chave, nivel, vez, linha } = alvo;
  return [origem, chave, nivel, vez, linha].filter((parte) => parte !== undefined).join("|");
}

/** De onde vem a proficiência ou a especialização em algo. */
export function origensDe(
  efeitos: readonly EfeitoDaFicha[],
  tipo: "proficiencia" | "especializacao",
  campo: keyof Proficiencias,
  procurada: string,
): string[] {
  const origens = efeitos.flatMap(({ efeito, origem }) => {
    if (efeito.tipo !== tipo) return [];
    const dadas: readonly string[] = (campo in efeito && efeito[campo as "pericias"]) || [];
    return dadas.includes(procurada) ? [origem] : [];
  });
  return semRepetir(origens);
}

/** Todos os níveis em que é recebida. */
function niveisDe(caracteristica: Caracteristica): readonly number[] {
  const outros = "tambemEm" in caracteristica ? (caracteristica.tambemEm ?? []) : [];
  return [caracteristica.nivel ?? 1, ...outros];
}

const tiposComEfeitos = [
  "raca",
  "sub-raca",
  "classe",
  "subclasse",
  "caracteristica-opcional",
  "antecedente",
  "talento",
  "item-magico",
] as const;

/** Para um que o Personagem não tem mais. `null` se nenhum item da Biblioteca o dá. */
export function nomeDoRecurso(chave: string, biblioteca: BibliotecaDaFicha): string | null {
  for (const tipo of tiposComEfeitos) {
    for (const item of biblioteca.doTipo(tipo)) {
      const efeitos = todosOsEfeitosEm(item.dados);
      const dasOpcoes = escolhasDe(efeitos).flatMap(({ entre }) =>
        entre.de === "opcoes" ? entre.opcoes.flatMap((opcao) => opcao.efeitos ?? []) : [],
      );
      for (const efeito of [...efeitos, ...dasOpcoes]) {
        if (efeito.tipo === "recurso" && efeito.chave === chave) return efeito.nome;
      }
    }
  }
  return null;
}
