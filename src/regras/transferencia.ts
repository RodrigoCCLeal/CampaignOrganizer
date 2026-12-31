import type { ItensDoInventario } from "./definicao-de-sistema";
import { maiuscula, numero } from "./escrita";
import {
  ehSemLimite,
  foraDoInventario,
  moedaDeOutroSistema,
  moedasQuebradas,
  QUANTIDADE_MAXIMA,
  type Inventario,
  type LinhaDoInventario,
} from "./inventario";
import { falha, type Falha } from "./resultado";
import type { Dinheiro, Moedas } from "./valor-em-moedas";

/** O que passa de um Inventário para outro. */
export interface OQuePassa {
  /** A quantidade que passa de cada linha, pelo `id` dela. */
  readonly linhas?: Readonly<Record<string, number>>;
  /** Cada tipo passa como está, sem conversão. */
  readonly moedas?: Moedas;
}

export interface Transferencia extends OQuePassa {
  /** O `id` de um Personagem ou `INVENTARIO_DO_GRUPO`. */
  readonly de: string;
  readonly para: string;
}

export type InventariosTransferidos =
  | { readonly ok: true; readonly origem: Inventario; readonly destino: Inventario }
  | Falha;

export interface ApoioDaTransferencia {
  /** Se uma escolha ou um Valor fixado é desta linha do destino. */
  readonly citada: (linha: string) => boolean;
  readonly dinheiro: Dinheiro;
  readonly itens: ItensDoInventario;
  readonly novoId: () => string;
}

/** Como os dois ficam, sem mudar nenhum. */
export function transferir(
  origem: Inventario,
  destino: Inventario,
  { linhas = {}, moedas = {} }: OQuePassa,
  { citada, dinheiro, itens, novoId }: ApoioDaTransferencia,
): InventariosTransferidos {
  const marcadas = Object.keys(linhas);
  if (marcadas.length === 0 && Object.values(moedas).every((quantas) => quantas === 0)) return nadaMarcado;
  if (marcadas.some((id) => !origem.itens.some((linha) => linha.id === id))) return foraDoInventario;
  if (Object.keys(moedas).some((moeda) => !dinheiro.moedas.includes(moeda))) return moedaDeOutroSistema;

  const ficam: LinhaDoInventario[] = [];
  const chegam = [...destino.itens];
  for (const linha of origem.itens) {
    const passa = linhas[linha.id];
    if (passa === undefined) {
      ficam.push(linha);
      continue;
    }
    const nome = itens.nomeDaLinha(linha);
    const semLimite = ehSemLimite(linha);
    const ha = semLimite ? QUANTIDADE_MAXIMA : linha.quantidade;
    if (!vaiDe(1, passa, ha)) return quantidadeInvalida(nome, ha);
    if (semLimite) ficam.push(linha);
    else if (passa < ha) ficam.push({ ...linha, quantidade: ha - passa });
    const indice = chegam.findIndex(
      (outra) => ehSimples(outra) && !citada(outra.id) && saoIguais(outra, linha),
    );
    const igual = chegam[indice];
    if (!igual) {
      chegam.push(linhaQueChega(linha, passa, novoId()));
      continue;
    }
    const quantidade = igual.quantidade + passa;
    if (quantidade > QUANTIDADE_MAXIMA) return passaDoLimite(nome, igual.quantidade);
    chegam[indice] = { ...igual, quantidade };
  }

  // O dinheiro não controlado, `null`, nunca falta nem muda.
  const saldo = origem.moedas && { ...origem.moedas };
  const recebido = destino.moedas && { ...destino.moedas };
  for (const moeda of dinheiro.moedas) {
    const passa = moedas[moeda] ?? 0;
    const ha = saldo?.[moeda] ?? null;
    if (!vaiDe(0, passa, ha ?? Number.MAX_SAFE_INTEGER)) return moedasInvalidas(dinheiro.nomeDe(moeda), ha);
    if (saldo) saldo[moeda]! -= passa;
    if (recebido) recebido[moeda]! += passa;
    if (recebido && !Number.isSafeInteger(recebido[moeda])) return moedasDemais(dinheiro.demaisDe(moeda));
  }
  if (marcadas.length === 0 && !saldo && !recebido) return nadaMudaria;
  return {
    ok: true,
    origem: { itens: ficam, moedas: saldo },
    destino: { itens: chegam, moedas: recebido },
  };
}

/**
 * O que passar para o Inventário ficar vazio. Fica de fora o que não se conta, para o saque não criar
 * nada: o que é sem limite e o dinheiro não controlado.
 */
export function tudoDe({ itens, moedas }: Inventario): Required<OQuePassa> {
  const contados = itens.filter((linha) => !ehSemLimite(linha));
  return {
    linhas: Object.fromEntries(contados.map(({ id, quantidade }) => [id, quantidade])),
    moedas: Object.fromEntries(Object.entries(moedas ?? {}).filter(([, quantas]) => quantas > 0)),
  };
}

function vaiDe(minimo: number, valor: number, maximo: number): boolean {
  return Number.isInteger(valor) && valor >= minimo && valor <= maximo;
}

function ehSimples({ equipado, sintonizado, venda }: LinhaDoInventario): boolean {
  return !equipado && !sintonizado && !venda;
}

function saoIguais(uma: LinhaDoInventario, outra: LinhaDoInventario): boolean {
  return (["item", "nome", "base", "peso"] as const).every((campo) => uma[campo] === outra[campo]);
}

/** Diz campo por campo o que passa. O que é do uso de quem tinha o item fica para trás. */
function linhaQueChega(
  { item, nome, base, peso }: LinhaDoInventario,
  quantidade: number,
  id: string,
): LinhaDoInventario {
  return { id, item, nome, base, peso, quantidade, equipado: false, sintonizado: false };
}

const nadaMarcado = falha("dados-invalidos", "Marque o que passar: itens, dinheiro ou os dois.");

const quantidadeInvalida = (nome: string, ha: number) =>
  falha(
    "dados-invalidos",
    ha === 1
      ? `Só há 1 de “${nome}”.`
      : `A quantidade de “${nome}” deve ser um número inteiro de 1 a ${numero.format(ha)}.`,
  );

const passaDoLimite = (nome: string, ja: number) =>
  falha(
    "dados-invalidos",
    `O destino já tem ${numero.format(ja)} de “${nome}”, e o limite é ${numero.format(QUANTIDADE_MAXIMA)}.`,
  );

const nadaMudaria = falha("dados-invalidos", "Nenhum dos dois controla o dinheiro: nada mudaria.");

/** `ha` é `null` se o dinheiro não é controlado. */
const moedasInvalidas = (nome: string, ha: number | null) =>
  ha === null
    ? moedasQuebradas(nome)
    : falha(
        "dados-invalidos",
        ha === 0
          ? `Não há ${nome} neste Inventário.`
          : `“${maiuscula(nome)}” deve ser um número inteiro de 0 a ${numero.format(ha)}.`,
      );

/** `tantas` como em `Dinheiro.demaisDe`. */
const moedasDemais = (tantas: string) =>
  falha("dados-invalidos", `O destino não pode guardar ${tantas}.`);
