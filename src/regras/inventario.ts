import type { InventarioDoSistema, InventarioNoArquivo, ItensDoInventario } from "./definicao-de-sistema";
import { chavesDe, maiuscula, numero } from "./escrita";
import {
  comCondicao,
  inteiro,
  lista,
  logico,
  medida,
  objeto,
  ouNada,
  problemasDe,
  texto,
  type Regra,
} from "./esquema";
import { falha, type Falha } from "./resultado";
import { identificadorDe } from "./tipos-da-biblioteca";
import type { Dinheiro, Moedas, Quantia } from "./valor-em-moedas";
import { ehIdDeLinha } from "./valor-fixado";

/** Uma linha do Inventário. O mesmo item pode estar em várias, como duas armas +1. */
export interface LinhaDoInventario {
  /** Não muda nem se repete no Inventário: as escolhas e os Valores fixados da Ficha completa a citam. */
  readonly id: string;
  /** O identificador na Biblioteca, que pode não o ter mais; `null` se é só um texto do Mestre. */
  readonly item: string | null;
  /** Só de um texto do Mestre. */
  readonly nome: string | null;
  /**
   * De um item que não diz qual outro ele é, como uma arma +1 do D&D 5e: o identificador do que o Mestre
   * escolheu.
   */
  readonly base: string | null;
  /** O que o Mestre anotou, na medida de carga do Sistema. Só conta se a Biblioteca não disser o peso. */
  readonly peso: number | null;
  readonly quantidade: number;
  /** Vestido, empunhado ou em uso. */
  readonly equipado: boolean;
  readonly sintonizado: boolean;
  /** Presente só se está À venda. */
  readonly venda?: Venda;
}

/** Como um item é oferecido a outros. */
export interface Venda {
  /** O definido pelo Mestre, de uma unidade, na menor moeda; `null` para valer o da Biblioteca. */
  readonly preco: number | null;
  /** Não se conta quantos há. A `quantidade` fica guardada e volta a valer sem isto. */
  readonly semLimite: boolean;
}

/** O que alguém tem. Não conhece a Ficha de ninguém. */
export interface Inventario {
  /** Na ordem em que foram postos. */
  readonly itens: readonly LinhaDoInventario[];
  /** `null` se o dinheiro não é controlado, que é diferente de zero. Só o de um NPC pode não ser. */
  readonly moedas: Moedas | null;
}

export function inventarioVazio({ nenhum }: InventarioNoArquivo["dinheiro"]): Inventario {
  return { itens: [], moedas: nenhum };
}

/** Com que um NPC começa: o dinheiro dele só passa a ser controlado se o Mestre o preencher. */
export const inventarioSemControle: Inventario = { itens: [], moedas: null };

export type InventarioMudado = { readonly ok: true; readonly inventario: Inventario } | Falha;

export type NovoItemDoInventario =
  /** O identificador de um item da Biblioteca, de um dos tipos que o Sistema aceita. */
  | { readonly item: string }
  /** O que não está nela. */
  | { readonly nome: string };

/** Só o que for dado muda. */
export interface MudancaNoInventario {
  readonly quantidade?: number;
  readonly equipado?: boolean;
  readonly sintonizado?: boolean;
  /** Um dos valores de `OpcoesDaFicha.bases`. `null` volta a ser algo por escolher. */
  readonly base?: string | null;
  /** Só do que não é da Biblioteca. */
  readonly nome?: string;
  readonly peso?: number | null;
  /** Deixar de estar À venda tira também o preço e o sem limite. */
  readonly aVenda?: boolean;
  /** De uma unidade, só do que está À venda, sem fração da menor moeda. `null` para valer o da Biblioteca. */
  readonly preco?: Quantia | null;
  /** Só do que está À venda. */
  readonly semLimite?: boolean;
}

export const QUANTIDADE_MAXIMA = 99_999;
const quantidade = inteiro(1, QUANTIDADE_MAXIMA);
const aPartirDeZero = inteiro(0);

/** O que o Sistema confere de um Inventário que veio de um arquivo. */
interface RegrasDoSistema {
  readonly item: Regra;
  readonly base: Regra;
  readonly moedas: Regra;
  readonly idsReservados: readonly string[];
}

