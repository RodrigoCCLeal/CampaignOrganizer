import type { ValoresDaFicha } from "./calculo-da-ficha";
import { chavesDe } from "./escrita";
import { anotar, inteiro, problemasDe, type Regra } from "./esquema";
import { ehObjeto } from "./formato";
import { falha, type Falha } from "./resultado";
import { ehChaveDeValor } from "./valor-fixado";

/**
 * Quantos foram gastos de cada um, pela `chave` do valor que diz o total, como `espacos:1`. Também
 * os do que o Personagem não tem mais, porque voltam com ele. Sem nenhum gasto, a chave não aparece.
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
  /** Como "descanso longo". */
  readonly recupera: string;
}

/** Cada lista na ordem da que lhe corresponde em `ValoresDaFicha`. */
export interface UsosDaFicha {
  readonly espacos: readonly UsosDescritos[];
  readonly recursos: readonly UsosDescritos[];
}

const aPartirDeZero = inteiro(0);

export const regraDosGastos: Regra = (valor, lugar, problemas) => {
  if (!ehObjeto(valor)) return anotar(problemas, lugar, "deve ser um objeto");
  for (const [chave, gastos] of Object.entries(valor)) {
    const temUsos = /^(espacos|recurso):/.test(chave) && ehChaveDeValor(chave);
    if (temUsos) aPartirDeZero(gastos, [...lugar, chave], problemas);
    else anotar(problemas, [...lugar, chave], "não é algo que se gasta");
  }
};

export function descreverUsos(
  todos: Gastos,
  { conjuracao, recursos }: Pick<ValoresDaFicha, "conjuracao" | "recursos">,
): UsosDaFicha {
  const descrever = (
    { chave, valor: total }: { readonly chave: string; readonly valor: number | null },
    nome: string,
    recupera: string,
  ): UsosDescritos => {
    // O total pode ter diminuído depois.
    const gastos = Math.min(todos[chave] ?? 0, total ?? Infinity);
    return { chave, nome, total, gastos, disponiveis: total === null ? null : total - gastos, recupera };
  };
  return {
    espacos: conjuracao.espacos.map(({ total }) =>
      descrever(total, total.rotulo, conjuracao.recupera ?? ""),
    ),
    recursos: recursos.map(({ nome, usos, recupera }) => descrever(usos, nome, recupera)),
  };
}

export function mudarGastos(
  gastos: Gastos,
  mudanca: Gastos,
  { espacos, recursos }: UsosDaFicha,
): { readonly ok: true; readonly gastos: Gastos } | Falha {
  const novos: Record<string, number> = { ...gastos };
  for (const chave of chavesDe(mudanca)) {
    const daFicha = [...espacos, ...recursos].find((outro) => outro.chave === chave);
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
