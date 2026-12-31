import { cdDaConcentracao, motivoDoFim } from "./concentracao";
import { condicoes as nomes, type Condicao } from "../../dnd5e";
import type { ParticipanteDoDnd5e } from "./descricao-do-combate";
import type { NaLuta } from "./luta";
import { SALVAGUARDA_DE_CONSTITUICAO } from "./rolagens-do-inimigo";

/**
 * O que o Mestre precisa resolver em um Participante, e que nada impede de deixar para depois. Cada
 * um se refaz do estado do Combate e some quando deixa de valer. Um tipo novo entra aqui.
 */
export type LembreteDoDnd5e = {
  readonly texto: string;
} & (
  | {
      /** O prazo de uma condição acabou, e ela continua marcada. */
      readonly tipo: "condicao";
      readonly condicao: Condicao;
    }
  | {
      /** Um dano sofrido por quem se concentra. */
      readonly tipo: "teste-de-concentracao";
      /** Qual dos que estão à espera, a partir de 0, para `acoes.manterConcentracao`. */
      readonly teste: number;
      readonly cd: number;
      /** A salvaguarda dele, para `acoes.rolar`. */
      readonly rolagem: { readonly de: string; readonly chave: string };
    }
  | {
      /** Um só, mesmo que falte o de mais de um turno. Para `acoes.registrarTesteContraAMorte`. */
      readonly tipo: "teste-contra-a-morte";
      /** Para `acoes.rolar`. */
      readonly rolagem: { readonly de: string; readonly chave: string };
    }
  | {
      /** Ficou com 0 PV ou incapacitado, e ela continua marcada. */
      readonly tipo: "fim-da-concentracao";
    }
);

/** Os de um Participante que está na luta. */
export function lembretesDe(
  { participante: { id }, noSistema: { concentracao } }: NaLuta,
  { estado, condicoes, morte }: ParticipanteDoDnd5e,
): readonly LembreteDoDnd5e[] {
  const lembretes: LembreteDoDnd5e[] = [];
  if (morte && morte.faltam > 0) {
    lembretes.push({
      tipo: "teste-contra-a-morte",
      rolagem: morte.rolagem,
      texto: `${morte.faltam === 1 ? "Teste" : `${morte.faltam} testes`} contra a morte. ${morte.texto}.`,
    });
  }
  if (concentracao) {
    const { magia, danos } = concentracao;
    const qual = `Concentração${magia === null ? "" : ` em ${magia}`}`;
    const motivo = motivoDoFim(concentracao, estado);
    if (motivo !== null) {
      const porque = motivo === "pv" ? "0 PV" : nomes[motivo];
      lembretes.push({ tipo: "fim-da-concentracao", texto: `${qual}: acabou (${porque}).` });
    }
    // Quem já a perdeu não tem o que testar.
    const esperam = motivo === null ? danos : [];
    esperam.forEach((dano, teste) => {
      const cd = cdDaConcentracao(dano);
      lembretes.push({
        tipo: "teste-de-concentracao",
        teste,
        cd,
        rolagem: { de: id, chave: SALVAGUARDA_DE_CONSTITUICAO },
        texto: `${qual}: ${dano} de dano, teste de Constituição com CD ${cd}.`,
      });
    });
  }
  for (const { condicao, nome: qual, acabou } of condicoes) {
    if (acabou) lembretes.push({ tipo: "condicao", condicao, texto: `${qual}: acabou.` });
  }
  return lembretes;
}
