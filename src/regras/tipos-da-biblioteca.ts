import {
  camposDoAntecedente,
  descreverAntecedente,
  periciasDoAntecedente,
  regraDoAntecedente,
  type DadosDeAntecedente,
} from "./antecedente";
import {
  camposDaCaracteristicaOpcional,
  descreverCaracteristicaOpcional,
  donosDe,
  regraDaCaracteristicaOpcional,
  resumirCaracteristicaOpcional,
  type DadosDeCaracteristicaOpcional,
} from "./caracteristica-opcional";
import {
  camposDaClasse,
  descreverClasse,
  destacarClasse,
  camposDaSubclasse,
  descreverSubclasse,
  destacarSubclasse,
  regraDaClasse,
  regraDaSubclasse,
  resumirClasse,
  type DadosDeClasse,
  type DadosDeSubclasse,
} from "./classe";
import {
  escreverNivelDeDesafio,
  pericias,
  raridades,
  tamanhos,
  tiposDeItemMagico,
  type Pericia,
} from "./dnd5e";
import type { EfeitoDescrito, Nomear } from "./efeitos";
import {
  categoriasDeEquipamento,
  camposDoEquipamento,
  descreverEquipamento,
  identificarEquipamento,
  regraDoEquipamento,
  type DadosDeEquipamento,
} from "./equipamento";
import { anotar, type Regra } from "./esquema";
import {
  camposDoInimigo,
  descreverInimigo,
  destacarInimigo,
  regraDoInimigo,
  resumirInimigo,
  type DadosDeInimigo,
} from "./inimigo";
import {
  camposDoItemMagico,
  descreverItemMagico,
  regraDoItemMagico,
  resumirItemMagico,
  type DadosDeItemMagico,
} from "./item-magico";
import type { DadoDoResumo } from "./links";
import {
  camposDaMagia,
  descreverMagia,
  escreverNivelDaMagia,
  regraDaMagia,
  resumirMagia,
  type DadosDeMagia,
} from "./magia";
import {
  camposDaRaca,
  descreverRaca,
  camposDaSubRaca,
  descreverSubRaca,
  regraDaRaca,
  regraDaSubRaca,
  type DadosDeRaca,
  type DadosDeSubRaca,
} from "./raca";
import { maiuscula } from "./escrita";
import type { GrupoDeRolagens, RolagemDisponivel } from "./rolagens";
import type { Campo, Opcao } from "./formulario";
import type { ReferenciasDosDonos } from "./formulario-dos-efeitos";
import { camposDoTalento, descreverTalento, regraDoTalento, type DadosDeTalento } from "./talento";
import { temConteudo, type TextoFormatado } from "./texto-formatado";

interface DadosPorTipo {
  readonly inimigo: DadosDeInimigo;
  readonly raca: DadosDeRaca;
  readonly "sub-raca": DadosDeSubRaca;
  readonly classe: DadosDeClasse;
  readonly subclasse: DadosDeSubclasse;
  readonly "caracteristica-opcional": DadosDeCaracteristicaOpcional;
  readonly antecedente: DadosDeAntecedente;
  readonly talento: DadosDeTalento;
  readonly magia: DadosDeMagia;
  readonly equipamento: DadosDeEquipamento;
  readonly "item-magico": DadosDeItemMagico;
}

export type TipoDaBiblioteca = keyof DadosPorTipo;

/** O que cada tipo de item escolhe mostrar. Os textos vão prontos para a tela. */
export interface ConteudoDoItem {
  /** A linha abaixo do nome, como "Humanoide Pequeno (goblinoide), neutro e mau". */
  readonly descricao: string;
  /** Na ordem em que devem aparecer. */
  readonly dados: readonly DadoDoResumo[];
  /** Vazio nos tipos que não têm atributos. */
  readonly atributos: readonly AtributoDoItem[];
  /** Só em um Inimigo e em uma Ficha simples. As de uma característica vêm com ela. */
  readonly rolagens?: readonly GrupoDeRolagens[];
  /** Só em classes e em subclasses que conjuram: o que se recebe em cada nível. */
  readonly tabela?: TabelaDoItem;
  readonly secoes: readonly SecaoDoItem[];
}

