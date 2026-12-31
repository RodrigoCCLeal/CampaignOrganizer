import {
  acharNoCombate,
  gastoDe,
  podeVoltar,
  rodadasQueFaltam,
  testesDe,
  type AcaoDoCombate,
  type Combate,
  type EstadoDoCombate,
  type Participante,
  type ParticipanteNaLuta,
  type ValorNoAlvo,
} from "./combate";
import type { Concentracao } from "./sistemas/dnd5e/concentracao";
import { condicoes, type Condicao } from "./dnd5e";
import { maiuscula } from "./escrita";
import { descreverEstado, type EstadoDescrito } from "./sistemas/dnd5e/estado-atual";
import type { FichaSimples } from "./sistemas/dnd5e/ficha-simples";
import type { DadosDeInimigo } from "./sistemas/dnd5e/inimigo";
import { lembretesDe, type LembreteDoCombate } from "./lembretes-do-combate";
import type { AvisoDoLink, ConteudoDoResumo } from "./links";
import { nomeDoTipoDePersonagem, type Personagem } from "./personagem";
import { SALVAGUARDA_CONTRA_A_MORTE } from "./rolagens-do-inimigo";
import { escreverTestes, testesQueFaltam, type TestesContraAMorte } from "./sistemas/dnd5e/testes-contra-a-morte";
import type { ItemDoDnd5e } from "./sistemas/dnd5e/itens";

/** O que descrever um Combate usa do resto do aplicativo. */
export interface FontesDaDescricaoDoCombate {
  personagem(id: string): Personagem | null;
  /** `null` se não é a que ele usa. */
  fichaSimplesDe(personagem: Personagem): FichaSimples | null;
  /** O da Ficha em uso; `null` se o Personagem não existir. */
  estadoDaFicha(id: string): EstadoDescrito | null;
  avisoDoLink(id: string): AvisoDoLink | null;
  /** Os dados de um item da Biblioteca. */
  conteudo(id: string): ItemDoDnd5e | null;
}

export interface ParticipanteDescrito {
  /** Dele no Combate, para as ações e, em `AlvoDaRolagem`, para rolar em nome dele. */
  readonly id: string;
  readonly tipo: Participante["tipo"];
  readonly nome: string;
  /** Como "NPC, aliado". */
  readonly detalhe: string;
  /** O que consultar dele: o Personagem ou o Inimigo da Biblioteca. */
  readonly item: string;
  readonly iniciativa: number | null;
  /** Se outro tem a mesma iniciativa, e o Mestre precisa decidir quem age antes. */
  readonly empatado: boolean;
  /** `null` se o Personagem não existe mais. */
  readonly estado: EstadoDescrito | null;
  /** As que ele tem agora, também as marcadas direto na Ficha. O texto está em `consultas.condicoes`. */
  readonly condicoes: readonly CondicaoNoCombate[];
  /** `null` se não se concentra em nada. `magia` é `null` se o Mestre não disse qual. */
  readonly concentracao: Pick<Concentracao, "magia"> | null;
  /** Volta sozinha no começo do próximo turno dele. */
  readonly reacaoUsada: boolean;
  /** `null` se não tem nenhuma ou se o Inimigo não está na Biblioteca. */
  readonly lendarias: LendariasNoCombate | null;
  /** Só de um Personagem com 0 PV; `null` nos outros. */
  readonly morte: MorteDescrita | null;
  /** Por que não dá para consultá-lo: foi excluído ou não está na Biblioteca deste computador. */
  readonly aviso: string | null;
}

export interface LendariasNoCombate {
  /** Quantas pode usar até o começo do próximo turno dele, quando voltam. */
  readonly quantidade: number;
  /** Pode passar da quantidade: o Mestre é quem sabe. */
  readonly usadas: number;
  readonly opcoes: readonly { readonly nome: string; readonly custo: number }[];
}

