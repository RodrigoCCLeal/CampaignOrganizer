import type { TipoDePersonagem } from "../regras";

export const tiposDePersonagem: readonly { valor: TipoDePersonagem; rotulo: string }[] = [
  { valor: "pc", rotulo: "PC" },
  { valor: "npc", rotulo: "NPC" },
];
