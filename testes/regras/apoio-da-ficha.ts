import type { FichaCompletaDescrita, ModuloDeRegras, ValorDaFicha } from "../../src/regras";

export function fichaCompletaDe(regras: ModuloDeRegras, id: string): FichaCompletaDescrita {
  const ficha = regras.consultas.ficha(id);
  if (ficha?.tipo !== "completa") throw new Error("Não usa a Ficha completa.");
  return ficha;
}

export function valoresPorChave(ficha: FichaCompletaDescrita): Record<string, ValorDaFicha> {
  const { atributos, pericias, proficiencia, pv, ca, iniciativa, deslocamentos, recursos, ataques } =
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
  ];
  return Object.fromEntries(todos.map((valor) => [valor.chave, valor]));
}
