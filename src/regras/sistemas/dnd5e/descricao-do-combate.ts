/** O que a tela mostra de um Combate de D&D 5e além de quem está nele e da vez de cada um. */
import type { Participante } from "../../combate";
import type { FontesDosParticipantes } from "../../definicao-de-sistema";
import { condicoes, type Condicao } from "../../dnd5e";
import { maiuscula } from "../../escrita";
import { bibliotecaDasFichas, dadosDoInimigo } from "./biblioteca-da-ficha";
import type { Concentracao } from "./concentracao";
import { descreverEstado, type EstadoDescrito } from "./estado-atual";
import { estadoDaFicha, fichaSimplesDe } from "./ficha-do-personagem";
import type { DadosDeInimigo } from "./inimigo";
import {
  gastoDe,
  rodadasQueFaltam,
  testesDe,
  type AcaoDoDnd5e,
  type CombateNoDnd5e,
  type NaLuta,
  type ValorNoAlvo,
} from "./luta";
import { SALVAGUARDA_CONTRA_A_MORTE } from "./rolagens-do-inimigo";
import { escreverTestes, testesQueFaltam, type TestesContraAMorte } from "./testes-contra-a-morte";

export interface ParticipanteDoDnd5e {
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

type NomeDe = (participante: string) => string;

const descricoes: {
  readonly [Tipo in AcaoDoDnd5e["tipo"]]: (
    acao: Extract<AcaoDoDnd5e, { tipo: Tipo }>,
    nomeDe: NomeDe,
  ) => string;
} = {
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
};

function descreverAlvos(oQue: string, alvos: readonly ValorNoAlvo[], nomeDe: NomeDe): string {
  if (alvos.length > 1) return `${oQue} em ${alvos.length} Participantes`;
  return `${oQue} de ${alvos[0]!.valor} em ${nomeDe(alvos[0]!.participante)}`;
}

export function descreverAcao(acao: AcaoDoDnd5e, nomeDe: NomeDe): string {
  // Cada tipo só recebe as suas ações, o que o TypeScript não acompanha em uma tabela.
  const descrever = descricoes[acao.tipo] as (acao: AcaoDoDnd5e, nomeDe: NomeDe) => string;
  return descrever(acao, nomeDe);
}

export function descreverNaLuta(
  quem: NaLuta,
  combate: CombateNoDnd5e,
  fontes: FontesDosParticipantes,
): ParticipanteDoDnd5e {
  const { concentracao, reacao } = quem.noSistema;
  const estado = estadoDe(quem, fontes);
  return {
    estado,
    condicoes: descreverCondicoes(estado, quem, combate),
    concentracao: concentracao && { magia: concentracao.magia },
    reacaoUsada: gastoDe(quem, reacao) > 0,
    lendarias: descreverLendarias(quem, fontes),
    morte: descreverMorte(estado, quem, combate),
  };
}

/** O do exemplar ou o da Ficha em uso; `null` se o Personagem não existe mais. */
export function estadoDe(
  { participante, noSistema: { exemplar } }: NaLuta,
  { personagem, biblioteca, nomeDoLink }: FontesDosParticipantes,
): EstadoDescrito | null {
  if (exemplar) return descreverEstado(exemplar.estado, exemplar.pvMaximos);
  const achado = personagem(participante.id);
  return achado && estadoDaFicha(achado, bibliotecaDasFichas(() => biblioteca, nomeDoLink));
}

function descreverLendarias(
  quem: NaLuta,
  fontes: FontesDosParticipantes,
): LendariasNoCombate | null {
  const acoes = dadosDe(quem.participante, fontes)?.acoesLendarias;
  if (!acoes) return null;
  const { quantidade, opcoes } = acoes;
  return {
    quantidade,
    usadas: gastoDe(quem, quem.noSistema.lendarias),
    opcoes: opcoes.map(({ nome, custo }) => ({ nome, custo })),
  };
}

/** Os do Inimigo ou os da Ficha simples; `null` com uma Ficha completa ou se ele não existe mais. */
function dadosDe(
  participante: Participante,
  { biblioteca, personagem }: FontesDosParticipantes,
): DadosDeInimigo | null {
  if (participante.tipo === "inimigo") return dadosDoInimigo(biblioteca, participante.inimigo);
  const achado = personagem(participante.id);
  return (achado && fichaSimplesDe(achado)?.dados) ?? null;
}

function descreverMorte(
  estado: EstadoDescrito | null,
  quem: NaLuta,
  combate: CombateNoDnd5e,
): MorteDescrita | null {
  if (quem.participante.tipo === "inimigo" || estado?.pvAtuais !== 0) return null;
  const rolagem = { de: quem.participante.id, chave: SALVAGUARDA_CONTRA_A_MORTE };
  if (!quem.noSistema.fazTestes) return { situacao: "sem-testes", sucessos: 0, falhas: 0, texto: "", faltam: 0, rolagem };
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
  quem: NaLuta,
  combate: CombateNoDnd5e,
): readonly CondicaoNoCombate[] {
  return (estado?.condicoes ?? []).map((condicao) => ({
    condicao,
    nome: maiuscula(condicoes[condicao]) + (condicao === "exausto" ? `, nível ${estado?.exaustao}` : ""),
    ...descreverPrazo(quem, condicao, combate),
  }));
}

function descreverPrazo(
  quem: NaLuta,
  condicao: Condicao,
  combate: CombateNoDnd5e,
): Pick<CondicaoNoCombate, "prazo" | "acabou"> {
  const rodada = quem.noSistema.prazos[condicao];
  if (rodada === undefined) return { prazo: null, acabou: false };
  const faltam = rodadasQueFaltam(combate, quem, rodada);
  if (faltam === null) return { prazo: "acabou", acabou: true };
  if (faltam > 0) return { prazo: faltam === 1 ? "1 rodada" : `${faltam} rodadas`, acabou: false };
  const noTurno = combate.atual === quem.participante.id;
  return { prazo: `acaba no fim ${noTurno ? "deste turno" : "desta rodada"}`, acabou: false };
}