export interface MorteDescrita extends Pick<TestesContraAMorte, "sucessos" | "falhas"> {
  /** "sem-testes" é a de um NPC, até `acoes.usarTestesContraAMorte`. */
  readonly situacao: TestesContraAMorte["situacao"] | "sem-testes";
  /** Como "Caído: 1 sucesso, 2 falhas" ou "Estável"; vazio sem testes. */
  readonly texto: string;
  /** Quantos testes já deviam ter sido feitos. */
  readonly faltam: number;
  /** Para `acoes.rolar`. */
  readonly rolagem: { readonly de: string; readonly chave: string };
}

export interface CondicaoNoCombate {
  readonly condicao: Condicao;
  /** Como "Cego" ou "Exausto, nível 2". */
  readonly nome: string;
  /** Quanto falta, como "2 rodadas"; `null` se não tem prazo. */
  readonly prazo: string | null;
  /** Se o prazo passou. Ela continua marcada até o Mestre a tirar. */
  readonly acabou: boolean;
}

/** Pronto para a tela. */
export interface CombateDescrito {
  /** O do Encontro de onde partiu; `null` se de nenhum. */
  readonly nome: string | null;
  /** 0 antes do primeiro turno. */
  readonly rodada: number;
  /** O `id` de quem está no turno; `null` antes do primeiro. */
  readonly atual: string | null;
  /** `false` no primeiro turno e antes dele. */
  readonly podeVoltar: boolean;
  /** A que `acoes.desfazerNoCombate` tira, como "iniciativa de Aria"; `null` se não há nenhuma. */
  readonly ultimaAcao: string | null;
  /** Na ordem dos turnos. */
  readonly participantes: readonly ParticipanteDescrito[];
  /** Quem deixou a luta, na ordem em que saiu. */
  readonly sairam: readonly ParticipanteDescrito[];
  /** O que o Mestre precisa resolver. Nada espera por isso. */
  readonly lembretes: readonly LembreteDoCombate[];
}

/** Quem ele é e o que pode fazer, para a barra lateral. */
export interface ResumoDoParticipante
  extends Pick<ParticipanteDescrito, "id" | "nome" | "detalhe" | "item" | "aviso"> {
  /** Se deixou a luta. */
  readonly saiu: boolean;
  /** Se não der para consultá-lo, só o que o Combate guarda dele. */
  readonly conteudo: ConteudoDoResumo;
}

export function descreverCombate(
  { nome, acoes }: Combate,
  estado: EstadoDoCombate,
  fontes: FontesDaDescricaoDoCombate,
): CombateDescrito {
  const { rodada, atual, participantes, sairam } = estado;
  const ultima = acoes.at(-1);
  const naLuta = participantes.map((quem) => ({
    ...descreverParticipante(quem, estado, fontes),
    empatado:
      quem.iniciativa !== null &&
      participantes.some((outro) => outro !== quem && outro.iniciativa === quem.iniciativa),
  }));
  return {
    nome,
    rodada,
    atual,
    podeVoltar: podeVoltar(estado),
    ultimaAcao: ultima ? descreverAcao(ultima, (id) => nomeNoCombate(id, estado, fontes)) : null,
    participantes: naLuta,
    sairam: sairam.map((quem) => ({ ...descreverParticipante(quem, estado, fontes), empatado: false })),
    lembretes: naLuta.flatMap((quem, lugar) => lembretesDe(quem, participantes[lugar]!.concentracao)),
  };
}

type NomeDe = (participante: string) => string;

