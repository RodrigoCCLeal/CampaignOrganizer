import type { EstadoDescrito } from "../../../regras";

/** Como "PV 12 de 20 + 5 temporários". */
export function escreverPv({ pvAtuais, pvMaximos, pvTemporarios }: EstadoDescrito): string {
  const atuais = pvAtuais ?? "—";
  const temporarios = pvTemporarios > 0 ? ` + ${pvTemporarios} temporários` : "";
  return `PV ${pvMaximos === null ? atuais : `${atuais} de ${pvMaximos}`}${temporarios}`;
}
