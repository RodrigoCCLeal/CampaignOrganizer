import { foraDaBiblioteca, type Biblioteca } from "../../biblioteca";
import { estadoInicial } from "../../estado-atual";
import type { BibliotecaDaFicha, ItemDoTipo } from "../../ficha-completa";
import type { BibliotecaDasFichas } from "../../personagens";
import { dnd5e } from "./definicao";
import { comoItemDoDnd5e, type TipoDoDnd5e } from "./itens";

/**
 * A Biblioteca como as Fichas, os Encontros e o Combate do D&D 5e a usam. Em uma Campanha de outro
 * Sistema, não tem nenhum item: os de lá não são os que eles conhecem.
 */
export function bibliotecaDasFichas(
  bibliotecaAtual: () => Biblioteca,
  nomeDoLink: BibliotecaDaFicha["nomeDoLink"],
): BibliotecaDasFichas {
  const doDnd5e = () => {
    const biblioteca = bibliotecaAtual();
    return biblioteca.sistema === dnd5e.sistema ? biblioteca : null;
  };
  const conteudo = (id: string) => {
    const item = doDnd5e()?.conteudo(id);
    return item ? comoItemDoDnd5e(item) : null;
  };
  return {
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
