/**
 * Interface pública do módulo de regras. A interface gráfica e os testes usam
 * só o que é exportado aqui.
 */
import type {
  AtribuicaoDePacote,
  CampoQueCita,
  DetalhesDoItem,
  FiltroDaBiblioteca,
  ItemDaBiblioteca,
  NomeCitado,
  OpcoesDeFiltro,
} from "./biblioteca";
import { Bibliotecas } from "./bibliotecas";
import { BuscaGeral, type ResultadoDaBusca } from "./busca";
import { evolucoesDoSistema, type Campanha, type Evolucao } from "./campanha";
import {
  CampanhaAberta,
  type AvisoDaAbertura,
  type MudancaDeCampanha,
  type NovaCampanha,
} from "./campanha-aberta";
import { interpretarCopia, serializarCopia } from "./copia";
import {
  Copias,
  LIMITE_DE_COPIAS,
  type ResultadoDeListarCopias,
} from "./copias-de-seguranca";
import { Gravador, type Gravacao } from "./gravador";
import type { Campo, Opcao, Rascunho } from "./formulario";
import { condicoesDescritas, type CondicaoDescrita } from "./condicoes";
import { quemEstaEm, type Encontro } from "./encontro";
import {
  Encontros,
  type MudancaDeEncontro,
  type MudancaNoEncontro,
  type NovoEncontro,
} from "./encontros";
import {
  Combates,
  type AplicacaoNoCombate,
  type CondicaoNosAlvos,
  type NovoCombate,
  type PedidoNoCombate,
  type PreparoDoCombate,
  type Reforcos,
  type ResultadoDaSugestao,
  type ResultadoDeDesfazer,
} from "./combates";
import { opcoesDeDano } from "./dano";
import type { CombateDescrito, ResumoDoParticipante } from "./descricao-do-combate";
import type { EncontroDescrito } from "./descricao-do-encontro";
import type { Sistema } from "./definicao-de-sistema";
import type { PedidoDeDescanso, ResultadoDoDescanso } from "./descanso";
import type { EscolhasDaSubida, ResultadoDaPreviaDaSubida } from "./subida-de-nivel";
import type { MudancaDoEstado } from "./estado-atual";
import type { OpcoesDaFicha } from "./descricao-da-ficha";
import type { FiltroDeMagias, MagiaParaAFicha } from "./descricao-das-magias";
import type { Atributo, Condicao, TipoDeDano } from "./dnd5e";
import type { BasesDoInventario, InventarioDescrito } from "./descricao-do-inventario";
import type { MudancaDaFichaCompleta } from "./ficha-completa";
import {
  metodosDeAtributos,
  type DistribuicaoDeAtributos,
  type MetodoDeAtributos,
  type MetodoDeDistribuicao,
} from "./metodos-de-atributos";
import { opcoesDeNivelDeMagia } from "./magia";
import {
  vaiNoInventario,
  type Moedas,
  type MudancaNoInventario,
  type NovoItemDoInventario,
} from "./inventario";
import type { Compra, PreviaDaCompra } from "./compra";
import { regraDaVenda, type VendaALojista } from "./venda";
import { InventarioDoGrupo } from "./inventario-do-grupo";
import type { PreviaDaDivisao } from "./divisao-do-dinheiro";
import { Inventarios, type TransferenciaADesfazer } from "./inventarios";
import type { PrecosDeVenda, PrecosNaBiblioteca } from "./precos-de-venda";
import { moedasDosPrecos, type Quantia } from "./valor-em-moedas";
import { camposDaFichaSimples } from "./ficha-simples";
import { extensoesDeImagem, extensoesDeMapa } from "./imagens";
import { Exportador, nomeParaExportar } from "./exportador";
import {
  Importador,
  type EscolhasDaImportacao,
  type ResultadoDoExame,
} from "./importador";
import { ItensCitados } from "./itens-citados";
import { ItensRecentes, type ItemRecente } from "./itens-recentes";
import { Links, type AvisoDoLink, type Citacao, type ItemParaLigar, type Resumo } from "./links";
import { Lixeira, type ItemNaLixeira, type ResultadoDeApagar } from "./lixeira";
import type { Posicao as PosicaoNoMapa } from "./enquadramento";
import type { Mapa } from "./mapa";
import type { Marcador } from "./marcador";
import { Mapas, type MudancaDeMapa, type NovoMapa } from "./mapas";
import type { FiltroDeMarcadores, MarcadorNoMapa, MudancaDeMarcador } from "./marcadores";
import type { Nota } from "./nota";
import { Notas, type FiltroDeNotas, type MudancaDeNota, type NovaNota } from "./notas";
import type { Personagem } from "./personagem";
import {
  Personagens,
  type FichaDescrita,
  type FiltroDePersonagens,
  type MudancaDePersonagem,
  type NovaFicha,
  type CompradorDaVenda,
  type NovoPersonagem,
} from "./personagens";
import { pastaDeCampanha, type Portas } from "./portas";
import type { PreparoDoMapa } from "./preparo";
import { Preferencias, type Tema } from "./preferencias";
import { Recentes, type CampanhaRecente } from "./recentes";
import {
  itemNaoEncontrado,
  juntar,
  nenhumaCampanhaAberta,
  sucesso,
  type Resultado,
  type ResultadoDaCriacao,
  type ResultadoComMensagem,
} from "./resultado";
import {
  preparar,
  prepararLivre,
  rolar,
  type AlvoDaRolagem,
  type DanoParaRolar,
  type ModoDaRolagem,
  type OpcoesDaRolagem,
  type ResultadoDaRolagem,
  type Rolagem,
  type ResultadoDoPreparo,
  type RolagemAchada,
} from "./rolagens";
import { sistemas } from "./sistemas";
import { resultadoDoTeste, type ResultadoDoTeste } from "./testes-contra-a-morte";
import { linksDoTexto, type TextoFormatado } from "./texto-formatado";
import { bibliotecaDasFichas } from "./sistemas/dnd5e/biblioteca-da-ficha";
import type { TipoDaBiblioteca } from "./tipos-da-biblioteca";
import type { OQuePassa, Transferencia } from "./transferencia";
import type { ResultadoDaDivisaoDeXp, XpDescrito } from "./xp";
import type { AjustesDoXp, XpDoCombate } from "./xp-do-combate";

