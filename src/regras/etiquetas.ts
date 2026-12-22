/** Etiquetas são livres: "Missão" e "missão" são a mesma, e fica a primeira grafia encontrada. */

export function mesmaEtiqueta(a: string, b: string): boolean {
  return chaveDe(a) === chaveDe(b);
}

/** Retira espaços sobrando, vazias e repetidas. */
export function arrumarEtiquetas(etiquetas: Iterable<string>): string[] {
  const porChave = new Map<string, string>();
  for (const etiqueta of etiquetas) {
    const chave = chaveDe(etiqueta);
    if (chave && !porChave.has(chave)) porChave.set(chave, semSobras(etiqueta));
  }
  return [...porChave.values()];
}

function chaveDe(etiqueta: string): string {
  return semSobras(etiqueta).normalize("NFC").toLowerCase();
}

function semSobras(etiqueta: string): string {
  return etiqueta.trim().replace(/\s+/g, " ");
}
