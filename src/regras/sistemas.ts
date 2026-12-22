export interface Sistema {
  readonly id: string;
  readonly nome: string;
}

export const sistemas: readonly Sistema[] = [{ id: "dnd5e-2014", nome: "D&D 5e (2014)" }];

export function acharSistema(id: unknown): Sistema | undefined {
  return sistemas.find((sistema) => sistema.id === id);
}