export type {
  AtribuicaoDePacote,
  CampoQueCita,
  DetalhesDoItem,
  FiltroDaBiblioteca,
  ItemDaBiblioteca,
  NomeCitado,
  OpcoesDeFiltro,
  TipoNoFiltro,
} from "./biblioteca";
export type { AchadoNaBusca, ResultadoDaBusca } from "./busca";
export type { Campanha, Evolucao } from "./campanha";
export type { AvisoDaAbertura, MudancaDeCampanha, NovaCampanha } from "./campanha-aberta";
export type { CopiaDeSeguranca, ResultadoDeListarCopias } from "./copias-de-seguranca";
export { EdicaoDeTexto, type Posicao, type Selecao } from "./edicao-de-texto";
export type { Atributo, Condicao, Descanso, TipoDeDano } from "./dnd5e";
export type { ParcelaDeDano } from "./dano";
export type {
  AlvoDaAplicacao,
  AlvoDoPedido,
  AplicacaoNoCombate,
  CondicaoNosAlvos,
  InimigoParaOCombate,
  NovoCombate,
  NpcParaOCombate,
  PedidoNoCombate,
  PreparoDoCombate,
  Reforcos,
  ResultadoDeDesfazer,
  ResultadoDaSugestao,
  ValorSugerido,
} from "./combates";
export type { ValorNoAlvo } from "./combate";
export type { LembreteDoCombate } from "./lembretes-do-combate";
export type {
  CombateDescrito,
  CondicaoNoCombate,
  LendariasNoCombate,
  MorteDescrita,
  ParticipanteDescrito,
  ResumoDoParticipante,
} from "./descricao-do-combate";
export type { ResultadoDoTeste } from "./testes-contra-a-morte";
export type { Encontro } from "./encontro";
export type { MudancaDeEncontro, MudancaNoEncontro, NovoEncontro } from "./encontros";
export type {
  AdversarioDescrito,
  DificuldadeDoEncontro,
  EncontroDescrito,
  ForaDaConta,
  InimigoDescrito,
  NpcDescrito,
  PcDoEncontro,
} from "./descricao-do-encontro";
export {
  Enquadramento,
  vistaAjustada,
  type Pedaco,
  type Ponto,
  type Posicao as PosicaoNoMapa,
  type Vista,
} from "./enquadramento";
export {
  camposVisiveis,
  emBranco,
  mudarCampo,
  temOQuePerder,
  valorInicial,
  type Campo,
  type Opcao,
  type Rascunho,
  type ValorDeOpcao,
} from "./formulario";
export type { Gravacao } from "./gravador";
export type {
  AvisoDoLink,
  Citacao,
  ConteudoDoResumo,
  ItemDaCampanha,
  ItemParaLigar,
  Resumo,
  TipoDeItem,
} from "./links";
export type { ItemRecente } from "./itens-recentes";
export type { ItemNaLixeira, ResultadoDeApagar } from "./lixeira";
export type { Mapa } from "./mapa";
export type { MudancaDeMapa, NovoMapa } from "./mapas";
export type { CorDeMarcador, IconeDeMarcador, Marcador, TipoDeMarcador } from "./marcador";
export type { FiltroDeMarcadores, MarcadorNoMapa, MudancaDeMarcador } from "./marcadores";
export type { Nota } from "./nota";
export type { FiltroDeNotas, MudancaDeNota, NovaNota } from "./notas";
export type { Personagem, TipoDeFicha, TipoDePersonagem } from "./personagem";
export type {
  FichaDescrita,
  FiltroDePersonagens,
  MudancaDePersonagem,
  NovaFicha,
  CompradorDaVenda,
  NovoPersonagem,
} from "./personagens";
export type { CondicaoDescrita } from "./condicoes";
export type { EstadoDescrito, MudancaDoEstado } from "./estado-atual";
export type {
  DadosDeVidaNoDescanso,
  DescansoDescrito,
  PedidoDeDescanso,
  ResultadoDoDescanso,
} from "./descanso";
export type { MudancaPrevista } from "./previa";
export type {
  EscolhasDaSubida,
  MagiasDoNivel,
  PvDoNivel,
  ResultadoDaPreviaDaSubida,
  SubidaDescrita,
} from "./subida-de-nivel";
export type { DadosDeVidaDescritos, UsosDaFicha, UsosDescritos } from "./usos";
export type {
  AtributoDaFicha,
  Calculo,
  EfeitoForaDoCalculo,
  ListaDaFicha,
  MagiaConcedidaNaFicha,
  Parcela,
  RecursoDaFicha,
  ValorDaFicha,
} from "./calculo-da-ficha";
export type {
  DecisaoDescrita,
  DecisaoSemUso,
  EscolhasFeitas,
  FichaCompletaDescrita,
  FixadoSemUso,
  OpcoesDaFicha,
} from "./descricao-da-ficha";
export type { ChaveDoPasso, PassoDaCriacao } from "./criacao";
export type { AlvoDaDecisao, Decisao, GrupoDeTextos, TextoDaFicha } from "./efeitos-da-ficha";
export type { EquipamentoInicialDescrito } from "./equipamento-recebido";
export type { MudancaDaFichaCompleta } from "./ficha-completa";
export type { AtaqueDaFicha, DanoDaFicha } from "./ataques";
export type {
  DistribuicaoDeAtributos,
  MetodoDeAtributos,
  MetodoDeDistribuicao,
} from "./metodos-de-atributos";
export type { Moedas, MudancaNoInventario, NovoItemDoInventario } from "./inventario";
export { INVENTARIO_DO_GRUPO } from "./inventario-do-grupo";
export type { PreviaDaDivisao } from "./divisao-do-dinheiro";
export type { Compra, PreviaDaCompra } from "./compra";
export type { VendaALojista } from "./venda";
export type { PrecoDeVenda, PrecosDeVenda, PrecosNaBiblioteca } from "./precos-de-venda";
export type { DivisaoADesfazer, TransferenciaADesfazer } from "./inventarios";
export type { OQuePassa, Transferencia } from "./transferencia";
export type { Quantia } from "./valor-em-moedas";
export type { ConjuracaoDaFicha, EspacosDaFicha, HabilidadeDeConjuracao } from "./conjuracao";
export type {
  FiltroDeMagias,
  GrupoDeMagias,
  LimiteDescrito,
  MagiaDescrita,
  MagiaParaAFicha,
  MagiasDescritas,
} from "./descricao-das-magias";
export type { MudancaDasMagias } from "./magias-da-ficha";
export type { MudancaDasOpcionais, OpcionalDaFicha } from "./opcionais-da-ficha";
export type {
  BasesDoInventario,
  InventarioDaFichaCompleta,
  InventarioDescrito,
  LinhaDescrita,
} from "./descricao-do-inventario";
export type { FichaSimplesDescrita } from "./ficha-simples";
export type {
  AlvoDaRolagem,
  CampoDeDado,
  DadosDaRolagem,
  DanoParaRolar,
  GrupoDeRolagens,
  ModoDaRolagem,
  OpcoesDaRolagem,
  ResultadoDaRolagem,
  ResultadoDoPreparo,
  Rolagem,
  RolagemDisponivel,
  RolagemPreparada,
} from "./rolagens";
export {
  ErroDeArmazenamento,
  type Acaso,
  type Armazenamento,
  type CodigoDeErroDeArmazenamento,
  type EntradaDoExportado,
  type GeradorDeIds,
  type ImagemDeMapa,
  type ImagemExtraida,
  type ImagemParaExtrair,
  type Pasta,
  type Portas,
  type Preparacao,
  type Relogio,
  type Tamanho,
} from "./portas";
export type { ConteudoDiferente, EscolhaDoConteudo } from "./conteudo-recebido";
export type {
  CampanhaExistente,
  EscolhasDaImportacao,
  ExameDoExportado,
  ResultadoDoExame,
} from "./importador";
export type { PreparoDoMapa } from "./preparo";
export type { Tema } from "./preferencias";
export type { CampanhaRecente } from "./recentes";
export type {
  CodigoDeErro,
  Erro,
  Resultado,
  ResultadoDaCriacao,
  ResultadoComMensagem,
} from "./resultado";
export type { Sistema } from "./definicao-de-sistema";
export {
  textoSimples,
  type Bloco,
  type TextoFormatado,
  type TipoDeBloco,
  type Trecho,
} from "./texto-formatado";
export { chaveNaBiblioteca } from "./tipos-da-biblioteca";
/** Para a ferramenta de conversão dos livros (`ferramentas/conversao`), que fica fora do app. */
export { ehTextoFormatado } from "./texto-formatado";
export { comSinal, modificador, proficienciaPorDesafio } from "./dnd5e";
export { escreverProblema, type Lugar } from "./esquema";
export { problemasDoPacote, type ProblemaDoPacote } from "./pacote";
export { itensCitadosNosDados } from "./sistemas/dnd5e/itens";
export type {
  AtributoDoItem,
  CaracteristicaDescrita,
  EfeitoDescrito,
  OpcaoDescrita,
  SecaoDoItem,
  TabelaDoItem,
  TipoDaBiblioteca,
  ValorDeFiltro,
} from "./tipos-da-biblioteca";

export type { MudancaDeXp, ResultadoDaDivisaoDeXp, XpDescrito } from "./xp";
export type { AdversarioNoXp, AjustesDoXp, PcNoXp, XpDoCombate } from "./xp-do-combate";

export interface Aplicativo {
  readonly nome: string;
}

/**
 * O que o Mestre faz. Falhas previstas voltam no `Resultado`, com mensagem
 * pronta. As mudanças valem na hora e são gravadas em segundo plano; o andamento
 * está em `consultas.gravacao()`.
 */
