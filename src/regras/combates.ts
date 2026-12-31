import {
  acabaNaRodada,
  acharEntreOsQueSairam,
  acharNaLuta,
  acharNoCombate,
  ARQUIVO_DO_COMBATE,
  ehDuracao,
  ehNivelMarcado,
  ehIniciativa,
  ehUsoDeLendarias,
  estadoDo,
  gastoDe,
  LIMITES_DA_DURACAO,
  LIMITES_DA_INICIATIVA,
  LIMITES_DAS_LENDARIAS,
  participantesDe,
  podeVoltar,
  semCombate,
  serializarCombate,
  testesDe,
  todosDoCombate,
  type AcaoDoCombate,
  type Combate,
  type CombateGuardado,
  type DanoSofrido,
  type EstadoDoCombate,
  type ExemplarDeInimigo,
  type MudancaNaFicha,
  type Participante,
  type ParticipanteNaLuta,
  type PersonagemNoCombate,
  type ValorNoAlvo,
} from "./combate";
import {
  aMetade,
  calcularDano,
  defesasDasCondicoes,
  defesasDoInimigo,
  type ContaDoDano,
  type ParcelaDeDano,
} from "./sistemas/dnd5e/dano";
import {
  descreverCombate,
  descreverParticipante,
  nomeNoCombate,
  type CombateDescrito,
  type ResumoDoParticipante,
} from "./descricao-do-combate";
import { ehQuantidade, quantidadeInvalida, type Encontro } from "./encontro";
import {
  compararEstados,
  descreverEstado,
  escreverEstado,
  excedenteDoDano,
  marcarCondicao,
  MAXIMO_DE_EXAUSTAO,
  receberCura,
  receberDano,
  tirarCondicao,
  type EstadoAtual,
  type EstadoDescrito,
  type MudarEstado,
} from "./sistemas/dnd5e/estado-atual";
import type { Condicao } from "./dnd5e";
import type { Gravador } from "./gravador";
import type { ItensCitados } from "./itens-citados";
import type { ConteudoDoResumo } from "./links";
import { ARQUIVO_DOS_PERSONAGENS, nomeDoTipoDePersonagem, type Personagem, type TipoDePersonagem } from "./personagem";
import type { DefesasConhecidas, FichaQueFicou, MudancaPrevistaNaFicha } from "./sistemas/dnd5e/fichas-em-uso";
import type { Pasta, Portas } from "./portas";
import { falha, itemNaoEncontrado, nenhumaCampanhaAberta, sucesso, type Falha, type Resultado } from "./resultado";
import { rolar, type DanoParaRolar, type RolagemAchada } from "./rolagens";
import { danosDoInimigo, INICIATIVA, rolagensGerais } from "./rolagens-do-inimigo";
import { mataNaHora, type ResultadoDoTeste } from "./sistemas/dnd5e/testes-contra-a-morte";
import { simplificar } from "./texto";
import { xpNegativo } from "./sistemas/dnd5e/xp";
import {
  descreverXpDoCombate,
  type AjustesDoXp,
  type FontesDoXpDoCombate,
  type XpDoCombate,
} from "./xp-do-combate";

/** Quem vai lutar. Parte de `consultas.preparoDoCombate`, e o Mestre muda o que quiser. */
export interface NovoCombate {
  /** O Encontro que dá nome ao Combate, se houver. Ele não muda. */
  readonly encontro: string | null;
  readonly pcs: readonly string[];
  readonly npcs: readonly NpcParaOCombate[];
  readonly inimigos: readonly InimigoParaOCombate[];
}

export interface NpcParaOCombate {
  readonly npc: string;
  /** Se luta ao lado dos PCs. */
  readonly aliado: boolean;
}

export interface InimigoParaOCombate {
  /** O identificador na Biblioteca. */
  readonly inimigo: string;
  /** Cada um é um Participante. */
  readonly quantidade: number;
}

/** Quem entra com a luta em andamento. */
export interface Reforcos extends Omit<NovoCombate, "encontro"> {
  /**
   * O total de cada um, pelo id do Personagem ou do Inimigo; vale para todos os exemplares que
   * entram com ele. Quem faltar entra sem, no fim da ordem.
   */
  readonly iniciativas?: Readonly<Record<string, number | null>>;
}

