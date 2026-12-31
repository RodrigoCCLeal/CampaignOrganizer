/** O que o Mestre faz e vê em um Combate de D&D 5e além da condução: dano, condições, concentração, morte e XP. */
import { acharNaLuta, type EstadoDoCombate, type MudancaNaFicha } from "../../combate";
import type { Combates } from "../../combates";
import type { FontesDosParticipantes } from "../../definicao-de-sistema";
import { nomeNoCombate } from "../../descricao-do-combate";
import type { Condicao, TipoDeDano } from "../../dnd5e";
import type { Opcao } from "../../formulario";
import { falha, foraDoCombate, type Falha, type Resultado } from "../../resultado";
import type { Rolagem } from "../../rolagens";
import { dadosDoInimigo, type BibliotecaDoDnd5e } from "./biblioteca-da-ficha";
import {
  aMetade,
  calcularDano,
  defesasDasCondicoes,
  defesasDoInimigo,
  opcoesDeDano,
  type ContaDoDano,
  type ParcelaDeDano,
} from "./dano";
import { descreverNaLuta, estadoDe } from "./descricao-do-combate";
import {
  compararEstados,
  descreverEstado,
  excedenteDoDano,
  marcarCondicao,
  MAXIMO_DE_EXAUSTAO,
  receberCura,
  receberDano,
  tirarCondicao,
  type EstadoDescrito,
  type MudarEstado,
  type TrocaDoEstado,
} from "./estado-atual";
import type { FichasCompletas } from "./fichas-completas";
import type { DefesasConhecidas, FichasEmUso } from "./fichas-em-uso";
import {
  acabaNaRodada,
  ehDuracao,
  ehNivelMarcado,
  ehUsoDeLendarias,
  gastoDe,
  LIMITES_DA_DURACAO,
  LIMITES_DAS_LENDARIAS,
  testesDe,
  type AcaoDoDnd5e,
  type CombateNoDnd5e,
  type DanoSofrido,
  type NaLuta,
  type ValorNoAlvo,
} from "./luta";
import type { DanoParaRolar } from "./rolagens";
import { danosDoInimigo } from "./rolagens-do-inimigo";
import { mataNaHora, resultadoDoTeste, type ResultadoDoTeste } from "./testes-contra-a-morte";
import { xpNegativo } from "./xp";
import { descreverXpDoCombate, type AjustesDoXp, type XpDoCombate } from "./xp-do-combate";

/** Para ver a sugestão antes de aplicar. */
export type PedidoNoCombate = {
  readonly alvos: readonly AlvoDoPedido[];
} & (
  | { readonly tipo: "dano"; readonly parcelas: readonly ParcelaDeDano[] }
  | { readonly tipo: "cura"; readonly valor: number }
);

export interface AlvoDoPedido {
  readonly participante: string;
  /** Como a de quem passou no teste de resistência. */
  readonly metade?: boolean;
}

export interface ValorSugerido extends ContaDoDano {
  readonly participante: string;
  readonly nome: string;
}

/** Na ordem do pedido. */
export type ResultadoDaSugestao = { readonly ok: true; readonly alvos: readonly ValorSugerido[] } | Falha;

/** O que o Mestre confirmou para cada um. */
export interface AplicacaoNoCombate {
  readonly tipo: "dano" | "cura";
  readonly alvos: readonly AlvoDaAplicacao[];
}

export interface AlvoDaAplicacao extends ValorNoAlvo {
  /** Se o dano é de um acerto crítico. Só importa em quem já está com 0 PV. */
  readonly critico?: boolean;
}

/** Uma condição para um ou mais Participantes de uma vez. */
export interface CondicaoNosAlvos {
  readonly participantes: readonly string[];
  readonly condicao: Condicao;
  /** Quanto dura; `null` se não tem prazo. */
  readonly rodadas: number | null;
  /** Só na exaustão. Sem ele, vale o 1º nível ou o que o Participante já tinha. */
  readonly nivel?: number | null;
}

export interface AcoesNoCombate {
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
}

export interface ConsultasDoCombate {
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
   * A sugestão de XP ao encerrar o Combate, já com os ajustes do Mestre, sem mudar nada. `null` sem
   * Combate ou em uma Campanha por marco.
   */
  xpDoCombate(ajustes?: AjustesDoXp): XpDoCombate | null;
  tiposDeDano(): readonly Opcao<TipoDeDano>[];
}

type NasFichas = MudancaNaFicha<TrocaDoEstado>;

