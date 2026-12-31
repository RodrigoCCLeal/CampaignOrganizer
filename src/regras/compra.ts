import type { Inventario } from "./inventario";
import { falha, type Falha } from "./resultado";
import {
  transferir,
  type ApoioDaTransferencia,
  type InventariosTransferidos,
} from "./transferencia";
import { ehValor, type Dinheiro, type Quantia } from "./valor-em-moedas";

/** Uma Transferência de itens com pagamento. Em uma compra, os itens estão À venda. */
export interface Compra {
  /** O `id` de quem vende: um Personagem ou, em uma venda a Lojista, também `INVENTARIO_DO_GRUPO`. */
  readonly de: string;
  /** O de quem compra e paga: outro Personagem ou, em uma compra, também `INVENTARIO_DO_GRUPO`. */
  readonly para: string;
  /** A quantidade que passa de cada linha, pelo `id` dela. */
  readonly linhas: Readonly<Record<string, number>>;
  /**
   * O que o Mestre decidiu cobrar no lugar do total, que pode ser zero. Sem ele, vale o total, e um item
   * sem preço o exige.
   */
  readonly valorFinal?: Quantia | null;
}

/** O que a compra faria. Os valores vêm escritos, como "1 po e 2 pp". */
export interface PreviaDaCompra {
  /** A soma dos preços; `null` se falta o de algum item ou se não dá para contar. */
  readonly total: string | null;
  /** Os nomes dos itens escolhidos sem preço. */
  readonly semPreco: readonly string[];
  /** O dinheiro de quem compra; `null` se ele não o controla ou se ainda não há quem compre. */
  readonly tem: string | null;
  /** Quanto custa; `null` se ainda não dá para dizer. O Sistema pode não descontar tudo: veja `paga`. */
  readonly valor: string | null;
  /** Quanto falta a quem compra; `null` se nada falta. */
  readonly falta: string | null;
  /**
   * As moedas que quem compra entrega; `null` se nenhuma, como quando ele não controla o dinheiro ou o
   * Sistema nada desconta.
   */
  readonly paga: string | null;
  /** As que ele recebe de volta; `null` se nenhuma. */
  readonly troco: string | null;
  /** Por que não daria para comprar assim; `null` se dá. */
  readonly recusa: string | null;
}

export interface CompraPreparada {
  readonly previa: PreviaDaCompra;
  readonly mudados: InventariosTransferidos;
}

/**
 * Quanto custa ao todo o que foi escolhido de cada linha, na menor moeda e pelo `id` dela; `null` se não
 * tem preço. As que quem vende não oferece não aparecem.
 */
export type ValoresDasLinhas = Readonly<Record<string, number | null>>;

/** O que muda entre comprar e vender a um Lojista. */
export interface ModoDaCompra {
  /** O que o Mestre está fazendo, para a mensagem. */
  readonly verbo: "comprar" | "vender";
  /** Do valor, quanto sai do dinheiro de quem compra e vai para o de quem vende. */
  readonly quantoDescontar: (valor: number) => number;
}

type Valor = { readonly ok: true; readonly valor: number } | Falha;