export interface PreparoDoCombate {
  readonly novo: NovoCombate;
  /** Quem está no Encontro e não pode lutar, porque foi excluído ou não está neste computador. */
  readonly deFora: readonly { readonly id: string; readonly nome: string; readonly motivo: string }[];
}

/** `aviso` diz ao Mestre o que não pôde voltar; `null` se tudo voltou. */
export type ResultadoDeDesfazer = { readonly ok: true; readonly aviso: string | null } | Falha;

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

/** O que o Combate usa do resto do aplicativo. */
export interface FontesDoCombate extends FontesDoXpDoCombate {
  /** Em ordem alfabética. */
  pcs(): readonly Personagem[];
  encontro(id: string): Encontro | null;
  /** Leva as Fichas a como uma ação as deixou ou as encontrou, e diz quais não mudaram. */
  trocarEstados(mudancas: readonly MudancaNaFicha[], para: "antes" | "depois"): readonly FichaQueFicou[];
  /** O que `mudar` faria na Ficha em uso, sem gravar. */
  preverMudanca(id: string, mudar: MudarEstado): MudancaPrevistaNaFicha | Falha;
  defesasDaFicha(id: string): DefesasConhecidas;
  danosDaFicha(id: string): readonly DanoParaRolar[];
  /** `false` se a Campanha evolui por marco. */
  usaXp(): boolean;
  /** `antes` só é chamado se todos puderem receber, e antes de o XP mudar. */
  darXp(valores: Readonly<Record<string, number>>, antes: () => void): Resultado;
  nomeDoLink(id: string): string;
  /** De um Personagem ou de um Inimigo; `null` se ele não existir. */
  rolagem(id: string, chave: string): RolagemAchada | null;
  /** O de um Inimigo da Biblioteca. */
  resumo(id: string): ConteudoDoResumo | null;
  /** O de um Personagem, com o que a Ficha dele rola. */
  resumoParaRolar(id: string): ConteudoDoResumo | null;
}

/** O Combate em andamento na Campanha aberta. Há no máximo um. */
export class Combates {
  readonly #portas: Portas;
  readonly #gravador: Gravador;
  readonly #citados: ItensCitados;
  readonly #fontes: FontesDoCombate;
  readonly #aoMudar: () => void;
  #pasta: Pasta | null = null;
  /** O que está no arquivo ou a caminho dele. */
  #guardado: CombateGuardado = semCombate;
  /** Refeito das ações a cada mudança; `null` sem Combate. */
  #estado: EstadoDoCombate | null = null;

  constructor(
    portas: Portas,
    gravador: Gravador,
    citados: ItensCitados,
    fontes: FontesDoCombate,
    aoMudar: () => void,
  ) {
    this.#portas = portas;
    this.#gravador = gravador;
    this.#citados = citados;
    this.#fontes = fontes;
    this.#aoMudar = aoMudar;
  }

  /** Passa a cuidar do Combate de outra Campanha; `null` quando nenhuma fica aberta. */
  trocarCampanha(pasta: Pasta | null, guardado: CombateGuardado): void {
    this.#pasta = pasta;
    this.#citados.lembrar(guardado.citados);
    this.#substituir(guardado);
    this.atualizarCitados();
  }

