/** "Guarda (cópia)", "Guarda (cópia 2)"…, o primeiro livre. */
export function nomeDaCopia(nome: string, usados: Iterable<string>): string {
  const base = nome.replace(/ \(cópia(?: \d+)?\)$/, "");
  const ocupados = new Set(usados);
  let copia = `${base} (cópia)`;
  for (let numero = 2; ocupados.has(copia); numero++) copia = `${base} (cópia ${numero})`;
  return copia;
}
