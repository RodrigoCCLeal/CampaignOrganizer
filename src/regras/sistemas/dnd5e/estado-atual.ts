import { condicoes, type Condicao } from "../../dnd5e";
import { chavesDe, comObservacao } from "../../escrita";
import { comCondicao, inteiro, lista, objeto, umaChaveDe, problemasDe, type Campos, type Regra } from "../../esquema";
import { ehObjeto } from "../../formato";
import type { DadoDoResumo } from "../../links";
import { falha, type Falha } from "../../resultado";
import type { Gastos } from "./usos";

/** O que muda em jogo. Fica à parte dos dados da Ficha, que dizem como o Personagem é. */
export interface EstadoAtual {
  /**
   * `null` com todos os PV: assim, quem não está ferido continua sem ferimentos quando
   * o máximo muda. Pode passar de um máximo que diminuiu depois; vale então o máximo.
   */
  readonly pvAtuais: number | null;
  readonly pvTemporarios: number;
  /** Sem a exaustão, que tem nível. */
  readonly condicoes: readonly Condicao[];
  /** De 0, sem exaustão, a 6. */
  readonly exaustao: number;
}

export interface MudancaDoEstado {
  readonly pvAtuais?: number;
  readonly pvTemporarios?: number;
  /** Com "exausto", quem não tinha exaustão passa ao 1º nível; sem ele, ela acaba. */
  readonly condicoes?: readonly Condicao[];
  /** O nível, de 0 a 6. Vale mais do que "exausto" em `condicoes`. */
  readonly exaustao?: number;
  /** Só em uma Ficha completa: quantos já foram usados, pela `chave` em `FichaCompletaDescrita.usos`. */
  readonly gastos?: Gastos;
}

export interface EstadoDescrito {
  /** `null` se, sem o máximo, o Mestre não anotou nenhum. */
  readonly pvAtuais: number | null;
  /** `null` se ainda não dá para calculá-lo, em uma Ficha completa com escolhas faltando. */
  readonly pvMaximos: number | null;
  readonly pvTemporarios: number;
  /** Os nomes estão em `consultas.condicoes`. Com "exausto", se houver exaustão. */
  readonly condicoes: readonly Condicao[];
  readonly exaustao: number;
}

export const estadoInicial: EstadoAtual = { pvAtuais: null, pvTemporarios: 0, condicoes: [], exaustao: 0 };
export const MAXIMO_DE_EXAUSTAO = 6;

/**
 * Para uma Ficha de quando a exaustão era só uma condição, sem nível: quem a tinha marcada passa ao 1º.
 * Uma Ficha sem um estado que se possa ler fica como está.
 */
export function comExaustao(ficha: Readonly<Record<string, unknown>>): Readonly<Record<string, unknown>> {
  if (!ehObjeto(ficha.estado) || !Array.isArray(ficha.estado.condicoes)) return ficha;
  const { condicoes } = ficha.estado;
  const outras = condicoes.filter((condicao) => condicao !== "exausto");
  const exaustao = outras.length < condicoes.length ? 1 : 0;
  return { ...ficha, estado: { ...ficha.estado, condicoes: outras, exaustao } };
}

const pv = inteiro(0);
const nivelDeExaustao = inteiro(0, MAXIMO_DE_EXAUSTAO);
const semRepeticao = comCondicao<readonly Condicao[]>(lista(umaChaveDe(condicoes)), (marcadas) =>
  new Set(marcadas).size === marcadas.length ? [] : ["não pode repetir uma condição"],
);

export const camposDoEstado: Campos = {
  pvAtuais: (valor, lugar, problemas) => {
    if (valor !== null) pv(valor, lugar, problemas);
  },
  pvTemporarios: pv,
  condicoes: comCondicao<readonly Condicao[]>(semRepeticao, (marcadas) =>
    marcadas.includes("exausto") ? ["não pode ter a exaustão, que tem nível"] : [],
  ),
  exaustao: nivelDeExaustao,
};
export const regraDoEstado = objeto(camposDoEstado);

/** `Estado` pode ter mais, que continua como estava. */
export type EstadoMudado<Estado> = { readonly ok: true; readonly estado: Estado } | Falha;