/** Do conteúdo de um item, o que cabe em uma consulta rápida. */
export type DestaquesDoItem = Pick<ConteudoDoItem, "dados" | "secoes">;

export interface TabelaDoItem {
  readonly titulo: string;
  readonly colunas: readonly string[];
  /** Cada uma com um texto por coluna. */
  readonly linhas: readonly (readonly string[])[];
}

export interface AtributoDoItem {
  readonly nome: string;
  readonly valor: number;
  /** Com sinal, como "+2". */
  readonly modificador: string;
}

/** Um grupo de características, como as ações de um Inimigo, ou os Efeitos do item. */
export interface SecaoDoItem {
  readonly titulo: string;
  /** O que vale para o grupo todo; costuma ser vazio. */
  readonly texto: TextoFormatado;
  /** Os que não são de uma das características. */
  readonly efeitos?: readonly EfeitoDescrito[];
  readonly itens: readonly CaracteristicaDescrita[];
}

export interface CaracteristicaDescrita {
  readonly nome: string;
  readonly texto: TextoFormatado;
  readonly efeitos?: readonly EfeitoDescrito[];
  /** O ataque e os danos dela, se tiver. */
  readonly rolagens?: readonly RolagemDisponivel[];
}

export type ValorDeFiltro = string | number;

/** Um filtro que só faz sentido em um tipo de item, como o nível da magia. */
interface FiltroProprio<Dados> {
  /** Não se repete, nem entre tipos diferentes. */
  readonly chave: string;
  readonly rotulo: string;
  /** Os valores pelos quais o item é achado. */
  readonly valores: (dados: Dados) => readonly ValorDeFiltro[];
  readonly escrever: (valor: ValorDeFiltro, nomear: Nomear) => string;
  /** A ordem das opções. Ausente, a dos números ou a alfabética. */
  readonly ordem?: readonly ValorDeFiltro[];
}

/** Os itens de um tipo que outro pode citar, pela chave. */
export type ItensParaCitar = (tipo: TipoDaBiblioteca) => readonly Opcao<string>[];

/** O que muda de um tipo de item para outro. Um tipo novo entra aqui e em `DadosPorTipo`. */
interface Tipo<Dados> {
  readonly singular: string;
  readonly plural: string;
  /** Confere `dados`. */
  readonly regra: Regra;
  readonly resumir: (dados: Dados, nomear: Nomear) => string;
  readonly descrever: (dados: Dados, nomear: Nomear) => ConteudoDoItem;
  /** O que mostrar na barra lateral. Ausente, os `dados` e as `secoes` de `descrever`. */
  readonly destacar?: (dados: Dados, nomear: Nomear) => DestaquesDoItem;
  /** Para preencher `dados`. `efeitos` é o campo deles, para onde o tipo os aceita. */
  readonly campos: (citar: ItensParaCitar, efeitos: Campo, dosDonos: ReferenciasDosDonos) => readonly Campo[];
  /** Se há texto do item também em `dados`, e o campo `texto` pode ficar vazio. */
  readonly temTexto: (dados: Dados) => boolean;
  readonly filtros: readonly FiltroProprio<Dados>[];
}

/** Um filtro por um dos termos de `dnd5e.ts`, na ordem em que estão lá. */
function filtroPorTermo<Dados>(
  chave: string,
  rotulo: string,
  termos: Readonly<Record<string, string>>,
  valor: (dados: Dados) => string,
): FiltroProprio<Dados> {
  return {
    chave,
    rotulo,
    valores: (dados) => [valor(dados)],
    escrever: (termo) => maiuscula(termos[termo] ?? String(termo)),
    ordem: Object.keys(termos),
  };
}

function filtroSimOuNao<Dados>(
  chave: string,
  rotulo: string,
  sim: string,
  nao: string,
  tem: (dados: Dados) => boolean,
): FiltroProprio<Dados> {
  return filtroPorTermo(chave, rotulo, { sim, nao }, (dados) => (tem(dados) ? "sim" : "nao"));
}