  /** A Biblioteca mudou: grava de novo o que se guarda dos Inimigos, se for outro. */
  atualizarCitados(): void {
    const { combate, citados } = this.#guardado;
    if (!this.#pasta || JSON.stringify(this.#citar(combate)) === JSON.stringify(citados)) return;
    this.#gravar(this.#pasta, combate);
  }

  descrever(): CombateDescrito | null {
    const { combate } = this.#guardado;
    return combate && this.#estado && descreverCombate(combate, this.#estado, this.#fontes);
  }

  /** Sem `encontro`, só os PCs. `null` se o Encontro não existir ou sem Campanha aberta. */
  preparar(id?: string): PreparoDoCombate | null {
    if (!this.#pasta) return null;
    const pcs = this.#fontes.pcs().map((pc) => pc.id);
    if (id === undefined) return { novo: { encontro: null, pcs, npcs: [], inimigos: [] }, deFora: [] };
    const encontro = this.#fontes.encontro(id);
    if (!encontro) return null;
    const existe = (item: string) => this.#fontes.avisoDoLink(item) === null;
    const quem = [...encontro.inimigos.map(({ inimigo }) => inimigo), ...encontro.npcs.map(({ npc }) => npc)];
    return {
      novo: {
        encontro: id,
        pcs: pcs.filter((pc) => !encontro.pcsDeFora.includes(pc)),
        // Quem virou PC já está entre eles.
        npcs: encontro.npcs
          .filter(({ npc }) => this.#fontes.personagem(npc)?.tipo === "npc")
          .map(({ npc, aliado }) => ({ npc, aliado })),
        inimigos: encontro.inimigos
          .filter(({ inimigo }) => existe(inimigo))
          .map(({ inimigo, quantidade }) => ({ inimigo, quantidade })),
      },
      deFora: quem.flatMap((item) => {
        const aviso = this.#fontes.avisoDoLink(item);
        return aviso ? [{ id: item, nome: this.#fontes.nomeDoLink(item), motivo: aviso.mensagem }] : [];
      }),
    };
  }

  iniciar(novo: NovoCombate): Resultado {
    if (!this.#pasta) return nenhumaCampanhaAberta;
    if (this.#guardado.combate) return jaHaUm;
    const inicio = this.#reunir(novo);
    if ("erro" in inicio) return inicio;
    if (inicio.length === 0) return semParticipantes;
    const nome = novo.encontro === null ? null : (this.#fontes.encontro(novo.encontro)?.nome ?? null);
    this.#gravar(this.#pasta, { nome, inicio, acoes: [] });
    return sucesso;
  }

  /** `null` sem Combate ou em uma Campanha por marco. */
  xp(ajustes: AjustesDoXp = {}): XpDoCombate | null {
    if (!this.#estado || !this.#fontes.usaXp()) return null;
    return descreverXpDoCombate(this.#estado, ajustes, this.#fontes);
  }

  /** `valores` é o XP de cada PC. Se um deles não puder recebê-lo, o Combate continua. */
  encerrar(valores: Readonly<Record<string, number>> = {}): Resultado {
    const andamento = this.#emAndamento();
    if (!andamento.ok) return andamento;
    const dados = Object.values(valores);
    if (dados.some((valor) => valor < 0)) return xpNegativo;
    const { pasta } = andamento;
    const acabar = () => this.#gravar(pasta, null);
    if (dados.length === 0) {
      acabar();
      return sucesso;
    }
    // O Combate antes das Fichas: se o app cair entre as duas gravações, falta dar o XP, o que se vê e
    // se corrige. Ao contrário, o Combate voltaria com o XP já dado, e o Mestre o daria outra vez.
    return this.#fontes.darXp(valores, () => {
      acabar();
      this.#gravador.ordenar(pasta, ARQUIVO_DO_COMBATE, ARQUIVO_DOS_PERSONAGENS);
    });
  }

  definirIniciativa(participante: string, iniciativa: number | null): Resultado {
    if (!ehIniciativa(iniciativa)) return iniciativaInvalida;
    return this.#registrar((estado) => {
      const quem = acharNaLuta(estado, participante);
      if (!quem) return foraDoCombate;
      // Definir de novo a mesma o tiraria do lugar em que o Mestre o pôs.
      if (quem.iniciativa === iniciativa) return null;
      return { tipo: "iniciativa", valores: [{ participante, iniciativa }] };
    });
  }

  /** De uma vez, para todos os do Mestre que ainda não têm: os dos PCs são dos jogadores. */
  rolarIniciativas(): Resultado {
    return this.#registrar((estado) => {
      const faltam = estado.participantes.filter(
        ({ participante, iniciativa }) =>
          iniciativa === null && (this.#fontes.personagem(participante.id) ?? participante).tipo !== "pc",
      );
      let recusa: Falha | null = null;
      const valores = faltam.flatMap(({ participante: { id } }) => {
        const achada = this.rolagem(id, INICIATIVA) ?? itemNaoEncontrado;
        const rolada = achada.ok ? rolar(achada.pronta, {}, this.#portas.acaso) : achada;
        const total = rolada.ok ? rolada.rolagem.total : null;
        // Um Valor fixado pode levar a um total que não serve, e o arquivo não seria lido de novo.
        if (total !== null && ehIniciativa(total)) return [{ participante: id, iniciativa: total }];
        recusa ??= rolada.ok ? iniciativaInvalida : rolada;
        return [];
      });
      // Quem não pode ser rolado continua sem, à vista do Mestre.
      return valores.length > 0 ? { tipo: "iniciativa", valores } : recusa;
    });
  }

  mover(participante: string, posicao: number): Resultado {
    return this.#registrar((estado) => {
      const quem = acharNaLuta(estado, participante);
      if (!quem) return foraDoCombate;
      if (!Number.isInteger(posicao) || posicao < 0 || posicao >= estado.participantes.length) {
        return posicaoInvalida;
      }
      if (estado.participantes[posicao] === quem) return null;
      return { tipo: "mover", participante, posicao };
    });
  }

  /** Quem está agindo continua, mesmo que alguém entre antes dele. */
  entrar({ iniciativas = {}, ...reforcos }: Reforcos): Resultado {
    return this.#registrar((estado) => {
      const ocupados = todosDoCombate(estado).map(({ participante: { id } }) =>
        nomeNoCombate(id, estado, this.#fontes),
      );
      const novos = this.#reunir(reforcos, ocupados);
      if ("erro" in novos) return novos;
      if (novos.length === 0) return semReforcos;
      for (const { id, nome } of novos) {
        if (acharNaLuta(estado, id)) return falha("dados-invalidos", `“${nome}” já está no Combate.`);
        if (acharEntreOsQueSairam(estado, id)) return jaSaiu(nome);
      }
      const quem = novos.map((participante) => ({
        participante,
        iniciativa: iniciativas[participante.tipo === "inimigo" ? participante.inimigo : participante.id] ?? null,
      }));
      if (!quem.every(({ iniciativa }) => ehIniciativa(iniciativa))) return iniciativaInvalida;
      return { tipo: "entrar", quem };
    });
  }

  sair(participante: string): Resultado {
    return this.#registrar((estado) => {
      if (!acharNaLuta(estado, participante)) return foraDoCombate;
      return estado.participantes.length === 1 ? ultimoParticipante : { tipo: "sair", participante };
    });
  }

  trazerDeVolta(participante: string): Resultado {
    return this.#registrar((estado) =>
      acharEntreOsQueSairam(estado, participante) ? { tipo: "retornar", participante } : naoSaiu,
    );
  }

