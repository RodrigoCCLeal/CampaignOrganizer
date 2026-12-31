import type { Biblioteca } from "./biblioteca";
import type { Evolucao } from "./campanha";
import type {
  AcaoDoSistema,
  EstadoDoCombate,
  Participante,
  ParticipanteNaLuta,
  TipoDeAcao,
} from "./combate";
import type { Combates } from "./combates";
import type { QuemEstaNoEncontro } from "./descricao-do-encontro";
import type { Campos, Problema, Regra } from "./esquema";
import type { Campo, Opcao, Rascunho } from "./formulario";
import type { CargaDoInventario, LinhaDoSistema } from "./descricao-do-inventario";
import type { Inventario, LinhaDoInventario } from "./inventario";
import type { AvisoDoLink, ConteudoDoResumo } from "./links";
import type { Personagem } from "./personagem";
import type { Personagens } from "./personagens";
import type { Acaso, GeradorDeIds } from "./portas";
import type { Falha } from "./resultado";
import type {
  CampoDeDado,
  DadosDaRolagem,
  Formula,
  GrupoDeDados,
  ModoDaRolagem,
  Rolagem,
  RolagemAchada,
  RolagemPronta,
} from "./rolagens";
import type { EncontroNoSistema, LembreteNoSistema, ParticipanteNoSistema } from "./sistemas";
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
  readonly rolagens: RolagensDoSistema;
  readonly encontro: EncontroDoSistema;
  readonly combate: CombateDoSistema;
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

/** De um lado de uma `MudancaNaFicha` ao outro. */
export interface TrocaDeLado<Lado = object> {
  readonly de: Lado;
  readonly para: Lado;
}

/** `ficaram` são os nomes do que não estava como em `de` e por isso não mudou. */
export interface FichaTrocada<Ficha = object> {
  readonly ficha: Ficha;
  readonly ficaram: readonly string[];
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
  /** O que há nela, para quem escolhe entre ela e a simples, como "Com raça, classe e nível.". */
  readonly emPoucasPalavras: string;
  /** O que mostrar dela na barra lateral, também se nada foi preenchido. */
  readonly resumir: (
    personagem: Pick<Personagem, "tipo" | "fichaCompleta" | "inventario" | "xp">,
    fontes: FontesDoResumoDaFicha,
    /** Com tudo o que ela pode rolar. */
    paraRolar: boolean,
  ) => ResumoDaFicha;
  /** Uma das rolagens dela, pela chave. */
  readonly rolagem: (
    personagem: Pick<Personagem, "nome" | "fichaSimples" | "fichaCompleta" | "inventario">,
    chave: string,
    fontes: Pick<FontesDoResumoDaFicha, "biblioteca" | "nomeDoLink">,
  ) => RolagemAchada;
  /** Leva o estado dela a como uma ação do Combate o deixou ou o encontrou. `null` se nada foi preenchido. */
  readonly trocarEstado: (ficha: Ficha | null, troca: TrocaDeLado) => FichaTrocada<Ficha>;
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
  /** Uma das rolagens dela, pela chave. `nome` é o do NPC. */
  readonly rolagem: (ficha: Ficha, nome: string, chave: string) => RolagemAchada;
  /** Como `FichaCompletaDoSistema.trocarEstado`. */
  readonly trocarEstado: (ficha: Ficha, troca: TrocaDeLado) => FichaTrocada<Ficha>;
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
  readonly naTela: InventarioNaTela;
  /** O que depende da Biblioteca. */
  readonly comBiblioteca: (fontes: FontesDoInventario) => ItensDoInventario;
}

/** O que a tela do Inventário diz e muda de um Sistema para outro. */
export interface InventarioNaTela {
  /** `null` se o Sistema não mede a carga. */
  readonly carga: CargaNaTela | null;
  /** O título das moedas, como "Moedas". */
  readonly moedas: string;
  /** O que se perde ao deixar de controlar o dinheiro de um NPC. */
  readonly moedasApagadas: string;
  /** A marca de `LinhaDoInventario.sintonizado`; `null` se nenhum item pede algo além de ser equipado. */
  readonly sintonizado: string | null;
  /** Sobre a escolha da `base` de uma linha; `null` se nenhuma tem o que escolher. */
  readonly base: string | null;
  /** O campo que acrescenta um item da Biblioteca. */
  readonly acrescentar: {
    readonly rotulo: string;
    readonly semNome: string;
    readonly semItens: string;
  };
  /** O que se perde em uma Transferência. */
  readonly aoTransferir: string;
}

