/**
 * O que o D&D 5e acrescenta à interface pública das regras, além das ações e consultas. Vai a
 * `src/regras/index.ts` por `publico-dos-sistemas.ts`, e a interface comum não usa nada daqui.
 */
export type { Atributo, Condicao, Descanso, TipoDeDano } from "./termos";
export type { ParcelaDeDano } from "./dano";
export type {
  AlvoDaAplicacao,
  AlvoDoPedido,
  AplicacaoNoCombate,
  CondicaoNosAlvos,
  PedidoNoCombate,
  ResultadoDaSugestao,
  ValorSugerido,
} from "./combate-do-dnd5e";
export type { ValorNoAlvo } from "./luta";
export type { CondicaoNoCombate, LendariasNoCombate, MorteDescrita } from "./descricao-do-combate";
export type { ResultadoDoTeste } from "./testes-contra-a-morte";
export type { AdversarioDescrito, EncontroDescrito } from "./descricao-do-encontro";
export type { FichaDescrita } from "./fichas-em-uso";
export type { CondicaoDescrita } from "./condicoes";
export type { EstadoDescrito, MudancaDoEstado } from "./estado-atual";
export type {
  DadosDeVidaNoDescanso,
  DescansoDescrito,
  PedidoDeDescanso,
  ResultadoDoDescanso,
} from "./descanso";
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
  EfeitoForaDoCalculo,
  ListaDaFicha,
  MagiaConcedidaNaFicha,
  RecursoDaFicha,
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
/** As ações e consultas aceitam e devolvem as de qualquer Sistema, pela chave. */
export type { MoedasDoDnd5e as Moedas } from "./dinheiro";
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
export type { InventarioDaFichaCompleta } from "./inventario-da-ficha";
export type { FichaSimplesDescrita } from "./ficha-simples";
export type { DanoParaRolar } from "./rolagens";
export type { MudancaDeXp, ResultadoDaDivisaoDeXp, XpDescrito } from "./xp";
export type { AdversarioNoXp, AjustesDoXp, PcNoXp, XpDoCombate } from "./xp-do-combate";

/** Para a ferramenta de conversão dos livros (`ferramentas/conversao`), que fica fora do app. */
export { itensCitadosNosDados } from "./itens";
export { modificador, proficienciaPorDesafio } from "./termos";