  /** Não muda nada: quem muda é `aplicar`, com os valores que o Mestre confirmar. */
  sugerir(pedido: PedidoNoCombate): ResultadoDaSugestao {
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
    quem: ParticipanteNaLuta,
    combate: EstadoDoCombate,
    tipo: PedidoNoCombate["tipo"],
    valor: number,
  ): string | null {
    const estado = this.#fontes.estadoDaFicha(quem.participante.id);
    if (!quem.fazTestes || !estado || valor === 0) return null;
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
    quem: ParticipanteNaLuta,
    parcelas: readonly ParcelaDeDano[],
    metade: boolean,
  ): ContaDoDano {
    const { defesas, aviso } = this.#defesasDe(quem);
    const conta = calcularDano(parcelas, metade, defesas);
    return aviso === null ? conta : { ...conta, avisos: [...conta.avisos, aviso] };
  }

  #defesasDe({ participante, estado }: ParticipanteNaLuta): DefesasConhecidas {
    const { id } = participante;
    const condicoes = estado?.condicoes ?? this.#fontes.estadoDaFicha(id)?.condicoes ?? [];
    const { defesas, aviso } =
      participante.tipo === "inimigo"
        ? this.#defesasDoInimigo(participante.inimigo)
        : this.#fontes.defesasDaFicha(id);
    return { defesas: [...defesas, ...defesasDasCondicoes(condicoes)], aviso };
  }

  #defesasDoInimigo(id: string): DefesasConhecidas {
    const conteudo = this.#fontes.conteudo(id);
    return conteudo?.tipo === "inimigo"
      ? { defesas: defesasDoInimigo(conteudo.dados), aviso: null }
      : {
          defesas: [],
          aviso: "Este Inimigo não está na Biblioteca deste computador: as defesas dele não foram consideradas.",
        };
  }

  /** De todos de uma vez, ou de nenhum se um deles não puder. */
  aplicar({ tipo, alvos }: AplicacaoNoCombate): Resultado {
    return this.#registrar((estado) => {
      if (alvos.length === 0) return semAlvos;
      if (new Set(alvos.map(({ participante }) => participante)).size < alvos.length) return alvoRepetido;
      if (!alvos.every(({ valor }) => ehValor(valor))) return valorInvalido[tipo];
      const sofridos: DanoSofrido[] = [];
      const curados: ValorNoAlvo[] = [];
      const fichas: MudancaNaFicha[] = [];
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
  marcarCondicao({ participantes, condicao, rodadas, nivel: pedido = null }: CondicaoNosAlvos): Resultado {
    const nivel = condicao === "exausto" ? pedido : null;
    if (!ehDuracao(rodadas)) return duracaoInvalida;
    if (!ehNivelMarcado(nivel)) return nivelInvalido;
    return this.#registrar((estado) => {
      if (participantes.length === 0) return semAlvos;
      if (new Set(participantes).size < participantes.length) return alvoRepetido;
      const marcados: string[] = [];
      const fichas: MudancaNaFicha[] = [];
      for (const participante of participantes) {
        const quem = acharNaLuta(estado, participante);
        if (!quem) return foraDoCombate;
        const previsto = this.#prever(quem, (atual, pvMaximos) =>
          marcarCondicao(atual, pvMaximos, condicao, nivel),
        );
        if (!previsto.ok) return this.#dizerDeQuem(participante, estado, previsto);
        const prazo = acabaNaRodada(estado, quem, rodadas);
        if (previsto.muda || prazo !== (quem.prazos[condicao] ?? null)) marcados.push(participante);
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

  tirarCondicao(participante: string, condicao: Condicao): Resultado {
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
  concentrar(participante: string, magia: string | null): Resultado {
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
      if (quem.concentracao?.danos[teste] === undefined) return semTeste;
      return { tipo: "manter-concentracao", participante, teste };
    });
  }

  encerrarConcentracao(participante: string): Resultado {
    return this.#registrar((estado) => {
      const quem = acharNaLuta(estado, participante);
      if (!quem) return foraDoCombate;
      return quem.concentracao && { tipo: "encerrar-concentracao", participante };
    });
  }

  marcarReacao(participante: string, usada: boolean): Resultado {
    return this.#registrar((estado) => {
      const quem = acharNaLuta(estado, participante);
      if (!quem) return foraDoCombate;
      return gastoDe(quem, quem.reacao) > 0 === usada ? null : { tipo: "reacao", participante, usada };
    });
  }

  marcarAcoesLendarias(participante: string, usadas: number): Resultado {
    if (!ehUsoDeLendarias(usadas)) return lendariasInvalidas;
    return this.#registrar((estado) => {
      const quem = acharNaLuta(estado, participante);
      if (!quem) return foraDoCombate;
      const { lendarias } = descreverParticipante(quem, estado, this.#fontes);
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
      return quem.fazTestes ? null : { tipo: "usar-testes-contra-a-morte", participante };
    });
  }

  estabilizar(participante: string): Resultado {
    return this.#registrar((estado) => {
      const caido = this.#preverVolta(participante, estado);
      return caido.ok ? { tipo: "estabilizar", participante } : caido;
    });
  }

  /** O que seria, para quem ainda faz testes contra a morte, voltar com 1 PV. Recusa os outros. */
  #preverVolta(
    participante: string,
    estado: EstadoDoCombate,
  ): { readonly ok: true; readonly ficha: MudancaNaFicha | null } | Falha {
    const quem = acharNaLuta(estado, participante);
    if (!quem) return foraDoCombate;
    if (!quem.fazTestes) return semTesteContraAMorte;
    const previsto = this.#prever(quem, (atual, pvMaximos) => receberCura(atual, pvMaximos, 1));
    if (!previsto.ok) return previsto;
    const { atual, ficha } = previsto;
    if (atual.pvAtuais !== 0 || testesDe(estado, quem).situacao !== "caido") return semTesteContraAMorte;
    return { ok: true, ficha };
  }

  #dizerDeQuem(participante: string, estado: EstadoDoCombate, { erro: { codigo, mensagem } }: Falha): Falha {
    return falha(codigo, `${nomeNoCombate(participante, estado, this.#fontes)}: ${mensagem}`);
  }

  /** O que `mudar` faria no estado dele: o de um exemplar está aqui; o de um Personagem, na Ficha. */
  #prever(
    { participante, estado }: ParticipanteNaLuta,
    mudar: MudarEstado,
  ):
    | {
        readonly ok: true;
        readonly atual: EstadoDescrito;
        readonly muda: boolean;
        readonly ficha: MudancaNaFicha | null;
      }
    | Falha {
    if (participante.tipo !== "inimigo" || !estado) {
      const previsto = this.#fontes.preverMudanca(participante.id, mudar);
      if (!previsto.ok) return previsto;
      const { atual, mudanca } = previsto;
      return { ok: true, atual, muda: mudanca !== null, ficha: mudanca };
    }
    const mudado = mudar(estado, participante.pvMaximos);
    if (!mudado.ok) return mudado;
    return {
      ok: true,
      atual: descreverEstado(estado, participante.pvMaximos),
      muda: compararEstados(estado, mudado.estado) !== null,
      ficha: null,
    };
  }

  /** `null` se ele não estiver no Combate, nem entre os que saíram. */
  resumo(id: string): ResumoDoParticipante | null {
    const quem = this.#estado && acharNoCombate(this.#estado, id);
    if (!quem) return null;
    const { nome, detalhe, item, aviso } = descreverParticipante(quem, this.#estado!, this.#fontes);
    return {
      id,
      nome,
      detalhe,
      item,
      aviso,
      saiu: this.#estado?.sairam.includes(quem) ?? false,
      conteudo: this.#resumir(quem) ?? { dados: [], imagem: null, texto: [] },
    };
  }

  #resumir({ participante, estado }: ParticipanteNaLuta): ConteudoDoResumo | null {
    if (participante.tipo !== "inimigo") return this.#fontes.resumoParaRolar(participante.id);
    return estado && this.#resumirExemplar(participante, estado);
  }

  /** O do Inimigo, com os PV e as condições do exemplar. */
  #resumirExemplar({ inimigo, pvMaximos }: ExemplarDeInimigo, estado: EstadoAtual): ConteudoDoResumo {
    const doExemplar = escreverEstado(estado, pvMaximos);
    const resumo = this.#fontes.resumo(inimigo);
    const conteudo = this.#fontes.conteudo(inimigo);
    if (!resumo || conteudo?.tipo !== "inimigo") return { dados: doExemplar, imagem: null, texto: [] };
    return {
      ...resumo,
      dados: resumo.dados.flatMap((dado) => (dado.rotulo === "PV" ? doExemplar : [dado])),
      rolagens: rolagensGerais(conteudo.dados),
    };
  }

  /** Os danos que um Participante pode rolar. */
  danos(id: string): readonly DanoParaRolar[] {
    const participante = this.#estado && acharNaLuta(this.#estado, id)?.participante;
    if (!participante) return [];
    if (participante.tipo !== "inimigo") return this.#fontes.danosDaFicha(id);
    const conteudo = this.#fontes.conteudo(participante.inimigo);
    return conteudo?.tipo === "inimigo" ? danosDoInimigo(conteudo.dados) : [];
  }

  avancar(): Resultado {
    return this.#registrar(() => ({ tipo: "avancar" }));
  }

  voltar(): Resultado {
    return this.#registrar((estado) => (podeVoltar(estado) ? { tipo: "voltar" } : primeiroTurno));
  }

  /** Tira a última ação, de qualquer tipo; o que resta é refeito sem ela. */
  desfazer(): ResultadoDeDesfazer {
    const andamento = this.#emAndamento();
    if (!andamento.ok) return andamento;
    const { pasta, combate, estado } = andamento;
    const ultima = combate.acoes.at(-1);
    if (!ultima) return nadaADesfazer;
    // Antes do Combate: se o app cair entre as duas gravações, a ação ainda está lá, e desfazê-la
    // de novo não muda as Fichas que já voltaram.
    const queFicaram = this.#fontes.trocarEstados(ultima.fichas ?? [], "antes");
    this.#gravar(pasta, { ...combate, acoes: combate.acoes.slice(0, -1) });
    if (queFicaram.length === 0) return { ok: true, aviso: null };
    const motivos = queFicaram.map(
      ({ personagem, motivo }) => `${nomeNoCombate(personagem, estado, this.#fontes)}: ${motivo}.`,
    );
    return {
      ok: true,
      aviso: `A ação foi desfeita, mas nem tudo voltou nas Fichas. ${motivos.join(" ")}`,
    };
  }

  /** A de um Participante, ainda na luta ou não, com o nome dele no Combate; `null` se não for de um. */
  rolagem(id: string, chave: string): RolagemAchada | null {
    const participante = this.#estado && acharNoCombate(this.#estado, id)?.participante;
    if (!participante) return null;
    if (participante.tipo !== "inimigo") return this.#fontes.rolagem(id, chave);
    const achada = this.#fontes.rolagem(participante.inimigo, chave);
    if (!achada?.ok) return achada;
    return { ok: true, pronta: { ...achada.pronta, de: participante.nome } };
  }

  /**
   * Por aqui passa toda ação do Combate. Acrescenta às outras a que `decidir` devolver, e muda as
   * Fichas como ela diz em `fichas`; `null` se não há o que mudar.
   */
  #registrar(decidir: (estado: EstadoDoCombate) => AcaoDoCombate | Falha | null): Resultado {
    const andamento = this.#emAndamento();
    if (!andamento.ok) return andamento;
    const { pasta, combate, estado } = andamento;
    const acao = decidir(estado);
    if (acao === null) return sucesso;
    if ("erro" in acao) return acao;
    this.#gravar(pasta, { ...combate, acoes: [...combate.acoes, acao] });
    // Depois do Combate, para nenhuma Ficha mudar sem a ação que a faz voltar.
    this.#fontes.trocarEstados(acao.fichas ?? [], "depois");
    return sucesso;
  }

  #emAndamento():
    | { readonly ok: true; readonly pasta: Pasta; readonly combate: Combate; readonly estado: EstadoDoCombate }
    | Falha {
    if (!this.#pasta) return nenhumaCampanhaAberta;
    const { combate } = this.#guardado;
    if (!combate || !this.#estado) return nenhumEmAndamento;
    return { ok: true, pasta: this.#pasta, combate, estado: this.#estado };
  }

  /** Os PCs, os NPCs e os exemplares de cada Inimigo, nesta ordem. Nenhum exemplar repete um dos `ocupados`. */
  #reunir(
    { pcs, npcs, inimigos }: Omit<NovoCombate, "encontro">,
    ocupados: readonly string[] = [],
  ): readonly Participante[] | Falha {
    const personagens: PersonagemNoCombate[] = [];
    const pedidos = [
      ...pcs.map((id) => ({ id, tipo: "pc" as const, aliado: false })),
      ...npcs.map(({ npc, aliado }) => ({ id: npc, tipo: "npc" as const, aliado })),
    ];
    for (const { id, tipo, aliado } of pedidos) {
      const personagem = this.#fontes.personagem(id);
      if (!personagem) return personagemInexistente;
      if (personagem.tipo !== tipo) return outroTipo(personagem.nome, tipo);
      if (personagens.some((outro) => outro.id === id)) continue;
      personagens.push({ tipo, id, nome: personagem.nome, aliado });
    }

    const nomes = [...ocupados, ...personagens.map(({ nome }) => nome)];
    const exemplares: ExemplarDeInimigo[] = [];
    for (const { inimigo, quantidade } of inimigos) {
      const conteudo = this.#fontes.conteudo(inimigo);
      if (conteudo?.tipo !== "inimigo") return inimigoInexistente;
      if (!ehQuantidade(quantidade)) return quantidadeInvalida;
      const novos = nomearExemplares(this.#fontes.nomeDoLink(inimigo), quantidade, nomes);
      nomes.push(...novos);
      const pvMaximos = conteudo.dados.pv.media;
      for (const nome of novos) {
        exemplares.push({ tipo: "inimigo", id: this.#portas.ids.novo(), inimigo, nome, pvMaximos });
      }
    }
    return [...personagens, ...exemplares];
  }

  #citar(combate: Combate | null): CombateGuardado["citados"] {
    const inimigos = (combate ? participantesDe(combate) : []).flatMap((quem) =>
      quem.tipo === "inimigo" ? [quem.inimigo] : [],
    );
    return this.#citados.entre(inimigos);
  }

  #gravar(pasta: Pasta, combate: Combate | null): void {
    const guardado = { combate, citados: this.#citar(combate) };
    this.#substituir(guardado);
    this.#gravador.agendar({
      pasta,
      arquivo: ARQUIVO_DO_COMBATE,
      conteudo: serializarCombate(guardado),
      descricao: "o Combate",
    });
  }

  #substituir(guardado: CombateGuardado): void {
    this.#guardado = guardado;
    this.#estado = guardado.combate && estadoDo(guardado.combate);
    this.#aoMudar();
  }
}

