import type { LembreteDoCombate } from "../../../regras";

export function chaveDoLembrete(lembrete: LembreteDoCombate): string {
  const { participante, tipo, texto } = lembrete;
  if (lembrete.tipo === "teste-de-concentracao") return [participante, tipo, lembrete.teste].join(" ");
  // O texto do teste contra a morte muda a cada resultado, e o lembrete é o mesmo.
  return [participante, tipo, lembrete.tipo === "teste-contra-a-morte" ? "" : texto].join(" ");
}