/** A prévia e o que a ação faz, no mesmo cálculo. `deQuemCompra` é uma falha se falta um dos dois. */
export function prepararCompra(
  { linhas, valorFinal = null }: Compra,
  deQuemVende: Inventario,
  valores: ValoresDasLinhas,
  deQuemCompra: { readonly ok: true; readonly inventario: Inventario } | Falha,
  apoio: ApoioDaTransferencia,
  { verbo, quantoDescontar }: ModoDaCompra,
): CompraPreparada {
  const { dinheiro, itens } = apoio;
  const escolhidas = deQuemVende.itens.filter(({ id }) => id in linhas);
  const semPreco = escolhidas
    .filter(({ id }) => valores[id] === null)
    .map((linha) => itens.nomeDaLinha(linha));
  const total = somarValores(Object.keys(linhas), valores);
  const aPagar = valorAPagar(total, semPreco, valorFinal, dinheiro);
  const pagamento =
    deQuemCompra.ok && aPagar.ok
      ? dinheiro.pagar(quantoDescontar(aPagar.valor), deQuemCompra.inventario.moedas, deQuemVende.moedas)
      : null;
  const tem = deQuemCompra.ok ? deQuemCompra.inventario.moedas : null;
  const mudados = mudar();
  // Quem não controla o dinheiro não tem o que entregar.
  const deQuemPaga = pagamento?.ok && pagamento.quemPaga ? pagamento : null;
  return {
    previa: {
      total: total === null ? null : dinheiro.escreverValor(total),
      semPreco,
      tem: tem && dinheiro.escreverMoedas(tem),
      valor: aPagar.ok ? dinheiro.escreverValor(aPagar.valor) : null,
      falta: pagamento && !pagamento.ok && pagamento.falta ? dinheiro.escreverValor(pagamento.falta) : null,
      paga: deQuemPaga && dinheiro.escreverSeHa(deQuemPaga.paga),
      troco: deQuemPaga && dinheiro.escreverSeHa(deQuemPaga.troco),
      recusa: mudados.ok ? null : mudados.erro.mensagem,
    },
    mudados,
  };

  function mudar(): InventariosTransferidos {
    if (!deQuemCompra.ok) return deQuemCompra;
    if (Object.keys(linhas).length === 0) return nadaMarcado(verbo);
    const deUsoProprio = escolhidas.find(({ id }) => !(id in valores));
    if (deUsoProprio) return naoEstaAVenda(itens.nomeDaLinha(deUsoProprio));
    const passados = transferir(deQuemVende, deQuemCompra.inventario, { linhas }, apoio);
    if (!passados.ok) return passados;
    if (!aPagar.ok) return aPagar;
    if (!pagamento?.ok) {
      return pagamento?.falta ? dinheiroInsuficiente(dinheiro.escreverValor(pagamento.falta)) : moedasDemais;
    }
    return {
      ok: true,
      origem: { ...passados.origem, moedas: pagamento.quemRecebe },
      destino: { ...passados.destino, moedas: pagamento.quemPaga },
    };
  }
}

/** `null` se falta o preço de algum item ou se a conta não é um valor, como com uma quantidade em branco. */
function somarValores(linhas: readonly string[], valores: ValoresDasLinhas): number | null {
  let soma = 0;
  for (const linha of linhas) {
    const valor = valores[linha] ?? null;
    if (valor === null) return null;
    soma += valor;
  }
  return ehValor(soma) ? soma : null;
}

function valorAPagar(
  total: number | null,
  semPreco: readonly string[],
  final: Quantia | null,
  dinheiro: Dinheiro,
): Valor {
  if (final) {
    const valor = dinheiro.valorDe(final);
    return ehValor(valor) ? { ok: true, valor } : valorInvalido;
  }
  if (semPreco.length > 0) return faltaOPreco(semPreco);
  return total === null ? totalGrandeDemais : { ok: true, valor: total };
}

const nadaMarcado = (verbo: string) => falha("dados-invalidos", `Marque o que ${verbo}.`);
const naoEstaAVenda = (nome: string) => falha("dados-invalidos", `“${nome}” não está À venda.`);
const faltaOPreco = (nomes: readonly string[]) =>
  falha(
    "dados-invalidos",
    `Falta o preço de ${new Intl.ListFormat("pt-BR").format(nomes.map((nome) => `“${nome}”`))}: diga o valor final.`,
  );
const valorInvalido = falha(
  "dados-invalidos",
  "O valor final deve ser um número a partir de 0, sem fração da menor moeda nem grande demais.",
);
const totalGrandeDemais = falha("dados-invalidos", "O total é grande demais: diga o valor final.");
const dinheiroInsuficiente = (falta: string) =>
  falha("dados-invalidos", `Dinheiro insuficiente: falta o valor de ${falta}.`);
const moedasDemais = falha("dados-invalidos", "Quem vende não pode guardar tantas moedas.");