export interface Acoes {
  /**
   * Carrega o que fica na pasta de dados e a Biblioteca. É a primeira ação ao abrir o app. Uma
   * falha é só um aviso: o app funciona com o que pôde ser lido.
   */
  iniciar(): Promise<Resultado>;
  /** Não substitui uma Campanha que já exista na pasta. */
  criarCampanha(nova: NovaCampanha): Promise<Resultado>;
  /**
   * Faz uma cópia de segurança, se houve mudança desde a última. Se não der, abre
   * assim mesmo, com o motivo em `consultas.avisoDaAbertura`.
   */
  abrirCampanha(pasta: string): Promise<Resultado>;
  alterarCampanha(mudanca: MudancaDeCampanha): Resultado;
  /** Se algo não puder ser salvo, só fecha com `descartarNaoSalvo`. */
  fecharCampanha(opcoes?: { readonly descartarNaoSalvo?: boolean }): Promise<Resultado>;
  /**
   * De qualquer pasta, também a de uma Campanha que não abre. A última da lista é a
   * primeira a ser eliminada.
   */
  listarCopias(pasta: string): Promise<ResultadoDeListarCopias>;
  /**
   * Peça confirmação antes. Guarda o estado atual, substitui-o pelo da cópia e deixa
   * a Campanha aberta. Serve também a uma Campanha que não abre. As imagens não fazem
   * parte das cópias: uma que tenha sido apagada não volta.
   */
  restaurarCopia(pasta: string, id: string): Promise<Resultado>;
  /** Quando o Mestre abre a página de um item, para `consultas.itensRecentes`. Não muda o item. */
  marcarComoAberto(id: string): Resultado;
  criarNota(nova: NovaNota): ResultadoDaCriacao;
  alterarNota(id: string, mudanca: MudancaDeNota): Resultado;
  /**
   * Copia a imagem para a pasta da Campanha e passa a usá-la na Nota. `origem` é
   * o caminho de um arquivo que o Mestre escolheu no diálogo do sistema.
   */
  escolherImagemDaNota(id: string, origem: string): Promise<Resultado>;
  criarPersonagem(novo: NovoPersonagem): ResultadoDaCriacao;
  alterarPersonagem(id: string, mudanca: MudancaDePersonagem): Resultado;
  /**
   * Troca a Ficha de um NPC. A simples nunca se perde: fica guardada enquanto ele usa a
   * completa, ou enquanto é PC, e volta como estava.
   */
  escolherFicha(id: string, ficha: NovaFicha): Resultado;
  /**
   * Os dados da Ficha simples em uso; o estado não muda. O `rascunho` parte de
   * `consultas.rascunhoDaFicha`.
   */
  alterarFichaSimples(id: string, rascunho: Rascunho): Resultado;
  /**
   * As escolhas da Ficha completa em uso, da raça aos atributos. Só o que for dado muda, e
   * `null` volta a ser algo por escolher. Em `fixados`, põe um Valor fixado no lugar do
   * calculado, e `null` volta ao cálculo.
   */
  alterarFichaCompleta(id: string, mudanca: MudancaDaFichaCompleta): Resultado;
  /**
   * Põe em um atributo um dos valores de `consultas.distribuicaoDeAtributos`. No conjunto padrão, o
   * que já está em outro atributo é trocado com ele; na compra, os que faltam passam a 8. `null`
   * volta a ser algo por preencher.
   */
  distribuirAtributo(
    id: string,
    metodo: MetodoDeDistribuicao,
    atributo: Atributo,
    valor: number | null,
  ): Resultado;
  /**
   * Põe um item da Biblioteca, ou só um nome, no Inventário do Personagem, qualquer que seja a Ficha
   * dele. Sempre em uma linha nova, com o `id` devolvido. Nesta e nas outras ações de Inventário,
   * `INVENTARIO_DO_GRUPO` no lugar do `id` do Personagem muda o do grupo.
   */
  acrescentarAoInventario(id: string, novo: NovoItemDoInventario): ResultadoDaCriacao;
  /** Só o que for dado muda. Nada que o Personagem não deveria poder usar é impedido, só avisado. */
  alterarNoInventario(id: string, linha: string, mudanca: MudancaNoInventario): Resultado;
  /** Com a linha saem as escolhas e os Valores fixados dela na Ficha completa. */
  retirarDoInventario(id: string, linha: string): Resultado;
  /**
   * Só as dadas mudam. O dinheiro não controlado de um NPC passa a ser controlado, a partir de zero;
   * com `null` no lugar delas, deixa de ser.
   */
  alterarMoedas(id: string, moedas: Partial<Moedas> | null): Resultado;
  /**
   * Passa itens e dinheiro do Inventário de um Personagem, ou do grupo, para o de outro. Vale inteira
   * ou não vale: uma recusa não muda nenhum dos dois. O que chega está desequipado e sem sintonização, e
   * se soma a uma linha igual que ainda não tenha nada de próprio. Chega também fora de venda. Do que é
   * sem limite e do dinheiro não controlado nada é descontado, e a este nada é somado.
   */
  transferir(transferencia: Transferencia): Resultado;
  /**
   * Uma Transferência de itens À venda, paga por quem os recebe. Os itens passam como em `transferir`, e o
   * pagamento é o que `consultas.previaDaCompra` diz, com o troco. Se faltar dinheiro ou algo for
   * recusado, nada muda. Ao dinheiro não controlado nada é somado, e dele nada é descontado.
   */
  comprar(compra: Compra): Resultado;
  /**
   * Uma Transferência paga em que um PC, ou o grupo, vende a um NPC, Lojista ou não. Vale para qualquer
   * item, esteja ou não À venda, e tudo o mais é como em `comprar`; só o total é outro: o que o livro
   * manda pagar pelo preço da Biblioteca.
   */
  vender(venda: VendaALojista): Resultado;
  /**
   * Divide todo o dinheiro do grupo por igual entre os PCs marcados, cada moeda por si, sem trocar uma
   * por outra. O que não dá para dividir fica com o grupo. Se algo for recusado, nada muda.
   */
  dividirDinheiro(pcs: readonly string[]): Resultado;
  /**
   * Devolve os Inventários da última Transferência, inclusive uma compra, uma venda ou a divisão do
   * dinheiro do grupo, ao que eram, com as escolhas e os Valores fixados que saíram com as linhas; o
   * resto das Fichas fica como está. É recusada se um deles mudou depois dela, se um dos Personagens foi
   * excluído ou se a Campanha foi aberta de novo. Não há como refazer.
   */
  desfazerTransferencia(): Resultado;
  /**
   * Põe no inventário o equipamento inicial de um dos `FichaCompletaDescrita.equipamentoInicial`: em
   * `opcoes`, a posição da escolhida em cada linha, que pode ser `null` onde só há uma. Com `null`
   * no lugar de todas, só deixa de estar pendente.
   */
  receberEquipamentoInicial(
    id: string,
    origem: string,
    opcoes: readonly (number | null)[] | null,
  ): Resultado;
  /** Volta a estar pendente. O que já está no inventário continua. */
  reabrirEquipamentoInicial(id: string, origem: string): Resultado;
  /** PV atuais, PV temporários, condições e nível de exaustão da Ficha em uso. Só o que for dado muda. */
  alterarEstado(id: string, mudanca: MudancaDoEstado): Resultado;
  /** Tira o `dano`, já com resistências e metades, dos PV temporários e, depois, dos atuais. */
  receberDano(id: string, dano: number): Resultado;
  /** Soma a `cura` aos PV atuais, até o máximo. Os temporários não mudam. */
  receberCura(id: string, cura: number): Resultado;
  /**
   * Aplica o descanso a todos os do pedido de uma vez, ou a nenhum se algo estiver errado. Quem tem um
   * impedimento fica como estava. Antes, mostre `consultas.descanso` ao Mestre.
   */
  descansar(pedido: PedidoDeDescanso): Resultado;
  /**
   * Passa a Ficha completa em uso ao próximo nível, com as escolhas dele. O que faltar escolher fica
   * pendente na Ficha. Antes, mostre `consultas.subidaDeNivel` ao Mestre.
   */
  subirDeNivel(id: string, escolhas?: EscolhasDaSubida): Resultado;
  /**
   * Soma ao XP de cada PC o valor dele, pelo identificador: valem todos ou nenhum. Um valor negativo
   * retira, até zero. Quem ainda não tem XP registrado parte do mínimo do nível dele.
   */
  darXp(valores: Readonly<Record<string, number>>): Resultado;
  /** O total de XP de um PC, no lugar do que houver. `null` volta a ser algo não registrado. */
  definirXp(id: string, xp: number | null): Resultado;
  /**
   * Rola os dados no app ou, com `digitados`, só soma o bônus ao que os dados físicos deram. Nada é
   * guardado: o resultado só existe no que é devolvido.
   */
  rolar(alvo: AlvoDaRolagem, opcoes?: OpcoesDaRolagem): ResultadoDaRolagem;
  /** Cria outro, independente do original. */
  duplicarPersonagem(id: string): ResultadoDaCriacao;
  /** Como `escolherImagemDaNota`. */
  escolherImagemDoPersonagem(id: string, origem: string): Promise<Resultado>;
  /**
   * Copia a imagem para a pasta da Campanha e começa a prepará-la para a tela. A
   * preparação continua depois que esta ação termina.
   */
  criarMapa(novo: NovoMapa): Promise<ResultadoDaCriacao>;
  alterarMapa(id: string, mudanca: MudancaDeMapa): Resultado;
  /**
   * Confere se a imagem do Mapa está pronta para a tela e, se não estiver, a
   * prepara. Com `refazer`, prepara de novo mesmo que pareça pronta, porque algo
   * não pôde ser mostrado. O andamento está em `consultas.preparoDoMapa`.
   */
  prepararMapa(id: string, opcoes?: { readonly refazer?: boolean }): Resultado;
  /** O Marcador nasce com título, ícone, cor e Tipo de marcador provisórios. */
  criarMarcador(mapa: string, posicao: PosicaoNoMapa): ResultadoDaCriacao;
  /** Uma nova `posicao` move o Marcador. */
  alterarMarcador(id: string, mudanca: MudancaDeMarcador): Resultado;
  /**
   * Liga o Marcador a um item de qualquer tipo, fora do texto das anotações. De
   * novo ao mesmo item, nada muda. O próprio Mapa é recusado.
   */
  ligarMarcador(id: string, item: string): Resultado;
  /** O texto das anotações não muda, mesmo que também tenha um link para o item. */
  desligarMarcador(id: string, item: string): Resultado;
  /** Não vai para a Lixeira: peça confirmação antes. */
  excluirMarcador(id: string): Resultado;
  criarEncontro(novo: NovoEncontro): ResultadoDaCriacao;
  alterarEncontro(id: string, mudanca: MudancaDeEncontro): Resultado;
  /** Um Inimigo, com quantidade 1, ou um NPC. De novo o mesmo, nada muda. */
  acrescentarAoEncontro(id: string, item: string): Resultado;
  /** `item` é o Inimigo ou o NPC. */
  alterarNoEncontro(id: string, item: string, mudanca: MudancaNoEncontro): Resultado;
  retirarDoEncontro(id: string, item: string): Resultado;
  /** Todos os PCs da Campanha participam até que se diga que não. Vale só para este Encontro. */
  escolherPcDoEncontro(id: string, pc: string, participa: boolean): Resultado;
  /**
   * Começa a luta, antes do primeiro turno. O `novo` parte de `consultas.preparoDoCombate`. Recusa
   * se já houver um Combate em andamento na Campanha.
   */
  iniciarCombate(novo: NovoCombate): Resultado;
  /**
   * O total, já com o bônus, digitado ou de `acoes.rolar` com a chave "iniciativa". Põe o
   * Participante na ordem, depois de quem já tem a mesma; `null` o deixa sem e no fim.
   */
  definirIniciativa(participante: string, iniciativa: number | null): Resultado;
  /**
   * Rola no app, de uma vez, para os Inimigos e NPCs ainda sem iniciativa. Quem não puder ser rolado,
   * porque a Ficha está incompleta ou não existe mais, continua sem.
   */
  rolarIniciativas(): Resultado;
  /** Para empates e exceções: `posicao` é a nova na ordem, a partir de 0. A iniciativa não muda. */
  moverNoCombate(participante: string, posicao: number): Resultado;
  /**
   * Inimigos e Personagens que chegam com a luta em andamento. Cada um fica no lugar da sua
   * iniciativa, sem mudar de quem é o turno; sem ela, no fim, até `definirIniciativa`.
   */
  entrarNoCombate(reforcos: Reforcos): Resultado;
  /**
   * Para fugas e rendições. Se era o turno dele, passa ao próximo. Ele vai para `sairam`, em
   * `consultas.combate`, e ainda conta para o XP. Recusa tirar o único que resta.
   */
  tirarDoCombate(participante: string): Resultado;
  /** Quem saiu, com os PV e a iniciativa que tinha. */
  trazerDeVolta(participante: string): Resultado;
  /** O primeiro começa a 1ª rodada. Depois do último, vem o primeiro da rodada seguinte. */
  avancarTurno(): Resultado;
  /** Recusa no primeiro turno da 1ª rodada. */
  voltarTurno(): Resultado;
  /**
   * Causa dano ou cura a um ou mais Participantes de uma vez, com o valor que o Mestre confirmou para
   * cada um; antes, mostre `consultas.sugestaoNoCombate`. `critico` conta em quem já tem
   * 0 PV. Em um Personagem, muda a própria Ficha.
   */
  aplicarNoCombate(aplicacao: AplicacaoNoCombate): Resultado;
  /**
   * Marca uma condição em um ou mais Participantes; em um Personagem, na própria Ficha. Em quem já a
   * tem, troca o prazo. Ao acabar, ela continua marcada, com um lembrete em `consultas.combate`.
   */
  marcarCondicaoNoCombate(condicao: CondicaoNosAlvos): Resultado;
  tirarCondicaoNoCombate(participante: string, condicao: Condicao): Resultado;
  /**
   * Marca quem se concentra em uma magia, com o nome dela se o Mestre quiser. A anterior, se havia,
   * acaba. Os testes e o fim dela vêm em `lembretes`, em `consultas.combate`.
   */
  concentrarNoCombate(participante: string, magia: string | null): Resultado;
  /** Resolve um teste sem perder a concentração. `teste` é o do lembrete. */
  manterConcentracao(participante: string, teste: number): Resultado;
  encerrarConcentracao(participante: string): Resultado;
  /**
   * Só para lembrar: usar de novo não é impedido. A reação volta sozinha no começo do próximo turno
   * dele; com `false`, antes.
   */
  marcarReacao(participante: string, usada: boolean): Resultado;
  /**
   * `usadas` é o total, com o custo de cada uma; pode passar do limite. Elas voltam sozinhas no começo
   * do próximo turno dele.
   */
  marcarAcoesLendarias(participante: string, usadas: number): Resultado;
  /**
   * O que deu o dado de quem está com 0 PV, como em `consultas.testeContraAMorte`. Os testes que
   * faltam vêm em `lembretes`, em `consultas.combate`.
   */
  registrarTesteContraAMorte(participante: string, resultado: ResultadoDoTeste): Resultado;
  /**
   * Um PC já os faz. Nas regras de 2014, um NPC morre com 0 PV, e o Mestre pode tratar um importante
   * como PC, até o fim do Combate.
   */
  usarTestesContraAMorte(participante: string): Resultado;
  /** Sem o dado, como em um teste de Medicina. Ele para de fazer testes até sofrer dano. */
  estabilizarNoCombate(participante: string): Resultado;
  /**
   * Tira a última ação do Combate, uma por vez, até o início dele. O que ela mudou em uma Ficha
   * também volta, menos o que mudou de novo desde então: isso fica como está, e o `aviso` diz.
   */
  desfazerNoCombate(): ResultadoDeDesfazer;
  /**
   * Peça confirmação antes. Os exemplares de Inimigo deixam de existir; as Fichas ficam como estão.
   * Com `xp`, o de cada PC, como em `consultas.xpDoCombate`, dá também o XP: se um deles não puder
   * recebê-lo, nada muda e o Combate continua.
   */
  encerrarCombate(xp?: Readonly<Record<string, number>>): Resultado;
  /**
   * Leva um item de qualquer tipo para a Lixeira. Os links para ele continuam nos
   * textos e nos Marcadores. Antes, mostre `consultas.citacoes` ao Mestre.
   */
  excluir(id: string): Resultado;
  /** Tira o item da Lixeira, como ele estava. Os links para ele voltam a valer. */
  restaurar(id: string): Resultado;
  /**
   * Só para o que está na Lixeira, e sem volta: peça confirmação antes. Apaga
   * também a imagem, se nenhum outro item a usar. O item só some depois de gravado.
   */
  apagarDeVez(id: string): Promise<ResultadoDeApagar>;
  /**
   * Cadastra Conteúdo próprio, que passa a valer em todas as Campanhas do mesmo Sistema.
   * O `rascunho` parte de `consultas.rascunhoDaBiblioteca`; o que falta ou está errado
   * vem na mensagem, com os rótulos do formulário.
   */
  cadastrarNaBiblioteca(tipo: TipoDaBiblioteca, rascunho: Rascunho): ResultadoDaCriacao;
  /** Só Conteúdo próprio. O `rascunho` parte de `consultas.rascunhoDoItem`. */
  alterarNaBiblioteca(id: string, rascunho: Rascunho): Resultado;
  /**
   * O mesmo rascunho com a identidade do que o Mestre acaba de acrescentar a ele, pela qual as
   * Fichas guardam as escolhas e os Valores fixados. Não salva nada. Chame a cada mudança enquanto
   * o rascunho fica aberto: sem isso, cada gravação daria outra identidade aos mesmos Efeitos.
   */
  completarRascunho(tipo: TipoDaBiblioteca, rascunho: Rascunho): Rascunho;
  /** De Conteúdo base ou próprio. Cria Conteúdo próprio, independente do original. */
  duplicarNaBiblioteca(id: string): ResultadoDaCriacao;
  /**
   * Guarda uma cópia do Pacote, que passa a valer em todas as Campanhas do mesmo Sistema.
   * `origem` é o caminho de um arquivo que o Mestre escolheu no diálogo do sistema. Se já houver
   * um Pacote com a mesma identificação, só os itens dele são substituídos. Em caso de falha,
   * nada muda. O Conteúdo próprio nunca muda.
   */
  importarPacote(origem: string): Promise<ResultadoComMensagem>;
  /**
   * O mesmo que `importarPacote` para cada um, com os resultados na ordem das `origens`. Um
   * recusado não impede os outros, e a mensagem dele começa pelo nome do arquivo.
   */
  importarPacotes(origens: readonly string[]): Promise<readonly ResultadoComMensagem[]>;
  /**
   * Junta em um `.zip` a Campanha aberta, já salva, as imagens dela, o Conteúdo próprio que ela
   * usa e a lista dos Pacotes necessários. `destino` é o caminho que o Mestre escolheu no
   * diálogo do sistema; em caso de falha, o que houver nele não muda.
   */
  exportarCampanha(destino: string): Promise<ResultadoComMensagem>;
  /**
   * Confere um arquivo exportado e diz o que o Mestre precisa saber e responder antes de
   * `importarCampanha`, sem mudar nada. `origem` é o caminho escolhido no diálogo do sistema;
   * `pasta`, a de destino, se ele já a escolheu.
   */
  examinarExportado(origem: string, pasta?: string): Promise<ResultadoDoExame>;
  /**
   * Traz a Campanha e o Conteúdo próprio dela e a deixa aberta. Recusa se faltar responder algo
   * que `examinarExportado` pergunta. Em caso de falha, o que existia continua como estava.
   */
  importarCampanha(origem: string, escolhas: EscolhasDaImportacao): Promise<Resultado>;
  /** Vale na hora e é lembrado neste computador. */
  escolherTema(tema: Tema): void;
  /** Espera o que está em andamento e tenta de novo as gravações que falharam. */
  salvarPendencias(): Promise<Resultado>;
}

