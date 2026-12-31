import { opcaoDoItem } from "./sistemas/dnd5e/efeitos-da-ficha";
import type { DadosDeEquipamento } from "./equipamento";
import type { BibliotecaDaFicha } from "./sistemas/dnd5e/ficha-completa";
import type { Opcao } from "./formulario";
import type { LinhaDoInventario } from "./inventario";
import { idNaBiblioteca } from "./tipos-da-biblioteca";
import type { ItemDoDnd5e } from "./sistemas/dnd5e/itens";

type Equipamento = Extract<ItemDoDnd5e, { tipo: "equipamento" }>;
type ItemMagico = Extract<ItemDoDnd5e, { tipo: "item-magico" }>;
export type DadosDeArma = Extract<DadosDeEquipamento, { categoria: "arma" }>;
export type DadosDeArmadura = Extract<DadosDeEquipamento, { categoria: "armadura" }>;

/** Uma arma, armadura ou escudo equipado. */
export interface Peca<Dados = DadosDeArma | DadosDeArmadura> {
  /** O `id` da linha do inventário. */
  readonly linha: string;
  readonly nome: string;
  /** A chave do equipamento, que as proficiências citam. */
  readonly chave: string;
  readonly dados: Dados;
}

/** O que há por trás de uma linha do inventário. `null` no que ela não é ou que está ausente. */
export interface AchadoDaLinha {
  readonly magico: ItemMagico | null;
  readonly equipamento: Equipamento | null;
}

export function acharDaLinha(linha: LinhaDoInventario, biblioteca: BibliotecaDaFicha): AchadoDaLinha {
  const { item: id } = linha;
  const item = id === null ? null : biblioteca.conteudo(id);
  if (item?.tipo === "equipamento") return { magico: null, equipamento: item };
  if (item?.tipo !== "item-magico") return { magico: null, equipamento: null };
  const base = baseDaLinha(linha, item, biblioteca);
  const equipamento = base === null ? null : biblioteca.conteudo(base);
  return { magico: item, equipamento: equipamento?.tipo === "equipamento" ? equipamento : null };
}

/**
 * O identificador do equipamento que o item é; `null` se não é nenhum ou se falta escolher. O
 * item pode ter mudado na Biblioteca depois da escolha: a de uma arma não serve a um anel.
 */
function baseDaLinha(
  { base }: LinhaDoInventario,
  item: ItemMagico,
  biblioteca: BibliotecaDaFicha,
): string | null {
  const { equipamento: chave } = item.dados;
  if (chave !== undefined) return idNaBiblioteca({ tipo: "equipamento", chave });
  const tipo = tipoDeBase(item);
  if (base === null || tipo === null) return null;
  const escolhida = biblioteca.conteudo(base);
  return !escolhida || ehDaCategoria(escolhida, tipo) ? base : null;
}

function ehDaCategoria(item: ItemDoDnd5e, tipo: TipoDeBase): boolean {
  return item.tipo === "equipamento" && item.dados.categoria === tipo;
}

/** A escolhida pelo Mestre, enquanto serve ao item. */
export function baseEscolhida(linha: LinhaDoInventario, biblioteca: BibliotecaDaFicha): string | null {
  const { magico } = acharDaLinha(linha, biblioteca);
  return magico && tipoDeBase(magico) !== null ? baseDaLinha(linha, magico, biblioteca) : null;
}

/** O item ou o equipamento que ele é, se não está na Biblioteca; `null` se nada falta. */
export function acharAusenteDaLinha(
  linha: LinhaDoInventario,
  biblioteca: BibliotecaDaFicha,
): string | null {
  if (linha.item === null) return null;
  const item = biblioteca.conteudo(linha.item);
  if (!item) return linha.item;
  const base = item.tipo === "item-magico" ? baseDaLinha(linha, item, biblioteca) : null;
  return base !== null && !biblioteca.conteudo(base) ? base : null;
}

/** Se o que ele tem de mágico vale: equipado e, se o item pede, sintonizado. */
export function estaAtivo({ equipado, sintonizado }: LinhaDoInventario, { dados }: ItemMagico): boolean {
  return equipado && (sintonizado || dados.sintonizacao === undefined);
}

type TipoDeBase = "arma" | "armadura";

/** De uma arma ou armadura mágica que não diz qual é, o que o Mestre precisa escolher. */
export function tipoDeBase({ dados }: ItemMagico): TipoDeBase | null {
  const { equipamento, tipoDeItem } = dados;
  return equipamento === undefined && (tipoDeItem === "arma" || tipoDeItem === "armadura")
    ? tipoDeItem
    : null;
}

