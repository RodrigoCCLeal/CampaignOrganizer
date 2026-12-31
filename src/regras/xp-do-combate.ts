/**
 * O XP que um Combate vale, pelas regras de 2014: o dos adversários derrotados, sem o multiplicador,
 * que só mede a dificuldade, em partes iguais entre quem lutou contra eles.
 */

import { todosDoCombate, type EstadoDoCombate, type ParticipanteNaLuta } from "./combate";
import { descreverParticipante, type FontesDaDescricaoDoCombate } from "./descricao-do-combate";
import {
  avaliarInimigo,
  avaliarNpc,
  escreverDesafio,
  type FontesDaAvaliacao,
  type ForaDaConta,
} from "./descricao-do-encontro";
import type { EstadoDescrito } from "./sistemas/dnd5e/estado-atual";
import type { Falha } from "./resultado";
import { dividirXp, xpNegativo, type MudancaPrevistaDeXp } from "./sistemas/dnd5e/xp";

/** O que o Mestre mudou na sugestão, pelo `id` do Participante. O que faltar fica como sugerido. */
export interface AjustesDoXp {
  /** Se conta, no caso de um adversário ou aliado, ou se recebe, no de um PC. */
  readonly marcados?: Readonly<Record<string, boolean>>;
  /** O que dar a um PC que recebe, no lugar da parte dele. */
  readonly valores?: Readonly<Record<string, number>>;
}

/** Cada lista está na ordem dos turnos; no fim, quem saiu da luta. */
export interface XpDoCombate {
  /** Os que têm XP. */
  readonly adversarios: readonly AdversarioNoXp[];
  /** Os que participaram. */
  readonly pcs: readonly PcNoXp[];
  readonly aliados: readonly AliadoNoXp[];
  /** Quem não dá nem divide XP, e por quê. */
  readonly foraDaConta: readonly ForaDaConta[];
  /** O XP dos adversários que contam. */
  readonly total: number;
  /** A parte de cada PC que recebe e de cada aliado que conta, arredondada para baixo. */
  readonly cada: number;
  /** O que ninguém recebe; negativo se o Mestre dá mais do que o total. */
  readonly sobra: number;
  /** Por que não há XP a dar, ou a quem. */
  readonly avisos: readonly string[];
  /** Para `acoes.encerrarCombate`. */
  readonly valores: Readonly<Record<string, number>>;
}

export interface AdversarioNoXp {
  readonly id: string;
  readonly nome: string;
  /** Como "ND 1/4, 50 XP". */
  readonly detalhe: string;
  readonly estado: EstadoDescrito | null;
  /** Se está com 0 PV. */
  readonly derrotado: boolean;
  /** Se o XP dele entra no total. */
  readonly conta: boolean;
  /** Se deixou a luta antes do fim. */
  readonly saiu: boolean;
}

export interface PcNoXp {
  readonly id: string;
  readonly nome: string;
  readonly recebe: boolean;
  readonly saiu: boolean;
  /** 0 se não recebe. */
  readonly valor: number;
  /** Sem registro, o mínimo do nível dele. */
  readonly antes: number;
  readonly depois: number;
  /** Se com isso ele puder subir de nível, ou já podia. */
  readonly aviso: string | null;
  /** Por que não pode receber este valor; `null` se pode. */
  readonly recusa: string | null;
}

/** Um NPC não guarda XP: a parte dele só diminui a dos PCs. */
export interface AliadoNoXp {
  readonly id: string;
  readonly nome: string;
  /** Se conta na divisão, como manda a regra quando a ajuda dele pesou na luta. */
  readonly conta: boolean;
  readonly saiu: boolean;
}

export interface FontesDoXpDoCombate extends FontesDaDescricaoDoCombate, FontesDaAvaliacao {
  /** O que daria somar o valor ao XP do PC, sem mudar nada. */
  preverXp(pc: string, valor: number): MudancaPrevistaDeXp | Falha;
}

