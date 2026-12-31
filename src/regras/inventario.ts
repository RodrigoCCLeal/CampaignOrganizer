import { moedas, type Moeda } from "./dnd5e";
import { escolherBases } from "./equipados";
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
import type { BibliotecaDaFicha } from "./sistemas/dnd5e/ficha-completa";
import { falha, type Falha } from "./resultado";
import { identificadorDe } from "./tipos-da-biblioteca";
import { valorDe, type Quantia } from "./valor-em-moedas";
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
   * De um item mágico que não diz qual equipamento é, como uma arma +1: o identificador da
   * arma, armadura ou escudo que o Mestre escolheu.
   */
  readonly base: string | null;
  /** O que o Mestre anotou, em quilogramas. Só conta se a Biblioteca não disser o peso. */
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

export type Moedas = Readonly<Record<Moeda, number>>;

export const semMoedas: Moedas = { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 };

/** O que alguém tem. Não conhece a Ficha de ninguém. */
export interface Inventario {
  /** Na ordem em que foram postos. */
  readonly itens: readonly LinhaDoInventario[];
  /** `null` se o dinheiro não é controlado, que é diferente de zero. Só o de um NPC pode não ser. */
  readonly moedas: Moedas | null;
}

export const inventarioVazio: Inventario = { itens: [], moedas: semMoedas };

/** Com que um NPC começa: o dinheiro dele só passa a ser controlado se o Mestre o preencher. */
export const inventarioSemControle: Inventario = { itens: [], moedas: null };

export type InventarioMudado = { readonly ok: true; readonly inventario: Inventario } | Falha;

export type NovoItemDoInventario =
  /** O identificador de um equipamento ou item mágico da Biblioteca. */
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

/**
 * Com quantos itens um Personagem pode se sintonizar, sem os Efeitos que o aumentam. Passar dele só é
 * avisado.
 */
export const LIMITE_DE_SINTONIZACAO = 3;

export const QUANTIDADE_MAXIMA = 99_999;
const quantidade = inteiro(1, QUANTIDADE_MAXIMA);
const dinheiro = inteiro(0);

const idDeLinha: Regra = comCondicao<string>(texto, (id) =>
  ehIdDeLinha(id) ? [] : ["não serve como identificador"],
);

const regraDosItens = comCondicao<readonly LinhaDoInventario[]>(
  lista(
    comCondicao<LinhaDoInventario>(
      objeto(
        {
          id: idDeLinha,
          item: ouNada(identificadorDe("equipamento", "item-magico")),
          nome: ouNada(texto),
          base: ouNada(identificadorDe("equipamento")),
          peso: ouNada(medida),
          quantidade,
          equipado: logico,
          sintonizado: logico,
        },
        { venda: objeto({ preco: ouNada(dinheiro), semLimite: logico }) },
      ),
      ({ item, nome }) =>
        (item === null) === (nome === null) ? ["deve ter um item ou um nome, e não os dois"] : [],
    ),
  ),
  (linhas) =>
    new Set(linhas.map(({ id }) => id)).size === linhas.length ? [] : ["não pode repetir um identificador"],
);

const regraDasMoedas = objeto(
  Object.fromEntries(chavesDe(moedas).map((moeda) => [moeda, dinheiro])),
);

const regraDoInventario = objeto({ itens: regraDosItens, moedas: ouNada(regraDasMoedas) });

export function ehInventario(valor: unknown): valor is Inventario {
  return problemasDe(regraDoInventario, valor).length === 0;
}

/** Só as moedas dadas mudam. O dinheiro que não era controlado passa a ser, a partir de zero. */
export function mudarMoedas(inventario: Inventario, mudanca: Partial<Moedas>): InventarioMudado {
  const novas = { ...(inventario.moedas ?? semMoedas), ...mudanca };
  const errada = chavesDe(moedas).find((moeda) => !serve(dinheiro, novas[moeda]));
  if (errada) return moedasQuebradas(moedas[errada]);
  return { ok: true, inventario: { ...inventario, moedas: novas } };
}

export function acrescentarAoInventario(
  inventario: Inventario,
  novo: NovoItemDoInventario,
  id: string,
  biblioteca: BibliotecaDaFicha,
): InventarioMudado {
  let item: string | null = null;
  let nome: string | null = null;
  if ("item" in novo) {
    const achado = biblioteca.conteudo(novo.item);
    if (!achado) return foraDaBiblioteca;
    if (!vaiNoInventario(achado)) return naoVaiNoInventario;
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

export function vaiNoInventario({ tipo }: { readonly tipo: string }): boolean {
  return tipo === "equipamento" || tipo === "item-magico";
}

export function mudarNoInventario(
  inventario: Inventario,
  id: string,
  mudanca: MudancaNoInventario,
  biblioteca: BibliotecaDaFicha,
): InventarioMudado {
  const atual = inventario.itens.find((linha) => linha.id === id);
  if (!atual) return foraDoInventario;
  const { nome, aVenda: _marca, preco: _preco, semLimite: _semLimite, ...outras } = mudanca;
  if (nome !== undefined && atual.item !== null) return nomeDaBiblioteca;
  const { venda: _venda, ...semVenda } = atual;
  const mudada = mudarVenda(atual.venda, mudanca);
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
  if (!serve(ouNada(medida), nova.peso)) return pesoInvalido;
  // O que já estava marcado ou escolhido pode não servir mais; o novo, não.
  if (nova.sintonizado && !atual.sintonizado) {
    const item = nova.item === null ? null : biblioteca.conteudo(nova.item);
    if (item?.tipo !== "item-magico" || !item.dados.sintonizacao) return semSintonizacao;
  }
  if (nova.base !== null && nova.base !== atual.base) {
    if (!escolherBases(atual, biblioteca).some(({ valor }) => valor === nova.base)) return baseInvalida;
  }
  const itens = inventario.itens.map((linha) => (linha === atual ? nova : linha));
  return { ok: true, inventario: { ...inventario, itens } };
}

function mudarVenda(
  atual: Venda | undefined,
  { aVenda = atual !== undefined, preco, semLimite }: MudancaNoInventario,
): { readonly ok: true; readonly venda: Venda | null } | Falha {
  if (!aVenda) return preco || semLimite ? foraDeVenda : { ok: true, venda: null };
  const valor = preco ? valorDe(preco) : preco;
  if (!serve(ouNada(dinheiro), valor ?? null)) return precoInvalido;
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
const naoVaiNoInventario = falha(
  "dados-invalidos",
  "Este item não pode ir para o inventário: só equipamentos e itens mágicos.",
);
const nomeObrigatorio = falha("dados-invalidos", "Dê um nome ao item.");
const nomeDaBiblioteca = falha("dados-invalidos", "Este item usa o nome da Biblioteca.");
const semSintonizacao = falha("dados-invalidos", "Este item não precisa de sintonização.");
const baseInvalida = falha("dados-invalidos", "Este item não pode ser o equipamento escolhido.");
const foraDeVenda = falha("dados-invalidos", "Só um item À venda tem preço ou pode ser sem limite.");
const precoInvalido = falha(
  "dados-invalidos",
  "O preço deve ser um número a partir de 0, sem fração da menor moeda.",
);
const pesoInvalido = falha("dados-invalidos", "O peso deve ser um número a partir de 0.");
const quantidadeInvalida = falha(
  "dados-invalidos",
  `A quantidade deve ser um número inteiro de 1 a ${numero.format(QUANTIDADE_MAXIMA)}.`,
);