export class CombateDoDnd5e implements AcoesNoCombate, ConsultasDoCombate {
  readonly #combates: Pick<Combates, "emAndamento" | "registrar" | "encerrar">;
  readonly #biblioteca: Pick<BibliotecaDoDnd5e, "ehDoDnd5e">;
  readonly #completas: FichasCompletas;
  readonly #emUso: FichasEmUso;
  readonly #fontes: FontesDosParticipantes;
  readonly #usaXp: () => boolean;

  constructor(
    combates: Pick<Combates, "emAndamento" | "registrar" | "encerrar">,
    biblioteca: Pick<BibliotecaDoDnd5e, "ehDoDnd5e">,
    completas: FichasCompletas,
    emUso: FichasEmUso,
    fontes: FontesDosParticipantes,
    /** `false` se a Campanha evolui por marco. */
    usaXp: () => boolean,
  ) {
    this.#combates = combates;
    this.#biblioteca = biblioteca;
    this.#completas = completas;
    this.#emUso = emUso;
    this.#fontes = fontes;
    this.#usaXp = usaXp;
  }

  #emAndamento(): { readonly ok: true; readonly estado: CombateNoDnd5e } | Falha {
    const andamento = this.#combates.emAndamento();
    if (!andamento.ok) return andamento;
    if (!this.#biblioteca.ehDoDnd5e()) return deOutroSistema;
    return { ok: true, estado: comoLutaDoDnd5e(andamento.estado) };
  }

