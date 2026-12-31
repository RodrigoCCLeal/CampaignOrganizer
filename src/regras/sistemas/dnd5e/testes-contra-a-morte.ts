/** Os testes contra a morte de quem está com 0 PV, pelas regras de 2014. */

import type { Rolagem } from "../../rolagens";

export interface TestesContraAMorte {
  readonly situacao: "caido" | "estavel" | "morto";
  readonly sucessos: number;
  readonly falhas: number;
  /** O último turno dele, contado como em `ParticipanteNaLuta.turnos`, que não espera mais um teste. */
  readonly testadoAte: number;
}

/** Os dois últimos são o 1 e o 20 naturais. */
export const resultadosDoTeste = ["sucesso", "falha", "falha-dupla", "volta"] as const;
export type ResultadoDoTeste = (typeof resultadosDoTeste)[number];

const CD = 10;
/** Quantos sucessos ou falhas, mesmo que não sejam seguidos. */
const PARA_DECIDIR = 3;

export function aoCair(turnos: number): TestesContraAMorte {
  return { situacao: "caido", sucessos: 0, falhas: 0, testadoAte: turnos };
}

/** Pelo dano que mata na hora, sem testes. */
export function aoMorrer(turnos: number): TestesContraAMorte {
  return { ...aoCair(turnos), situacao: "morto" };
}

/** Se o que sobrou do dano com os PV em 0 chega aos PV máximos. */
export function mataNaHora(excedente: number, pvMaximos: number | null): boolean {
  return pvMaximos !== null && excedente >= Math.max(1, pvMaximos);
}

/** Quantos dos turnos que ele já começou ainda esperam o teste. */
export function testesQueFaltam({ situacao, testadoAte }: TestesContraAMorte, turnos: number): number {
  return situacao === "caido" ? Math.max(0, turnos - testadoAte) : 0;
}

/** O 1 e o 20 são os do dado que vale; nos outros, conta o total. */
export function resultadoDoTeste({ dados, total }: Rolagem): ResultadoDoTeste {
  const natural = dados[0]?.valores.find(({ vale }) => vale)?.valor;
  if (natural === 1) return "falha-dupla";
  if (natural === 20) return "volta";
  return total >= CD ? "sucesso" : "falha";
}

/** Vale pelo teste do turno mais antigo que espera um; sem nenhum à espera, é um a mais. */
export function testar(
  testes: TestesContraAMorte,
  resultado: Exclude<ResultadoDoTeste, "volta">,
  turnos: number,
): TestesContraAMorte {
  const feito = { ...testes, testadoAte: testes.testadoAte + (testesQueFaltam(testes, turnos) > 0 ? 1 : 0) };
  if (resultado !== "sucesso") return falhar(feito, resultado === "falha" ? 1 : 2);
  const sucessos = testes.sucessos + 1;
  return sucessos < PARA_DECIDIR ? { ...feito, sucessos } : estabilizar(turnos);
}

/** Quem já estava com 0 PV sofre dano. Quem estava estável volta aos testes. */
export function sofrerCom0Pv(testes: TestesContraAMorte, critico: boolean, turnos: number): TestesContraAMorte {
  if (testes.situacao === "morto") return testes;
  return falhar(testes.situacao === "estavel" ? aoCair(turnos) : testes, critico ? 2 : 1);
}

function falhar(testes: TestesContraAMorte, vezes: number): TestesContraAMorte {
  const falhas = Math.min(testes.falhas + vezes, PARA_DECIDIR);
  return { ...testes, falhas, situacao: falhas < PARA_DECIDIR ? "caido" : "morto" };
}

/** Os sucessos e as falhas voltam a 0. */
export function estabilizar(turnos: number): TestesContraAMorte {
  return { ...aoCair(turnos), situacao: "estavel" };
}

export function escreverTestes({ situacao, sucessos, falhas }: TestesContraAMorte): string {
  if (situacao !== "caido") return situacao === "morto" ? "Morto" : "Estável";
  const quantos = (numero: number, nome: string) => `${numero} ${nome}${numero === 1 ? "" : "s"}`;
  return `Caído: ${quantos(sucessos, "sucesso")}, ${quantos(falhas, "falha")}`;
}