const descricoes: {
  readonly [Tipo in AcaoDoCombate["tipo"]]: (
    acao: Extract<AcaoDoCombate, { tipo: Tipo }>,
    nomeDe: NomeDe,
  ) => string;
} = {
  iniciativa: ({ valores }, nomeDe) =>
    `iniciativa de ${valores.length === 1 ? nomeDe(valores[0]!.participante) : `${valores.length} Participantes`}`,
  mover: ({ participante }, nomeDe) => `lugar de ${nomeDe(participante)} na ordem`,
  dano: ({ alvos }, nomeDe) => descreverAlvos("dano", alvos, nomeDe),
  cura: ({ alvos }, nomeDe) => descreverAlvos("cura", alvos, nomeDe),
  "tirar-condicao": ({ participante, condicao }, nomeDe) =>
    `fim de ${condicoes[condicao]} em ${nomeDe(participante)}`,
  "marcar-condicao": ({ participantes, condicao }, nomeDe) =>
    `${condicoes[condicao]} em ${participantes.length === 1 ? nomeDe(participantes[0]!) : `${participantes.length} Participantes`}`,
  concentrar: ({ participante, magia }, nomeDe) =>
    `concentração de ${nomeDe(participante)}${magia === null ? "" : ` em ${magia}`}`,
  "manter-concentracao": ({ participante }, nomeDe) => `teste de concentração de ${nomeDe(participante)}`,
  "encerrar-concentracao": ({ participante }, nomeDe) => `fim da concentração de ${nomeDe(participante)}`,
  "teste-contra-a-morte": ({ participante }, nomeDe) => `teste contra a morte de ${nomeDe(participante)}`,
  reacao: ({ participante, usada }, nomeDe) => `reação ${usada ? "de" : "de volta para"} ${nomeDe(participante)}`,
  lendarias: ({ participante, usadas }, nomeDe) =>
    `ações lendárias de ${nomeDe(participante)}: ${usadas} ${usadas === 1 ? "usada" : "usadas"}`,
  "usar-testes-contra-a-morte": ({ participante }, nomeDe) => `testes contra a morte para ${nomeDe(participante)}`,
  estabilizar: ({ participante }, nomeDe) => `${nomeDe(participante)} estável`,
  entrar: ({ quem }, nomeDe) =>
    `entrada de ${quem.length === 1 ? nomeDe(quem[0]!.participante.id) : `${quem.length} Participantes`}`,
  sair: ({ participante }, nomeDe) => `saída de ${nomeDe(participante)}`,
  retornar: ({ participante }, nomeDe) => `volta de ${nomeDe(participante)}`,
  avancar: () => "próximo turno",
  voltar: () => "turno anterior",
};

function descreverAlvos(oQue: string, alvos: readonly ValorNoAlvo[], nomeDe: NomeDe): string {
  if (alvos.length > 1) return `${oQue} em ${alvos.length} Participantes`;
  return `${oQue} de ${alvos[0]!.valor} em ${nomeDe(alvos[0]!.participante)}`;
}

function descreverAcao(acao: AcaoDoCombate, nomeDe: NomeDe): string {
  // Cada tipo só recebe as suas ações, o que o TypeScript não acompanha em uma tabela.
  const descrever = descricoes[acao.tipo] as (acao: AcaoDoCombate, nomeDe: NomeDe) => string;
  return descrever(acao, nomeDe);
}

export function nomeNoCombate(id: string, estado: EstadoDoCombate, fontes: FontesDaDescricaoDoCombate): string {
  return fontes.personagem(id)?.nome ?? acharNoCombate(estado, id)?.participante.nome ?? "um Participante";
}

export function descreverParticipante(
  quem: ParticipanteNaLuta,
  combate: EstadoDoCombate,
  fontes: FontesDaDescricaoDoCombate,
): Omit<ParticipanteDescrito, "empatado"> {
  const { participante, iniciativa, estado } = quem;
  const { id } = participante;
  const doExemplar = participante.tipo === "inimigo" && estado;
  const atual = doExemplar ? descreverEstado(doExemplar, participante.pvMaximos) : fontes.estadoDaFicha(id);
  const comum = {
    id,
    iniciativa,
    estado: atual,
    condicoes: descreverCondicoes(atual, quem, combate),
    concentracao: quem.concentracao && { magia: quem.concentracao.magia },
    reacaoUsada: gastoDe(quem, quem.reacao) > 0,
    lendarias: descreverLendarias(quem, fontes),
    morte: descreverMorte(atual, quem, combate),
  };
  if (participante.tipo === "inimigo") {
    const { tipo, nome, inimigo } = participante;
    return {
      ...comum,
      tipo,
      nome,
      detalhe: "Inimigo",
      item: inimigo,
      aviso: fontes.avisoDoLink(inimigo)?.mensagem ?? null,
    };
  }
  // O nome e o tipo podem ter mudado desde que ele entrou.
  const { tipo, nome } = fontes.personagem(id) ?? participante;
  const aliado = tipo === "npc" && participante.aliado;
  return {
    ...comum,
    tipo,
    nome,
    detalhe: nomeDoTipoDePersonagem(tipo) + (aliado ? ", aliado" : ""),
    item: id,
    aviso: fontes.avisoDoLink(id)?.mensagem ?? null,
  };
}