const temCaracteristicas = ({ caracteristicas }: { readonly caracteristicas: readonly unknown[] }) =>
  caracteristicas.length > 0;

/** Na ordem em que aparecem no filtro. */
const tipos: { readonly [Nome in TipoDaBiblioteca]: Tipo<DadosPorTipo[Nome]> } = {
  inimigo: {
    singular: "Inimigo",
    plural: "Inimigos",
    regra: regraDoInimigo,
    resumir: resumirInimigo,
    descrever: descreverInimigo,
    destacar: destacarInimigo,
    campos: camposDoInimigo,
    temTexto: ({ tracos, acoes }) => Boolean(tracos?.length || acoes?.length),
    filtros: [
      {
        chave: "nd",
        rotulo: "Nível de desafio",
        valores: ({ nd }) => [nd],
        escrever: (nd) => escreverNivelDeDesafio(Number(nd)),
      },
    ],
  },
  raca: {
    singular: "Raça",
    plural: "Raças",
    regra: regraDaRaca,
    resumir: () => "Raça",
    descrever: descreverRaca,
    campos: camposDaRaca,
    temTexto: temCaracteristicas,
    filtros: [
      filtroPorTermo(
        "tamanho",
        "Tamanho",
        Object.fromEntries(Object.entries(tamanhos).map(([chave, [nome]]) => [chave, nome])),
        ({ tamanho }) => tamanho,
      ),
    ],
  },
  "sub-raca": {
    singular: "Sub-raça",
    plural: "Sub-raças",
    regra: regraDaSubRaca,
    resumir: ({ raca }, nomear) => `Sub-raça de ${nomear("raca", raca)}`,
    descrever: descreverSubRaca,
    campos: camposDaSubRaca,
    temTexto: temCaracteristicas,
    filtros: [
      {
        chave: "raca",
        rotulo: "Raça",
        valores: ({ raca }) => [raca],
        escrever: (raca, nomear) => nomear("raca", String(raca)),
      },
    ],
  },
  classe: {
    singular: "Classe",
    plural: "Classes",
    regra: regraDaClasse,
    resumir: resumirClasse,
    descrever: descreverClasse,
    destacar: destacarClasse,
    campos: camposDaClasse,
    temTexto: temCaracteristicas,
    filtros: [
      filtroSimOuNao("conjuracao", "Conjuração", "Conjura magias", "Não conjura magias", (classe) =>
        Boolean(classe.conjuracao),
      ),
    ],
  },
  subclasse: {
    singular: "Subclasse",
    plural: "Subclasses",
    regra: regraDaSubclasse,
    resumir: ({ classe }, nomear) => `Subclasse de ${nomear("classe", classe)}`,
    descrever: descreverSubclasse,
    destacar: destacarSubclasse,
    campos: camposDaSubclasse,
    temTexto: temCaracteristicas,
    filtros: [
      {
        chave: "classe",
        rotulo: "Classe",
        valores: ({ classe }) => [classe],
        escrever: (classe, nomear) => nomear("classe", String(classe)),
      },
    ],
  },
  "caracteristica-opcional": {
    singular: "Característica opcional",
    plural: "Características opcionais",
    regra: regraDaCaracteristicaOpcional,
    resumir: resumirCaracteristicaOpcional,
    descrever: descreverCaracteristicaOpcional,
    campos: camposDaCaracteristicaOpcional,
    temTexto: () => false,
    filtros: [
      {
        chave: "donoDaOpcional",
        rotulo: "Classe ou subclasse",
        valores: (dados) => donosDe(dados).map(idNaBiblioteca),
        escrever: (dono, nomear) => {
          const [tipo, chave] = String(dono).split(":") as [TipoDaBiblioteca, string];
          return nomear(tipo, chave);
        },
      },
      filtroSimOuNao(
        "usoDaOpcional",
        "Na Ficha",
        "Opção de uma escolha",
        "Ligada pelo Mestre",
        ({ escolha }) => escolha !== undefined,
      ),
    ],
  },
  antecedente: {
    singular: "Antecedente",
    plural: "Antecedentes",
    regra: regraDoAntecedente,
    resumir: () => "Antecedente",
    descrever: descreverAntecedente,
    campos: camposDoAntecedente,
    temTexto: temCaracteristicas,
    filtros: [
      {
        chave: "pericia",
        rotulo: "Perícia",
        valores: periciasDoAntecedente,
        escrever: (pericia) => pericias[pericia as Pericia].nome,
      },
    ],
  },
  talento: {
    singular: "Talento",
    plural: "Talentos",
    regra: regraDoTalento,
    resumir: () => "Talento",
    descrever: descreverTalento,
    campos: camposDoTalento,
    temTexto: () => false,
    filtros: [
      filtroSimOuNao("preRequisito", "Pré-requisito", "Tem", "Não tem", (talento) =>
        Boolean(talento.preRequisito),
      ),
    ],
  },
  magia: {
    singular: "Magia",
    plural: "Magias",
    regra: regraDaMagia,
    resumir: resumirMagia,
    descrever: descreverMagia,
    campos: camposDaMagia,
    temTexto: () => false,
    filtros: [
      {
        chave: "nivel",
        rotulo: "Nível da magia",
        valores: ({ nivel }) => [nivel],
        escrever: (nivel) => escreverNivelDaMagia(Number(nivel)),
      },
    ],
  },
  equipamento: {
    singular: "Equipamento",
    plural: "Equipamentos",
    regra: regraDoEquipamento,
    resumir: identificarEquipamento,
    descrever: descreverEquipamento,
    campos: camposDoEquipamento,
    // De muitas armas e ferramentas, o livro só traz a linha da tabela.
    temTexto: () => true,
    filtros: [
      filtroPorTermo("categoria", "Categoria", categoriasDeEquipamento, ({ categoria }) => categoria),
    ],
  },
  "item-magico": {
    singular: "Item mágico",
    plural: "Itens mágicos",
    regra: regraDoItemMagico,
    resumir: resumirItemMagico,
    descrever: descreverItemMagico,
    campos: camposDoItemMagico,
    temTexto: () => false,
    filtros: [
      filtroPorTermo("tipoDeItem", "Tipo de item", tiposDeItemMagico, ({ tipoDeItem }) => tipoDeItem),
      filtroPorTermo("raridade", "Raridade", raridades, ({ raridade }) => raridade),
      filtroSimOuNao("sintonizacao", "Sintonização", "Necessária", "Não precisa", (item) =>
        Boolean(item.sintonizacao),
      ),
    ],
  },
};

