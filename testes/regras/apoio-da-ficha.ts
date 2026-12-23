import type { FichaCompletaDescrita, ModuloDeRegras, ValorDaFicha } from "../../src/regras";

export function fichaCompletaDe(regras: ModuloDeRegras, id: string): FichaCompletaDescrita {
  const ficha = regras.consultas.ficha(id);
  if (ficha?.tipo !== "completa") throw new Error("Não usa a Ficha completa.");
  return ficha;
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
