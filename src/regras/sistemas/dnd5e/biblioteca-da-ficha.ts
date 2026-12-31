import type { Biblioteca } from "../../biblioteca";
import { estadoInicial } from "../../estado-atual";
import type { BibliotecaDaFicha, ItemDoTipo } from "./ficha-completa";
import type { BibliotecaDasFichas } from "../../personagens";
import { foraDaBiblioteca } from "../../resultado";
import { comoItemDoDnd5e, type TipoDoDnd5e } from "./itens";
import { sistema } from "./sistema";

/** Com o que só o próprio Sistema precisa saber. */
export interface BibliotecaDoDnd5e extends BibliotecaDasFichas {
  /** Se a Campanha aberta é deste Sistema. */
  ehDoDnd5e(): boolean;
}

/**
 * A Biblioteca como as Fichas, os Encontros e o Combate do D&D 5e a usam. Em uma Campanha de outro
 * Sistema, não tem nenhum item: os de lá não são os que eles conhecem.
 */
export function bibliotecaDasFichas(
  bibliotecaAtual: () => Biblioteca,
  nomeDoLink: BibliotecaDaFicha["nomeDoLink"],
): BibliotecaDoDnd5e {
  const ehDoDnd5e = () => bibliotecaAtual().sistema === sistema;
  const doDnd5e = () => (ehDoDnd5e() ? bibliotecaAtual() : null);
  const conteudo = (id: string) => {
    const item = doDnd5e()?.conteudo(id);
    return item ? comoItemDoDnd5e(item) : null;
  };
  return {
    ehDoDnd5e,
    conteudo,
    doTipo: <Tipo extends TipoDoDnd5e>(tipo: Tipo) =>
      (doDnd5e()?.itens() ?? [])
        .map(comoItemDoDnd5e)
        .filter((item): item is ItemDoTipo<Tipo> => item.tipo === tipo),
    nomear: (...oQue) => bibliotecaAtual().nomear(...oQue),
    nomeDoLink,
    copiarInimigo(id) {
      const item = conteudo(id);
      if (item?.tipo !== "inimigo") return foraDaBiblioteca;
      const { dados, texto } = item;
      const atribuicao = bibliotecaAtual().atribuicaoDe(id);
      return {
        ok: true,
        ficha: { dados, texto, ...(atribuicao !== null && { atribuicao }), estado: estadoInicial },
      };
    },
  };
}