/** O que a linha pode ser; vazio se não há o que escolher. */
export function escolherBases(
  linha: LinhaDoInventario,
  biblioteca: BibliotecaDaFicha,
): readonly Opcao<string>[] {
  const { magico } = acharDaLinha(linha, biblioteca);
  const tipo = magico && tipoDeBase(magico);
  if (!tipo) return [];
  const opcoes = biblioteca
    .doTipo("equipamento")
    .filter((item) => ehDaCategoria(item, tipo))
    .map(opcaoDoItem);
  // A escolhida entra mesmo que não esteja na Biblioteca, para a tela a mostrar.
  const base = baseEscolhida(linha, biblioteca);
  if (base === null || opcoes.some(({ valor }) => valor === base)) return opcoes;
  return [{ valor: base, rotulo: biblioteca.nomeDoLink(base) }, ...opcoes];
}

/** Como a Ficha a chama: uma arma ou armadura, pelo nome que ela tem em uso. */
export function nomeDaLinha(linha: LinhaDoInventario, biblioteca: BibliotecaDaFicha): string {
  if (linha.item === null) return linha.nome ?? "";
  const { magico, equipamento } = acharDaLinha(linha, biblioteca);
  return equipamento ? nomeDaPeca(magico, equipamento.nome) : biblioteca.nomeDoLink(linha.item);
}

/** As armas, armaduras e escudos equipados, na ordem do inventário. */
export function acharPecas(
  itens: readonly LinhaDoInventario[],
  biblioteca: BibliotecaDaFicha,
): readonly Peca[] {
  return itens.flatMap((linha) => {
    if (!linha.equipado) return [];
    const { magico, equipamento } = acharDaLinha(linha, biblioteca);
    if (!equipamento) return [];
    const { chave, nome, dados } = equipamento;
    if (dados.categoria !== "arma" && dados.categoria !== "armadura") return [];
    return [{ linha: linha.id, nome: nomeDaPeca(magico, nome), chave, dados }];
  });
}

/** Um item mágico que já é um só equipamento tem nome próprio; um genérico, como o +1, não o diz. */
function nomeDaPeca(magico: ItemMagico | null, equipamento: string): string {
  if (!magico) return equipamento;
  return magico.dados.equipamento === undefined ? `${equipamento} (${magico.nome})` : magico.nome;
}

/** O que o Personagem veste e empunha. */
export interface EmUso {
  readonly armadura: Peca<DadosDeArmadura> | null;
  readonly escudo: Peca<DadosDeArmadura> | null;
  readonly armas: readonly Peca<DadosDeArma>[];
  /** As linhas de armaduras e escudos equipados a mais: nada do que dão conta. */
  readonly foraDeUso: ReadonlySet<string>;
}

/**
 * Só uma armadura e um escudo valem por vez: os que dão a maior CA e, no empate, os primeiros.
 * `medirCA` devolve `null` se ainda não dá para calculá-la.
 */
export function escolherEmUso(
  pecas: readonly Peca[],
  medirCA: (emUso: EmUso) => number | null,
): EmUso {
  const vestidas = pecas.filter(ehArmadura);
  const armaduras = vestidas.filter(({ dados }) => dados.armadura !== "escudo");
  const escudos = vestidas.filter(({ dados }) => dados.armadura === "escudo");
  const usar = (armadura: Peca<DadosDeArmadura> | null, escudo: Peca<DadosDeArmadura> | null): EmUso => ({
    armadura,
    escudo,
    armas: pecas.filter(ehArma),
    foraDeUso: new Set(
      vestidas.filter((peca) => peca !== armadura && peca !== escudo).map(({ linha }) => linha),
    ),
  });
  const melhorEntre = (
    candidatas: readonly Peca<DadosDeArmadura>[],
    com: (peca: Peca<DadosDeArmadura>) => EmUso,
  ): Peca<DadosDeArmadura> | null => {
    if (candidatas.length < 2) return candidatas[0] ?? null;
    return candidatas
      .map((peca) => ({ peca, ca: medirCA(com(peca)) ?? Infinity }))
      .reduce((melhor, outra) => (outra.ca > melhor.ca ? outra : melhor)).peca;
  };
  const armadura = melhorEntre(armaduras, (peca) => usar(peca, escudos[0] ?? null));
  return usar(armadura, melhorEntre(escudos, (peca) => usar(armadura, peca)));
}

function ehArma(peca: Peca): peca is Peca<DadosDeArma> {
  return peca.dados.categoria === "arma";
}

function ehArmadura(peca: Peca): peca is Peca<DadosDeArmadura> {
  return peca.dados.categoria === "armadura";
}
