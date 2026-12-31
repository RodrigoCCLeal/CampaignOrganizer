import {
  acharNoCombate,
  ehDaConducao,
  podeVoltar,
  type AcaoDaConducao,
  type AcaoDoCombate,
  type Combate,
  type EstadoDoCombate,
  type Participante,
  type ParticipanteNaLuta,
} from "./combate";
import type { CombateDoSistema, FontesDosParticipantes } from "./definicao-de-sistema";
import type { ConteudoDoResumo } from "./links";
import { nomeDoTipoDePersonagem } from "./personagem";
import type { LembreteNoSistema, ParticipanteNoSistema } from "./sistemas";

/** Com o que o Sistema da Campanha mostra dele, como o estado. */
export type ParticipanteDescrito = QuemParticipa & ParticipanteNoSistema;

export interface QuemParticipa {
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
  /** Por que não dá para consultá-lo: foi excluído ou não está na Biblioteca deste computador. */
  readonly aviso: string | null;
}

/** O que o Mestre precisa resolver em um Participante. Quais existem, o Sistema diz. */
export type LembreteDoCombate = LembreteNoSistema & {
  readonly participante: string;
  /** O dele, para a lista. */
  readonly nome: string;
};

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
  extends Pick<QuemParticipa, "id" | "nome" | "detalhe" | "item" | "aviso"> {
  /** Se deixou a luta. */
  readonly saiu: boolean;
  /** Se não der para consultá-lo, só o que o Combate guarda dele. */
  readonly conteudo: ConteudoDoResumo;
}

export function descreverCombate(
  { nome, acoes }: Combate,
  estado: EstadoDoCombate,
  sistema: CombateDoSistema,
  fontes: FontesDosParticipantes,
): CombateDescrito {
  const { rodada, atual, participantes, sairam } = estado;
  const ultima = acoes.at(-1);
  const descrever = (quem: ParticipanteNaLuta) => sistema.descrever(quem, estado, fontes);
  const naLuta = participantes.map((quem) => ({
    ...identificar(quem, fontes),
    ...descrever(quem),
    empatado:
      quem.iniciativa !== null &&
      participantes.some((outro) => outro !== quem && outro.iniciativa === quem.iniciativa),
  }));
  return {
    nome,
    rodada,
    atual,
    podeVoltar: podeVoltar(estado),
    ultimaAcao: ultima
      ? descreverAcao(ultima, sistema, (id) => nomeNoCombate(id, estado, fontes))
      : null,
    participantes: naLuta,
    sairam: sairam.map((quem) => ({ ...identificar(quem, fontes), ...descrever(quem), empatado: false })),
    lembretes: naLuta.flatMap((descrito, lugar) =>
      sistema
        .lembrar(participantes[lugar]!, descrito)
        .map((lembrete) => ({ ...lembrete, participante: descrito.id, nome: descrito.nome })),
    ),
  };
}

type NomeDe = (participante: string) => string;

const descricoes: {
  readonly [Tipo in AcaoDaConducao["tipo"]]: (
    acao: Extract<AcaoDaConducao, { tipo: Tipo }>,
    nomeDe: NomeDe,
    sistema: CombateDoSistema,
  ) => string;
} = {
  iniciativa: ({ valores }, nomeDe, { ordem }) =>
    ordem.descrever(
      valores.length === 1 ? nomeDe(valores[0]!.participante) : `${valores.length} Participantes`,
    ),
  mover: ({ participante }, nomeDe) => `lugar de ${nomeDe(participante)} na ordem`,
  entrar: ({ quem }, nomeDe) =>
    `entrada de ${quem.length === 1 ? nomeDe(quem[0]!.participante.id) : `${quem.length} Participantes`}`,
  sair: ({ participante }, nomeDe) => `saída de ${nomeDe(participante)}`,
  retornar: ({ participante }, nomeDe) => `volta de ${nomeDe(participante)}`,
  avancar: () => "próximo turno",
  voltar: () => "turno anterior",
};

function descreverAcao(acao: AcaoDoCombate, sistema: CombateDoSistema, nomeDe: NomeDe): string {
  if (!ehDaConducao(acao)) return sistema.descreverAcao(acao, nomeDe);
  // Cada tipo só recebe as suas ações, o que o TypeScript não acompanha em uma tabela.
  const descrever = descricoes[acao.tipo] as (
    acao: AcaoDaConducao,
    nomeDe: NomeDe,
    sistema: CombateDoSistema,
  ) => string;
  return descrever(acao, nomeDe, sistema);
}

export function nomeNoCombate(
  id: string,
  estado: EstadoDoCombate,
  fontes: Pick<FontesDosParticipantes, "personagem">,
): string {
  return fontes.personagem(id)?.nome ?? acharNoCombate(estado, id)?.participante.nome ?? "um Participante";
}

/** Quem ele é agora, sem o que é do Sistema. */
export function identificar(
  { participante, iniciativa }: ParticipanteNaLuta,
  fontes: Pick<FontesDosParticipantes, "personagem" | "avisoDoLink">,
): Omit<QuemParticipa, "empatado"> {
  const { id } = participante;
  if (participante.tipo === "inimigo") {
    const { tipo, nome, inimigo } = participante;
    const aviso = fontes.avisoDoLink(inimigo)?.mensagem ?? null;
    return { id, iniciativa, tipo, nome, detalhe: "Inimigo", item: inimigo, aviso };
  }
  // O nome e o tipo podem ter mudado desde que ele entrou.
  const { tipo, nome } = fontes.personagem(id) ?? participante;
  const aliado = tipo === "npc" && participante.aliado;
  return {
    id,
    iniciativa,
    tipo,
    nome,
    detalhe: nomeDoTipoDePersonagem(tipo) + (aliado ? ", aliado" : ""),
    item: id,
    aviso: fontes.avisoDoLink(id)?.mensagem ?? null,
  };
}
