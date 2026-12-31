import type { Biblioteca } from "./biblioteca";
import type { Evolucao } from "./campanha";
import type { Problema, Regra } from "./esquema";
import type { Campo, Opcao, Rascunho } from "./formulario";
import type { CargaDoInventario, LinhaDoSistema } from "./descricao-do-inventario";
import type { Inventario, LinhaDoInventario } from "./inventario";
import type { ConteudoDoResumo } from "./links";
import type { Personagem } from "./personagem";
import type { Falha } from "./resultado";
import type { RolagemAchada } from "./rolagens";
import type {
  ConteudoDoItem,
  DestaquesDoItem,
  ItemGuardado,
  ItensParaCitar,
  Nomear,
  TipoDaBiblioteca,
  ValorDeFiltro,
} from "./tipos-da-biblioteca";
import type { Dinheiro } from "./valor-em-moedas";

/** O que identifica um Sistema na tela e nos arquivos. */
export interface Sistema {
  readonly id: string;
  readonly nome: string;
}

/**
 * Tudo o que um Sistema fornece ao que é comum. Cada um cumpre a sua em
 * `sistemas/<sistema>/definicao.ts`; o comum a recebe de `acharDefinicao`, em
 * `sistemas.ts`, e nunca importa um Sistema pelo nome. Só entra aqui o que o comum já usa.
 */
export interface DefinicaoDeSistema {
  readonly sistema: Sistema;
  /** As formas de evolução que o Mestre pode escolher na Campanha, na ordem da tela. */
  readonly evolucoes: readonly Evolucao[];
  readonly biblioteca: BibliotecaDoSistema;
  readonly fichaCompleta: FichaCompletaDoSistema;
  readonly fichaSimples: FichaSimplesDoSistema;
  readonly inventario: InventarioDoSistema;
}

/** O que é preciso de uma Ficha, completa ou simples, para ler e gravar `personagens.json`. */
export interface FichaNoArquivo<Ficha = object> {
  /** Confere uma que veio de um arquivo. */
  readonly ehValida: (ficha: unknown) => boolean;
  /**
   * Passa uma, ainda não conferida, da versão de `personagens.json` em que foi gravada para a atual. Um
   * Sistema só precisa conhecer as versões em que já existia.
   */
  readonly migrar: (
    ficha: Readonly<Record<string, unknown>>,
    versao: number,
  ) => Readonly<Record<string, unknown>>;
  /** Os itens da Biblioteca que ela cita, também os que não valem agora. */
  readonly linksDe: (ficha: Ficha) => readonly string[];
}

type ResumoDaFicha = Pick<ConteudoDoResumo, "descricao" | "dados" | "rolagens" | "secoes">;

/**
 * O que o Personagem precisa da Ficha completa de um Sistema. Ele a guarda sem saber o que há nela, só
 * como um `object`; criá-la, mudá-la e mostrá-la são ações e consultas do próprio Sistema. Monte com
 * `definirFichaCompleta`.
 */
export interface FichaCompletaDoSistema<Ficha = object, DaLinha = object> extends FichaNoArquivo<Ficha> {
  /** O que ela guarda de uma linha do Inventário, como as escolhas e os Valores fixados; `null` se nada. */
  readonly guardadoDaLinha: (ficha: Ficha, linha: string) => DaLinha | null;
  /** Sem o que ela guarda de uma linha que saiu do Inventário. */
  readonly semLinha: (ficha: Ficha, linha: string) => Ficha;
  /** Com o que ela guardava de uma linha que volta. */
  readonly comLinha: (ficha: Ficha, guardado: DaLinha) => Ficha;
  /** O que mostrar dela na barra lateral, também se nada foi preenchido. */
  readonly resumir: (
    personagem: Pick<Personagem, "tipo" | "fichaCompleta" | "inventario" | "xp">,
    fontes: FontesDoResumoDaFicha,
    /** Com tudo o que ela pode rolar. */
    paraRolar: boolean,
  ) => ResumoDaFicha;
}

/**
 * Como `FichaCompletaDoSistema`, para a Ficha simples de um NPC, que tem o formato de um Inimigo. Monte
 * com `definirFichaSimples`.
 */
export interface FichaSimplesDoSistema<Ficha = object> extends FichaNoArquivo<Ficha> {
  /** O começo de uma que não parte de um Inimigo, já válida. */
  readonly doZero: Ficha;
  /** Uma cópia de um Inimigo da Biblioteca, sem nada que a ligue a ele. */
  readonly copiar: (
    inimigo: string,
    /** A do Sistema da Campanha aberta. */
    biblioteca: Biblioteca,
  ) => { readonly ok: true; readonly ficha: Ficha } | Falha;
  /** O que mostrar dela na barra lateral, com tudo o que ela pode rolar se for `paraRolar`. */
  readonly resumir: (ficha: Ficha, paraRolar: boolean) => ResumoDaFicha;
}

