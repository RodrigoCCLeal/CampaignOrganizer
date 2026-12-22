export function congelar<T extends object>(dados: T): T {
  for (const valor of Object.values(dados)) {
    if (typeof valor === "object" && valor !== null) congelar(valor);
  }
  return Object.freeze(dados);
}
