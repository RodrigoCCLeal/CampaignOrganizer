/** Para achar pelo nome sem diferenciar maiúsculas, acentos e espaços nas pontas. */
export function contem(texto: string, procurado: string): boolean {
  return simplificar(texto).includes(simplificar(procurado.trim()));
}

/**
 * Quão perto o nome está do procurado, para ordenar sugestões: 0 se começa por
 * ele, 1 se uma das palavras começa, 2 se só o contém e `null` se não o contém.
 */
export function proximidade(nome: string, procurado: string): 0 | 1 | 2 | null {
  const onde = simplificar(nome);
  const busca = simplificar(procurado.trim());
  if (onde.startsWith(busca)) return 0;
  if (onde.includes(` ${busca}`)) return 1;
  return onde.includes(busca) ? 2 : null;
}

export function simplificar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}
