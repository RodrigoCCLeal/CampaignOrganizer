/** Como o D&D 5e lê os dados: o d20, a vantagem e a desvantagem, e o dano. */
import type { RolagensDoSistema } from "../../definicao-de-sistema";
import type { TipoDeDano } from "../../dnd5e";
import { falha } from "../../resultado";
import type { Formula, GrupoDeDados, RolagemDisponivel } from "../../rolagens";

export type ModoDoDnd5e = "normal" | "vantagem" | "desvantagem";

export interface DanoParaRolar extends RolagemDisponivel {
  readonly tipo: TipoDeDano;
}

/** Um d20 e o bônus dele, como em um ataque, uma perícia ou uma salvaguarda. */
export function testeCom(bonus: number): Formula {
  return { grupos: [{ quantidade: 1, faces: 20, sinal: 1 }], bonus };
}

export const rolagens: RolagensDoSistema = {
  modos: {
    legenda: "Próximas rolagens de d20",
    opcoes: [
      {
        valor: "vantagem",
        rotulo: "Vantagem",
        noResultado: "Com vantagem",
        semEfeito: "Sem vantagem: ela vale só para um d20.",
      },
      {
        valor: "desvantagem",
        rotulo: "Desvantagem",
        noResultado: "Com desvantagem",
        semEfeito: "Sem desvantagem: ela vale só para um d20.",
      },
    ],
  },
  aceitaModos({ grupos }) {
    const comD20 = grupos.filter(({ faces }) => faces === 20);
    return comD20.length === 1 && ehD20(comD20[0]!);
  },
  modoRecusado: falha("dados-invalidos", "Vantagem e desvantagem valem só para uma rolagem com um só d20."),
  lerGrupo(grupo, modo) {
    if (modo === "normal" || !ehD20(grupo)) return null;
    return {
      campos: ["1º", "2º"].map((ordem) => ({ rotulo: `${ordem} d20`, minimo: 1, maximo: 20 })),
      ler(obter) {
        const [primeiro, segundo] = [obter(), obter()];
        const valeOPrimeiro = modo === "vantagem" ? primeiro >= segundo : primeiro <= segundo;
        return [
          { valor: primeiro, vale: valeOPrimeiro },
          { valor: segundo, vale: !valeOPrimeiro },
        ];
      },
    };
  },
  totalizar(soma, { ehDano = false }) {
    return ehDano && soma < 0
      ? { total: 0, aviso: "O dano nunca fica abaixo de 0." }
      : { total: soma, aviso: null };
  },
};

function ehD20({ quantidade, faces, sinal }: GrupoDeDados): boolean {
  return quantidade === 1 && faces === 20 && sinal > 0;
}