export interface FontesDoResumoDaFicha {
  /** A do Sistema da Campanha aberta. */
  readonly biblioteca: Biblioteca;
  readonly nomeDoLink: (id: string) => string;
  readonly evolucao: Evolucao | null;
}

/** O que é preciso do Sistema para ler um Inventário de um arquivo. */
export interface InventarioNoArquivo {
  /** Confere um inteiro. */
  readonly regra: Regra;
  readonly dinheiro: Pick<Dinheiro, "nenhum">;
}

/**
 * O que o Inventário, a Transferência, a compra e a venda precisam saber de um Sistema. O que uma linha
 * guarda é igual em todos; o que isso quer dizer, só ele sabe. Monte com `definirInventario`.
 */
export interface InventarioDoSistema extends InventarioNoArquivo {
  readonly dinheiro: Dinheiro;
  /** Os tipos de item da Biblioteca que podem ir para ele, com o nome no plural, para as mensagens. */
  readonly tipos: Readonly<Partial<Record<TipoDaBiblioteca, string>>>;
  /** Os que o Mestre pode escolher como a `base` de uma linha. */
  readonly tiposDeBase: readonly TipoDaBiblioteca[];
  /** Os `id` que uma linha não pode ter, porque a Ficha os usa para outra coisa. */
  readonly idsReservados: readonly string[];
  /** O nome do `peso` de uma linha, com o artigo, como "O peso". */
  readonly medidaDeCarga: string;
  /** De onde vem o valor sugerido em uma venda a Lojista, em poucas palavras. */
  readonly regraDaVenda: string;
  /**
   * Quanto do valor de uma compra sai do dinheiro de quem compra e vai para o de quem vende, de 0 ao valor
   * inteiro. Uma venda a Lojista desconta sempre tudo.
   */
  readonly descontoDaCompra: (compra: CompraADescontar) => number;
  /** O que depende da Biblioteca. */
  readonly comBiblioteca: (fontes: FontesDoInventario) => ItensDoInventario;
}

export interface CompraADescontar {
  /** Na menor moeda. */
  readonly valor: number;
  /** A completa de quem compra; `null` se é o grupo, se usa a simples ou se nada foi preenchido. */
  readonly fichaCompleta: object | null;
}

export type FontesDoInventario = Pick<FontesDoResumoDaFicha, "biblioteca" | "nomeDoLink">;

/** As linhas de um Inventário como o Sistema as entende, com a Biblioteca de agora. */
export interface ItensDoInventario {
  /** `null` se o item não está na Biblioteca. */
  readonly tipoDoItem: (item: string) => TipoDaBiblioteca | null;
  readonly nomeDaLinha: (linha: LinhaDoInventario) => string;
  /** O preço de uma unidade, na menor moeda, sem nenhum ajuste; `null` se a Biblioteca não tem um. */
  readonly precoDaLinha: (linha: LinhaDoInventario) => number | null;
  /** O que pagar por tantas em uma venda a Lojista, na menor moeda; `null` se falta o preço. */
  readonly valorSugerido: (linha: LinhaDoInventario, quantidade: number) => number | null;
  /** O que a linha pode ser, para o Mestre escolher; vazio se não há o que escolher. */
  readonly basesDaLinha: (linha: LinhaDoInventario) => readonly Opcao<string>[];
  /** Por que ela não pode passar a estar equipada, sintonizada ou com a `base` como em `nova`; `null` se pode. */
  readonly recusaDoUso: (nova: LinhaDoInventario, atual: LinhaDoInventario) => Falha | null;
  readonly descreverLinha: (linha: LinhaDoInventario) => LinhaDoSistema;
  /** `null` se o Sistema não mede a carga. */
  readonly medirCarga: (inventario: Inventario) => CargaDoInventario | null;
}

/** O que a Biblioteca, os Pacotes e o Conteúdo próprio precisam saber dos itens de um Sistema. */
export interface BibliotecaDoSistema {
  /** Pelo nome que vai nos arquivos, na ordem em que aparecem no filtro. */
  readonly tipos: TiposDeItem;
  /** Os campos em que os dados de um item citam outros, só pela chave, e o tipo do citado. */
  readonly camposQueCitam: Readonly<Record<string, TipoDaBiblioteca>>;
  /** Os nomes, pela chave, do que os itens podem citar mesmo que nenhum Pacote o traga. */
  readonly nomesConhecidos: Readonly<Partial<Record<TipoDaBiblioteca, Readonly<Record<string, string>>>>>;
  /** Os mesmos itens, na mesma ordem, com o que uns acrescentam aos outros. */
  readonly completar: (itens: readonly ItemGuardado[]) => readonly ItemGuardado[];
  /** O nome do que há com esta chave dentro dos dados de um item, que pode não estar na Biblioteca. */
  readonly nomearParte: (dados: object | undefined, chave: string) => string;
  /** Se os `dados` usam algo de Conteúdo próprio que está dentro dos de `outro`, sem dizer de quem é. */
  readonly usaParteDe: (dados: object, outro: object) => boolean;
  readonly cadastro: CadastroDoSistema;
}

