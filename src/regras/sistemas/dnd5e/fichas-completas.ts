/**
 * O que o Mestre faz e vê só na Ficha completa do D&D 5e: preenchê-la, da criação à subida de nível, e
 * dar XP.
 */
import type { Evolucao } from "../../campanha";
import type { Atributo } from "../../dnd5e";
import { numero, semRepetir } from "../../escrita";
import { problemasDe } from "../../esquema";
import type { Opcao } from "../../formulario";
import { fichaSimplesEmUso, MAXIMO_DE_XP, regraDoXp, type Personagem } from "../../personagem";
import type { Personagens } from "../../personagens";
import type { GeradorDeIds } from "../../portas";
import { falha, semFichaCompleta, type Falha, type Resultado } from "../../resultado";
import type { BibliotecaDoDnd5e } from "./biblioteca-da-ficha";
import {
  descreverFichaCompleta,
  opcoesDaFicha,
  type FichaCompletaDescrita,
  type OpcoesDaFicha,
} from "./descricao-da-ficha";
import { procurarMagias, type FiltroDeMagias, type MagiaParaAFicha } from "./descricao-das-magias";
import { reabrirEquipamentoInicial, receberEquipamentoInicial } from "./equipamento-recebido";
import {
  acharItens,
  mudarFichaCompleta,
  type FichaCompleta,
  type FichaMudada,
  type MudancaDaFichaCompleta,
} from "./ficha-completa";
import { fichaDe } from "./ficha-do-personagem";
import { opcoesDeNivelDeMagia } from "./magia";
import {
  descreverDistribuicao,
  distribuirAtributo,
  metodosDeAtributos,
  type DistribuicaoDeAtributos,
  type MetodoDeAtributos,
  type MetodoDeDistribuicao,
} from "./metodos-de-atributos";
import {
  subirDeNivel,
  type EscolhasDaSubida,
  type ResultadoDaPreviaDaSubida,
} from "./subida-de-nivel";
import {
  descreverXp,
  dividirXp,
  somarXp,
  xpDePartida,
  type MudancaDeXp,
  type MudancaPrevistaDeXp,
  type ResultadoDaDivisaoDeXp,
  type XpDescrito,
} from "./xp";

/** As ações públicas que só há em uma Campanha de D&D 5e. Nas outras, são recusadas. */
export interface AcoesDoDnd5e {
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
}

/** As consultas públicas que só há em uma Campanha de D&D 5e. Nas outras, é como se não houvesse Ficha. */
export interface ConsultasDoDnd5e {
  /** O que oferecer em cada escolha; `null` se o Personagem não usa uma Ficha completa. */
  opcoesDaFichaCompleta(id: string): OpcoesDaFicha | null;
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
  /** O que o próximo nível pede e o que `acoes.subirDeNivel` faria com as mesmas escolhas, sem mudar nada. */
  subidaDeNivel(id: string, escolhas?: EscolhasDaSubida): ResultadoDaPreviaDaSubida;
  /** O XP de um PC e o nível a que ele dá direito; `null` se for um NPC ou a Campanha evoluir por marco. */
  xp(id: string): XpDescrito | null;
  /** O total em partes iguais entre os `pcs`, arredondadas para baixo, sem mudar nada. */
  divisaoDeXp(total: number, pcs: readonly string[]): ResultadoDaDivisaoDeXp;
}

/** Onde os Personagens da Campanha aberta estão. */
type GuardaDosPersonagens = Pick<Personagens, "achar" | "localizar" | "trocar">;

export class FichasCompletas implements AcoesDoDnd5e, ConsultasDoDnd5e {
  readonly #ids: GeradorDeIds;
  readonly #biblioteca: BibliotecaDoDnd5e;
  readonly #personagens: GuardaDosPersonagens;
  readonly #evolucao: () => Evolucao | null;

  constructor(
    ids: GeradorDeIds,
    biblioteca: BibliotecaDoDnd5e,
    personagens: GuardaDosPersonagens,
    evolucao: () => Evolucao | null,
  ) {
    this.#ids = ids;
    this.#biblioteca = biblioteca;
    this.#personagens = personagens;
    this.#evolucao = evolucao;
  }