/** O que é igual em todos, com o que só o Sistema sabe conferir. */
export function regraDoInventario({ item, base, moedas, idsReservados }: RegrasDoSistema): Regra {
  const idDeLinha = comCondicao<string>(texto, (id) =>
    ehIdDeLinha(id) && !idsReservados.includes(id) ? [] : ["não serve como identificador"],
  );
  const linha = comCondicao<LinhaDoInventario>(
    objeto(
      {
        id: idDeLinha,
        item: ouNada(item),
        nome: ouNada(texto),
        base: ouNada(base),
        peso: ouNada(medida),
        quantidade,
        equipado: logico,
        sintonizado: logico,
      },
      { venda: objeto({ preco: ouNada(aPartirDeZero), semLimite: logico }) },
    ),
    ({ item, nome }) =>
      (item === null) === (nome === null) ? ["deve ter um item ou um nome, e não os dois"] : [],
  );
  const itens = comCondicao<readonly LinhaDoInventario[]>(lista(linha), (linhas) =>
    new Set(linhas.map(({ id }) => id)).size === linhas.length ? [] : ["não pode repetir um identificador"],
  );
  return objeto({ itens, moedas: ouNada(moedas) });
}

/** A regra é montada uma vez só, e não a cada Inventário conferido. */
export function definirInventario(doSistema: Omit<InventarioDoSistema, "regra">): InventarioDoSistema {
  const { tipos, tiposDeBase, idsReservados, dinheiro } = doSistema;
  const regra = regraDoInventario({
    item: identificadorDe(...chavesDe(tipos)),
    base: identificadorDe(...tiposDeBase),
    moedas: dinheiro.regra,
    idsReservados,
  });
  return { ...doSistema, regra };
}

export function ehInventario(valor: unknown, { regra }: InventarioNoArquivo): valor is Inventario {
  return problemasDe(regra, valor).length === 0;
}

/** Só as moedas dadas mudam. O dinheiro que não era controlado passa a ser, a partir de zero. */
export function mudarMoedas(
  inventario: Inventario,
  mudanca: Moedas,
  dinheiro: Dinheiro,
): InventarioMudado {
  if (Object.keys(mudanca).some((moeda) => !dinheiro.moedas.includes(moeda))) return moedaDeOutroSistema;
  const novas = { ...(inventario.moedas ?? dinheiro.nenhum), ...mudanca };
  const errada = dinheiro.moedas.find((moeda) => !serve(aPartirDeZero, novas[moeda]));
  if (errada) return moedasQuebradas(dinheiro.nomeDe(errada));
  return { ok: true, inventario: { ...inventario, moedas: novas } };
}

export function acrescentarAoInventario(
  inventario: Inventario,
  novo: NovoItemDoInventario,
  id: string,
  { tipos }: InventarioDoSistema,
  { tipoDoItem }: ItensDoInventario,
): InventarioMudado {
  let item: string | null = null;
  let nome: string | null = null;
  if ("item" in novo) {
    const tipo = tipoDoItem(novo.item);
    if (!tipo) return foraDaBiblioteca;
    if (!Object.hasOwn(tipos, tipo)) return naoVaiNoInventario(Object.values(tipos));
    item = novo.item;
  } else {
    nome = novo.nome.trim();
    if (!nome) return nomeObrigatorio;
  }
  const linha: LinhaDoInventario = {
    id,
    item,
    nome,
    base: null,
    peso: null,
    quantidade: 1,
    equipado: false,
    sintonizado: false,
  };
  return { ok: true, inventario: { ...inventario, itens: [...inventario.itens, linha] } };
}

