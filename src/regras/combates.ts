import {
  acharEntreOsQueSairam,
  acharNaLuta,
  acharNoCombate,
  ARQUIVO_DO_COMBATE,
  estadoDo,
  participantesDe,
  podeVoltar,
  semCombate,
  serializarCombate,
  todosDoCombate,
  type AcaoDoCombate,
  type Combate,
  type CombateGuardado,
  type EstadoDoCombate,
  type ExemplarDeInimigo,
  type MudancaNaFicha,
  type Participante,
  type ParticipanteNaLuta,
  type PersonagemNoCombate,
} from "./combate";
import type { CombateDoSistema, FontesDosParticipantes } from "./definicao-de-sistema";
import {
  descreverCombate,
  identificar,
  nomeNoCombate,
  type CombateDescrito,
  type ResumoDoParticipante,
} from "./descricao-do-combate";
import { ehQuantidade, quantidadeInvalida, type Encontro } from "./encontro";
import { ouNada, problemasDe } from "./esquema";
import type { Gravador } from "./gravador";
import type { ItensCitados } from "./itens-citados";
import type { ConteudoDoResumo } from "./links";
import { ARQUIVO_DOS_PERSONAGENS, nomeDoTipoDePersonagem, type Personagem, type TipoDePersonagem } from "./personagem";
import type { FichaQueFicou } from "./personagens";
import type { Pasta, Portas } from "./portas";
import {
  falha,
  foraDoCombate,
  itemNaoEncontrado,
  nenhumaCampanhaAberta,
  sucesso,
  type Falha,
  type Resultado,
} from "./resultado";
import type { RolagemAchada } from "./rolagens";
import { simplificar } from "./texto";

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

/** O que o Combate usa do resto do aplicativo. */
export interface FontesDoCombate {
  readonly participantes: FontesDosParticipantes;
  /** Em ordem alfabética. */
  pcs(): readonly Personagem[];
  encontro(id: string): Encontro | null;
  /** Leva as Fichas a como uma ação as deixou ou as encontrou, e diz quais não mudaram. */
  trocarEstados(mudancas: readonly MudancaNaFicha[], para: "antes" | "depois"): readonly FichaQueFicou[];
  /** De um Personagem ou de um Inimigo; `null` se ele não existir. */
  rolagem(id: string, chave: string): RolagemAchada | null;
  /** O de um Personagem, com o que a Ficha dele rola. */
  resumoParaRolar(id: string): ConteudoDoResumo | null;
}

/** A luta como está agora. */
export interface CombateEmAndamento {
  readonly ok: true;
  readonly pasta: Pasta;
  readonly combate: Combate;
  readonly estado: EstadoDoCombate;
}

/**
 * A condução do Combate em andamento na Campanha aberta. Há no máximo um. O que só um Sistema tem, como o
 * dano, passa por `emAndamento` e `registrar`.
 */
export class Combates {
  readonly #portas: Portas;
  readonly #gravador: Gravador;
  readonly #citados: ItensCitados;
  readonly #doSistema: () => CombateDoSistema;
  readonly #fontes: FontesDoCombate;
  readonly #aoMudar: () => void;
  #pasta: Pasta | null = null;
  /** O que está no arquivo ou a caminho dele. */
  #guardado: CombateGuardado = semCombate;
  /** Refeito das ações a cada mudança; `null` sem Combate. */
  #estado: EstadoDoCombate | null = null;

  /** `doSistema` é o da Campanha aberta. Nunca o guarde: ele muda com a Campanha. */
  constructor(
    portas: Portas,
    gravador: Gravador,
    citados: ItensCitados,
    doSistema: () => CombateDoSistema,
    fontes: FontesDoCombate,
    aoMudar: () => void,
  ) {
    this.#portas = portas;
    this.#gravador = gravador;
    this.#citados = citados;
    this.#doSistema = doSistema;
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
    return combate && this.#estado && descreverCombate(combate, this.#estado, this.#doSistema(), this.#fontes.participantes);
  }

