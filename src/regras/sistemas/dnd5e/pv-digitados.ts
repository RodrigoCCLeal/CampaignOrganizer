import { NIVEL_MAXIMO } from "../../dnd5e";
import { comCondicao, inteiro, lista, objeto } from "../../esquema";
import { identificadorDe } from "../../tipos-da-biblioteca";

/** O que o dado de vida deu em um nível, no lugar da média e sem o modificador de Constituição. */
export interface PvDigitado {
  /** O dado é o dela: com outra classe, este valor não conta, mas volta com ela. */
  readonly classe: string;
  /** Do 2º em diante: o 1º é sempre o dado inteiro. */
  readonly nivel: number;
  readonly valor: number;
}

export const regraDosPvDigitados = comCondicao<readonly PvDigitado[]>(
  lista(objeto({ classe: identificadorDe("classe"), nivel: inteiro(2, NIVEL_MAXIMO), valor: inteiro(1) })),
  (digitados) =>
    new Set(digitados.map(({ classe, nivel }) => `${classe}|${nivel}`)).size === digitados.length
      ? []
      : ["não pode repetir um nível da mesma classe"],
);

/** `null` volta à média. */
export function anotarPv(
  digitados: readonly PvDigitado[],
  classe: string,
  nivel: number,
  valor: number | null,
): readonly PvDigitado[] {
  const outros = digitados.filter((outro) => outro.classe !== classe || outro.nivel !== nivel);
  return valor === null ? outros : [...outros, { classe, nivel, valor }];
}
