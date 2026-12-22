/** Muito mais do que o aplicativo cria. Sem limite, conferir ou mostrar o que veio de fora esgotaria a pilha. */
const PROFUNDIDADE_MAXIMA = 60;

export function temNiveisDemais(valor: unknown, niveis = PROFUNDIDADE_MAXIMA): boolean {
  if (typeof valor !== "object" || valor === null) return false;
  return niveis === 0 || Object.values(valor).some((dentro) => temNiveisDemais(dentro, niveis - 1));
}

/** Todos os textos de um valor, também os nomes dos campos. */
export function* textosEm(valor: unknown): Generator<string> {
  if (typeof valor === "string") yield valor;
  if (typeof valor !== "object" || valor === null) return;
  if (!Array.isArray(valor)) yield* Object.keys(valor);
  for (const dentro of Object.values(valor)) yield* textosEm(dentro);
}

/** O mesmo valor com cada texto, também os nomes dos campos, passado por `trocar`. */
export function trocarTextos(valor: unknown, trocar: (texto: string) => string): unknown {
  if (typeof valor === "string") return trocar(valor);
  if (typeof valor !== "object" || valor === null) return valor;
  if (Array.isArray(valor)) return valor.map((dentro) => trocarTextos(dentro, trocar));
  return Object.fromEntries(
    Object.entries(valor).map(([campo, dentro]) => [trocar(campo), trocarTextos(dentro, trocar)]),
  );
}

/** Se os dois dariam o mesmo JSON, a não ser pela ordem dos campos. */
export function mesmoJson(um: unknown, outro: unknown): boolean {
  return emOrdem(um) === emOrdem(outro);
}

function emOrdem(valor: unknown): string {
  return JSON.stringify(valor, (_, dentro: unknown) =>
    typeof dentro === "object" && dentro !== null && !Array.isArray(dentro)
      ? Object.fromEntries(Object.entries(dentro).sort(([a], [b]) => (a < b ? -1 : 1)))
      : dentro,
  );
}
