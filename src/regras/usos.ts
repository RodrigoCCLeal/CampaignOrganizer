import type { ValoresDaFicha } from "./sistemas/dnd5e/calculo-da-ficha";
import { descansos, type Descanso } from "./dnd5e";
import { chavesDe } from "./escrita";
import { anotar, inteiro, problemasDe, type Regra } from "./esquema";
import { ehObjeto } from "./formato";
import { falha, type Falha } from "./resultado";
import { ehChaveDeValor } from "./valor-fixado";
import { valoresFixaveis } from "./sistemas/dnd5e/valores-fixaveis";

/** A chave deles em `Gastos`. O total é o nível, que não é um valor da Ficha a fixar. */
export const DADOS_DE_VIDA = "dados-de-vida";

/**
 * Quantos foram gastos de cada um, pela `chave` do valor que diz o total, como `espacos:1`, ou por
 * `DADOS_DE_VIDA`. Também os do que o Personagem não tem mais, porque voltam com ele. Sem nenhum
 * gasto, a chave não aparece.
 */
export type Gastos = Readonly<Record<string, number>>;

/** Os espaços de um nível de magia ou os usos de um recurso. */
export interface UsosDescritos {
  /** Vai em `MudancaDoEstado.gastos`. */
  readonly chave: string;
  readonly nome: string;
  /** `null` se ainda não dá para calculá-lo. */
  readonly total: number | null;
  /** Nunca mais que o total. */
  readonly gastos: number;
  /** `null` sem o total. */
  readonly disponiveis: number | null;
  /** O menor descanso em que voltam. */
  readonly descanso: Descanso;
  /** O mesmo por escrito, como "descanso curto ou longo". */
  readonly recupera: string;
}

export interface DadosDeVidaDescritos extends UsosDescritos {
  readonly faces: number;
}

/** Cada lista na ordem da que lhe corresponde em `ValoresDaFicha`. */
export interface UsosDaFicha {
  readonly espacos: readonly UsosDescritos[];
  readonly recursos: readonly UsosDescritos[];
  /** `null` sem a classe, que diz qual é o dado. */
  readonly dadosDeVida: DadosDeVidaDescritos | null;
}

const aPartirDeZero = inteiro(0);

export const regraDosGastos: Regra = (valor, lugar, problemas) => {
  if (!ehObjeto(valor)) return anotar(problemas, lugar, "deve ser um objeto");
  for (const [chave, gastos] of Object.entries(valor)) {
    const temUsos =
      chave === DADOS_DE_VIDA || (/^(espacos|recurso):/.test(chave) && ehChaveDeValor(valoresFixaveis, chave));
    if (temUsos) aPartirDeZero(gastos, [...lugar, chave], problemas);
    else anotar(problemas, [...lugar, chave], "não é algo que se gasta");
  }
};

export function descreverUsos(
  todos: Gastos,
  { conjuracao, recursos }: Pick<ValoresDaFicha, "conjuracao" | "recursos">,
  dadosDeVida: Pick<DadosDeVidaDescritos, "faces" | "total"> | null,
): UsosDaFicha {
  const descrever = (
    { chave, valor: total }: { readonly chave: string; readonly valor: number | null },
    nome: string,
    descanso: Descanso,
    recupera: string = descansos[descanso],
  ): UsosDescritos => {
    // O total pode ter diminuído depois.
    const gastos = Math.min(todos[chave] ?? 0, total ?? Infinity);
    const disponiveis = total === null ? null : total - gastos;
    return { chave, nome, total, gastos, disponiveis, descanso, recupera };
  };
  return {
    espacos: conjuracao.espacos.map(({ total }) =>
      descrever(total, total.rotulo, conjuracao.descanso ?? "longo"),
    ),
    recursos: recursos.map(({ nome, usos, descanso }) => descrever(usos, nome, descanso)),
    dadosDeVida: dadosDeVida && {
      ...descrever(
        { chave: DADOS_DE_VIDA, valor: dadosDeVida.total },
        `Dados de vida (d${dadosDeVida.faces})`,
        "longo",
        "metade no descanso longo",
      ),
      faces: dadosDeVida.faces,
    },
  };
}

export function mudarGastos(
  gastos: Gastos,
  mudanca: Gastos,
  { espacos, recursos, dadosDeVida }: UsosDaFicha,
): { readonly ok: true; readonly gastos: Gastos } | Falha {
  const novos: Record<string, number> = { ...gastos };
  for (const chave of chavesDe(mudanca)) {
    const daFicha = [...espacos, ...recursos, dadosDeVida].find((outro) => outro?.chave === chave);
    if (!daFicha) return semEssesUsos;
    const quantos = mudanca[chave]!;
    const [problema] = problemasDe(inteiro(0, daFicha.total ?? undefined), quantos);
    if (problema) return falha("dados-invalidos", `“${daFicha.nome}”, usados: ${problema.texto}.`);
    if (quantos === 0) delete novos[chave];
    else novos[chave] = quantos;
  }
  return { ok: true, gastos: novos };
}

const semEssesUsos = falha("dados-invalidos", "Este Personagem não tem estes espaços ou este recurso.");