export interface CargaNaTela {
  /** Antes do total, como "Peso total". */
  readonly total: string;
  /** Depois dele, conforme o dinheiro seja controlado ou não. */
  readonly comDinheiro: string;
  readonly semDinheiro: string;
  /** Antes dos itens de que não se sabe a carga. */
  readonly desconhecida: string;
  /** O campo em que o Mestre anota a de uma unidade, como "Peso de um, em kg". */
  readonly deUm: string;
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

/**
 * O que há entre os dados e o total. Digitados ou rolados pelo aplicativo, os dados são lidos do mesmo
 * jeito. Quais rolagens existem, dizem as Fichas e os itens da Biblioteca.
 */
export interface RolagensDoSistema {
  /** Como a tela oferece os modos além de "normal"; `null` se não há outro. */
  readonly modos: ModosDaRolagem | null;
  /** Se a fórmula pode ser rolada também nos outros modos, além de "normal". */
  readonly aceitaModos: (formula: Formula) => boolean;
  /** O que dizer de um modo em uma fórmula que não o aceita. */
  readonly modoRecusado: Falha;
  /** Como ler os dados de um grupo; `null` se é só somá-los. */
  readonly lerGrupo: (grupo: GrupoDeDados, modo: ModoDaRolagem) => LeituraDoGrupo | null;
  /** O que fazer da soma dos dados com o bônus. */
  readonly totalizar: (soma: number, rolagem: RolagemPronta) => Pick<Rolagem, "total" | "aviso">;
}

export interface ModosDaRolagem {
  /** Sobre as opções, como "Próximas rolagens de d20". */
  readonly legenda: string;
  readonly opcoes: readonly ModoParaEscolher[];
}

export interface ModoParaEscolher extends Opcao<Exclude<ModoDaRolagem, "normal">> {
  /** Junto do resultado, como "Com vantagem". */
  readonly noResultado: string;
  /** Junto de uma rolagem que não o aceita. */
  readonly semEfeito: string;
}

export interface LeituraDoGrupo {
  /** O que pedir para digitar os dados físicos: um para cada `obter` de `ler`, na mesma ordem. */
  readonly campos: readonly CampoDeDado[];
  /** `obter` dá o próximo dado, rolado ou digitado. */
  readonly ler: (obter: () => number) => DadosDaRolagem["valores"];
}

/** De onde o Sistema tira o que precisa de quem está em um Encontro ou em um Combate. */
export interface FontesDosParticipantes extends FontesDoInventario {
  /** `null` se ele não existe mais. */
  readonly personagem: (id: string) => Personagem | null;
  /** Por que não dá para consultar um Personagem ou um Inimigo; `null` se dá. */
  readonly avisoDoLink: (id: string) => AvisoDoLink | null;
}

/**
 * O que o comum dá a cada Sistema para ele cumprir as próprias ações e consultas. Existe desde que o
 * aplicativo abre: o que a Campanha aberta muda vem de `participantes.biblioteca` e de `evolucao`.
 */
export interface FontesDasAcoes {
  readonly ids: GeradorDeIds;
  readonly personagens: Pick<Personagens, "achar" | "localizar" | "trocar">;
  readonly combates: Pick<Combates, "emAndamento" | "registrar" | "encerrar">;
  /** Não guarde a `biblioteca`: ela muda com a Campanha. */
  readonly participantes: FontesDosParticipantes;
  /** `null` sem Campanha aberta. */
  readonly evolucao: () => Evolucao | null;
}

/** O que o Sistema sabe de um Encontro, como a dificuldade dele. Quem está nele é comum. */
export interface EncontroDoSistema {
  /** O Encontro inteiro, pronto para a tela. */
  readonly descrever: (quem: QuemEstaNoEncontro, fontes: FontesDosParticipantes) => EncontroNoSistema;
  /** O que acrescentar ao resumo: os `dados`, antes dos PCs, e as `secoes`, depois de quem está nele. */
  readonly resumir: (
    quem: QuemEstaNoEncontro,
    fontes: FontesDosParticipantes,
  ) => Required<Pick<ConteudoDoResumo, "dados" | "secoes">>;
}

/**
 * O que a condução do Combate precisa saber de um Sistema. Ela cuida de quem está na luta, da vez, da
 * rodada e do desfazer; o resto são ações do próprio Sistema, que ela guarda e refaz por `acoes`. De cada
 * Participante, o Sistema tem uma `Luta`, com tudo o que não é da Ficha. Monte com `definirCombate`.
 */
export interface CombateDoSistema<
  Luta = object,
  DoExemplar = object,
  Acao extends AcaoDoSistema = AcaoDoSistema,
  Descrito extends ParticipanteNoSistema = ParticipanteNoSistema,
> {
  /** Os campos que um exemplar de Inimigo guarda ao entrar, além dos comuns. */
  readonly regraDoExemplar: Campos;
  /** Os campos `antes` e `depois` de uma `MudancaNaFicha`. */
  readonly regraDaTroca: Campos;
  /** Pelo `tipo`, que vai no arquivo. Nenhum pode ser um dos da condução. */
  readonly acoes: { readonly [Tipo in Acao["tipo"]]: TipoDeAcao<Extract<Acao, { tipo: Tipo }>, Luta> };
  readonly ordem: OrdemDosTurnos;
  /** O que dizer ao excluir um Personagem que está ou esteve no Combate em andamento. */
  readonly aoExcluir: ExclusaoNoCombate;
  /** O que guardar de um Inimigo ao entrar: uma mudança na Biblioteca não muda a luta. */
  readonly dadosDoExemplar: (inimigo: ItemGuardado) => DoExemplar;
  readonly aoEntrar: (participante: Participante<DoExemplar>) => Luta;
  /** Quem saiu, com uma rodada a mais ou a menos. */
  readonly passarForaDaLuta: (luta: Luta, rodadas: 1 | -1) => Luta;
  /** Para dizer o que o "Desfazer" tira, como "dano de 5 em Aria". */
  readonly descreverAcao: (acao: Acao, nomeDe: (participante: string) => string) => string;
  /** O que mostrar de um Participante além de quem ele é e da vez dele. */
  readonly descrever: (
    quem: ParticipanteNaLuta<Luta>,
    combate: EstadoDoCombate<Luta>,
    fontes: FontesDosParticipantes,
  ) => Descrito;
  /** O que o Mestre precisa resolver nele. */
  readonly lembrar: (quem: ParticipanteNaLuta<Luta>, descrito: Descrito) => readonly LembreteNoSistema[];
  /** O que consultar de um exemplar. `inimigo` é `null` se ele não está na Biblioteca. */
  readonly resumirExemplar: (
    luta: Luta,
    inimigo: { readonly item: ItemGuardado; readonly resumo: ConteudoDoResumo } | null,
  ) => ConteudoDoResumo;
}

/** O número que põe cada um na ordem dos turnos, que os arquivos chamam de `iniciativa`. */
export interface OrdemDosTurnos {
  /** Confere um número, digitado ou de um arquivo. */
  readonly regra: Regra;
  /** O que dizer de um que não serve. */
  readonly invalida: Falha;
  readonly naTela: OrdemNaTela;
  /** O que o "Desfazer" tira, como "iniciativa de Aria". `quem` também pode ser "3 Participantes". */
  readonly descrever: (quem: string) => string;
  /** Se quem chega à ordem fica antes de um que já está nela. Em um empate, o Mestre ainda pode trocar. */
  readonly vemAntes: (quem: NaOrdem, outro: NaOrdem) => boolean;
  /** O de quem ainda não tem, sem o Mestre digitar; `null` se só ele pode dizer. */
  readonly obter: (quem: QuemPedeAVez, acaso: Acaso) => number | Falha | null;
}

/** O que a tela do Combate diz da ordem e muda de um Sistema para outro. */
export interface OrdemNaTela {
  /** O nome do número, como "Iniciativa". */
  readonly nome: string;
  /** O de um Participante, como "Iniciativa de Aria". */
  readonly de: (nome: string) => string;
  /** O botão que o rola, como "Rolar a iniciativa de Aria"; `null` se ele não é rolado. */
  readonly rolar: ((nome: string) => string) | null;
  /** Antes do primeiro turno, com quantos ainda faltam. */
  readonly antesDoPrimeiroTurno: string;
  readonly todosTem: string;
  readonly quemFicarSem: string;
  /** O botão que o dá a quem falta, por `OrdemDosTurnos.obter`. */
  readonly obterAsQueFaltam: string;
  /** Se o dos PCs vem dos jogadores: o botão não aparece quando só faltam os deles. */
  readonly pcsDizem: boolean;
  readonly empate: string;
  /** O que saber ao preencher o de quem chega com a luta em andamento. */
  readonly nosReforcos: string;
}

export interface ExclusaoNoCombate {
  readonly naLuta: string;
  /** De quem já saiu; `null` se não há o que dizer. */
  readonly depoisDeSair: string | null;
}

export type NaOrdem = Pick<ParticipanteNaLuta, "iniciativa">;

export interface QuemPedeAVez {
  /** O de agora, que pode ter mudado desde que ele entrou. */
  readonly tipo: Participante["tipo"];
  readonly rolagem: (chave: string) => RolagemAchada;
}

/** O que a Biblioteca, os Pacotes e o Conteúdo próprio precisam saber dos itens de um Sistema. */
export interface BibliotecaDoSistema {
  /** Pelo nome que vai nos arquivos, na ordem em que aparecem no filtro. */
  readonly tipos: TiposDeItem;
  /** Como o Sistema chama os que `ConteudoDoItem.atributos` mostra. */
  readonly nomeDosAtributos: string;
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

/** Como `definirFichaCompleta`: a condução só entrega a um Sistema as lutas e as ações que são dele. */
export function definirCombate<
  Luta extends object,
  DoExemplar extends object,
  Acao extends AcaoDoSistema,
  Descrito extends ParticipanteNoSistema,
>(combate: CombateDoSistema<Luta, DoExemplar, Acao, Descrito>): CombateDoSistema {
  return combate as unknown as CombateDoSistema;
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