export function descreverXpDoCombate(
  combate: EstadoDoCombate,
  { marcados = {}, valores = {} }: AjustesDoXp,
  fontes: FontesDoXpDoCombate,
): XpDoCombate {
  const adversarios: (AdversarioNoXp & { readonly xp: number })[] = [];
  const participaram: Pick<PcNoXp, "id" | "nome" | "recebe" | "saiu">[] = [];
  const aliados: AliadoNoXp[] = [];
  const foraDaConta: ForaDaConta[] = [];
  for (const quem of todosDoCombate(combate)) {
    const { id, nome, tipo, estado, aviso } = descreverParticipante(quem, combate, fontes);
    const { dados, motivo } = avaliar(quem, fontes);
    const saiu = combate.sairam.includes(quem);
    if (aviso !== null) foraDaConta.push({ id, nome, motivo: aviso });
    else if (tipo === "pc") participaram.push({ id, nome, recebe: marcados[id] ?? true, saiu });
    else if (ehDoGrupo(quem)) aliados.push({ id, nome, conta: marcados[id] ?? true, saiu });
    else if (dados && motivo === null) {
      const derrotado = estado?.pvAtuais === 0;
      const conta = marcados[id] ?? derrotado;
      const detalhe = escreverDesafio(dados, 1);
      adversarios.push({ id, nome, detalhe, estado, derrotado, conta, saiu, xp: dados.xp });
    } else if (motivo !== null) foraDaConta.push({ id, nome, motivo });
  }

  const total = adversarios.reduce((soma, { conta, xp }) => (conta ? soma + xp : soma), 0);
  const pcsNaDivisao = participaram.filter(({ recebe }) => recebe).length;
  const aliadosNaDivisao = aliados.filter(({ conta }) => conta).length;
  const cada = pcsNaDivisao === 0 ? 0 : dividirXp(total, pcsNaDivisao + aliadosNaDivisao).cada;
  const pcs = participaram.map((pc): PcNoXp => {
    const valor = pc.recebe ? (valores[pc.id] ?? cada) : 0;
    const previsto = valor < 0 ? xpNegativo : fontes.preverXp(pc.id, valor);
    const possivel = previsto.ok ? previsto : fontes.preverXp(pc.id, 0);
    const { antes, depois, aviso } = possivel.ok ? possivel : nadaMuda;
    return { ...pc, valor, antes, depois, aviso, recusa: previsto.ok ? null : previsto.erro.mensagem };
  });
  const dado = pcs.reduce((soma, { valor, recusa }) => (recusa === null ? soma + valor : soma), 0);
  return {
    adversarios,
    pcs,
    aliados,
    foraDaConta,
    total,
    cada,
    sobra: total - dado - cada * aliadosNaDivisao,
    avisos: [
      ...(adversarios.length === 0 ? [semAdversarios] : []),
      ...(adversarios.length > 0 && !adversarios.some(({ conta }) => conta) ? [nenhumMarcado] : []),
      ...(participaram.length === 0 ? [semPcs] : []),
      ...(participaram.length > 0 && pcsNaDivisao === 0 ? [ninguemRecebe] : []),
      ...(total > 0 && pcsNaDivisao > 0 && cada === 0 ? [poucoXp] : []),
    ],
    valores: Object.fromEntries(pcs.flatMap(({ id, valor }) => (valor === 0 ? [] : [[id, valor]]))),
  };
}

/** Quem entrou como PC e virou NPC também lutou ao lado dos outros. */
function ehDoGrupo({ participante }: ParticipanteNaLuta): boolean {
  return participante.tipo === "pc" || (participante.tipo === "npc" && participante.aliado);
}

function avaliar({ participante }: ParticipanteNaLuta, fontes: FontesDaAvaliacao) {
  return participante.tipo === "inimigo"
    ? avaliarInimigo(participante.inimigo, fontes)
    : avaliarNpc(participante.id, participante.aliado, fontes);
}

const semAdversarios = "Nenhum adversário deste Combate tem XP para somar.";
const nenhumMarcado =
  "Nenhum adversário está marcado. Já vêm marcados os que estão com 0 PV: marque também os que fugiram ou se renderam, se valerem XP.";
const semPcs = "Não há um PC neste Combate para receber XP.";
const ninguemRecebe = "Nenhum PC está marcado para receber XP.";
const poucoXp = "Não dá nem 1 de XP para cada um.";
const nadaMuda = { antes: 0, depois: 0, aviso: null };