/**
 * "Goblin" se é o único; senão, "Goblin 1", "Goblin 2"… Nenhum repete um dos `usados`, e um só que
 * chega onde já há numerados também recebe número.
 */
function nomearExemplares(nome: string, quantidade: number, usados: readonly string[]): readonly string[] {
  const ocupados = new Set(usados.map(simplificar));
  const base = simplificar(nome);
  const livre = !ocupados.has(base);
  const haNumerados = [...ocupados].some(
    (usado) => usado.startsWith(`${base} `) && /^\d+$/.test(usado.slice(base.length + 1)),
  );
  if (quantidade === 1 && livre && !haNumerados) return [nome];
  const nomes: string[] = [];
  for (let numero = livre ? 1 : 2; nomes.length < quantidade; numero++) {
    const candidato = `${nome} ${numero}`;
    if (!ocupados.has(`${base} ${numero}`)) nomes.push(candidato);
  }
  return nomes;
}

function calcularCura(valor: number, metade: boolean): ContaDoDano {
  const curado = metade ? aMetade(valor) : valor;
  const motivos = curado === valor ? [] : [`Metade: ${valor} → ${curado}.`];
  return { valor: curado, motivos, avisos: [] };
}

function ehValor(valor: number): boolean {
  return Number.isSafeInteger(valor) && valor >= 0;
}