export function mudarNoInventario(
  inventario: Inventario,
  id: string,
  mudanca: MudancaNoInventario,
  { dinheiro, medidaDeCarga }: InventarioDoSistema,
  { recusaDoUso }: ItensDoInventario,
): InventarioMudado {
  const atual = inventario.itens.find((linha) => linha.id === id);
  if (!atual) return foraDoInventario;
  const { nome, aVenda: _marca, preco: _preco, semLimite: _semLimite, ...outras } = mudanca;
  if (nome !== undefined && atual.item !== null) return nomeDaBiblioteca;
  const { venda: _venda, ...semVenda } = atual;
  const mudada = mudarVenda(atual.venda, mudanca, dinheiro);
  if (!mudada.ok) return mudada;
  const { venda } = mudada;
  const nova: LinhaDoInventario = {
    ...semVenda,
    ...outras,
    nome: nome === undefined ? atual.nome : nome.trim(),
    ...(venda && { venda }),
  };
  if (nova.nome === "") return nomeObrigatorio;
  if (!serve(quantidade, nova.quantidade)) return quantidadeInvalida;
  if (!serve(ouNada(medida), nova.peso)) return pesoInvalido(medidaDeCarga);
  // O que já estava marcado ou escolhido pode não servir mais; o novo, não.
  const recusa = recusaDoUso(nova, atual);
  if (recusa) return recusa;
  const itens = inventario.itens.map((linha) => (linha === atual ? nova : linha));
  return { ok: true, inventario: { ...inventario, itens } };
}

function mudarVenda(
  atual: Venda | undefined,
  { aVenda = atual !== undefined, preco, semLimite }: MudancaNoInventario,
  dinheiro: Dinheiro,
): { readonly ok: true; readonly venda: Venda | null } | Falha {
  if (!aVenda) return preco || semLimite ? foraDeVenda : { ok: true, venda: null };
  const valor = preco ? dinheiro.valorDe(preco) : preco;
  if (!serve(ouNada(aPartirDeZero), valor ?? null)) return precoInvalido;
  const antes = atual ?? { preco: null, semLimite: false };
  return {
    ok: true,
    venda: {
      preco: valor === undefined ? antes.preco : valor,
      semLimite: semLimite ?? antes.semLimite,
    },
  };
}

export function retirarDoInventario(inventario: Inventario, id: string): InventarioMudado {
  const itens = inventario.itens.filter((linha) => linha.id !== id);
  if (itens.length === inventario.itens.length) return foraDoInventario;
  return { ok: true, inventario: { ...inventario, itens } };
}

export function ehSemLimite({ venda }: LinhaDoInventario): boolean {
  return venda?.semLimite ?? false;
}

/** O que ele cita da Biblioteca. */
export function linksDoInventario({ itens }: Inventario): string[] {
  return itens.flatMap(({ item, base }) => [item, base]).filter((id) => id !== null);
}

function serve(regra: Regra, valor: unknown): boolean {
  return problemasDe(regra, valor).length === 0;
}

const foraDaBiblioteca = falha("item-nao-encontrado", "Este item não está mais na Biblioteca.");
export const foraDoInventario = falha("item-nao-encontrado", "Este item não está mais no inventário.");
export const moedasQuebradas = (nome: string) =>
  falha("dados-invalidos", `“${maiuscula(nome)}” deve ser um número inteiro a partir de 0.`);
const naoVaiNoInventario = (tipos: readonly string[]) =>
  falha(
    "dados-invalidos",
    `Este item não pode ir para o inventário: só ${new Intl.ListFormat("pt-BR").format(tipos)}.`,
  );
export const moedaDeOutroSistema = falha("dados-invalidos", "Esta moeda não é do Sistema da Campanha.");
const nomeObrigatorio = falha("dados-invalidos", "Dê um nome ao item.");
const nomeDaBiblioteca = falha("dados-invalidos", "Este item usa o nome da Biblioteca.");
const foraDeVenda = falha("dados-invalidos", "Só um item À venda tem preço ou pode ser sem limite.");
const precoInvalido = falha(
  "dados-invalidos",
  "O preço deve ser um número a partir de 0, sem fração da menor moeda.",
);
const pesoInvalido = (medida: string) =>
  falha("dados-invalidos", `${medida} deve ser um número a partir de 0.`);
const quantidadeInvalida = falha(
  "dados-invalidos",
  `A quantidade deve ser um número inteiro de 1 a ${numero.format(QUANTIDADE_MAXIMA)}.`,
);