  /** Sem `encontro`, só os PCs. `null` se o Encontro não existir ou sem Campanha aberta. */
  preparar(id?: string): PreparoDoCombate | null {
    if (!this.#pasta) return null;
    const pcs = this.#fontes.pcs().map((pc) => pc.id);
    if (id === undefined) return { novo: { encontro: null, pcs, npcs: [], inimigos: [] }, deFora: [] };
    const encontro = this.#fontes.encontro(id);
    if (!encontro) return null;
    const existe = (item: string) => this.#fontes.participantes.avisoDoLink(item) === null;
    const quem = [...encontro.inimigos.map(({ inimigo }) => inimigo), ...encontro.npcs.map(({ npc }) => npc)];
    return {
      novo: {
        encontro: id,
        pcs: pcs.filter((pc) => !encontro.pcsDeFora.includes(pc)),
        // Quem virou PC já está entre eles.
        npcs: encontro.npcs
          .filter(({ npc }) => this.#fontes.participantes.personagem(npc)?.tipo === "npc")
          .map(({ npc, aliado }) => ({ npc, aliado })),
        inimigos: encontro.inimigos
          .filter(({ inimigo }) => existe(inimigo))
          .map(({ inimigo, quantidade }) => ({ inimigo, quantidade })),
      },
      deFora: quem.flatMap((item) => {
        const aviso = this.#fontes.participantes.avisoDoLink(item);
        return aviso ? [{ id: item, nome: this.#fontes.participantes.nomeDoLink(item), motivo: aviso.mensagem }] : [];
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

  /**
   * `recompensar` dá o que o Sistema tiver a dar, como o XP: chama `acabar` antes de mudar as Fichas e só se
   * todos puderem receber. Se recusar, o Combate continua.
   */
  encerrar(recompensar?: (acabar: () => void) => Resultado): Resultado {
    const andamento = this.emAndamento();
    if (!andamento.ok) return andamento;
    const { pasta } = andamento;
    if (!recompensar) {
      this.#gravar(pasta, null);
      return sucesso;
    }
    // O Combate antes das Fichas: se o app cair entre as duas gravações, falta dar a recompensa, o que se
    // vê e se corrige. Ao contrário, o Combate voltaria com ela já dada, e o Mestre a daria outra vez.
    return recompensar(() => {
      this.#gravar(pasta, null);
      this.#gravador.ordenar(pasta, ARQUIVO_DO_COMBATE, ARQUIVO_DOS_PERSONAGENS);
    });
  }

  definirIniciativa(participante: string, iniciativa: number | null): Resultado {
    if (!this.#serveNaOrdem(iniciativa)) return this.#doSistema().ordem.invalida;
    return this.registrar((estado) => {
      const quem = acharNaLuta(estado, participante);
      if (!quem) return foraDoCombate;
      // Definir de novo a mesma o tiraria do lugar em que o Mestre o pôs.
      if (quem.iniciativa === iniciativa) return null;
      return { tipo: "iniciativa", valores: [{ participante, iniciativa }] };
    });
  }

  /** De uma vez, para todos os que ainda não têm, menos os que o Sistema deixa para o Mestre digitar. */
  rolarIniciativas(): Resultado {
    return this.registrar((estado) => {
      const { ordem } = this.#doSistema();
      let recusa: Falha | null = null;
      const valores = estado.participantes.flatMap(({ participante, iniciativa }) => {
        if (iniciativa !== null) return [];
        const { id } = participante;
        const { tipo } = this.#fontes.participantes.personagem(id) ?? participante;
        const rolagem = (chave: string) => this.rolagem(id, chave) ?? itemNaoEncontrado;
        const obtida = ordem.obter({ tipo, rolagem }, this.#portas.acaso);
        if (obtida === null) return [];
        // Um Valor fixado pode levar a um total que não serve, e o arquivo não seria lido de novo.
        if (typeof obtida === "number" && this.#serveNaOrdem(obtida)) {
          return [{ participante: id, iniciativa: obtida }];
        }
        recusa ??= typeof obtida === "number" ? ordem.invalida : obtida;
        return [];
      });
      // Quem não pode ser rolado continua sem, à vista do Mestre.
      return valores.length > 0 ? { tipo: "iniciativa", valores } : recusa;
    });
  }

  #serveNaOrdem(iniciativa: number | null): boolean {
    return problemasDe(ouNada(this.#doSistema().ordem.regra), iniciativa).length === 0;
  }

  mover(participante: string, posicao: number): Resultado {
    return this.registrar((estado) => {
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
    return this.registrar((estado) => {
      const ocupados = todosDoCombate(estado).map(({ participante: { id } }) =>
        nomeNoCombate(id, estado, this.#fontes.participantes),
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
      if (!quem.every(({ iniciativa }) => this.#serveNaOrdem(iniciativa))) return this.#doSistema().ordem.invalida;
      return { tipo: "entrar", quem };
    });
  }

  sair(participante: string): Resultado {
    return this.registrar((estado) => {
      if (!acharNaLuta(estado, participante)) return foraDoCombate;
      return estado.participantes.length === 1 ? ultimoParticipante : { tipo: "sair", participante };
    });
  }

  trazerDeVolta(participante: string): Resultado {
    return this.registrar((estado) =>
      acharEntreOsQueSairam(estado, participante) ? { tipo: "retornar", participante } : naoSaiu,
    );
  }

  /** `null` se ele não estiver no Combate, nem entre os que saíram. */
  resumo(id: string): ResumoDoParticipante | null {
    const quem = this.#estado && acharNoCombate(this.#estado, id);
    if (!quem) return null;
    const { nome, detalhe, item, aviso } = identificar(quem, this.#fontes.participantes);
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

  #resumir({ participante, noSistema }: ParticipanteNaLuta): ConteudoDoResumo | null {
    if (participante.tipo !== "inimigo") return this.#fontes.resumoParaRolar(participante.id);
    const { biblioteca } = this.#fontes.participantes;
    const item = biblioteca.conteudo(participante.inimigo);
    const resumo = biblioteca.resumo(participante.inimigo);
    return this.#doSistema().resumirExemplar(noSistema, item && resumo && { item, resumo });
  }

  avancar(): Resultado {
    return this.registrar(() => ({ tipo: "avancar" }));
  }

  voltar(): Resultado {
    return this.registrar((estado) => (podeVoltar(estado) ? { tipo: "voltar" } : primeiroTurno));
  }

  /** Tira a última ação, de qualquer tipo; o que resta é refeito sem ela. */
  desfazer(): ResultadoDeDesfazer {
    const andamento = this.emAndamento();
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
      ({ personagem, motivo }) => `${nomeNoCombate(personagem, estado, this.#fontes.participantes)}: ${motivo}.`,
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
   * Por aqui passa toda ação do Combate, também as de um Sistema. Acrescenta às outras a que `decidir` devolver,
   * e muda as Fichas como ela diz em `fichas`; `null` se não há o que mudar.
   */
  registrar(decidir: (estado: EstadoDoCombate) => AcaoDoCombate | Falha | null): Resultado {
    const andamento = this.emAndamento();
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

  emAndamento(): CombateEmAndamento | Falha {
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
      const personagem = this.#fontes.participantes.personagem(id);
      if (!personagem) return personagemInexistente;
      if (personagem.tipo !== tipo) return outroTipo(personagem.nome, tipo);
      if (personagens.some((outro) => outro.id === id)) continue;
      personagens.push({ tipo, id, nome: personagem.nome, aliado });
    }

    const nomes = [...ocupados, ...personagens.map(({ nome }) => nome)];
    const exemplares: ExemplarDeInimigo[] = [];
    for (const { inimigo, quantidade } of inimigos) {
      const conteudo = this.#fontes.participantes.biblioteca.conteudo(inimigo);
      if (conteudo?.tipo !== "inimigo") return inimigoInexistente;
      if (!ehQuantidade(quantidade)) return quantidadeInvalida;
      const novos = nomearExemplares(this.#fontes.participantes.nomeDoLink(inimigo), quantidade, nomes);
      nomes.push(...novos);
      const doSistema = this.#doSistema().dadosDoExemplar(conteudo);
      for (const nome of novos) {
        exemplares.push({ tipo: "inimigo", id: this.#portas.ids.novo(), inimigo, nome, ...doSistema });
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
    this.#estado = guardado.combate && estadoDo(guardado.combate, this.#doSistema());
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
const personagemInexistente = falha(
  "item-nao-encontrado",
  "Um dos Personagens escolhidos não existe mais na Campanha. Retire-o e tente de novo.",
);
const inimigoInexistente = falha(
  "item-nao-encontrado",
  "Um dos Inimigos escolhidos não está mais na Biblioteca. Retire-o e tente de novo.",
);
const posicaoInvalida = falha("dados-invalidos", "Esta posição não existe na ordem do Combate.");
const nadaADesfazer = falha("dados-invalidos", "Não há o que desfazer: o Combate está no começo.");
const primeiroTurno = falha("dados-invalidos", "Não há um turno antes deste para voltar.");

function jaSaiu(nome: string): Falha {
  return falha("dados-invalidos", `“${nome}” saiu deste Combate. Use “Trazer de volta”.`);
}

function outroTipo(nome: string, tipo: TipoDePersonagem): Falha {
  return falha("dados-invalidos", `“${nome}” não é um ${nomeDoTipoDePersonagem(tipo)}.`);
}
