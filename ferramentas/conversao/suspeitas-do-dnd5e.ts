import { comSinal, modificador, proficienciaPorDesafio } from "../../src/regras";
import type { Objeto } from "./arquivos";
import type { ItemEscrito } from "./itens";
import { mediaDe } from "./medias";

interface AcaoDeInimigo {
  readonly nome: string;
  readonly ataque?: number;
  readonly salvaguarda?: { readonly cd: number };
}

interface DadosDeInimigo extends Objeto {
  readonly nd: number;
  readonly pv: { readonly media: number; readonly formula?: string };
  readonly atributos: Readonly<Record<string, number>>;
  readonly acoesLendarias?: { readonly opcoes: readonly AcaoDeInimigo[] };
}

/** Um ataque é a proficiência mais um dos modificadores; uma CD, 8 mais isso. */
export function numerosDoInimigo(item: ItemEscrito): readonly string[] {
  if (item.tipo !== "inimigo") return [];
  const inimigo = item.dados as DadosDeInimigo;
  const { nd, pv, atributos, acoesLendarias } = inimigo;
  const achados: string[] = [];
  const suspeitar = (texto: string) => achados.push(texto);
  if (pv.formula && /^\d+d\d+([+-]\d+)?$/.test(pv.formula) && mediaDe(pv.formula) !== pv.media) {
    suspeitar(`dados.pv: a média de ${pv.formula} é ${mediaDe(pv.formula)}, e não ${pv.media}`);
  }
  const bonus = Object.values(atributos).map((valor) => proficienciaPorDesafio(nd) + modificador(valor));
  const possiveis = [...new Set(bonus)].sort((a, b) => a - b);
  const listar = (valores: readonly string[]) => `${valores.slice(0, -1).join(", ")} ou ${valores.at(-1)}`;
  const acoes = ["tracos", "acoes", "acoesBonus", "reacoes"].flatMap(
    (campo) => (inimigo[campo] as AcaoDeInimigo[] | undefined) ?? [],
  );
  for (const { nome, ataque, salvaguarda } of [...acoes, ...(acoesLendarias?.opcoes ?? [])]) {
    if (ataque !== undefined && !possiveis.includes(ataque)) {
      const certos = listar(possiveis.map(comSinal));
      suspeitar(`${nome}: ataque ${comSinal(ataque)}; pelos atributos seria ${certos}`);
    }
    if (salvaguarda && !possiveis.includes(salvaguarda.cd - 8)) {
      const certas = listar(possiveis.map((valor) => String(valor + 8)));
      suspeitar(`${nome}: CD ${salvaguarda.cd}; pelos atributos seria ${certas}`);
    }
  }
  return achados;
}
