import {
  acharNoCombate,
  podeVoltar,
  type AcaoDoCombate,
  type Combate,
  type EstadoDoCombate,
  type Participante,
  type ParticipanteNaLuta,
  type ValorNoAlvo,
} from "./combate";
import { descreverEstado, type EstadoDescrito } from "./estado-atual";
import type { AvisoDoLink, ConteudoDoResumo } from "./links";
import { nomeDoTipoDePersonagem, type Personagem } from "./personagem";

/** O que descrever um Combate usa do resto do aplicativo. */
export interface FontesDaDescricaoDoCombate {
  personagem(id: string): Personagem | null;
  /** O da Ficha em uso; `null` se o Personagem não existir. */
  estadoDaFicha(id: string): EstadoDescrito | null;
  avisoDoLink(id: string): AvisoDoLink | null;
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
  /** Por que não dá para consultá-lo: foi excluído ou não está na Biblioteca deste computador. */
  readonly aviso: string | null;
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
  return {
    nome,
    rodada,
    atual,
    podeVoltar: podeVoltar(estado),
    ultimaAcao: ultima ? descreverAcao(ultima, (id) => nomeNoCombate(id, estado, fontes)) : null,
    participantes: participantes.map((quem) => ({
      ...descreverParticipante(quem, fontes),
      empatado:
        quem.iniciativa !== null &&
        participantes.some((outro) => outro !== quem && outro.iniciativa === quem.iniciativa),
    })),
    sairam: sairam.map((quem) => ({ ...descreverParticipante(quem, fontes), empatado: false })),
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
  { participante, iniciativa, estado }: ParticipanteNaLuta,
  fontes: FontesDaDescricaoDoCombate,
): Omit<ParticipanteDescrito, "empatado"> {
  const { id } = participante;
  if (participante.tipo === "inimigo") {
    const { tipo, nome, inimigo, pvMaximos } = participante;
    return {
      id,
      tipo,
      nome,
      detalhe: "Inimigo",
      item: inimigo,
      iniciativa,
      estado: estado && descreverEstado(estado, pvMaximos),
      aviso: fontes.avisoDoLink(inimigo)?.mensagem ?? null,
    };
  }
  // O nome e o tipo podem ter mudado desde que ele entrou.
  const { tipo, nome } = fontes.personagem(id) ?? participante;
  const aliado = tipo === "npc" && participante.aliado;
  return {
    id,
    tipo,
    nome,
    detalhe: nomeDoTipoDePersonagem(tipo) + (aliado ? ", aliado" : ""),
    item: id,
    iniciativa,
    estado: fontes.estadoDaFicha(id),
    aviso: fontes.avisoDoLink(id)?.mensagem ?? null,
  };
}