/** O que a tela mostra. Os valores devolvidos são imutáveis. */
export interface Consultas {
  aplicativo(): Aplicativo;
  sistemas(): readonly Sistema[];
  /** O que o Mestre pode escolher em uma Campanha dele. Vazia, se o Sistema não existe. */
  evolucoesDoSistema(sistema: string): readonly Opcao<Evolucao>[];
  campanhaAberta(): Campanha | null;
  /**
   * Muda a cada vez que uma Campanha é aberta, restaurada ou fechada: o que a tela
   * lembrava de antes pode não existir mais.
   */
  abertura(): number;
  /** Vale até a próxima mudança de `abertura`. */
  avisoDaAbertura(): AvisoDaAbertura | null;
  /** Quantas cópias de segurança cada Campanha mantém. */
  limiteDeCopias(): number;
  /** Da mais recente para a mais antiga. A pasta pode não existir mais. */
  campanhasRecentes(): readonly CampanhaRecente[];
  /** As da Campanha aberta, em ordem alfabética. */
  notas(filtro?: FiltroDeNotas): readonly Nota[];
  nota(id: string): Nota | null;
  /** As etiquetas em uso, em ordem alfabética, para o filtro e as sugestões. */
  etiquetasDasNotas(): readonly string[];
  /** Os da Campanha aberta, em ordem alfabética. */
  personagens(filtro?: FiltroDePersonagens): readonly Personagem[];
  personagem(id: string): Personagem | null;
  /** A Ficha em uso, pronta para a tela; `null` se o Personagem não existir. */
  ficha(id: string): FichaDescrita | null;
  /** O que oferecer em cada escolha; `null` se o Personagem não usa uma Ficha completa. */
  opcoesDaFichaCompleta(id: string): OpcoesDaFicha | null;
  /**
   * O da Campanha aberta; vazio se nenhuma está. Nada nele está equipado nem sintonizado. O de um
   * Personagem vem na `ficha` dele.
   */
  inventarioDoGrupo(): InventarioDescrito;
  /** Do Inventário dele, com as duas Fichas, ou do grupo; vazias se o Personagem não existir. */
  basesDoInventario(id: string): BasesDoInventario;
  /** Do que ele tem À venda; vazios se o Personagem não existir ou for o grupo, que não vende. */
  precosDeVenda(id: string): PrecosDeVenda;
  /** De todo item dele ou do grupo, À venda ou não, sem o ajuste; vazios se o Personagem não existir. */
  precosNaBiblioteca(id: string): PrecosNaBiblioteca;
  /** Em que o Mestre pode definir um preço, da mais à menos usual. */
  moedasDosPrecos(): readonly Opcao<Quantia["moeda"]>[];
  /**
   * O que passar em `transferir` para levar tudo o que ele tem. Não inclui o que é sem limite nem o
   * dinheiro não controlado: nada seria descontado, e um saque os criaria.
   */
  tudoParaTransferir(id: string): Required<OQuePassa>;
  /** O que `comprar` faria com a mesma escolha. Sem ainda haver quem compra, diz ao menos o total. */
  previaDaCompra(compra: Compra): PreviaDaCompra;
  /** O mesmo para `vender`. O total é o valor sugerido. */
  previaDaVenda(venda: VendaALojista): PreviaDaCompra;
  /** De onde vem o valor sugerido em `previaDaVenda`, em poucas palavras. */
  regraDaVenda(): string;
  /** Se é um NPC com itens À venda. Um PC nunca é, mesmo que os tenha. */
  ehLojista(id: string): boolean;
  /** A quem se pode vender: os NPCs, com os Lojistas antes. */
  compradoresDaVenda(): readonly CompradorDaVenda[];
  /** O que `dividirDinheiro` faria com os mesmos PCs, ou por que a recusaria, sem mudar nada. */
  previaDaDivisao(pcs: readonly string[]): PreviaDaDivisao;
  /** Entre quem foi a que `desfazerTransferencia` desfaz; `null` se nenhuma, ou se já não dá. */
  transferenciaADesfazer(): TransferenciaADesfazer | null;
  /** Como o Mestre pode dar os valores dos atributos. Qual foi usado não é guardado. */
  metodosDeAtributos(): readonly Opcao<MetodoDeAtributos>[];
  /** Os valores da Ficha vistos por um método, sem mudá-los; `null` sem uma Ficha completa. */
  distribuicaoDeAtributos(id: string, metodo: MetodoDeDistribuicao): DistribuicaoDeAtributos | null;
  /** Os níveis para o filtro de `magiasParaAFicha`. */
  niveisDeMagia(): readonly Opcao<number>[];
  /**
   * Só as da lista da classe, a não ser que o filtro peça as outras ou que ele não conjure. Vazia sem uma
   * Ficha completa.
   */
  magiasParaAFicha(id: string, filtro?: FiltroDeMagias): readonly MagiaParaAFicha[];
  /** Como `sugestoesDeLink`, só com os equipamentos e os itens mágicos da Biblioteca. */
  sugestoesParaInventario(busca: string): readonly ItemParaLigar[];
  /**
   * Para um campo que cita itens da Biblioteca: poucos, com a busca no nome, sem os que ele já
   * tem, em `exceto`. O campo guarda a chave de cada um, que `chaveNaBiblioteca` tira do `id`.
   */
  sugestoesParaCitar(
    campo: CampoQueCita,
    busca: string,
    exceto?: readonly string[],
  ): readonly ItemDaBiblioteca[];
  /** O que mostrar de um item que um desses campos já tem. */
  itemCitado(tipo: TipoDaBiblioteca, chave: string): NomeCitado;
  /** O que pedir em uma Ficha simples, como `formularioDaBiblioteca`. */
  formularioDaFicha(): readonly Campo[];
  /** Os valores do formulário; `null` se o Personagem não usa uma Ficha simples. */
  rascunhoDaFicha(id: string): Rascunho | null;
  /** Todas as que podem ser marcadas em uma Ficha, com o texto de cada uma. */
  condicoes(): readonly CondicaoDescrita[];
  /** O que `acoes.descansar` faria com o mesmo pedido, na ordem dele, sem mudar nada. */
  descanso(pedido: PedidoDeDescanso): ResultadoDoDescanso;
  /** O que o próximo nível pede e o que `acoes.subirDeNivel` faria com as mesmas escolhas, sem mudar nada. */
  subidaDeNivel(id: string, escolhas?: EscolhasDaSubida): ResultadoDaPreviaDaSubida;
  /** O XP de um PC e o nível a que ele dá direito; `null` se for um NPC ou a Campanha evoluir por marco. */
  xp(id: string): XpDescrito | null;
  /** O total em partes iguais entre os `pcs`, arredondadas para baixo, sem mudar nada. */
  divisaoDeXp(total: number, pcs: readonly string[]): ResultadoDaDivisaoDeXp;
  /** O que `acoes.rolar` vai rolar e o que pedir ao Mestre se ele digitar os dados. */
  rolagemPreparada(alvo: AlvoDaRolagem, modo?: ModoDaRolagem): ResultadoDoPreparo;
  /** Os da Campanha aberta, em ordem alfabética. */
  mapas(): readonly Mapa[];
  mapa(id: string): Mapa | null;
  /** Os de um Mapa, na ordem em que foram criados. */
  marcadores(mapa: string, filtro?: FiltroDeMarcadores): readonly Marcador[];
  /** Um Marcador de qualquer Mapa da Campanha aberta. Os de um Mapa estão nele. */
  marcador(id: string): MarcadorNoMapa | null;
  preparoDoMapa(id: string): PreparoDoMapa;
  /** Os da Campanha aberta, em ordem alfabética. */
  encontros(): readonly Encontro[];
  encontro(id: string): Encontro | null;
  /** Quem está no Encontro e a dificuldade dele, pronto para a tela; `null` se ele não existir. */
  encontroDescrito(id: string): EncontroDescrito | null;
  /** Como `sugestoesDeLink`, só com os Inimigos e NPCs que ainda não estão no Encontro. */
  sugestoesParaEncontro(id: string, busca: string): readonly ItemParaLigar[];
  /** O que está em andamento na Campanha aberta, pronto para a tela; `null` se nenhum. */
  combate(): CombateDescrito | null;
  /**
   * O dano ou a cura de cada alvo, com o motivo. O dano considera metade, resistência, imunidade e
   * vulnerabilidade; uma defesa que só vale às vezes não é descontada, e vem em `avisos`.
   */
  sugestaoNoCombate(pedido: PedidoNoCombate): ResultadoDaSugestao;
  /** O que registrar, em `acoes.registrarTesteContraAMorte`, com o que deu a rolagem do lembrete. */
  testeContraAMorte(rolagem: Rolagem): ResultadoDoTeste;
  /** Os danos que um Participante tem para rolar, com `acoes.rolar`. */
  danosNoCombate(participante: string): readonly DanoParaRolar[];
  /**
   * Quem é e o que pode fazer um Participante, com os PV dele e as rolagens em seu nome; também de
   * quem saiu. `null` se ele não estiver no Combate.
   */
  resumoNoCombate(participante: string): ResumoDoParticipante | null;
  /**
   * A sugestão de XP ao encerrar o Combate, já com os ajustes do Mestre, sem mudar nada. `null` sem
   * Combate ou em uma Campanha por marco.
   */
  xpDoCombate(ajustes?: AjustesDoXp): XpDoCombate | null;
  tiposDeDano(): readonly Opcao<TipoDeDano>[];
  /**
   * De onde partir em `acoes.iniciarCombate`: quem está no Encontro ou, sem ele, só os PCs da
   * Campanha. `null` se o Encontro não existir ou sem Campanha aberta.
   */
  preparoDoCombate(encontro?: string): PreparoDoCombate | null;
  /** Os Encontros a que o Marcador está ligado e os citados nas anotações dele, sem os excluídos. */
  encontrosDoMarcador(id: string): readonly ItemParaLigar[];
  /** Como `sugestoesDeLink`, só com Inimigos e NPCs, sem os que já foram escolhidos, em `exceto`. */
  sugestoesParaCombate(busca: string, exceto?: readonly string[]): readonly ItemParaLigar[];
  /** Qualquer item, da Campanha ou da Biblioteca, para abrir um link; `null` se ele não existir. */
  item(id: string): ItemParaLigar | null;
  /** O que mostrar de qualquer item sem sair de onde o Mestre está; `null` se ele não existir. */
  resumo(id: string): Resumo | null;
  /**
   * Os últimos itens, da Campanha ou da Biblioteca, que o Mestre abriu ou alterou na Campanha
   * aberta, do último para o primeiro. Os que estão na Lixeira ou não existem mais ficam de fora.
   */
  itensRecentes(): readonly ItemRecente[];
  /** Do excluído por último para o mais antigo. */
  lixeira(): readonly ItemNaLixeira[];
  /**
   * O que um link mostra: o nome atual do item; "item excluído", na Lixeira ou apagado de vez;
   * ou, se ele é da Biblioteca e não está neste computador, o nome e o Pacote que o traz.
   */
  nomeDoLink(id: string): string;
  /** `null` se o link leva a um item. */
  avisoDoLink(id: string): AvisoDoLink | null;
  /** Poucos itens com a busca no nome, do mais provável para o menos. */
  sugestoesDeLink(busca: string): readonly ItemParaLigar[];
  /**
   * Tudo o que há na Campanha aberta, também os Marcadores, e na Biblioteca com a busca no nome,
   * em português ou em inglês: primeiro o nome igual, depois o que começa por ela, o que tem uma
   * palavra que começa e o que só a contém. Entre iguais nisso, a Campanha vem antes. Só os
   * primeiros são devolvidos, com o total; sem nada digitado, nenhum.
   */
  buscaGeral(busca: string): ResultadoDaBusca;
  /** Como `sugestoesDeLink`, só com os itens a que o Marcador ainda pode ser ligado. */
  sugestoesParaMarcador(id: string, busca: string): readonly ItemParaLigar[];
  /**
   * Os itens com um link para este, em ordem alfabética. Cada Marcador com um
   * link é uma citação, com o título dele no lugar do nome do Mapa na ordem.
   */
  citacoes(id: string): readonly Citacao[];
  /** O texto sem formatação, com o nome atual no lugar de cada link. */
  textoPuro(texto: TextoFormatado): string;
  /**
   * O texto formatado, com o nome atual no lugar de cada link: os da Biblioteca valem em
   * todas as Campanhas e por isso não aceitam links para os itens de uma.
   */
  textoSemLinks(texto: TextoFormatado): TextoFormatado;
  /** Para a área de transferência: o texto com a formatação e os links. */
  copia(texto: TextoFormatado): string;
  /** `null` se o conteúdo não for uma `copia` feita nesta Campanha. */
  textoDaCopia(conteudo: string): TextoFormatado | null;
  /** Extensões aceitas, sem ponto, para o diálogo de escolha. */
  extensoesDeImagem(): readonly string[];
  /** Como `extensoesDeImagem`, para `criarMapa`. */
  extensoesDeMapa(): readonly string[];
  /**
   * O que há na Biblioteca, em ordem alfabética. Não depende de haver uma Campanha
   * aberta. Nenhuma ação altera o Conteúdo base.
   */
  biblioteca(filtro?: FiltroDaBiblioteca): readonly ItemDaBiblioteca[];
  itemDaBiblioteca(id: string): DetalhesDoItem | null;
  /** Todos, também os que ainda não têm nenhum item. */
  tiposDaBiblioteca(): readonly Opcao<TipoDaBiblioteca>[];
  /**
   * O que pedir em cada tipo de item. Os valores ficam em um `Rascunho`, pela chave de
   * cada campo; `camposVisiveis` diz quais mostrar com os valores de agora, e `mudarCampo` os
   * muda. Dê o `rascunho` de agora para um Efeito poder citar outro que está nele.
   */
  formularioDaBiblioteca(tipo: TipoDaBiblioteca, rascunho?: Rascunho): readonly Campo[];
  /** Os valores do formulário de um item novo, em branco. */
  rascunhoDaBiblioteca(tipo: TipoDaBiblioteca): Rascunho;
  /** Os valores do formulário para editar um item; `null` se não for Conteúdo próprio. */
  rascunhoDoItem(id: string): Rascunho | null;
  /**
   * Por que nada pode ser cadastrado na Biblioteca, porque o arquivo do Conteúdo próprio
   * não pôde ser lido; `null` se pode.
   */
  impedimentoDaBiblioteca(): string | null;
  /** O que a licença de cada Pacote exige que o aplicativo mostre. */
  atribuicoesDaBiblioteca(): readonly AtribuicaoDePacote[];
  /** O que oferecer em cada filtro da Biblioteca. */
  filtrosDaBiblioteca(): OpcoesDeFiltro;
  /** O nome de arquivo a sugerir em `exportarCampanha`. */
  nomeParaExportar(): string;
  /** Escuro até o Mestre escolher outro. */
  tema(): Tema;
  gravacao(): Gravacao;
}

