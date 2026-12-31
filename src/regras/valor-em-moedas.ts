/**
 * Quanto as moedas do D&D 5e valem entre si e como se escreve um valor. Tudo o que depende disso fica
 * aqui: um valor é sempre um número inteiro da menor moeda, a peça de cobre.
 */
import type { Moeda } from "./dnd5e";
import { chavesDe, numero, semRepetir } from "./escrita";
import type { Opcao } from "./formulario";
import type { Moedas } from "./inventario";

/** Uma quantia em uma só moeda, como o livro e o Mestre a dizem: 15 po. */
export interface Quantia {
  readonly quantidade: number;
  readonly moeda: Moeda;
}

/** Em peças de cobre. */
const valorDaMoeda: Readonly<Record<Moeda, number>> = { pc: 1, pp: 10, pe: 50, po: 100, pl: 1000 };

/** O maior com que as contas daqui não perdem a exatidão, com folga para o troco. */
const VALOR_MAXIMO = 9_000_000_000_000_000;

/** As que se usam nos preços, da maior à menor. Electro e platina são raras. */
const moedasUsuais = ["po", "pp", "pc"] as const satisfies readonly Moeda[];

const daMaiorAMenor = chavesDe(valorDaMoeda).toSorted((uma, outra) => valorDaMoeda[outra] - valorDaMoeda[uma]);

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

/** Se pode ser o de uma compra: inteiro, a partir de 0 e sem ser grande demais para contar. */
export function ehValor(valor: number): boolean {
  return Number.isInteger(valor) && valor >= 0 && valor <= VALOR_MAXIMO;
}

/** Como "1 po e 2 pp", nas moedas usuais. */
export function escreverValor(valor: number): string {
  return escreverMoedas(trocar(valor));
}

/** Como "1 pl e 3 pp", nas moedas que são. */
export function escreverMoedas(moedas: Moedas): string {
  const partes = daMaiorAMenor
    .filter((moeda) => moedas[moeda] > 0)
    .map((moeda) => `${numero.format(moedas[moeda])} ${moeda}`);
  return partes.length === 0 ? "0 po" : new Intl.ListFormat("pt-BR").format(partes);
}

/** `null` se não há nenhuma. */
export function escreverSeHa(moedas: Moedas): string | null {
  return Object.values(moedas).some((quantas) => quantas > 0) ? escreverMoedas(moedas) : null;
}

export type Pagamento =
  | {
      readonly ok: true;
      /** As moedas que quem paga entrega e as que recebe de volta. */
      readonly paga: Moedas;
      readonly troco: Moedas;
      /** Como os dois ficam; `null` se o dinheiro não é controlado. */
      readonly quemPaga: Moedas | null;
      readonly quemRecebe: Moedas | null;
    }
  /** Quanto falta a quem paga; `null` se é quem recebe que não pode guardar tantas moedas. */
  | { readonly ok: false; readonly falta: number | null };

/**
 * Sem troco, se as moedas dão o valor exato; senão, com o mínimo a mais, e o troco volta nas moedas
 * usuais. As que não entram na conta não mudam. Se quem recebe não tem as do troco, troca uma maior das
 * dele. O valor do que cada um tem muda exatamente o que foi pago. `valor` passa por `ehValor`, e
 * `null` é o dinheiro não controlado, que nunca falta nem muda.
 */
export function pagar(valor: number, quemPaga: Moedas | null, quemRecebe: Moedas | null): Pagamento {
  const paga = quemPaga ? separar(quemPaga, valor) : trocar(valor);
  if (!paga) return { ok: false, falta: valor - somar(quemPaga!) };
  const troco = trocar(somar(paga) - valor);
  const recebido = quemRecebe && receber(quemRecebe, paga, troco);
  if (quemRecebe && !recebido) return { ok: false, falta: null };
  return {
    ok: true,
    paga,
    troco,
    quemPaga: quemPaga && cadaMoeda((moeda) => quemPaga[moeda] - paga[moeda] + troco[moeda]),
    quemRecebe: recebido,
  };
}

/** `null` se são moedas demais para contar. */
function receber(moedas: Moedas, paga: Moedas, troco: Moedas): Moedas | null {
  const juntas = cadaMoeda((moeda) => moedas[moeda] + paga[moeda]);
  if (Object.values(juntas).some((quantas) => !Number.isSafeInteger(quantas))) return null;
  const temDoTroco = cadaMoeda((moeda) => Math.min(juntas[moeda], troco[moeda]));
  const ficam = cadaMoeda((moeda) => juntas[moeda] - temDoTroco[moeda]);
  const falta = somar(troco) - somar(temDoTroco);
  // Há sempre o bastante: o que foi pago vale mais que o troco.
  const trocadas = separar(ficam, falta)!;
  const voltam = trocar(somar(trocadas) - falta);
  return cadaMoeda((moeda) => ficam[moeda] - trocadas[moeda] + voltam[moeda]);
}

/**
 * As moedas com que se paga o valor com o mínimo a mais; `null` se não bastam. Nenhuma sobra: sem a
 * menor delas, faltaria. Por isso, o que elas somam é o valor arredondado para cima em um múltiplo dela.
 */
function separar(moedas: Moedas, valor: number): Moedas | null {
  for (const menor of daMaiorAMenor.toReversed()) {
    // Cada moeda é múltipla das menores: se dá para somar exatamente isto, as maiores primeiro o acham.
    let resto = Math.ceil(valor / valorDaMoeda[menor]) * valorDaMoeda[menor];
    const separadas = cadaMoeda(() => 0);
    for (const moeda of daMaiorAMenor.slice(0, daMaiorAMenor.indexOf(menor) + 1)) {
      separadas[moeda] = Math.min(moedas[moeda], Math.floor(resto / valorDaMoeda[moeda]));
      resto -= separadas[moeda] * valorDaMoeda[moeda];
    }
    if (resto === 0) return separadas;
  }
  return null;
}

/** O valor no menor número de moedas usuais. */
function trocar(valor: number): Moedas {
  let resto = valor;
  const trocadas = cadaMoeda(() => 0);
  for (const moeda of moedasUsuais) {
    trocadas[moeda] = Math.floor(resto / valorDaMoeda[moeda]);
    resto -= trocadas[moeda] * valorDaMoeda[moeda];
  }
  return trocadas;
}

/** O valor de todas juntas. */
function somar(moedas: Moedas): number {
  return daMaiorAMenor.reduce((soma, moeda) => soma + moedas[moeda] * valorDaMoeda[moeda], 0);
}

export function cadaMoeda(quantas: (moeda: Moeda) => number): Record<Moeda, number> {
  const pares = chavesDe(valorDaMoeda).map((moeda) => [moeda, quantas(moeda)]);
  return Object.fromEntries(pares) as Record<Moeda, number>;
}