export const tiposDaBiblioteca = Object.keys(tipos) as readonly TipoDaBiblioteca[];

export function ehTipoDaBiblioteca(valor: unknown): valor is TipoDaBiblioteca {
  return tiposDaBiblioteca.some((tipo) => tipo === valor);
}

/** O identificador de um item da Biblioteca. O de um item da Campanha nunca tem ":". */
export function idNaBiblioteca({
  tipo,
  chave,
}: {
  readonly tipo: TipoDaBiblioteca;
  readonly chave: string;
}): string {
  return `${tipo}:${chave}`;
}

/** O contrário, esteja o item na Biblioteca ou não; `null` se o identificador não é de lá. */
export function chaveNaBiblioteca(id: string): string | null {
  const [tipo, chave] = id.split(":");
  return ehTipoDaBiblioteca(tipo) && chave ? chave : null;
}

/** O identificador de um item de um destes tipos, que pode não estar na Biblioteca. */
export function identificadorDe(...aceitos: readonly TipoDaBiblioteca[]): Regra {
  return (valor, lugar, problemas) => {
    const chave = typeof valor === "string" ? chaveNaBiblioteca(valor) : null;
    if (chave === null || !aceitos.some((tipo) => valor === idNaBiblioteca({ tipo, chave }))) {
      anotar(problemas, lugar, "deve ser o identificador de um item da Biblioteca");
    }
  };
}