export interface ModuloDeRegras {
  readonly acoes: Acoes;
  readonly consultas: Consultas;
  /** Chama `aoMudar` sempre que alguma consulta puder ter mudado. Devolve como parar. */
  observar(aoMudar: () => void): () => void;
}

export function criarModuloDeRegras(portas: Portas): ModuloDeRegras {
  const observadores = new Set<() => void>();
  const avisar = () => {
    for (const observador of observadores) observador();
  };
  const gravador = new Gravador(portas.armazenamento, avisar);
  const bibliotecas = new Bibliotecas(
    portas,
    gravador,
    (): string | null => campanha.atual?.sistema.id ?? null,
    () => {
      links.atualizarCitados();
      combates.atualizarCitados();
      avisar();
    },
  );
  const bibliotecaAtual = () => bibliotecas.atual;
  const citados = new ItensCitados(bibliotecaAtual);
  const notas = new Notas(portas, gravador, citados, avisar);
  const daFicha = bibliotecaDasFichas(bibliotecaAtual, (id) => links.nomeDoLink(id));
  const personagens = new Personagens(
    portas,
    gravador,
    citados,
    daFicha,
    (): Evolucao | null => campanha.atual?.evolucao ?? null,
    avisar,
  );
  const mapas = new Mapas(portas, gravador, citados, avisar);
  const encontros = new Encontros(
    portas,
    gravador,
    citados,
    {
      personagem: (id) => personagens.achar(id),
      pcs: () => personagens.listar({ tipo: "pc" }),
      conteudo: (id) => daFicha.conteudo(id),
      nomeDoLink: (id): string => links.nomeDoLink(id),
      avisoDoLink: (id): AvisoDoLink | null => links.avisoDoLink(id),
    },
    avisar,
  );
  const combates = new Combates(
    portas,
    gravador,
    citados,
    {
      personagem: (id) => personagens.achar(id),
      pcs: () => personagens.listar({ tipo: "pc" }),
      trocarEstados: (mudancas, para) => personagens.trocarEstados(mudancas, para),
      estadoDaFicha: (id) => personagens.ficha(id)?.estado ?? null,
      encontro: (id) => encontros.achar(id),
      conteudo: (id) => daFicha.conteudo(id),
      preverMudanca: (id, mudar) => personagens.preverMudanca(id, mudar),
      defesasDaFicha: (id) => personagens.defesas(id),
      danosDaFicha: (id) => personagens.danos(id),
      usaXp: (): boolean => campanha.atual?.evolucao === "xp",
      preverXp: (pc, valor) => personagens.preverXp(pc, valor),
      darXp: (valores, antes) => personagens.darXp(valores, antes),
      nomeDoLink: (id): string => links.nomeDoLink(id),
      avisoDoLink: (id): AvisoDoLink | null => links.avisoDoLink(id),
      rolagem: rolagemDoItem,
      resumo: (id) => bibliotecas.atual.resumo(id),
      resumoParaRolar: (id) => personagens.resumoParaRolar(id),
    },
    avisar,
  );
  const inventarioDoGrupo = new InventarioDoGrupo(gravador, citados, daFicha, avisar);
  const fontes = {
    nota: notas.fonte,
    personagem: personagens.fonte,
    mapa: mapas.fonte,
    encontro: encontros.fonte,
  };
  const links = new Links(fontes, inventarioDoGrupo, bibliotecaAtual, citados);
  const buscaGeral = new BuscaGeral(
    fontes,
    { procuraveis: () => bibliotecas.atual.procuraveis() },
    (texto) => links.textoPuro(texto),
  );
  const copias = new Copias(portas);
  const itens = { notas, personagens, mapas, encontros, combates, inventarioDoGrupo };
  const campanha = new CampanhaAberta(portas, gravador, copias, itens, avisar);
  const pastaAberta = () => campanha.atual && pastaDeCampanha(campanha.atual.pasta);
  const inventarios = new Inventarios(
    portas,
    gravador,
    pastaAberta,
    () => campanha.abertura,
    daFicha,
    personagens,
    inventarioDoGrupo,
  );
  const lixeira = new Lixeira(fontes, portas.armazenamento, pastaAberta);
  const exportador = new Exportador(portas, gravador, bibliotecas);
  const recentes = new Recentes(portas, gravador, avisar);
  const importador = new Importador(portas, gravador, bibliotecas, campanha, recentes);
  const itensRecentes = new ItensRecentes(
    portas,
    gravador,
    () => campanha.atual?.id ?? null,
    avisar,
  );
  for (const fonte of Object.values(fontes)) {
    fonte.acompanharAlteracoes((ids) => itensRecentes.registrar(ids));
  }
  const preferencias = new Preferencias(portas, gravador, avisar);

  // As ações demoradas acontecem uma de cada vez, na ordem em que foram pedidas.
  let ultimaDaFila: Promise<unknown> = Promise.resolve();
  function naFila<T>(acao: () => Promise<T>): Promise<T> {
    const resultado = ultimaDaFila.then(acao);
    ultimaDaFila = resultado.catch(() => undefined);
    return resultado;
  }

  async function registrar(abrirOuCriar: () => Promise<Resultado>): Promise<Resultado> {
    const resultado = await abrirOuCriar();
    if (resultado.ok && campanha.atual) recentes.registrarAbertura(campanha.atual);
    return resultado;
  }

  function abrirCampanha(pasta: string): Promise<Resultado> {
    const abertura = naFila(() => registrar(() => campanha.abrir(pasta)));
    // O Mestre não espera por isto, mas as próximas ações, sim: já entra na fila.
    void naFila(async () => {
      if ((await abertura).ok) await copias.eliminarExcedentes(pasta);
    });
    return abertura;
  }

  function acharRolagem(alvo: AlvoDaRolagem): RolagemAchada {
    if ("formula" in alvo) return prepararLivre(alvo.formula);
    const { de, chave } = alvo;
    return combates.rolagem(de, chave) ?? rolagemDoItem(de, chave) ?? itemNaoEncontrado;
  }

  function rolagemDoItem(id: string, chave: string): RolagemAchada | null {
    return personagens.rolagem(id, chave) ?? bibliotecas.atual.rolagem(id, chave);
  }

  function registrarCriacao(criacao: ResultadoDaCriacao): ResultadoDaCriacao {
    if (criacao.ok) itensRecentes.registrar([criacao.id]);
    return criacao;
  }

  return {
    acoes: {
      iniciar: () => naFila(async () =>
          juntar(
            await recentes.carregar(),
            await itensRecentes.carregar(),
            await preferencias.carregar(),
            await bibliotecas.carregar(),
          ),
        ),
      criarCampanha: (nova) => naFila(() => registrar(() => campanha.criar(nova))),
      abrirCampanha,
      alterarCampanha: (mudanca) => {
        const resultado = campanha.alterar(mudanca);
        if (campanha.atual) recentes.atualizarNome(campanha.atual);
        return resultado;
      },
      fecharCampanha: (opcoes) => naFila(() => campanha.fechar(opcoes)),
      listarCopias: (pasta) => naFila(() => copias.listar(pasta)),
      restaurarCopia: (pasta, id) =>
        naFila(() => registrar(() => campanha.restaurarCopia(pasta, id))),
      marcarComoAberto: (id) => {
        if (!campanha.atual) return nenhumaCampanhaAberta;
        if (!links.item(id)) return itemNaoEncontrado;
        itensRecentes.registrar([id]);
        return sucesso;
      },
      criarNota: (nova) => notas.criar(nova),
      alterarNota: (id, mudanca) => notas.alterar(id, mudanca),
      escolherImagemDaNota: (id, origem) => naFila(() => notas.escolherImagem(id, origem)),
      criarPersonagem: (novo) => personagens.criar(novo),
      alterarPersonagem: (id, mudanca) => personagens.alterar(id, mudanca),
      escolherFicha: (id, ficha) => personagens.escolherFicha(id, ficha),
      alterarFichaSimples: (id, rascunho) => personagens.alterarFichaSimples(id, rascunho),
      alterarFichaCompleta: (id, mudanca) => personagens.alterarFichaCompleta(id, mudanca),
      distribuirAtributo: (id, metodo, atributo, valor) =>
        personagens.distribuirAtributo(id, metodo, atributo, valor),
      acrescentarAoInventario: (id, novo) => inventarios.acrescentar(id, novo),
      alterarNoInventario: (id, linha, mudanca) => inventarios.alterar(id, linha, mudanca),
      retirarDoInventario: (id, linha) => inventarios.retirar(id, linha),
      alterarMoedas: (id, moedas) => inventarios.alterarMoedas(id, moedas),
      transferir: (transferencia) => inventarios.transferir(transferencia),
      comprar: (compra) => inventarios.comprar(compra),
      vender: (venda) => inventarios.vender(venda),
      dividirDinheiro: (pcs) => inventarios.dividirDinheiro(pcs),
      desfazerTransferencia: () => inventarios.desfazer(),
      receberEquipamentoInicial: (id, origem, opcoes) =>
        personagens.receberEquipamentoInicial(id, origem, opcoes),
      reabrirEquipamentoInicial: (id, origem) => personagens.reabrirEquipamentoInicial(id, origem),
      alterarEstado: (id, mudanca) => personagens.alterarEstado(id, mudanca),
      receberDano: (id, dano) => personagens.receberDano(id, dano),
      receberCura: (id, cura) => personagens.receberCura(id, cura),
      descansar: (pedido) => personagens.descansar(pedido),
      subirDeNivel: (id, escolhas) => personagens.subirDeNivel(id, escolhas),
      darXp: (valores) => personagens.darXp(valores),
      definirXp: (id, xp) => personagens.definirXp(id, xp),
      rolar: (alvo, opcoes = {}) => {
        const achada = acharRolagem(alvo);
        return achada.ok ? rolar(achada.pronta, opcoes, portas.acaso) : achada;
      },
      duplicarPersonagem: (id) => personagens.duplicar(id),
      escolherImagemDoPersonagem: (id, origem) =>
        naFila(() => personagens.escolherImagem(id, origem)),
      criarMapa: (novo) => naFila(() => mapas.criar(novo)),
      alterarMapa: (id, mudanca) => mapas.alterar(id, mudanca),
      prepararMapa: (id, opcoes) => mapas.preparar(id, opcoes),
      criarMarcador: (mapa, posicao) => mapas.marcadores.criar(mapa, posicao),
      alterarMarcador: (id, mudanca) => mapas.marcadores.alterar(id, mudanca),
      ligarMarcador: (id, item) => mapas.marcadores.ligar(id, links.item(item)),
      desligarMarcador: (id, item) => mapas.marcadores.desligar(id, item),
      excluirMarcador: (id) => mapas.marcadores.excluir(id),
      criarEncontro: (novo) => encontros.criar(novo),
      alterarEncontro: (id, mudanca) => encontros.alterar(id, mudanca),
      acrescentarAoEncontro: (id, item) => encontros.acrescentar(id, links.item(item)),
      alterarNoEncontro: (id, item, mudanca) => encontros.mudarQuemEsta(id, item, mudanca),
      retirarDoEncontro: (id, item) => encontros.retirar(id, item),
      escolherPcDoEncontro: (id, pc, participa) => encontros.escolherPc(id, pc, participa),
      iniciarCombate: (novo) => combates.iniciar(novo),
      definirIniciativa: (participante, iniciativa) => combates.definirIniciativa(participante, iniciativa),
      rolarIniciativas: () => combates.rolarIniciativas(),
      moverNoCombate: (participante, posicao) => combates.mover(participante, posicao),
      entrarNoCombate: (reforcos) => combates.entrar(reforcos),
      tirarDoCombate: (participante) => combates.sair(participante),
      trazerDeVolta: (participante) => combates.trazerDeVolta(participante),
      avancarTurno: () => combates.avancar(),
      voltarTurno: () => combates.voltar(),
      aplicarNoCombate: (aplicacao) => combates.aplicar(aplicacao),
      marcarCondicaoNoCombate: (condicao) => combates.marcarCondicao(condicao),
      tirarCondicaoNoCombate: (participante, condicao) => combates.tirarCondicao(participante, condicao),
      concentrarNoCombate: (participante, magia) => combates.concentrar(participante, magia),
      manterConcentracao: (participante, teste) => combates.manterConcentracao(participante, teste),
      encerrarConcentracao: (participante) => combates.encerrarConcentracao(participante),
      marcarReacao: (participante, usada) => combates.marcarReacao(participante, usada),
      marcarAcoesLendarias: (participante, usadas) => combates.marcarAcoesLendarias(participante, usadas),
      registrarTesteContraAMorte: (participante, resultado) =>
        combates.registrarTesteContraAMorte(participante, resultado),
      usarTestesContraAMorte: (participante) => combates.usarTestesContraAMorte(participante),
      estabilizarNoCombate: (participante) => combates.estabilizar(participante),
      desfazerNoCombate: () => combates.desfazer(),
      encerrarCombate: (xp) => combates.encerrar(xp),
      excluir: (id) => lixeira.excluir(id),
      restaurar: (id) => lixeira.restaurar(id),
      apagarDeVez: (id) => naFila(() => lixeira.apagarDeVez(id)),
      cadastrarNaBiblioteca: (tipo, rascunho) => registrarCriacao(bibliotecas.atual.cadastrar(tipo, rascunho)),
      alterarNaBiblioteca: (id, rascunho) => {
        const resultado = bibliotecas.atual.alterar(id, rascunho);
        if (resultado.ok) itensRecentes.registrar([id]);
        return resultado;
      },
      completarRascunho: (tipo, rascunho) => bibliotecas.atual.completar(tipo, rascunho),
      duplicarNaBiblioteca: (id) => registrarCriacao(bibliotecas.atual.duplicar(id)),
      importarPacote: async (origem) => (await naFila(() => bibliotecas.importar([origem])))[0]!,
      importarPacotes: (origens) => naFila(() => bibliotecas.importar(origens)),
      exportarCampanha: (destino) =>
        naFila(() => exportador.exportar(campanha.atual, destino)),
      examinarExportado: (origem, pasta) =>
        naFila(() => importador.examinar(origem, pasta ?? null)),
      importarCampanha: (origem, escolhas) =>
        naFila(() => registrar(() => importador.importar(origem, escolhas))),
      escolherTema: (tema) => preferencias.escolherTema(tema),
      salvarPendencias: () => naFila(() => gravador.concluir()),
    },
    consultas: {
      aplicativo: () => ({ nome: "Campaign Organizer" }),
      sistemas: () => sistemas,
      evolucoesDoSistema,
      campanhaAberta: () => campanha.atual,
      abertura: () => campanha.abertura,
      limiteDeCopias: () => LIMITE_DE_COPIAS,
      avisoDaAbertura: () => campanha.avisoDaAbertura,
      campanhasRecentes: () => recentes.lista,
      notas: (filtro) => notas.listar(filtro),
      nota: (id) => notas.achar(id),
      etiquetasDasNotas: () => notas.etiquetas(),
      personagens: (filtro) => personagens.listar(filtro),
      personagem: (id) => personagens.achar(id),
      ficha: (id) => personagens.ficha(id),
      opcoesDaFichaCompleta: (id) => personagens.opcoesDaFichaCompleta(id),
      inventarioDoGrupo: () => inventarioDoGrupo.descrever(),
      basesDoInventario: (id) => inventarios.bases(id),
      precosDeVenda: (id) => inventarios.precosDeVenda(id),
      precosNaBiblioteca: (id) => inventarios.precosNaBiblioteca(id),
      moedasDosPrecos: () => moedasDosPrecos,
      tudoParaTransferir: (id) => inventarios.tudoParaTransferir(id),
      previaDaCompra: (compra) => inventarios.previaDaCompra(compra),
      previaDaVenda: (venda) => inventarios.previaDaVenda(venda),
      regraDaVenda: () => regraDaVenda,
      ehLojista: (id) => personagens.ehLojista(id),
      compradoresDaVenda: () => personagens.compradoresDaVenda(),
      previaDaDivisao: (pcs) => inventarios.previaDaDivisao(pcs),
      transferenciaADesfazer: () => inventarios.aDesfazer(),
      metodosDeAtributos: () => metodosDeAtributos,
      distribuicaoDeAtributos: (id, metodo) => personagens.distribuicaoDeAtributos(id, metodo),
      niveisDeMagia: () => opcoesDeNivelDeMagia,
      magiasParaAFicha: (id, filtro = {}) => personagens.procurarMagias(id, filtro),
      formularioDaFicha: () => camposDaFichaSimples,
      rascunhoDaFicha: (id) => personagens.rascunhoDaFicha(id),
      condicoes: () => condicoesDescritas,
      descanso: (pedido) => personagens.preverDescanso(pedido),
      subidaDeNivel: (id, escolhas) => personagens.preverSubidaDeNivel(id, escolhas),
      xp: (id) => personagens.xp(id),
      divisaoDeXp: (total, pcs) => personagens.dividirXp(total, pcs),
      rolagemPreparada: (alvo, modo) => {
        const achada = acharRolagem(alvo);
        return achada.ok ? { ok: true, preparada: preparar(achada.pronta, modo) } : achada;
      },
      mapas: () => mapas.lista,
      mapa: (id) => mapas.achar(id),
      marcadores: (mapa, filtro) => mapas.marcadores.listar(mapa, filtro),
      marcador: (id) => mapas.marcadores.achar(id),
      preparoDoMapa: (id) => mapas.preparo(id),
      encontros: () => encontros.lista,
      encontro: (id) => encontros.achar(id),
      encontroDescrito: (id) => encontros.descrever(id),
      sugestoesParaCitar: (campo, busca, exceto = []) => bibliotecas.atual.sugestoesParaCitar(campo, busca, exceto),
      itemCitado: (tipo, chave) => bibliotecas.atual.itemCitado(tipo, chave),
      sugestoesParaInventario: (busca) => links.sugestoes(busca, { serve: vaiNoInventario }),
      sugestoesParaEncontro: (id, busca) => {
        const encontro = encontros.achar(id);
        if (!encontro) return [];
        return links.sugestoes(busca, { exceto: quemEstaEm(encontro), serve: encontros.aceita });
      },
      combate: () => combates.descrever(),
      sugestaoNoCombate: (pedido) => combates.sugerir(pedido),
      testeContraAMorte: resultadoDoTeste,
      danosNoCombate: (participante) => combates.danos(participante),
      resumoNoCombate: (participante) => combates.resumo(participante),
      xpDoCombate: (ajustes) => combates.xp(ajustes),
      tiposDeDano: () => opcoesDeDano,
      preparoDoCombate: (encontro) => combates.preparar(encontro),
      encontrosDoMarcador: (id) => {
        const marcador = mapas.marcadores.achar(id)?.marcador;
        if (!marcador) return [];
        const citados = new Set([...marcador.links, ...linksDoTexto(marcador.anotacoes)]);
        return [...citados].flatMap((link) => {
          const item = links.item(link);
          return item?.tipo === "encontro" ? [item] : [];
        });
      },
      sugestoesParaCombate: (busca, exceto = []) =>
        links.sugestoes(busca, { exceto, serve: encontros.aceita }),
      item: (id) => links.item(id),
      resumo: (id) => links.resumo(id),
      itensRecentes: () => itensRecentes.listar((id) => links.item(id)),
      lixeira: () => lixeira.lista,
      nomeDoLink: (id) => links.nomeDoLink(id),
      avisoDoLink: (id) => links.avisoDoLink(id),
      sugestoesDeLink: (busca) => links.sugestoes(busca),
      buscaGeral: (busca) => buscaGeral.procurar(busca),
      sugestoesParaMarcador: (id, busca) => {
        const achado = mapas.marcadores.achar(id);
        if (!achado) return [];
        return links.sugestoes(busca, { exceto: [achado.mapa.id, ...achado.marcador.links] });
      },
      citacoes: (id) => links.citacoes(id),
      textoPuro: (texto) => links.textoPuro(texto),
      textoSemLinks: (texto) => links.semLinks(texto),
      copia: (texto) => serializarCopia(texto, campanha.atual?.id ?? null),
      textoDaCopia: (conteudo) => interpretarCopia(conteudo, campanha.atual?.id ?? null),
      extensoesDeImagem: () => extensoesDeImagem,
      extensoesDeMapa: () => extensoesDeMapa,
      biblioteca: (filtro) => bibliotecas.atual.listar(filtro),
      itemDaBiblioteca: (id) => bibliotecas.atual.achar(id),
      tiposDaBiblioteca: () => bibliotecas.atual.tipos(),
      formularioDaBiblioteca: (tipo, rascunho) => bibliotecas.atual.formulario(tipo, rascunho),
      rascunhoDaBiblioteca: (tipo) => bibliotecas.atual.rascunhoNovo(tipo),
      rascunhoDoItem: (id) => bibliotecas.atual.rascunhoDe(id),
      impedimentoDaBiblioteca: () => bibliotecas.atual.impedimento,
      atribuicoesDaBiblioteca: () => bibliotecas.atual.atribuicoes(),
      filtrosDaBiblioteca: () => bibliotecas.atual.opcoes(),
      nomeParaExportar: () => nomeParaExportar(campanha.atual?.nome ?? ""),
      tema: () => preferencias.tema,
      gravacao: () => gravador.situacao(),
    },
    observar(aoMudar) {
      observadores.add(aoMudar);
      return () => observadores.delete(aoMudar);
    },
  };
}
