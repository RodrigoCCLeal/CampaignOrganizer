import type { FichaCompletaDescrita, ModuloDeRegras, ValorDaFicha } from "../../src/regras";

export function fichaCompletaDe(regras: ModuloDeRegras, id: string): FichaCompletaDescrita {
  const ficha = regras.consultas.ficha(id);
  if (ficha?.tipo !== "completa") throw new Error("Não usa a Ficha completa.");
  return ficha;
}

/** O que fica no arquivo do Personagem: para o módulo de regras, só o Sistema sabe o que há nisto. */
export function fichaGuardadaDe(regras: ModuloDeRegras, id: string): any {
  const guardada = regras.consultas.personagem(id)?.fichaCompleta;
  if (!guardada) throw new Error("Não tem uma Ficha completa guardada.");
  return guardada;
}

export function valoresPorChave(ficha: FichaCompletaDescrita): Record<string, ValorDaFicha> {
  const { atributos, pericias, proficiencia, pv, ca, iniciativa, deslocamentos, recursos, ataques, conjuracao } =
    ficha;
  const todos = [
    ...atributos.flatMap(({ valor, modificador, salvaguarda }) => [valor, modificador, salvaguarda]),
    ...pericias,
    proficiencia,
    pv,
    ca,
    iniciativa,
    ...deslocamentos,
    ...recursos.map(({ usos }) => usos),
    ...ataques.flatMap(({ ataque, danos }) => [ataque, ...danos.map(({ valor }) => valor)]),
    ...conjuracao.habilidades.flatMap(({ cd, ataque }) => [cd, ataque]),
    ...conjuracao.espacos.map(({ total }) => total),
    ...conjuracao.limites.map(({ maximo }) => maximo),
  ];
  return Object.fromEntries(todos.map((valor) => [valor.chave, valor]));
}

/**
 * O conteúdo de `personagens.json` como era até a versão 16, em que o Inventário era da Ficha completa.
 * Falta pôr a `versaoDoFormato` e tirar o que ainda não havia nela. Quem não tem Ficha completa fica sem
 * itens, porque não havia onde os guardar.
 */
export function comInventarioNaFicha(conteudo: any): any {
  const passar = ({ inventario, ajusteDePrecos: _, fichaCompleta, ...personagem }: any) => ({
    ...personagem,
    fichaCompleta: fichaCompleta && {
      ...fichaCompleta,
      inventario: inventario.itens,
      moedas: inventario.moedas ?? { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 },
    },
  });
  return {
    ...conteudo,
    personagens: conteudo.personagens.map(passar),
    lixeira: conteudo.lixeira.map((excluido: any) => ({ ...excluido, item: passar(excluido.item) })),
  };
}