  #registrar(decidir: (estado: CombateNoDnd5e) => AcaoDoDnd5e | Falha | null): Resultado {
    const andamento = this.#emAndamento();
    return andamento.ok ? this.#combates.registrar(() => decidir(andamento.estado)) : andamento;
  }

  tiposDeDano(): readonly Opcao<TipoDeDano>[] {
    return opcoesDeDano;
  }

  testeContraAMorte(rolagem: Rolagem): ResultadoDoTeste {
    return resultadoDoTeste(rolagem);
  }

  danosNoCombate(id: string): readonly DanoParaRolar[] {
    const andamento = this.#emAndamento();
    const participante = andamento.ok && acharNaLuta(andamento.estado, id)?.participante;
    if (!participante) return [];
    if (participante.tipo !== "inimigo") return this.#emUso.danos(id);
    const dados = dadosDoInimigo(this.#fontes.biblioteca, participante.inimigo);
    return dados ? danosDoInimigo(dados) : [];
  }

  xpDoCombate(ajustes: AjustesDoXp = {}): XpDoCombate | null {
    const andamento = this.#emAndamento();
    if (!andamento.ok || !this.#usaXp()) return null;
    return descreverXpDoCombate(andamento.estado, ajustes, this.#fontes, (pc, valor) =>
      this.#completas.preverXp(pc, valor),
    );
  }

  /** `valores` é o XP de cada PC. Se um deles não puder recebê-lo, o Combate continua. */
  encerrarComXp(valores: Readonly<Record<string, number>>): Resultado {
    const andamento = this.#emAndamento();
    if (!andamento.ok) return andamento;
    if (Object.values(valores).some((valor) => valor < 0)) return xpNegativo;
    return this.#combates.encerrar((acabar) => this.#completas.darXp(valores, acabar));
  }

  /** Não muda nada: quem muda é `aplicarNoCombate`, com os valores que o Mestre confirmar. */
  sugestaoNoCombate(pedido: PedidoNoCombate): ResultadoDaSugestao {
    const andamento = this.#emAndamento();
    if (!andamento.ok) return andamento;
    const { estado } = andamento;
    const valores = pedido.tipo === "dano" ? pedido.parcelas.map(({ valor }) => valor) : [pedido.valor];
    if (valores.length === 0) return semDano;
    if (!valores.every(ehValor)) return valorInvalido[pedido.tipo];
    const alvos: ValorSugerido[] = [];
    for (const { participante, metade = false } of pedido.alvos) {
      const quem = acharNaLuta(estado, participante);
      if (!quem) return foraDoCombate;
      const conta =
        pedido.tipo === "dano"
          ? this.#calcularDano(quem, pedido.parcelas, metade)
          : calcularCura(pedido.valor, metade);
      const daMorte = this.#avisarDaMorte(quem, estado, pedido.tipo, conta.valor);
      alvos.push({
        participante,
        nome: nomeNoCombate(participante, estado, this.#fontes),
        ...conta,
        avisos: daMorte === null ? conta.avisos : [...conta.avisos, daMorte],
      });
    }
    return { ok: true, alvos };
  }

  /** O que o valor fará nos testes contra a morte; `null` se nada, ou se ele não os faz. */
  #avisarDaMorte(
    quem: NaLuta,
    combate: CombateNoDnd5e,
    tipo: PedidoNoCombate["tipo"],
    valor: number,
  ): string | null {
    const estado = quem.participante.tipo === "inimigo" ? null : estadoDe(quem, this.#fontes);
    if (!quem.noSistema.fazTestes || !estado || valor === 0) return null;
    const { situacao } = testesDe(combate, quem);
    const morto = estado.pvAtuais === 0 && situacao === "morto";
    if (tipo === "cura") return morto ? curaEmMorto : null;
    const excedente = excedenteDoDano(estado, valor);
    if (morto || excedente === 0) return null;
    if (mataNaHora(excedente, estado.pvMaximos)) {
      const maximos = `os PV máximos são ${estado.pvMaximos}`;
      return `Com ${valor} de dano, sobram ${excedente}, e ${maximos}: é morte instantânea.`;
    }
    return estado.pvAtuais === 0 ? falhaPeloDano : null;
  }

  #calcularDano(
    quem: NaLuta,
    parcelas: readonly ParcelaDeDano[],
    metade: boolean,
  ): ContaDoDano {
    const { defesas, aviso } = this.#defesasDe(quem);
    const conta = calcularDano(parcelas, metade, defesas);
    return aviso === null ? conta : { ...conta, avisos: [...conta.avisos, aviso] };
  }

  #defesasDe(quem: NaLuta): DefesasConhecidas {
    const { participante } = quem;
    const condicoes = estadoDe(quem, this.#fontes)?.condicoes ?? [];
    const { defesas, aviso } =
      participante.tipo === "inimigo"
        ? this.#defesasDoInimigo(participante.inimigo)
        : this.#emUso.defesas(participante.id);
    return { defesas: [...defesas, ...defesasDasCondicoes(condicoes)], aviso };
  }

  #defesasDoInimigo(id: string): DefesasConhecidas {
    const dados = dadosDoInimigo(this.#fontes.biblioteca, id);
    return dados
      ? { defesas: defesasDoInimigo(dados), aviso: null }
      : {
          defesas: [],
          aviso: "Este Inimigo não está na Biblioteca deste computador: as defesas dele não foram consideradas.",
        };
  }

  /** De todos de uma vez, ou de nenhum se um deles não puder. */
  aplicarNoCombate({ tipo, alvos }: AplicacaoNoCombate): Resultado {
    return this.#registrar((estado) => {
      if (alvos.length === 0) return semAlvos;
      if (new Set(alvos.map(({ participante }) => participante)).size < alvos.length) return alvoRepetido;
      if (!alvos.every(({ valor }) => ehValor(valor))) return valorInvalido[tipo];
      const sofridos: DanoSofrido[] = [];
      const curados: ValorNoAlvo[] = [];
      const fichas: NasFichas[] = [];
      for (const { participante, valor, critico = false } of alvos) {
        const quem = acharNaLuta(estado, participante);
        if (!quem) return foraDoCombate;
        if (valor === 0) continue;
        const previsto = this.#prever(quem, (atual, pvMaximos) =>
          (tipo === "dano" ? receberDano : receberCura)(atual, pvMaximos, valor),
        );
        if (!previsto.ok) return this.#dizerDeQuem(participante, estado, previsto);
        const { atual, muda, ficha } = previsto;
        // Um dano conta mesmo sem mudar nada, como em quem já está em 0.
        if (tipo === "dano") {
          const excedente = excedenteDoDano(atual, valor);
          const fatal = quem.participante.tipo !== "inimigo" && mataNaHora(excedente, atual.pvMaximos);
          sofridos.push({
            participante,
            valor,
            excedente,
            ...(critico ? { critico } : {}),
            ...(fatal ? { fatal } : {}),
          });
        } else if (muda) curados.push({ participante, valor });
        if (ficha) fichas.push(ficha);
      }
      const nasFichas = fichas.length > 0 ? { fichas } : {};
      if (sofridos.length > 0) return { tipo: "dano", alvos: sofridos, ...nasFichas };
      return curados.length > 0 ? { tipo: "cura", alvos: curados, ...nasFichas } : null;
    });
  }

  /** Em todos de uma vez, ou em nenhum se um deles não puder. */
  marcarCondicaoNoCombate({ participantes, condicao, rodadas, nivel: pedido = null }: CondicaoNosAlvos): Resultado {
    const nivel = condicao === "exausto" ? pedido : null;
    if (!ehDuracao(rodadas)) return duracaoInvalida;
    if (!ehNivelMarcado(nivel)) return nivelInvalido;
    return this.#registrar((estado) => {
      if (participantes.length === 0) return semAlvos;
      if (new Set(participantes).size < participantes.length) return alvoRepetido;
      const marcados: string[] = [];
      const fichas: NasFichas[] = [];
      for (const participante of participantes) {
        const quem = acharNaLuta(estado, participante);
        if (!quem) return foraDoCombate;
        const previsto = this.#prever(quem, (atual, pvMaximos) =>
          marcarCondicao(atual, pvMaximos, condicao, nivel),
        );
        if (!previsto.ok) return this.#dizerDeQuem(participante, estado, previsto);
        const prazo = acabaNaRodada(estado, quem, rodadas);
        if (previsto.muda || prazo !== (quem.noSistema.prazos[condicao] ?? null)) marcados.push(participante);
        if (previsto.ficha) fichas.push(previsto.ficha);
      }
      if (marcados.length === 0) return null;
      return {
        tipo: "marcar-condicao",
        participantes: marcados,
        condicao,
        rodadas,
        nivel,
        ...(fichas.length > 0 ? { fichas } : {}),
      };
    });
  }

  tirarCondicaoNoCombate(participante: string, condicao: Condicao): Resultado {
    return this.#registrar((estado) => {
      const quem = acharNaLuta(estado, participante);
      if (!quem) return foraDoCombate;
      const previsto = this.#prever(quem, (atual, pvMaximos) => tirarCondicao(atual, pvMaximos, condicao));
      if (!previsto.ok) return previsto;
      if (!previsto.muda) return null;
      const { ficha } = previsto;
      return { tipo: "tirar-condicao", participante, condicao, ...(ficha ? { fichas: [ficha] } : {}) };
    });
  }

  /** `magia` em branco também serve. Se ele já se concentrava em outra, ela acaba. */
  concentrarNoCombate(participante: string, magia: string | null): Resultado {
    return this.#registrar((estado) =>
      acharNaLuta(estado, participante)
        ? { tipo: "concentrar", participante, magia: magia?.trim() || null }
        : foraDoCombate,
    );
  }

  /** `teste` é o do lembrete. */
  manterConcentracao(participante: string, teste: number): Resultado {
    return this.#registrar((estado) => {
      const quem = acharNaLuta(estado, participante);
      if (!quem) return foraDoCombate;
      if (quem.noSistema.concentracao?.danos[teste] === undefined) return semTeste;
      return { tipo: "manter-concentracao", participante, teste };
    });
  }

  encerrarConcentracao(participante: string): Resultado {
    return this.#registrar((estado) => {
      const quem = acharNaLuta(estado, participante);
      if (!quem) return foraDoCombate;
      return quem.noSistema.concentracao && { tipo: "encerrar-concentracao", participante };
    });
  }

  marcarReacao(participante: string, usada: boolean): Resultado {
    return this.#registrar((estado) => {
      const quem = acharNaLuta(estado, participante);
      if (!quem) return foraDoCombate;
      return gastoDe(quem, quem.noSistema.reacao) > 0 === usada ? null : { tipo: "reacao", participante, usada };
    });
  }

  marcarAcoesLendarias(participante: string, usadas: number): Resultado {
    if (!ehUsoDeLendarias(usadas)) return lendariasInvalidas;
    return this.#registrar((estado) => {
      const quem = acharNaLuta(estado, participante);
      if (!quem) return foraDoCombate;
      const { lendarias } = descreverNaLuta(quem, estado, this.#fontes);
      if (!lendarias) return semLendarias;
      return lendarias.usadas === usadas ? null : { tipo: "lendarias", participante, usadas };
    });
  }

  registrarTesteContraAMorte(participante: string, resultado: ResultadoDoTeste): Resultado {
    return this.#registrar((estado) => {
      const caido = this.#preverVolta(participante, estado);
      if (!caido.ok) return caido;
      const fichas = resultado === "volta" && caido.ficha ? { fichas: [caido.ficha] } : {};
      return { tipo: "teste-contra-a-morte", participante, resultado, ...fichas };
    });
  }

  /** Para um NPC, que sem isso só fica com 0 PV. */
  usarTestesContraAMorte(participante: string): Resultado {
    return this.#registrar((estado) => {
      const quem = acharNaLuta(estado, participante);
      if (!quem) return foraDoCombate;
      if (quem.participante.tipo === "inimigo") return soPersonagem;
      return quem.noSistema.fazTestes ? null : { tipo: "usar-testes-contra-a-morte", participante };
    });
  }

  estabilizarNoCombate(participante: string): Resultado {
    return this.#registrar((estado) => {
      const caido = this.#preverVolta(participante, estado);
      return caido.ok ? { tipo: "estabilizar", participante } : caido;
    });
  }

  /** O que seria, para quem ainda faz testes contra a morte, voltar com 1 PV. Recusa os outros. */
  #preverVolta(
    participante: string,
    estado: CombateNoDnd5e,
  ): { readonly ok: true; readonly ficha: NasFichas | null } | Falha {
    const quem = acharNaLuta(estado, participante);
    if (!quem) return foraDoCombate;
    if (!quem.noSistema.fazTestes) return semTesteContraAMorte;
    const previsto = this.#prever(quem, (atual, pvMaximos) => receberCura(atual, pvMaximos, 1));
    if (!previsto.ok) return previsto;
    const { atual, ficha } = previsto;
    if (atual.pvAtuais !== 0 || testesDe(estado, quem).situacao !== "caido") return semTesteContraAMorte;
    return { ok: true, ficha };
  }

  #dizerDeQuem(participante: string, estado: CombateNoDnd5e, { erro: { codigo, mensagem } }: Falha): Falha {
    return falha(codigo, `${nomeNoCombate(participante, estado, this.#fontes)}: ${mensagem}`);
  }

  /** O que `mudar` faria no estado dele: o de um exemplar está aqui; o de um Personagem, na Ficha. */
  #prever(
    { participante, noSistema: { exemplar } }: NaLuta,
    mudar: MudarEstado,
  ):
    | {
        readonly ok: true;
        readonly atual: EstadoDescrito;
        readonly muda: boolean;
        readonly ficha: NasFichas | null;
      }
    | Falha {
    if (!exemplar) {
      const previsto = this.#emUso.preverMudanca(participante.id, mudar);
      if (!previsto.ok) return previsto;
      const { atual, mudanca } = previsto;
      return { ok: true, atual, muda: mudanca !== null, ficha: mudanca };
    }
    const { estado, pvMaximos } = exemplar;
    const mudado = mudar(estado, pvMaximos);
    if (!mudado.ok) return mudado;
    return {
      ok: true,
      atual: descreverEstado(estado, pvMaximos),
      muda: compararEstados(estado, mudado.estado) !== null,
      ficha: null,
    };
  }
}

