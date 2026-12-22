/** Para achar pelo nome sem diferenciar maiúsculas, acentos e espaços nas pontas. */
export function contem(texto: string, procurado: string): boolean {
  return simplificar(texto).includes(simplificar(procurado.trim()));
}

function simplificar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}
