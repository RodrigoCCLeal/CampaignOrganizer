/**
 * Quanto as moedas do D&D 5e valem entre si e como se escreve um valor. Tudo o que depende disso fica
 * aqui: um valor é sempre um número inteiro da menor moeda, a peça de cobre.
 */
import type { Moeda } from "./dnd5e";
import { chavesDe, numero, semRepetir } from "./escrita";
import type { Opcao } from "./formulario";

/** Uma quantia em uma só moeda, como o livro e o Mestre a dizem: 15 po. */
export interface Quantia {
  readonly quantidade: number;
  readonly moeda: Moeda;
}

/** Em peças de cobre. */
const valorDaMoeda: Readonly<Record<Moeda, number>> = { pc: 1, pp: 10, pe: 50, po: 100, pl: 1000 };

/** As que se usam nos preços, da maior à menor. Electro e platina são raras. */
const moedasUsuais = ["po", "pp", "pc"] as const satisfies readonly Moeda[];

/** As usuais antes das outras. */
const todasAsMoedas = semRepetir([...moedasUsuais, ...chavesDe(valorDaMoeda)]);

export const moedasDosPrecos: readonly Opcao<Moeda>[] = todasAsMoedas.map((moeda) => ({
  valor: moeda,
  rotulo: moeda,
}));

/** Não é inteiro se a quantia tem fração da menor moeda. */
export function valorDe({ quantidade, moeda }: Quantia): number {
  const valor = quantidade * valorDaMoeda[moeda];
  const inteiro = Math.round(valor);
  // 1,1 po dá 110,00000000000001: é só o erro de ponto flutuante.
  return Math.abs(valor - inteiro) < 1e-6 ? inteiro : valor;
}

/** O mesmo valor em cada moeda em que ele é inteiro, na ordem de `moedasDosPrecos`. */
export function quantiasDe(valor: number): readonly Quantia[] {
  return todasAsMoedas
    .map((moeda) => ({ quantidade: valor / valorDaMoeda[moeda], moeda }))
    .filter(({ quantidade }) => Number.isInteger(quantidade));
}

/** Como "1 po e 2 pp". */
export function escreverValor(valor: number): string {
  if (valor === 0) return "0 po";
  let resto = valor;
  const partes = moedasUsuais.flatMap((moeda) => {
    const quantas = Math.floor(resto / valorDaMoeda[moeda]);
    resto -= quantas * valorDaMoeda[moeda];
    return quantas > 0 ? [`${numero.format(quantas)} ${moeda}`] : [];
  });
  return new Intl.ListFormat("pt-BR").format(partes);
}
