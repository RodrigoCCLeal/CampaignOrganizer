/** Para achar pelo nome sem diferenciar maiúsculas, acentos e espaços nas pontas. */
export function contem(texto: string, procurado: string): boolean {
  return simplificar(texto).includes(simplificar(procurado.trim()));
}

/**
 * Quão perto o nome está do procurado, para ordenar o que se acha: 0 se é igual, 1 se começa
 * por ele, 2 se uma das outras palavras começa, 3 se só o contém e `null` se não o contém.
 */
export function proximidade(nome: string, procurado: string): Proximidade | null {
  return maisProxima([simplificar(nome)], simplificar(procurado.trim()));
}

type Proximidade = 0 | 1 | 2 | 3;

/**
 * Os que têm a busca em um dos nomes, dos mais próximos aos menos e, entre iguais nisso, na ordem
 * em que vieram. Para muitos a cada tecla: os nomes já passaram por `simplificar`.
 */
export function acharPelosNomes<T extends { readonly nomesParaBusca: readonly string[] }>(
  onde: readonly T[],
  busca: string,
): readonly T[] {
  const procurado = simplificar(busca.trim());
  const porProximidade: Record<Proximidade, T[]> = { 0: [], 1: [], 2: [], 3: [] };
  for (const este of onde) {
    const proximidade = maisProxima(este.nomesParaBusca, procurado);
    if (proximidade !== null) porProximidade[proximidade].push(este);
  }
  return Object.values(porProximidade).flat();
}

/** A do nome mais próximo. */
function maisProxima(nomes: readonly string[], busca: string): Proximidade | null {
  let menor: Proximidade | null = null;
  for (const nome of nomes) {
    const esta = proximidadeSimples(nome, busca);
    if (esta !== null && (menor === null || esta < menor)) menor = esta;
  }
  return menor;
}

function proximidadeSimples(nome: string, busca: string): Proximidade | null {
  let onde = nome.indexOf(busca);
  if (onde === -1) return null;
  if (onde === 0) return nome.length === busca.length ? 0 : 1;
  for (; onde !== -1; onde = nome.indexOf(busca, onde + 1)) {
    if (!letraOuNumero.test(nome[onde - 1]!)) return 2;
  }
  return 3;
}

const letraOuNumero = /[\p{L}\p{N}]/u;

export function simplificar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}