/**
 * O único ponto em que o que a condução guarda volta a ter os tipos do D&D 5e. Só para uma Campanha dele:
 * tudo saiu das ações e dos exemplares dele, conferidos ao abri-la.
 */
function comoLutaDoDnd5e(estado: EstadoDoCombate): CombateNoDnd5e {
  return estado as CombateNoDnd5e;
}

function calcularCura(valor: number, metade: boolean): ContaDoDano {
  const curado = metade ? aMetade(valor) : valor;
  const motivos = curado === valor ? [] : [`Metade: ${valor} → ${curado}.`];
  return { valor: curado, motivos, avisos: [] };
}

function ehValor(valor: number): boolean {
  return Number.isSafeInteger(valor) && valor >= 0;
}

const valorInvalido = {
  dano: falha("dados-invalidos", "O dano deve ser um número inteiro a partir de 0."),
  cura: falha("dados-invalidos", "A cura deve ser um número inteiro a partir de 0."),
};
const semDano = falha("dados-invalidos", "Diga quanto dano foi causado.");
const semAlvos = falha("dados-invalidos", "Escolha ao menos um alvo.");
const alvoRepetido = falha("dados-invalidos", "Há um alvo repetido.");
const duracaoInvalida = falha(
  "dados-invalidos",
  `A duração deve ser um número inteiro, ${LIMITES_DA_DURACAO}, ou ficar em branco se não tem prazo.`,
);
const nivelInvalido = falha(
  "dados-invalidos",
  `O nível de exaustão deve ser um número inteiro de 1 a ${MAXIMO_DE_EXAUSTAO}.`,
);
const semTeste = falha("item-nao-encontrado", "Este teste de concentração não está mais à espera.");
const curaEmMorto =
  "Está morto: uma cura comum não o levanta. Aplique só se algo o trouxe de volta à vida.";
const falhaPeloDano =
  "Já está com 0 PV: é uma falha contra a morte, ou duas se for acerto crítico. " +
  "A até 1,5 m, todo ataque que acerta é crítico.";
const lendariasInvalidas = falha(
  "dados-invalidos",
  `As ações lendárias usadas devem ser um número inteiro ${LIMITES_DAS_LENDARIAS}.`,
);
const semLendarias = falha("dados-invalidos", "Este Participante não tem ações lendárias.");
const soPersonagem = falha("dados-invalidos", "Só um Personagem faz testes contra a morte.");
const semTesteContraAMorte = falha("dados-invalidos", "Este Participante não precisa de testes contra a morte.");
const deOutroSistema = falha("dados-invalidos", "Isto só existe em um Combate de D&D 5e.");