/** Os campos em que os dados de um item citam outros, só pela chave, e o tipo do citado. */
const camposQueCitam: Readonly<Record<string, TipoDaBiblioteca>> = {
  raca: "raca",
  classe: "classe",
  classes: "classe",
  subclasse: "subclasse",
  subclasses: "subclasse",
  lista: "classe",
  magia: "magia",
  magias: "magia",
  equipamento: "equipamento",
  armas: "equipamento",
  ferramentas: "equipamento",
};

/** Os identificadores do que os dados de um item citam. Podem não estar na Biblioteca. */
export function itensCitadosNosDados(dados: unknown): readonly string[] {
  if (typeof dados !== "object" || dados === null) return [];
  return Object.entries(dados).flatMap(([campo, valor]: [string, unknown]) => {
    const tipo = Object.hasOwn(camposQueCitam, campo) ? camposQueCitam[campo] : undefined;
    if (!tipo) return itensCitadosNosDados(valor);
    const chaves: readonly unknown[] = Array.isArray(valor) ? valor : [valor];
    return chaves.flatMap((chave) =>
      typeof chave === "string" ? [idNaBiblioteca({ tipo, chave })] : itensCitadosNosDados(chave),
    );
  });
}

export function singularDe(tipo: TipoDaBiblioteca): string {
  return tipos[tipo].singular;
}

export function pluralDe(tipo: TipoDaBiblioteca): string {
  return tipos[tipo].plural;
}

export function camposDosDados(
  tipo: TipoDaBiblioteca,
  citar: ItensParaCitar,
  efeitos: Campo,
  dosDonos: ReferenciasDosDonos,
): readonly Campo[] {
  return tipos[tipo].campos(citar, efeitos, dosDonos);
}

export function regraDosDados(tipo: TipoDaBiblioteca): Regra {
  return tipos[tipo].regra;
}

interface Item<Nome extends TipoDaBiblioteca> {
  /**
   * Reconhece o mesmo item em Pacotes diferentes: o nome em inglês, em minúsculas
   * e com hifens, como "fire-bolt". Não se repete entre os itens do mesmo tipo.
   */
  readonly chave: string;
  readonly tipo: Nome;
  readonly nome: string;
  /** Em inglês. */
  readonly nomeOriginal: string;
  readonly texto: TextoFormatado;
  readonly dados: DadosPorTipo[Nome];
}

/** O que um item da Biblioteca tem, venha de onde vier. */
export type ItemGuardado = { [Nome in TipoDaBiblioteca]: Item<Nome> }[TipoDaBiblioteca];

/** Um item do Conteúdo base como vai no arquivo. */
export type ItemDoPacote = ItemGuardado & {
  /** Com o livro do Pacote, forma a Referência. */
  readonly referencia: { readonly pagina: number };
};

export function resumir<Nome extends TipoDaBiblioteca>(
  { tipo, dados }: Item<Nome>,
  nomear: Nomear,
): string {
  return tipos[tipo].resumir(dados, nomear);
}

export function descrever<Nome extends TipoDaBiblioteca>(
  { tipo, dados }: Item<Nome>,
  nomear: Nomear,
): ConteudoDoItem {
  return tipos[tipo].descrever(dados, nomear);
}

export function destacar<Nome extends TipoDaBiblioteca>(
  { tipo, dados }: Item<Nome>,
  nomear: Nomear,
): DestaquesDoItem {
  const { destacar, descrever } = tipos[tipo];
  return (destacar ?? descrever)(dados, nomear);
}

export function temTexto<Nome extends TipoDaBiblioteca>({ tipo, texto, dados }: Item<Nome>): boolean {
  return temConteudo(texto) || tipos[tipo].temTexto(dados);
}

export function filtrosDe(tipo: TipoDaBiblioteca): readonly Omit<FiltroProprio<never>, "valores">[] {
  return tipos[tipo].filtros;
}

/** Vazio se o filtro não é do tipo do item. */
export function valoresNoFiltro<Nome extends TipoDaBiblioteca>(
  { tipo, dados }: Item<Nome>,
  chave: string,
): readonly ValorDeFiltro[] {
  return tipos[tipo].filtros.find((filtro) => filtro.chave === chave)?.valores(dados) ?? [];
}