function descreverLendarias(
  quem: ParticipanteNaLuta,
  fontes: FontesDaDescricaoDoCombate,
): LendariasNoCombate | null {
  const acoes = dadosDe(quem.participante, fontes)?.acoesLendarias;
  if (!acoes) return null;
  const { quantidade, opcoes } = acoes;
  return {
    quantidade,
    usadas: gastoDe(quem, quem.lendarias),
    opcoes: opcoes.map(({ nome, custo }) => ({ nome, custo })),
  };
}

/** Os do Inimigo ou os da Ficha simples; `null` com uma Ficha completa ou se ele não existe mais. */
function dadosDe(participante: Participante, fontes: FontesDaDescricaoDoCombate): DadosDeInimigo | null {
  if (participante.tipo === "inimigo") {
    const conteudo = fontes.conteudo(participante.inimigo);
    return conteudo?.tipo === "inimigo" ? conteudo.dados : null;
  }
  const personagem = fontes.personagem(participante.id);
  return (personagem && fontes.fichaSimplesDe(personagem)?.dados) ?? null;
}

function descreverMorte(
  estado: EstadoDescrito | null,
  quem: ParticipanteNaLuta,
  combate: EstadoDoCombate,
): MorteDescrita | null {
  if (quem.participante.tipo === "inimigo" || estado?.pvAtuais !== 0) return null;
  const rolagem = { de: quem.participante.id, chave: SALVAGUARDA_CONTRA_A_MORTE };
  if (!quem.fazTestes) return { situacao: "sem-testes", sucessos: 0, falhas: 0, texto: "", faltam: 0, rolagem };
  const testes = testesDe(combate, quem);
  const { situacao, sucessos, falhas } = testes;
  return {
    situacao,
    sucessos,
    falhas,
    texto: escreverTestes(testes),
    faltam: testesQueFaltam(testes, quem.turnos),
    rolagem,
  };
}

function descreverCondicoes(
  estado: EstadoDescrito | null,
  quem: ParticipanteNaLuta,
  combate: EstadoDoCombate,
): readonly CondicaoNoCombate[] {
  return (estado?.condicoes ?? []).map((condicao) => ({
    condicao,
    nome: maiuscula(condicoes[condicao]) + (condicao === "exausto" ? `, nível ${estado?.exaustao}` : ""),
    ...descreverPrazo(quem, condicao, combate),
  }));
}

function descreverPrazo(
  quem: ParticipanteNaLuta,
  condicao: Condicao,
  combate: EstadoDoCombate,
): Pick<CondicaoNoCombate, "prazo" | "acabou"> {
  const rodada = quem.prazos[condicao];
  if (rodada === undefined) return { prazo: null, acabou: false };
  const faltam = rodadasQueFaltam(combate, quem, rodada);
  if (faltam === null) return { prazo: "acabou", acabou: true };
  if (faltam > 0) return { prazo: faltam === 1 ? "1 rodada" : `${faltam} rodadas`, acabou: false };
  const noTurno = combate.atual === quem.participante.id;
  return { prazo: `acaba no fim ${noTurno ? "deste turno" : "desta rodada"}`, acabou: false };
}
