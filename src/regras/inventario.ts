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
import type { BibliotecaDaFicha, FichaCompleta, FichaMudada } from "./ficha-completa";
import { falha } from "./resultado";
import { identificadorDe } from "./tipos-da-biblioteca";
import { ehIdDeLinha, semFixadosDaLinha } from "./valor-fixado";

/** Uma linha do inventário. O mesmo item pode estar em várias, como duas armas +1. */
export interface LinhaDoInventario {
  /** Não muda nem se repete na Ficha: as escolhas e os Valores fixados da linha a citam. */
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
}

export type Moedas = Readonly<Record<Moeda, number>>;

export const semMoedas: Moedas = { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 };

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
}

/**
 * Com quantos itens um Personagem pode se sintonizar, sem os Efeitos que o aumentam. Passar dele só é
 * avisado.
 */
export const LIMITE_DE_SINTONIZACAO = 3;

const QUANTIDADE_MAXIMA = 99_999;
const quantidade = inteiro(1, QUANTIDADE_MAXIMA);
const dinheiro = inteiro(0);

const idDeLinha: Regra = comCondicao<string>(texto, (id) =>
  ehIdDeLinha(id) ? [] : ["não serve como identificador"],
);

export const regraDoInventario = comCondicao<readonly LinhaDoInventario[]>(
  lista(
    comCondicao<LinhaDoInventario>(
      objeto({
        id: idDeLinha,
        item: ouNada(identificadorDe("equipamento", "item-magico")),
        nome: ouNada(texto),
        base: ouNada(identificadorDe("equipamento")),
        peso: ouNada(medida),
        quantidade,
        equipado: logico,
        sintonizado: logico,
      }),
      ({ item, nome }) =>
        (item === null) === (nome === null) ? ["deve ter um item ou um nome, e não os dois"] : [],
    ),
  ),
  (linhas) =>
    new Set(linhas.map(({ id }) => id)).size === linhas.length ? [] : ["não pode repetir um identificador"],
);

export const regraDasMoedas = objeto(
  Object.fromEntries(chavesDe(moedas).map((moeda) => [moeda, dinheiro])),
);

export function problemaDasMoedas(quais: Moedas): string | null {
  const errada = chavesDe(moedas).find((moeda) => !serve(dinheiro, quais[moeda]));
  return errada ? `“${maiuscula(moedas[errada])}” deve ser um número inteiro a partir de 0.` : null;
}

export function acrescentarAoInventario(
  ficha: FichaCompleta,
  novo: NovoItemDoInventario,
  id: string,
  biblioteca: BibliotecaDaFicha,
): FichaMudada {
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
  return { ok: true, ficha: { ...ficha, inventario: [...ficha.inventario, linha] } };
}

export function vaiNoInventario({ tipo }: { readonly tipo: string }): boolean {
  return tipo === "equipamento" || tipo === "item-magico";
}

export function mudarNoInventario(
  ficha: FichaCompleta,
  id: string,
  mudanca: MudancaNoInventario,
  biblioteca: BibliotecaDaFicha,
): FichaMudada {
  const atual = ficha.inventario.find((linha) => linha.id === id);
  if (!atual) return foraDoInventario;
  const { nome, ...outras } = mudanca;
  if (nome !== undefined && atual.item !== null) return nomeDaBiblioteca;
  const nova: LinhaDoInventario = {
    ...atual,
    ...outras,
    nome: nome === undefined ? atual.nome : nome.trim(),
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
  const inventario = ficha.inventario.map((linha) => (linha === atual ? nova : linha));
  return { ok: true, ficha: { ...ficha, inventario } };
}

/** Com a linha saem as escolhas e os Valores fixados dela, que não teriam como voltar a valer. */
export function retirarDoInventario(ficha: FichaCompleta, id: string): FichaMudada {
  if (!ficha.inventario.some((linha) => linha.id === id)) return foraDoInventario;
  return {
    ok: true,
    ficha: {
      ...ficha,
      inventario: ficha.inventario.filter((linha) => linha.id !== id),
      decisoes: ficha.decisoes.filter(({ linha }) => linha !== id),
      fixados: semFixadosDaLinha(ficha.fixados, id),
    },
  };
}

/** O que ele cita da Biblioteca. */
export function linksDoInventario(inventario: readonly LinhaDoInventario[]): string[] {
  return inventario.flatMap(({ item, base }) => [item, base]).filter((id) => id !== null);
}

function serve(regra: Regra, valor: unknown): boolean {
  return problemasDe(regra, valor).length === 0;
}

const foraDaBiblioteca = falha("item-nao-encontrado", "Este item não está mais na Biblioteca.");
const foraDoInventario = falha("item-nao-encontrado", "Este item não está mais no inventário.");
const naoVaiNoInventario = falha(
  "dados-invalidos",
  "Este item não pode ir para o inventário: só equipamentos e itens mágicos.",
);
const nomeObrigatorio = falha("dados-invalidos", "Dê um nome ao item.");
const nomeDaBiblioteca = falha("dados-invalidos", "Este item usa o nome da Biblioteca.");
const semSintonizacao = falha("dados-invalidos", "Este item não precisa de sintonização.");
const baseInvalida = falha("dados-invalidos", "Este item não pode ser o equipamento escolhido.");
const pesoInvalido = falha("dados-invalidos", "O peso deve ser um número a partir de 0.");
const quantidadeInvalida = falha(
  "dados-invalidos",
  `A quantidade deve ser um número inteiro de 1 a ${numero.format(QUANTIDADE_MAXIMA)}.`,
);
