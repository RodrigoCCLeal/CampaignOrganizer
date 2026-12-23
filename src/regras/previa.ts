/** Algo que uma ação ainda por confirmar mudaria, como "PV", de "10 de 44" para "25 de 44". */
export interface MudancaPrevista {
  readonly nome: string;
  readonly antes: string;
  readonly depois: string;
}
