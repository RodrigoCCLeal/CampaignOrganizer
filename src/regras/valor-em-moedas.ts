/**
 * O dinheiro de um Sistema: quanto as moedas dele valem entre si, os preços, o pagamento e o troco. Quais
 * são elas, só o Sistema diz. Um valor é sempre um número inteiro da menor moeda.
 */
import { semRepetir } from "./escrita";
import { inteiro, objeto, type Regra } from "./esquema";
import type { Opcao } from "./formulario";

/** Quantas de cada moeda, pela chave dela no Sistema. Em um Inventário, todas as dele aparecem. */
export type Moedas = Readonly<Record<string, number>>;

/** Uma quantia em uma só moeda, como o livro e o Mestre a dizem: 15 po. */
export interface Quantia {
  readonly quantidade: number;
  readonly moeda: string;
}

/** O que um Sistema diz do seu dinheiro. */
export interface MoedasDoSistema {
  /**
   * Pela chave que vai nos arquivos, na ordem em que a tela as mostra. A menor vale 1, e cada uma é
   * múltipla das menores.
   */
  readonly moedas: Readonly<Record<string, MoedaDoSistema>>;
  /** As que se usam nos preços e no troco, da maior à menor, com a que vale 1 no fim. */
  readonly usuais: readonly string[];
  /** Como "1 pl e 3 pp", nas moedas que são. */
  readonly escrever: (moedas: Moedas) => string;
  /** Uma moeda, pelo nome, no fim de "O destino não pode guardar…", como "tantas peças de ouro". */
  readonly demais: (nome: string) => string;
}

export interface MoedaDoSistema {
  /** No plural, como "peças de ouro". */
  readonly nome: string;
  /** Como "po". */
  readonly sigla: string;
  /** Na menor moeda. */
  readonly valor: number;
}

/** O maior com que as contas daqui não perdem a exatidão, com folga para o troco. */
const VALOR_MAXIMO = 9_000_000_000_000_000;

