import { todosOsEfeitosEm } from "./caracteristicas";
import type { BibliotecaDoSistema } from "../../definicao-de-sistema";
import { classesConjuradoras } from "../../dnd5e";
import { ESCOLHA_SEM_NOME } from "./efeitos";
import { semRepetir } from "../../escrita";
import { congelar } from "../../imutavel";
import { ehChaveGerada, type ItemGuardado } from "../../tipos-da-biblioteca";
import { cadastro } from "./cadastro";
import { escolhasDeOutros, nomeDaEscolhaEm, temEscolha } from "./formulario-dos-efeitos";
import { camposQueCitam, comoItemDoDnd5e, tipos } from "./itens";

export const biblioteca: BibliotecaDoSistema = {
  tipos,
  nomeDosAtributos: "Atributos",
  camposQueCitam,
  // As magias citam também classes que nenhum Pacote traz.
  nomesConhecidos: { classe: classesConjuradoras },
  completar: comAsListasDasClasses,
  nomearParte: (dados, escolha) => nomeDaEscolhaEm(dados, escolha) ?? ESCOLHA_SEM_NOME,
  // A chave de um Pacote pode ser a mesma em várias classes, e o Personagem já traz a dele.
  usaParteDe: (dados, outro) =>
    escolhasDeOutros(dados)
      .filter(ehChaveGerada)
      .some((escolha) => temEscolha(outro, escolha)),
  cadastro,
};

/** As magias com todas as classes que as têm na lista, também as que as trazem de outro livro. */
function comAsListasDasClasses(guardados: readonly ItemGuardado[]): readonly ItemGuardado[] {
  const itens = guardados.map(comoItemDoDnd5e);
  const classesPorMagia = new Map<string, readonly string[]>();
  for (const item of itens) {
    if (item.tipo !== "classe") continue;
    for (const efeito of todosOsEfeitosEm(item.dados)) {
      if (efeito.tipo !== "lista-de-magias") continue;
      for (const magia of efeito.magias) {
        classesPorMagia.set(magia, [...(classesPorMagia.get(magia) ?? []), item.chave]);
      }
    }
  }
  return itens.map((item) => {
    if (item.tipo !== "magia") return item;
    const outras = classesPorMagia.get(item.chave);
    if (!outras) return item;
    const classes = semRepetir([...item.dados.classes, ...outras]);
    return congelar({ ...item, dados: { ...item.dados, classes } });
  });
}