/** Uma mudança que serve ao estado de qualquer Ficha e ao de um exemplar de Inimigo. */
export type MudarEstado = <Estado extends EstadoAtual>(
  estado: Estado,
  pvMaximos: number | null,
) => EstadoMudado<Estado>;

export function mudarEstado<Estado extends EstadoAtual>(
  estado: Estado,
  pvMaximos: number | null,
  { pvAtuais, pvTemporarios, condicoes, exaustao }: Omit<MudancaDoEstado, "gastos">,
): EstadoMudado<Estado> {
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
  if (exaustao !== undefined && !serve(nivelDeExaustao, exaustao)) {
    return falha(
      "dados-invalidos",
      `O nível de exaustão deve ser um número inteiro de 0 a ${MAXIMO_DE_EXAUSTAO}.`,
    );
  }
  const pelaCondicao = condicoes?.includes("exausto") === false ? 0 : Math.max(1, estado.exaustao);
  const novos = pvAtuais === pvMaximos ? null : pvAtuais;
  return {
    ok: true,
    estado: {
      ...estado,
      pvAtuais: novos === undefined ? estado.pvAtuais : novos,
      pvTemporarios: pvTemporarios ?? estado.pvTemporarios,
      condicoes: condicoes?.filter((condicao) => condicao !== "exausto") ?? estado.condicoes,
      exaustao: exaustao ?? (condicoes ? pelaCondicao : estado.exaustao),
    },
  };
}

/** Só o que mudou, de um lado e do outro, para poder voltar atrás. */
export interface TrocaDoEstado {
  readonly antes: Partial<EstadoAtual>;
  readonly depois: Partial<EstadoAtual>;
}

export const regraDaTroca: Campos = {
  antes: objeto({}, camposDoEstado),
  depois: objeto({}, camposDoEstado),
};

const nomesDosCampos: Readonly<Record<keyof EstadoAtual, string>> = {
  pvAtuais: "PV",
  pvTemporarios: "PV temporários",
  condicoes: "condições",
  exaustao: "exaustão",
};

/**
 * Passa de um lado da troca ao outro. Um campo que não está em nenhum dos dois mudou por outro
 * motivo: fica como está, e o nome dele vem em `ficaram`.
 */
export function trocarEstado<Estado extends EstadoAtual>(
  estado: Estado,
  { de, para }: { readonly de: Partial<EstadoAtual>; readonly para: Partial<EstadoAtual> },
): { readonly estado: Estado; readonly ficaram: readonly string[] } {
  const mudam: Partial<EstadoAtual>[] = [];
  const ficaram: string[] = [];
  for (const campo of chavesDe(para)) {
    if (mesmoValor(estado[campo], para[campo])) continue;
    if (mesmoValor(estado[campo], de[campo])) mudam.push({ [campo]: para[campo] });
    else ficaram.push(nomesDosCampos[campo]);
  }
  return { estado: Object.assign({}, estado, ...mudam) as Estado, ficaram };
}

/** O que mudou de um estado para o outro; `null` se nada. */
export function compararEstados(antes: EstadoAtual, depois: EstadoAtual): TrocaDoEstado | null {
  const mudaram = chavesDe(nomesDosCampos).filter((campo) => !mesmoValor(antes[campo], depois[campo]));
  if (mudaram.length === 0) return null;
  const so = (estado: EstadoAtual): Partial<EstadoAtual> =>
    Object.fromEntries(mudaram.map((campo) => [campo, estado[campo]]));
  return { antes: so(antes), depois: so(depois) };
}

/** A ordem em que as condições foram marcadas não importa. */
function mesmoValor(um: unknown, outro: unknown): boolean {
  const escrever = (valor: unknown) => JSON.stringify(Array.isArray(valor) ? [...valor].sort() : valor);
  return escrever(um) === escrever(outro);
}

/** Sai primeiro dos PV temporários; o que sobra, dos atuais, que não ficam abaixo de 0. */
export function receberDano<Estado extends EstadoAtual>(
  estado: Estado,
  pvMaximos: number | null,
  dano: number,
): EstadoMudado<Estado> {
  if (!serve(pv, dano)) {
    return falha("dados-invalidos", "O dano deve ser um número inteiro a partir de 0.");
  }
  const { pvAtuais, pvTemporarios } = descreverEstado(estado, pvMaximos);
  const absorvido = Math.min(dano, pvTemporarios);
  const resto = dano - absorvido;
  const temporarios = { pvTemporarios: pvTemporarios - absorvido };
  if (resto === 0) return mudarEstado(estado, pvMaximos, temporarios);
  if (pvAtuais === null) return semPvAtuais;
  return mudarEstado(estado, pvMaximos, { ...temporarios, pvAtuais: Math.max(0, pvAtuais - resto) });
}

