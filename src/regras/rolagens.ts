import type { TipoDeDano } from "./dnd5e";
import { comSinal } from "./escrita";
import type { Acaso } from "./portas";
import { falha, type Falha } from "./resultado";

export type ModoDaRolagem = "normal" | "vantagem" | "desvantagem";

/** O que rolar. */
export type AlvoDaRolagem =
  /**
   * O que um Personagem, um Inimigo ou um Participante do Combate tem para rolar, pela `chave` que
   * veio com ele. "iniciativa" serve a todos.
   */
  | { readonly de: string; readonly chave: string }
  /** Rolagem livre, como "2d6+3". */
  | { readonly formula: string };

export interface OpcoesDaRolagem {
  /** Ausente, "normal". */
  readonly modo?: ModoDaRolagem;
  /** O que os dados físicos deram: um por `RolagemPreparada.campos`. Ausente, o app rola. */
  readonly digitados?: readonly number[];
}

/** O que um Personagem ou um Inimigo pode rolar, para a tela oferecer. */
export interface RolagemDisponivel {
  readonly chave: string;
  /** Onde o contexto já diz o resto, como "Ataque" ou "Furtividade". */
  readonly nome: string;
  /** O bônus de um d20, como "+4", ou o dano inteiro, como "1d6+2 cortante". */
  readonly escrito: string;
}

export interface DanoParaRolar extends RolagemDisponivel {
  readonly tipo: TipoDeDano;
}

export interface GrupoDeRolagens {
  readonly titulo: string;
  readonly itens: readonly RolagemDisponivel[];
}

/** O que a tela mostra de uma rolagem antes de ela ser feita. */
export interface RolagemPreparada {
  /** O nome do Personagem ou do Inimigo; `null` em uma rolagem livre. */
  readonly de: string | null;
  readonly rotulo: string;
  /** Como "1d20+5". */
  readonly formula: string;
  /** Vantagem e desvantagem valem só para um d20. */
  readonly aceitaVantagem: boolean;
  /** O que pedir para digitar os dados físicos. */
  readonly campos: readonly CampoDeDado[];
  /** O que pode mudá-la e não está na conta, como uma desvantagem pela armadura. */
  readonly avisos: readonly string[];
}

export interface CampoDeDado {
  /** Como "1d20", "Soma de 2d6" ou, com vantagem, "1º d20". */
  readonly rotulo: string;
  readonly minimo: number;
  readonly maximo: number;
}

export interface Rolagem {
  readonly de: string | null;
  readonly rotulo: string;
  readonly origem: "aplicativo" | "digitada";
  readonly modo: ModoDaRolagem;
  readonly dados: readonly DadosDaRolagem[];
  readonly bonus: number;
  /** Com sinal, como "+3". */
  readonly bonusEscrito: string;
  readonly total: number;
  /** Por que o total não é a soma, se não for. */
  readonly aviso: string | null;
}

export interface DadosDaRolagem {
  /** Como "2d6", ou "−1d4" se eles são subtraídos. */
  readonly dado: string;
  /** Um por dado. Digitados, só a soma deles. O que não `vale` foi descartado pela vantagem ou desvantagem. */
  readonly valores: readonly { readonly valor: number; readonly vale: boolean }[];
}

export type ResultadoDaRolagem = { readonly ok: true; readonly rolagem: Rolagem } | Falha;
export type ResultadoDoPreparo = { readonly ok: true; readonly preparada: RolagemPreparada } | Falha;

/** Dados do mesmo tipo, somados ou subtraídos juntos. */
interface GrupoDeDados {
  readonly quantidade: number;
  readonly faces: number;
  readonly sinal: 1 | -1;
}

/** Dados e um número que se soma a eles. */
export interface Formula {
  readonly grupos: readonly GrupoDeDados[];
  readonly bonus: number;
}