  /** A do Personagem, se é ela que ele usa. */
  emUso(personagem: Personagem): { readonly ok: true; readonly ficha: FichaCompleta } | Falha {
    if (!this.#biblioteca.ehDoDnd5e() || fichaSimplesEmUso(personagem)) return semFichaCompleta;
    return { ok: true, ficha: fichaDe(personagem) };
  }

  /** O Personagem com a Ficha mudada, sem gravar nada. */
  comFicha(personagem: Personagem, { inventario, ...fichaCompleta }: FichaCompleta): Personagem {
    return { ...personagem, inventario, fichaCompleta };
  }

  /** `null` se não é a que ele usa. */
  descrever(personagem: Personagem): FichaCompletaDescrita | null {
    const emUso = this.emUso(personagem);
    if (!emUso.ok) return null;
    return descreverFichaCompleta(emUso.ficha, this.#biblioteca, personagem.fichaSimples !== null);
  }

  /** `null` se ainda não foi escolhido ou se ele não usa a completa. */
  nivelDe(personagem: Personagem): number | null {
    const emUso = this.emUso(personagem);
    return emUso.ok ? emUso.ficha.nivel : null;
  }

  metodosDeAtributos(): readonly Opcao<MetodoDeAtributos>[] {
    return metodosDeAtributos;
  }

  niveisDeMagia(): readonly Opcao<number>[] {
    return opcoesDeNivelDeMagia;
  }

  opcoesDaFichaCompleta(id: string): OpcoesDaFicha | null {
    const achado = this.#comFichaCompleta(id);
    return achado.ok ? opcoesDaFicha(achado.ficha, this.#biblioteca) : null;
  }

  distribuicaoDeAtributos(id: string, metodo: MetodoDeDistribuicao): DistribuicaoDeAtributos | null {
    const achado = this.#comFichaCompleta(id);
    return achado.ok ? descreverDistribuicao(achado.ficha, metodo) : null;
  }

  magiasParaAFicha(id: string, filtro: FiltroDeMagias = {}): readonly MagiaParaAFicha[] {
    const achado = this.#comFichaCompleta(id);
    return achado.ok ? procurarMagias(achado.ficha, filtro, this.#biblioteca) : [];
  }

  alterarFichaCompleta(id: string, mudanca: MudancaDaFichaCompleta): Resultado {
    return this.#mudarFichaCompleta(id, (ficha) => mudarFichaCompleta(ficha, mudanca, this.#biblioteca));
  }

  distribuirAtributo(
    id: string,
    metodo: MetodoDeDistribuicao,
    atributo: Atributo,
    valor: number | null,
  ): Resultado {
    return this.#mudarFichaCompleta(id, (ficha) => distribuirAtributo(ficha, metodo, atributo, valor));
  }

  receberEquipamentoInicial(
    id: string,
    origem: string,
    opcoes: readonly (number | null)[] | null,
  ): Resultado {
    const biblioteca = this.#biblioteca;
    return this.#mudarFichaCompleta(id, (ficha) =>
      receberEquipamentoInicial(ficha, origem, opcoes, acharItens(ficha, biblioteca), biblioteca, () =>
        this.#ids.novo(),
      ),
    );
  }

  reabrirEquipamentoInicial(id: string, origem: string): Resultado {
    return this.#mudarFichaCompleta(id, (ficha) => reabrirEquipamentoInicial(ficha, origem));
  }

  #mudarFichaCompleta(id: string, mudar: (ficha: FichaCompleta) => FichaMudada): Resultado {
    const achado = this.#comFichaCompleta(id);
    if (!achado.ok) return achado;
    const mudada = mudar(achado.ficha);
    if (!mudada.ok) return mudada;
    return this.#personagens.trocar(this.comFicha(achado.item, mudada.ficha));
  }

  subidaDeNivel(id: string, escolhas?: EscolhasDaSubida): ResultadoDaPreviaDaSubida {
    const achado = this.#comFichaCompleta(id);
    if (!achado.ok) return achado;
    const calculada = subirDeNivel(achado.ficha, escolhas, this.#biblioteca);
    return calculada.ok ? { ok: true, subida: calculada.subida } : calculada;
  }

  subirDeNivel(id: string, escolhas?: EscolhasDaSubida): Resultado {
    return this.#mudarFichaCompleta(id, (ficha) => subirDeNivel(ficha, escolhas, this.#biblioteca));
  }

  xp(id: string): XpDescrito | null {
    const achado = this.#comXp(id);
    return achado.ok ? descreverXp(achado.item.xp, this.nivelDe(achado.item)) : null;
  }

  /** Para o que usa XP: só os PCs, e só em uma Campanha que evolui assim. */
  #comXp(id: string): { readonly ok: true; readonly item: Personagem } | Falha {
    const achado = this.#personagens.localizar(id);
    if (!achado.ok) return achado;
    if (this.#evolucao() === "marco") return porMarco;
    const { tipo, nome } = achado.item;
    if (tipo !== "pc") return falha("dados-invalidos", `Só um PC recebe XP, e ${nome} é NPC.`);
    const emUso = this.emUso(achado.item);
    return emUso.ok ? achado : emUso;
  }

  definirXp(id: string, xp: number | null): Resultado {
    const achado = this.#comXp(id);
    if (!achado.ok) return achado;
    if (xp !== null && problemasDe(regraDoXp, xp).length > 0) return xpInvalido;
    return this.#personagens.trocar({ ...achado.item, xp });
  }

  /** `antes` é o que fazer primeiro, só se todos puderem receber. */
  darXp(valores: Readonly<Record<string, number>>, antes: () => void = () => undefined): Resultado {
    const somados = this.#somarXp(valores);
    if (!somados.ok) return somados;
    antes();
    return this.#personagens.trocar(...somados.itens);
  }

  divisaoDeXp(total: number, entre: readonly string[]): ResultadoDaDivisaoDeXp {
    const pcs = semRepetir(entre);
    if (pcs.length === 0) return ninguemRecebe;
    if (!Number.isInteger(total) || total < 1) return totalInvalido;
    const { cada, sobra } = dividirXp(total, pcs.length);
    if (cada === 0) return poucoXp;
    const valores = Object.fromEntries(pcs.map((id) => [id, cada]));
    const somados = this.#somarXp(valores);
    if (!somados.ok) return somados;
    return { ok: true, cada, sobra, valores, mudancas: somados.itens.map((item) => this.#compararXp(item)) };
  }

  /** O que `darXp` faria com um só. */
  preverXp(id: string, valor: number): MudancaPrevistaDeXp | Falha {
    const somados = this.#somarXp({ [id]: valor });
    return somados.ok ? { ok: true, ...this.#compararXp(somados.itens[0]!) } : somados;
  }

  /** Do que está guardado para `item`. */
  #compararXp(item: Personagem): MudancaDeXp {
    const { id, nome, xp } = item;
    const nivel = this.nivelDe(item);
    return {
      id,
      nome,
      antes: xpDePartida(this.#personagens.achar(id)!.xp, nivel),
      depois: xpDePartida(xp, nivel),
      aviso: descreverXp(xp, nivel).aviso,
    };
  }

  /** Cada um como fica, sem gravar nada. */
  #somarXp(
    valores: Readonly<Record<string, number>>,
  ): { readonly ok: true; readonly itens: readonly Personagem[] } | Falha {
    const itens: Personagem[] = [];
    for (const [id, valor] of Object.entries(valores)) {
      const achado = this.#comXp(id);
      if (!achado.ok) return achado;
      const { nome, xp } = achado.item;
      const somado = somarXp(nome, xp, this.nivelDe(achado.item), valor);
      if (!somado.ok) return somado;
      itens.push({ ...achado.item, xp: somado.xp });
    }
    return itens.length > 0 ? { ok: true, itens } : ninguemRecebe;
  }

  /** Para as ações que mudam a Ficha completa, que precisa ser a que está em uso. */
  #comFichaCompleta(
    id: string,
  ): { readonly ok: true; readonly item: Personagem; readonly ficha: FichaCompleta } | Falha {
    const achado = this.#personagens.localizar(id);
    if (!achado.ok) return achado;
    const emUso = this.emUso(achado.item);
    return emUso.ok ? { ...achado, ficha: emUso.ficha } : emUso;
  }
}

const porMarco = falha("dados-invalidos", "Esta Campanha evolui por marco, sem XP.");
const xpInvalido = falha(
  "dados-invalidos",
  `O XP deve ser um número inteiro de 0 a ${numero.format(MAXIMO_DE_XP)}.`,
);
const totalInvalido = falha("dados-invalidos", "O XP a dividir deve ser um número inteiro, de pelo menos 1.");
const poucoXp = falha("dados-invalidos", "Não dá nem 1 de XP para cada um.");
const ninguemRecebe = falha("dados-invalidos", "Escolha quem recebe o XP.");
