import { moedas } from "./dnd5e";
import { nomeDaLinha } from "./equipados";
import { chavesDe, maiuscula, numero } from "./escrita";
import type { BibliotecaDaFicha } from "./ficha-completa";
import {
  foraDoInventario,
  QUANTIDADE_MAXIMA,
  type Inventario,
  type LinhaDoInventario,
  type Moedas,
} from "./inventario";
import { falha, type Falha } from "./resultado";

/** O que passa de um Inventário para outro. */
export interface OQuePassa {
  /** A quantidade que passa de cada linha, pelo `id` dela. */
  readonly linhas?: Readonly<Record<string, number>>;
  /** Cada tipo passa como está, sem conversão. */
  readonly moedas?: Partial<Moedas>;
}

export interface Transferencia extends OQuePassa {
  /** O `id` de um Personagem ou `INVENTARIO_DO_GRUPO`. */
  readonly de: string;
  readonly para: string;
}

export type InventariosTransferidos =
  | { readonly ok: true; readonly origem: Inventario; readonly destino: Inventario }
  | Falha;

interface Apoio {
  /** Se uma escolha ou um Valor fixado é desta linha do destino. */
  readonly citada: (linha: string) => boolean;
  readonly biblioteca: BibliotecaDaFicha;
  readonly novoId: () => string;
}

/** Como os dois ficam, sem mudar nenhum. */
export function transferir(
  origem: Inventario,
  destino: Inventario,
  { linhas = {}, moedas: dinheiro = {} }: OQuePassa,
  { citada, biblioteca, novoId }: Apoio,
): InventariosTransferidos {
  const marcadas = Object.keys(linhas);
  if (marcadas.length === 0 && Object.values(dinheiro).every((quantas) => quantas === 0)) return nadaMarcado;
  if (marcadas.some((id) => !origem.itens.some((linha) => linha.id === id))) return foraDoInventario;

  const ficam: LinhaDoInventario[] = [];
  const chegam = [...destino.itens];
  for (const linha of origem.itens) {
    const passa = linhas[linha.id];
    if (passa === undefined) {
      ficam.push(linha);
      continue;
    }
    const nome = nomeDaLinha(linha, biblioteca);
    if (!vaiDe(1, passa, linha.quantidade)) return quantidadeInvalida(nome, linha.quantidade);
    if (passa < linha.quantidade) ficam.push({ ...linha, quantidade: linha.quantidade - passa });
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

  const saldo = { ...origem.moedas };
  const recebido = { ...destino.moedas };
  for (const moeda of chavesDe(moedas)) {
    const passa = dinheiro[moeda] ?? 0;
    if (!vaiDe(0, passa, saldo[moeda])) return moedasInvalidas(moedas[moeda], saldo[moeda]);
    saldo[moeda] -= passa;
    recebido[moeda] += passa;
    if (!Number.isSafeInteger(recebido[moeda])) return moedasDemais(moedas[moeda]);
  }
  return {
    ok: true,
    origem: { itens: ficam, moedas: saldo },
    destino: { itens: chegam, moedas: recebido },
  };
}

function vaiDe(minimo: number, valor: number, maximo: number): boolean {
  return Number.isInteger(valor) && valor >= minimo && valor <= maximo;
}

function ehSimples({ equipado, sintonizado }: LinhaDoInventario): boolean {
  return !equipado && !sintonizado;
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

const moedasInvalidas = (nome: string, ha: number) =>
  falha(
    "dados-invalidos",
    ha === 0
      ? `Não há ${nome} neste Inventário.`
      : `“${maiuscula(nome)}” deve ser um número inteiro de 0 a ${numero.format(ha)}.`,
  );

const moedasDemais = (nome: string) =>
  falha("dados-invalidos", `O destino não pode guardar tantas ${nome}.`);