/** Uma rolagem já resolvida: de quem é e o que somar. */
export interface RolagemPronta {
  readonly de: string | null;
  readonly rotulo: string;
  readonly formula: Formula;
  readonly ehDano?: boolean;
  readonly avisos?: readonly string[];
}

export type RolagemAchada = { readonly ok: true; readonly pronta: RolagemPronta } | Falha;

export const rolagemInexistente = falha(
  "item-nao-encontrado",
  "A Ficha ou o Inimigo não tem mais esta rolagem.",
);

const MAXIMO_DE_DADOS = 100;
const MAXIMO_DE_FACES = 1000;
const MAXIMO_DO_NUMERO = 99_999;

const formulaInvalida = falha(
  "dados-invalidos",
  `Escreva dados e números somados, como 2d6+3, com até ${MAXIMO_DE_DADOS} dados de 2 a ${MAXIMO_DE_FACES} lados.`,
);

/** Um d20 e o bônus dele, como em um ataque, uma perícia ou uma salvaguarda. */
export function testeCom(bonus: number): Formula {
  return { grupos: [{ quantidade: 1, faces: 20, sinal: 1 }], bonus };
}

export function prepararLivre(escrita: string): RolagemAchada {
  const formula = interpretarFormula(escrita);
  if (!formula) return formulaInvalida;
  return { ok: true, pronta: { de: null, rotulo: escreverFormula(formula), formula } };
}

/** `null` se não é uma fórmula ou não tem nenhum dado. */
export function interpretarFormula(escrita: string): Formula | null {
  const limpa = escrita.trim().toLowerCase().replace(/\s*([+\-–−])\s*/g, (_, sinal) => (sinal === "+" ? "+" : "-"));
  if (!/^(\d*d)?\d+([+-](\d*d)?\d+)*$/.test(limpa)) return null;
  const termos = [...limpa.matchAll(/([+-]?)(?:(\d*)(d))?(\d+)/g)].map(([, sinal, quantidade, dado, numero]) => ({
    sinal: sinal === "-" ? (-1 as const) : (1 as const),
    quantidade: dado ? Number(quantidade || 1) : null,
    numero: Number(numero),
  }));
  const grupos = termos.flatMap(({ sinal, quantidade, numero }) =>
    quantidade === null ? [] : [{ sinal, quantidade, faces: numero }],
  );
  const numeros = termos.flatMap(({ sinal, quantidade, numero }) => (quantidade === null ? [sinal * numero] : []));
  const total = grupos.reduce((soma, { quantidade }) => soma + quantidade, 0);
  const serve =
    grupos.length > 0 &&
    total <= MAXIMO_DE_DADOS &&
    grupos.every(({ quantidade, faces }) => quantidade > 0 && faces > 1 && faces <= MAXIMO_DE_FACES) &&
    numeros.every((numero) => Math.abs(numero) <= MAXIMO_DO_NUMERO);
  return serve ? { grupos, bonus: numeros.reduce((soma, numero) => soma + numero, 0) } : null;
}

export function escreverFormula({ grupos, bonus }: Formula): string {
  const dados = grupos.map((grupo, indice) => (indice > 0 && grupo.sinal > 0 ? "+" : "") + escreverGrupo(grupo));
  return dados.join("") + (bonus === 0 ? "" : comSinal(bonus));
}

export function preparar(
  { de, rotulo, formula, avisos = [] }: RolagemPronta,
  modo: ModoDaRolagem = "normal",
): RolagemPreparada {
  const aceita = aceitaVantagem(formula);
  return {
    de,
    rotulo,
    formula: escreverFormula(formula),
    aceitaVantagem: aceita,
    campos: formula.grupos.flatMap((grupo) => camposDe(grupo, aceita ? modo : "normal")),
    avisos,
  };
}

