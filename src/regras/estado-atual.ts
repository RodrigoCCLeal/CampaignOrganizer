import { condicoes, type Condicao } from "./dnd5e";
import { comObservacao, maiuscula } from "./escrita";
import { comCondicao, inteiro, lista, objeto, umaChaveDe, problemasDe, type Regra } from "./esquema";
import { opcoesDe, type Opcao } from "./formulario";
import type { DadoDoResumo } from "./links";
import { falha, type Falha } from "./resultado";

/** O que muda em jogo. Fica à parte dos dados da Ficha, que dizem como o Personagem é. */
export interface EstadoAtual {
  /**
   * `null` com todos os PV: assim, quem não está ferido continua sem ferimentos quando
   * o máximo muda. Pode passar de um máximo que diminuiu depois; vale então o máximo.
   */
  readonly pvAtuais: number | null;
  readonly pvTemporarios: number;
  readonly condicoes: readonly Condicao[];
}

export interface MudancaDoEstado {
  readonly pvAtuais?: number;
  readonly pvTemporarios?: number;
  readonly condicoes?: readonly Condicao[];
}

export interface EstadoDescrito {
  /** `null` se, sem o máximo, o Mestre não anotou nenhum. */
  readonly pvAtuais: number | null;
  /** `null` se ainda não dá para calculá-lo, em uma Ficha completa com escolhas faltando. */
  readonly pvMaximos: number | null;
  readonly pvTemporarios: number;
  /** Os nomes estão em `consultas.condicoes`. */
  readonly condicoes: readonly Condicao[];
}

export const estadoInicial: EstadoAtual = { pvAtuais: null, pvTemporarios: 0, condicoes: [] };

const pv = inteiro(0);
const semRepeticao = comCondicao<readonly Condicao[]>(lista(umaChaveDe(condicoes)), (marcadas) =>
  new Set(marcadas).size === marcadas.length ? [] : ["não pode repetir uma condição"],
);

export const regraDoEstado = objeto({
  pvAtuais: (valor, lugar, problemas) => {
    if (valor !== null) pv(valor, lugar, problemas);
  },
  pvTemporarios: pv,
  condicoes: semRepeticao,
});

export const opcoesDeCondicao: readonly Opcao<Condicao>[] = opcoesDe(
  condicoes,
  maiuscula,
) as readonly Opcao<Condicao>[];

export function mudarEstado(
  estado: EstadoAtual,
  pvMaximos: number | null,
  { pvAtuais, pvTemporarios, condicoes }: MudancaDoEstado,
): { readonly ok: true; readonly estado: EstadoAtual } | Falha {
  if (pvAtuais !== undefined && !serve(inteiro(0, pvMaximos ?? undefined), pvAtuais)) {
    const limite = pvMaximos === null ? "a partir de 0" : `de 0 a ${pvMaximos}`;
    return falha("dados-invalidos", `Os PV atuais devem ser um número inteiro ${limite}.`);
  }
  if (pvTemporarios !== undefined && !serve(pv, pvTemporarios)) {
    return falha("dados-invalidos", "Os PV temporários devem ser um número inteiro a partir de 0.");
  }
  if (condicoes !== undefined && !serve(semRepeticao, condicoes)) {
    return falha("dados-invalidos", "Há uma condição repetida ou que não existe.");
  }
  const novos = pvAtuais === pvMaximos ? null : pvAtuais;
  return {
    ok: true,
    estado: {
      pvAtuais: novos === undefined ? estado.pvAtuais : novos,
      pvTemporarios: pvTemporarios ?? estado.pvTemporarios,
      condicoes: condicoes ?? estado.condicoes,
    },
  };
}

function serve(regra: Regra, valor: unknown): boolean {
  return problemasDe(regra, valor).length === 0;
}

/** Para o resumo: o que não está acontecendo não aparece. `observacao` é sobre os PV máximos. */
export function escreverEstado(
  estado: EstadoAtual,
  pvMaximos: number | null,
  observacao?: string,
): readonly DadoDoResumo[] {
  const { pvAtuais, pvTemporarios, condicoes: marcadas } = descreverEstado(estado, pvMaximos);
  const nomes = marcadas.map((condicao) => condicoes[condicao]).join(", ");
  const pv = pvMaximos === null ? pvAtuais : `${pvAtuais} de ${pvMaximos}`;
  return [
    ...(pv === null ? [] : [{ rotulo: "PV", valor: comObservacao(String(pv), observacao) }]),
    ...(pvTemporarios > 0 ? [{ rotulo: "PV temporários", valor: String(pvTemporarios) }] : []),
    ...(nomes ? [{ rotulo: "Condições", valor: nomes }] : []),
  ];
}

export function descreverEstado(
  { pvAtuais, pvTemporarios, condicoes }: EstadoAtual,
  pvMaximos: number | null,
): EstadoDescrito {
  const atuais = pvMaximos === null ? pvAtuais : Math.min(pvAtuais ?? pvMaximos, pvMaximos);
  return { pvAtuais: atuais, pvMaximos, pvTemporarios, condicoes };
}