/** Se pode ser o de uma compra: inteiro, a partir de 0 e sem ser grande demais para contar. */
export function ehValor(valor: number): boolean {
  return Number.isInteger(valor) && valor >= 0 && valor <= VALOR_MAXIMO;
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

export class Dinheiro {
  /** As chaves, na ordem do Sistema. */
  readonly moedas: readonly string[];
  /** Zero de cada uma. */
  readonly nenhum: Moedas;
  /** Confere as que vieram de um arquivo. */
  readonly regra: Regra;
  /** As usuais antes das outras. */
  readonly dosPrecos: readonly Opcao<string>[];
  /** Como "1 pl e 3 pp", nas moedas que são. */
  readonly escreverMoedas: (moedas: Moedas) => string;
  readonly #demais: MoedasDoSistema["demais"];
  readonly #termos: MoedasDoSistema["moedas"];
  readonly #usuais: readonly string[];
  readonly #daMaiorAMenor: readonly string[];

  constructor({ moedas, usuais, escrever, demais }: MoedasDoSistema) {
    this.#demais = demais;
    this.#termos = moedas;
    this.#usuais = usuais;
    this.escreverMoedas = escrever;
    this.moedas = Object.keys(moedas);
    this.nenhum = this.cadaMoeda(() => 0);
    this.regra = objeto(Object.fromEntries(this.moedas.map((moeda) => [moeda, inteiro(0)])));
    this.#daMaiorAMenor = this.moedas.toSorted((uma, outra) => this.#valorDa(outra) - this.#valorDa(uma));
    this.dosPrecos = semRepetir([...usuais, ...this.moedas]).map((moeda) => ({
      valor: moeda,
      rotulo: moedas[moeda]!.sigla,
    }));
  }

  /** No plural, como "peças de ouro". */
  nomeDe(moeda: string): string {
    return this.#termos[moeda]!.nome;
  }

  /** Como "tantas peças de ouro". */
  demaisDe(moeda: string): string {
    return this.#demais(this.nomeDe(moeda));
  }

  cadaMoeda(quantas: (moeda: string) => number): Record<string, number> {
    return Object.fromEntries(this.moedas.map((moeda) => [moeda, quantas(moeda)]));
  }

  /** Não é inteiro se a quantia tem fração da menor moeda, nem um número se a moeda não é do Sistema. */
  valorDe({ quantidade, moeda }: Quantia): number {
    if (!Object.hasOwn(this.#termos, moeda)) return NaN;
    const valor = quantidade * this.#valorDa(moeda);
    const inteiro = Math.round(valor);
    // 1,1 po dá 110,00000000000001: é só o erro de ponto flutuante.
    return Math.abs(valor - inteiro) < 1e-6 ? inteiro : valor;
  }

  /** O mesmo valor em cada moeda em que ele é inteiro, na ordem de `dosPrecos`. */
  quantiasDe(valor: number): readonly Quantia[] {
    return this.dosPrecos
      .map(({ valor: moeda }) => ({ quantidade: valor / this.#valorDa(moeda), moeda }))
      .filter(({ quantidade }) => Number.isInteger(quantidade));
  }

  /** Como "1 po e 2 pp", nas moedas usuais. */
  escreverValor(valor: number): string {
    return this.escreverMoedas(this.#trocar(valor));
  }

  /** `null` se não há nenhuma. */
  escreverSeHa(moedas: Moedas): string | null {
    return Object.values(moedas).some((quantas) => quantas > 0) ? this.escreverMoedas(moedas) : null;
  }

  /**
   * Sem troco, se as moedas dão o valor exato; senão, com o mínimo a mais, e o troco volta nas moedas
   * usuais. As que não entram na conta não mudam. Se quem recebe não tem as do troco, troca uma maior das
   * dele. O valor do que cada um tem muda exatamente o que foi pago. `valor` passa por `ehValor`, e
   * `null` é o dinheiro não controlado, que nunca falta nem muda.
   */
  pagar(valor: number, quemPaga: Moedas | null, quemRecebe: Moedas | null): Pagamento {
    const paga = quemPaga ? this.#separar(quemPaga, valor) : this.#trocar(valor);
    if (!paga) return { ok: false, falta: valor - this.#somar(quemPaga!) };
    const troco = this.#trocar(this.#somar(paga) - valor);
    const recebido = quemRecebe && this.#receber(quemRecebe, paga, troco);
    if (quemRecebe && !recebido) return { ok: false, falta: null };
    return {
      ok: true,
      paga,
      troco,
      quemPaga: quemPaga && this.cadaMoeda((moeda) => quemPaga[moeda]! - paga[moeda]! + troco[moeda]!),
      quemRecebe: recebido,
    };
  }

  /** `null` se são moedas demais para contar. */
  #receber(moedas: Moedas, paga: Moedas, troco: Moedas): Moedas | null {
    const juntas = this.cadaMoeda((moeda) => moedas[moeda]! + paga[moeda]!);
    if (Object.values(juntas).some((quantas) => !Number.isSafeInteger(quantas))) return null;
    const temDoTroco = this.cadaMoeda((moeda) => Math.min(juntas[moeda]!, troco[moeda]!));
    const ficam = this.cadaMoeda((moeda) => juntas[moeda]! - temDoTroco[moeda]!);
    const falta = this.#somar(troco) - this.#somar(temDoTroco);
    // Há sempre o bastante: o que foi pago vale mais que o troco.
    const trocadas = this.#separar(ficam, falta)!;
    const voltam = this.#trocar(this.#somar(trocadas) - falta);
    return this.cadaMoeda((moeda) => ficam[moeda]! - trocadas[moeda]! + voltam[moeda]!);
  }

  /**
   * As moedas com que se paga o valor com o mínimo a mais; `null` se não bastam. Nenhuma sobra: sem a
   * menor delas, faltaria. Por isso, o que elas somam é o valor arredondado para cima em um múltiplo dela.
   */
  #separar(moedas: Moedas, valor: number): Moedas | null {
    for (const menor of this.#daMaiorAMenor.toReversed()) {
      // Cada moeda é múltipla das menores: se dá para somar exatamente isto, as maiores primeiro o acham.
      let resto = Math.ceil(valor / this.#valorDa(menor)) * this.#valorDa(menor);
      const separadas = this.cadaMoeda(() => 0);
      for (const moeda of this.#daMaiorAMenor.slice(0, this.#daMaiorAMenor.indexOf(menor) + 1)) {
        const quantas = Math.min(moedas[moeda]!, Math.floor(resto / this.#valorDa(moeda)));
        separadas[moeda] = quantas;
        resto -= quantas * this.#valorDa(moeda);
      }
      if (resto === 0) return separadas;
    }
    return null;
  }

  /** O valor no menor número de moedas usuais. */
  #trocar(valor: number): Moedas {
    let resto = valor;
    const trocadas = this.cadaMoeda(() => 0);
    for (const moeda of this.#usuais) {
      const quantas = Math.floor(resto / this.#valorDa(moeda));
      trocadas[moeda] = quantas;
      resto -= quantas * this.#valorDa(moeda);
    }
    return trocadas;
  }

  /** O valor de todas juntas. */
  #somar(moedas: Moedas): number {
    return this.#daMaiorAMenor.reduce((soma, moeda) => soma + moedas[moeda]! * this.#valorDa(moeda), 0);
  }

  #valorDa(moeda: string): number {
    return this.#termos[moeda]!.valor;
  }
}