export function rolar(
  pronta: RolagemPronta,
  { modo = "normal", digitados }: OpcoesDaRolagem,
  acaso: Acaso,
): ResultadoDaRolagem {
  const { de, rotulo, formula, ehDano = false } = pronta;
  if (modo !== "normal" && !aceitaVantagem(formula)) {
    return falha("dados-invalidos", "Vantagem e desvantagem valem só para uma rolagem com um só d20.");
  }
  if (digitados) {
    const problema = conferirDigitados(preparar(pronta, modo).campos, digitados);
    if (problema) return problema;
  }
  const restantes = [...(digitados ?? [])];
  const obter = (faces: number): number => (digitados ? restantes.shift()! : acaso.dado(faces));
  const partes = formula.grupos.map((grupo) => {
    const { quantidade, faces, sinal } = grupo;
    const dado = escreverGrupo(grupo);
    if (modo !== "normal" && ehD20(grupo)) {
      const [primeiro, segundo] = [obter(faces), obter(faces)];
      const valeOPrimeiro = modo === "vantagem" ? primeiro >= segundo : primeiro <= segundo;
      const valores = [
        { valor: primeiro, vale: valeOPrimeiro },
        { valor: segundo, vale: !valeOPrimeiro },
      ];
      return { dado, sinal, valores };
    }
    const quantos = digitados ? 1 : quantidade;
    return { dado, sinal, valores: Array.from({ length: quantos }, () => ({ valor: obter(faces), vale: true })) };
  });
  const soma = partes.reduce(
    (total, { sinal, valores }) =>
      valores.reduce((parcial, { valor, vale }) => parcial + (vale ? sinal * valor : 0), total),
    formula.bonus,
  );
  const abaixoDeZero = ehDano && soma < 0;
  return {
    ok: true,
    rolagem: {
      de,
      rotulo,
      origem: digitados ? "digitada" : "aplicativo",
      modo,
      dados: partes.map(({ dado, valores }) => ({ dado, valores })),
      bonus: formula.bonus,
      bonusEscrito: comSinal(formula.bonus),
      total: abaixoDeZero ? 0 : soma,
      aviso: abaixoDeZero ? "O dano nunca fica abaixo de 0." : null,
    },
  };
}

function conferirDigitados(campos: readonly CampoDeDado[], digitados: readonly number[]): Falha | null {
  if (digitados.length > campos.length) {
    const pedidos = campos.map(({ rotulo, minimo, maximo }) => `${rotulo}, de ${minimo} a ${maximo}`).join("; ");
    return falha("dados-invalidos", `Digite só o que foi pedido: ${pedidos}.`);
  }
  const errado = campos.find(({ minimo, maximo }, indice) => {
    const valor = digitados[indice];
    return valor === undefined || !Number.isInteger(valor) || valor < minimo || valor > maximo;
  });
  if (!errado) return null;
  const { rotulo, minimo, maximo } = errado;
  return falha("dados-invalidos", `${rotulo}: digite um número inteiro de ${minimo} a ${maximo}.`);
}

function camposDe(grupo: GrupoDeDados, modo: ModoDaRolagem): CampoDeDado[] {
  const { quantidade, faces } = grupo;
  if (modo !== "normal" && ehD20(grupo)) {
    return ["1º", "2º"].map((ordem) => ({ rotulo: `${ordem} d20`, minimo: 1, maximo: 20 }));
  }
  const dado = `${quantidade}d${faces}`;
  const rotulo = quantidade === 1 ? dado : `Soma de ${dado}`;
  return [{ rotulo, minimo: quantidade, maximo: quantidade * faces }];
}

function aceitaVantagem({ grupos }: Formula): boolean {
  const comD20 = grupos.filter(({ faces }) => faces === 20);
  return comD20.length === 1 && ehD20(comD20[0]!);
}

function ehD20({ quantidade, faces, sinal }: GrupoDeDados): boolean {
  return quantidade === 1 && faces === 20 && sinal > 0;
}

function escreverGrupo({ quantidade, faces, sinal }: GrupoDeDados): string {
  return `${sinal < 0 ? "−" : ""}${quantidade}d${faces}`;
}