/** Monte com `definirTipos`. */
export type TiposDeItem = Readonly<Partial<Record<TipoDaBiblioteca, TipoDeItem>>>;

/** O que muda de um tipo de item para outro. */
export interface TipoDeItem<Dados = object> {
  readonly singular: string;
  readonly plural: string;
  /** Confere `dados`. */
  readonly regra: Regra;
  readonly resumir: (dados: Dados, nomear: Nomear) => string;
  readonly descrever: (dados: Dados, nomear: Nomear) => ConteudoDoItem;
  /** O que mostrar na barra lateral. Ausente, os `dados` e as `secoes` de `descrever`. */
  readonly destacar?: (dados: Dados, nomear: Nomear) => DestaquesDoItem;
  /** Para preencher `dados`. O rascunho é o deles, porque um campo pode depender dos outros. */
  readonly campos: (rascunho: unknown, acervo: Acervo) => readonly Campo[];
  /** Se há texto do item também em `dados`, e o campo `texto` pode ficar vazio. */
  readonly temTexto: (dados: Dados) => boolean;
  readonly filtros: readonly FiltroDoTipo<Dados>[];
  /** Uma das rolagens do item, pela chave. Ausente nos tipos que não têm nenhuma. */
  readonly rolagem?: (dados: Dados, nome: string, chave: string) => RolagemAchada;
}

/** Um filtro que só faz sentido em um tipo de item, como o nível da magia. */
export interface FiltroDoTipo<Dados = object> {
  /** Não se repete, nem entre tipos diferentes. */
  readonly chave: string;
  readonly rotulo: string;
  /** Os valores pelos quais o item é achado. */
  readonly valores: (dados: Dados) => readonly ValorDeFiltro[];
  readonly escrever: (valor: ValorDeFiltro, nomear: Nomear) => string;
  /** A ordem das opções. Ausente, a dos números ou a alfabética. */
  readonly ordem?: readonly ValorDeFiltro[];
}

/** O que há na Biblioteca, para o cadastro de um item que cita outros. */
export interface Acervo {
  readonly item: (tipo: TipoDaBiblioteca, chave: string) => ItemGuardado | null;
  /** Em ordem alfabética. */
  readonly itens: () => readonly ItemGuardado[];
  readonly citar: ItensParaCitar;
  readonly nomear: Nomear;
}

/** Os Efeitos, e o mais que o formulário não mostra na forma em que é guardado. */
export interface CadastroDoSistema {
  /** Os dados do item na forma do formulário. */
  readonly abrir: (item: ItemGuardado, acervo: Acervo) => Rascunho;
  /** O contrário de `abrir`. */
  readonly fechar: (dados: Rascunho) => Rascunho;
  /** O que só a forma do formulário diz, e as regras dos tipos não veem. */
  readonly conferir: (dados: unknown) => readonly Problema[];
  /** Os dados para uma cópia, com outra chave no que o aplicativo identificou dentro do item. */
  readonly renovarChaves: (item: ItemGuardado, acervo: Acervo, nova: () => string) => object;
}

/**
 * Cada função de um tipo pede os dados dele, e o comum só tem um `object`. O único ponto em que essa
 * diferença é desfeita é aqui: um item só chega a elas depois de aceito pela `regra` do mesmo tipo.
 */
export function definirTipos<DadosPorTipo>(tipos: {
  readonly [Nome in keyof DadosPorTipo]: TipoDeItem<DadosPorTipo[Nome]>;
}): TiposDeItem {
  return tipos as TiposDeItem;
}

/**
 * Como em `definirTipos`, o único ponto em que a Ficha de um Sistema passa a ser, para o comum, só um
 * `object`: ele nunca entrega a um Sistema a de outro, porque todas as de uma Campanha são do dela.
 */
export function definirFichaCompleta<Ficha extends object, DaLinha extends object>(
  ficha: FichaCompletaDoSistema<Ficha, DaLinha>,
): FichaCompletaDoSistema {
  return ficha as unknown as FichaCompletaDoSistema;
}

/** Como `definirFichaCompleta`. */
export function definirFichaSimples<Ficha extends object>(
  ficha: FichaSimplesDoSistema<Ficha>,
): FichaSimplesDoSistema {
  return ficha as unknown as FichaSimplesDoSistema;
}

/** O de um item que já foi conferido, ou que a tela tirou da lista deste Sistema. */
export function tipoDeItem({ tipos }: BibliotecaDoSistema, tipo: TipoDaBiblioteca): TipoDeItem {
  const achado = tipos[tipo];
  if (!achado) throw new Error(`O Sistema não tem itens do tipo "${tipo}".`);
  return achado;
}

export function tiposDe({ tipos }: BibliotecaDoSistema): readonly TipoDaBiblioteca[] {
  return Object.keys(tipos) as TipoDaBiblioteca[];
}

export function ehTipoDe({ tipos }: BibliotecaDoSistema, valor: unknown): valor is TipoDaBiblioteca {
  return typeof valor === "string" && Object.hasOwn(tipos, valor);
}
