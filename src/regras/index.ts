/**
 * Interface pública do módulo de regras. A interface gráfica e os testes usam
 * só o que é exportado aqui.
 */

export interface Aplicativo {
  readonly nome: string;
}

export interface Consultas {
  aplicativo(): Aplicativo;
}

export interface ModuloDeRegras {
  readonly consultas: Consultas;
}

export function criarModuloDeRegras(): ModuloDeRegras {
  return {
    consultas: {
      aplicativo: () => ({ nome: "Campaign Organizer" }),
    },
  };
}
