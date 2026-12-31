import {
  ajusteDoGrupo,
  calcularDificuldade,
  eBemMaisFraco,
  MAIOR_GRUPO_COMUM,
  MENOR_GRUPO_COMUM,
  type Adversario,
  type ContaDaDificuldade,
} from "./dificuldade";
import type { Participante } from "../../combate";
import type { EncontroDoSistema, FontesDosParticipantes } from "../../definicao-de-sistema";
import { secaoEmLista, type QuemEstaNoEncontro } from "../../descricao-do-encontro";
import { escreverNivelDeDesafio } from "../../dnd5e";
import { numero } from "../../escrita";
import { dadosDoInimigo } from "./biblioteca-da-ficha";
import { fichaSimplesDe, nivelDe } from "./ficha-do-personagem";
import type { DadosDeInimigo } from "./inimigo";

export interface AdversarioDescrito {
  readonly id: string;
  /** O que um link para ele mostra, exista ou não. */
  readonly nome: string;
  /** O nível de desafio e o XP de um deles, como "ND 1/4, 50 XP cada"; vazio se não há. */
  readonly detalhe: string;
  /** De todos os exemplares; `null` se fica fora da conta. */
  readonly xp: number | null;
  readonly contaNoMultiplicador: boolean;
  /** Por que talvez não deva contar no multiplicador; `null` se não há motivo. */
  readonly sugestao: string | null;
  /** Por que fica fora da conta; `null` se entra. */
  readonly motivo: string | null;
}

export interface InimigoDescrito extends AdversarioDescrito {
  readonly quantidade: number;
}

export interface NpcDescrito extends AdversarioDescrito {
  readonly aliado: boolean;
}

export interface PcDoEncontro {
  readonly id: string;
  readonly nome: string;
  /** `null` se ainda não foi preenchido. */
  readonly nivel: number | null;
  readonly participa: boolean;
}

export interface ForaDaConta {
  readonly id: string;
  readonly nome: string;
  readonly motivo: string;
}

export interface DificuldadeDoEncontro extends ContaDaDificuldade {
  /** O que falta para calculá-la; `null` se nada. */
  readonly falta: string | null;
  /** Como "500 XP × 2 = 1.000 XP ajustado". */
  readonly conta: string;
  /** De onde vem o multiplicador. */
  readonly explicacao: string;
}

/** Pronto para a tela. */
export interface EncontroDescrito {
  readonly inimigos: readonly InimigoDescrito[];
  readonly npcs: readonly NpcDescrito[];
  /** Todos os da Campanha. */
  readonly pcs: readonly PcDoEncontro[];
  readonly dificuldade: DificuldadeDoEncontro;
  /** Quem está no Encontro ou participa e não entrou na dificuldade. */
  readonly foraDaConta: readonly ForaDaConta[];
}

function descreverEncontro(encontro: QuemEstaNoEncontro, fontes: FontesDosParticipantes): EncontroDescrito {
  const inimigos = encontro.inimigos.map((inimigo) => ({
    ...inimigo,
    ...avaliarInimigo(inimigo.inimigo, fontes),
  }));
  const npcs = encontro.npcs.map((npc) => ({
    ...npc,
    quantidade: 1,
    ...avaliarNpc(npc.npc, npc.aliado, fontes),
  }));
  const pcs = encontro.pcs.map((pc) => ({
    id: pc.id,
    nome: pc.nome,
    nivel: nivelDe(pc),
    participa: !encontro.pcsDeFora.includes(pc.id),
  }));

  const naConta = new Map<object, Adversario>();
  for (const quem of [...inimigos, ...npcs]) {
    const { dados, motivo, quantidade, contaNoMultiplicador } = quem;
    if (!dados || motivo !== null) continue;
    naConta.set(quem, { nd: dados.nd, xp: dados.xp, quantidade, contaNoMultiplicador });
  }
  const adversarios = [...naConta.values()];
  const descrever = (id: string, quem: (typeof inimigos | typeof npcs)[number]) => {
    const adversario = naConta.get(quem);
    return {
      id,
      nome: fontes.nomeDoLink(id),
      detalhe: quem.dados ? escreverDesafio(quem.dados, quem.quantidade) : "",
      xp: adversario ? adversario.xp * adversario.quantidade : null,
      contaNoMultiplicador: quem.contaNoMultiplicador,
      sugestao: adversario ? sugerir(adversario, adversarios) : null,
      motivo: quem.motivo,
    };
  };
  const inimigosDescritos = inimigos.map((quem) => ({
    ...descrever(quem.inimigo, quem),
    quantidade: quem.quantidade,
  }));
  const npcsDescritos = npcs.map((quem) => ({ ...descrever(quem.npc, quem), aliado: quem.aliado }));

  const participantes = pcs.filter(({ participa }) => participa);
  const niveis = participantes.flatMap(({ nivel }) => nivel ?? []);
  const conta = calcularDificuldade(niveis, adversarios);
  return {
    inimigos: inimigosDescritos,
    npcs: npcsDescritos,
    pcs,
    dificuldade: {
      ...conta,
      falta: oQueFalta(niveis, adversarios),
      conta: `${numero.format(conta.xp)} XP × ${numero.format(conta.multiplicador)} = ${numero.format(conta.xpAjustado)} XP ajustado`,
      explicacao: explicarMultiplicador(conta.quantidade, niveis.length),
    },
    foraDaConta: [
      ...[...inimigosDescritos, ...npcsDescritos].flatMap(({ id, nome, motivo }) =>
        motivo === null ? [] : [{ id, nome, motivo }],
      ),
      ...participantes.flatMap(({ id, nome, nivel }) =>
        nivel === null ? [{ id, nome, motivo: SEM_NIVEL }] : [],
      ),
    ],
  };
}