const jaHaUm = falha(
  "dados-invalidos",
  "Já há um Combate em andamento nesta Campanha. Encerre-o antes de iniciar outro.",
);
const nenhumEmAndamento = falha("item-nao-encontrado", "Não há um Combate em andamento.");
const semParticipantes = falha("dados-invalidos", "Escolha ao menos um Participante para o Combate.");
const semReforcos = falha("dados-invalidos", "Escolha ao menos um Participante para entrar no Combate.");
const ultimoParticipante = falha(
  "dados-invalidos",
  "Este é o único Participante. Encerre o Combate ou coloque outro antes de tirá-lo.",
);
const naoSaiu = falha("item-nao-encontrado", "Este Participante não saiu do Combate.");
const foraDoCombate = falha("item-nao-encontrado", "Este Participante não está mais no Combate.");
const valorInvalido = {
  dano: falha("dados-invalidos", "O dano deve ser um número inteiro a partir de 0."),
  cura: falha("dados-invalidos", "A cura deve ser um número inteiro a partir de 0."),
};
const semDano = falha("dados-invalidos", "Diga quanto dano foi causado.");
const semAlvos = falha("dados-invalidos", "Escolha ao menos um alvo.");
const alvoRepetido = falha("dados-invalidos", "Há um alvo repetido.");
const personagemInexistente = falha(
  "item-nao-encontrado",
  "Um dos Personagens escolhidos não existe mais na Campanha. Retire-o e tente de novo.",
);
const inimigoInexistente = falha(
  "item-nao-encontrado",
  "Um dos Inimigos escolhidos não está mais na Biblioteca. Retire-o e tente de novo.",
);
const iniciativaInvalida = falha(
  "dados-invalidos",
  `A iniciativa deve ser um número inteiro ${LIMITES_DA_INICIATIVA}.`,
);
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
const posicaoInvalida = falha("dados-invalidos", "Esta posição não existe na ordem do Combate.");
const nadaADesfazer = falha("dados-invalidos", "Não há o que desfazer: o Combate está no começo.");
const primeiroTurno = falha("dados-invalidos", "Não há um turno antes deste para voltar.");

function jaSaiu(nome: string): Falha {
  return falha("dados-invalidos", `“${nome}” saiu deste Combate. Use “Trazer de volta”.`);
}

function outroTipo(nome: string, tipo: TipoDePersonagem): Falha {
  return falha("dados-invalidos", `“${nome}” não é um ${nomeDoTipoDePersonagem(tipo)}.`);
}