/** Quem já a tem continua com ela. `nivel` é o da exaustão; sem ele, vale o 1º ou o que já tinha. */
export function marcarCondicao<Estado extends EstadoAtual>(
  estado: Estado,
  pvMaximos: number | null,
  condicao: Condicao,
  nivel: number | null,
): EstadoMudado<Estado> {
  const { condicoes: marcadas } = descreverEstado(estado, pvMaximos);
  return mudarEstado(estado, pvMaximos, {
    condicoes: marcadas.includes(condicao) ? marcadas : [...marcadas, condicao],
    ...(nivel === null ? {} : { exaustao: nivel }),
  });
}

export function tirarCondicao<Estado extends EstadoAtual>(
  estado: Estado,
  pvMaximos: number | null,
  condicao: Condicao,
): EstadoMudado<Estado> {
  const { condicoes: marcadas } = descreverEstado(estado, pvMaximos);
  return mudarEstado(estado, pvMaximos, { condicoes: marcadas.filter((outra) => outra !== condicao) });
}

/** O que sobra do dano depois de os PV, temporários e atuais, chegarem a 0. */
export function excedenteDoDano({ pvAtuais, pvTemporarios }: EstadoDescrito, dano: number): number {
  return Math.max(0, dano - pvTemporarios - (pvAtuais ?? 0));
}

/** Não passa do máximo, se ele é conhecido, nem devolve PV temporários. */
export function receberCura<Estado extends EstadoAtual>(
  estado: Estado,
  pvMaximos: number | null,
  cura: number,
): EstadoMudado<Estado> {
  if (!serve(pv, cura)) {
    return falha("dados-invalidos", "A cura deve ser um número inteiro a partir de 0.");
  }
  const { pvAtuais } = descreverEstado(estado, pvMaximos);
  if (pvAtuais === null) return semPvAtuais;
  const curados = Math.min(pvAtuais + cura, pvMaximos ?? Infinity);
  // Quem não tinha o que curar continua com o número anotado, que pode passar do máximo.
  return curados === pvAtuais ? { ok: true, estado } : mudarEstado(estado, pvMaximos, { pvAtuais: curados });
}

const semPvAtuais = falha(
  "dados-invalidos",
  "Anote antes os PV atuais: ainda não dá para calcular os PV deste Personagem.",
);

function serve(regra: Regra, valor: unknown): boolean {
  return problemasDe(regra, valor).length === 0;
}

/** Para o resumo: o que não está acontecendo não aparece. `observacao` é sobre os PV máximos. */
export function escreverEstado(
  estado: EstadoAtual,
  pvMaximos: number | null,
  observacao?: string,
): readonly DadoDoResumo[] {
  const { pvAtuais, pvTemporarios, condicoes: marcadas, exaustao } = descreverEstado(estado, pvMaximos);
  const nomes = marcadas
    .map((qual) => comObservacao(condicoes[qual], qual === "exausto" ? `nível ${exaustao}` : undefined))
    .join(", ");
  const pv = pvMaximos === null ? pvAtuais : `${pvAtuais} de ${pvMaximos}`;
  return [
    ...(pv === null ? [] : [{ rotulo: "PV", valor: comObservacao(String(pv), observacao) }]),
    ...(pvTemporarios > 0 ? [{ rotulo: "PV temporários", valor: String(pvTemporarios) }] : []),
    ...(nomes ? [{ rotulo: "Condições", valor: nomes }] : []),
  ];
}

export function descreverEstado(
  { pvAtuais, pvTemporarios, condicoes, exaustao }: EstadoAtual,
  pvMaximos: number | null,
): EstadoDescrito {
  const atuais = pvMaximos === null ? pvAtuais : Math.min(pvAtuais ?? pvMaximos, pvMaximos);
  return {
    pvAtuais: atuais,
    pvMaximos,
    pvTemporarios,
    condicoes: exaustao > 0 ? [...condicoes, "exausto"] : condicoes,
    exaustao,
  };
}