/** A dificuldade e quem não entrou nela; quem está no Encontro já aparece no resumo. */
function resumirDificuldade(quem: QuemEstaNoEncontro, fontes: FontesDosParticipantes) {
  const { dificuldade, foraDaConta } = descreverEncontro(quem, fontes);
  const { rotulo, falta, xp, xpAjustado, multiplicador } = dificuldade;
  return {
    dados: [
      { rotulo: "Dificuldade", valor: falta ?? rotulo },
      ...(xp > 0 ? [{ rotulo: "XP", valor: numero.format(xp) }] : []),
      ...(falta === null
        ? [
            {
              rotulo: "XP ajustado",
              valor: `${numero.format(xpAjustado)} (×${numero.format(multiplicador)})`,
            },
          ]
        : []),
    ],
    secoes: secaoEmLista(
      "Fora da conta",
      foraDaConta
        .filter(({ motivo }) => motivo !== ALIADO)
        .map(({ nome, motivo }) => [{ texto: `${nome}: ${motivo}` }]),
    ),
  };
}

export const encontro: EncontroDoSistema = { descrever: descreverEncontro, resumir: resumirDificuldade };

/** De onde vem o XP e por que ele não entra na conta; `motivo` é `null` se entra. */
interface Avaliado {
  readonly dados: DadosDeInimigo | null;
  readonly motivo: string | null;
}

function avaliarInimigo(id: string, fontes: FontesDosParticipantes): Avaliado {
  const dados = dadosDoInimigo(fontes.biblioteca, id);
  return { dados, motivo: dados ? null : porQueNaoExiste(id, fontes) };
}

function avaliarNpc(id: string, aliado: boolean, fontes: FontesDosParticipantes): Avaliado {
  const personagem = fontes.personagem(id);
  if (!personagem) return { dados: null, motivo: porQueNaoExiste(id, fontes) };
  if (personagem.tipo === "pc") return { dados: null, motivo: VIROU_PC };
  const dados = fichaSimplesDe(personagem)?.dados ?? null;
  if (aliado) return { dados, motivo: ALIADO };
  return { dados, motivo: dados ? null : SEM_XP };
}

/** O XP de um Participante de um Combate, pelas mesmas regras. */
export function avaliarParticipante(participante: Participante, fontes: FontesDosParticipantes): Avaliado {
  return participante.tipo === "inimigo"
    ? avaliarInimigo(participante.inimigo, fontes)
    : avaliarNpc(participante.id, participante.aliado, fontes);
}

function porQueNaoExiste(id: string, fontes: FontesDosParticipantes): string {
  return fontes.avisoDoLink(id)?.mensagem ?? "Este item não existe mais.";
}

function sugerir(adversario: Adversario, adversarios: readonly Adversario[]): string | null {
  if (!adversario.contaNoMultiplicador) return null;
  if (adversario.xp === 0) return NAO_SOMA_XP;
  return eBemMaisFraco(adversario, adversarios) ? MAIS_FRACO : null;
}

function oQueFalta(niveis: readonly number[], adversarios: readonly Adversario[]): string | null {
  if (niveis.length === 0) return "Falta um PC participante com nível na Ficha.";
  if (adversarios.length === 0) return "Falta um Inimigo ou um NPC adversário com XP.";
  return null;
}

function contarNoMultiplicador(quantidade: number): string {
  if (quantidade === 0) return "Nenhum adversário conta no multiplicador: vale o de um só.";
  return quantidade === 1
    ? "1 adversário conta no multiplicador."
    : `${quantidade} adversários contam no multiplicador.`;
}

function explicarMultiplicador(quantidade: number, pcs: number): string {
  const contam = contarNoMultiplicador(quantidade);
  switch (ajusteDoGrupo(pcs)) {
    case 1:
      return `${contam} Com menos de ${MENOR_GRUPO_COMUM} PCs na conta, vale o multiplicador seguinte da tabela.`;
    case -1:
      return `${contam} Com ${MAIOR_GRUPO_COMUM + 1} PCs ou mais na conta, vale o multiplicador anterior da tabela.`;
    case 0:
      return contam;
  }
}

export function escreverDesafio({ nd, xp }: DadosDeInimigo, quantidade: number): string {
  const cada = quantidade > 1 ? " cada" : "";
  return `ND ${escreverNivelDeDesafio(nd)}, ${numero.format(xp)} XP${cada}`;
}

const SEM_NIVEL = "Ainda não tem nível na Ficha.";
const SEM_XP = "Usa a Ficha completa, que não tem nível de desafio nem XP.";
const ALIADO = "É aliado dos PCs: a dificuldade só conta adversários.";
const VIROU_PC = "Agora é um PC e já aparece entre eles.";
const NAO_SOMA_XP =
  "Não soma XP, mas aumenta o multiplicador. Só deve contar nele se pesar na luta.";
const MAIS_FRACO =
  "O ND é bem menor que a média dos outros. Pela regra, só deve contar no multiplicador se pesar na luta.";
