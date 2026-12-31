import type { DecisaoDescrita } from "./descricao-da-ficha";
import type { EscolhaDaFicha } from "./efeitos-da-ficha";
import { chavesDe } from "../../escrita";
import type { FichaCompleta } from "./ficha-completa";

/** Os passos da criação guiada, na ordem em que são apresentados. O nível é escolhido com a classe. */
const passos = {
  raca: "Raça",
  classe: "Classe",
  atributos: "Atributos",
  antecedente: "Antecedente",
  pericias: "Perícias",
  equipamento: "Equipamento",
  magias: "Magias",
} as const;
export type ChaveDoPasso = keyof typeof passos;

/** Algo por fazer na Ficha e o passo em que se faz. */
export interface Pendencia {
  readonly passo: ChaveDoPasso;
  readonly texto: string;
}

export interface PassoDaCriacao {
  readonly passo: ChaveDoPasso;
  readonly nome: string;
  readonly situacao:
    | "pronto"
    /** Tem algo por escolher. */
    | "falta"
    /** O que há nele depende de outro passo, que ainda tem algo por escolher. */
    | "espera";
  /** As deste passo, com o mesmo texto que têm em `FichaCompletaDescrita.pendencias`. */
  readonly pendencias: readonly string[];
  /** Por que não há o que escolher nele, ou por que ainda pode haver mais. */
  readonly aviso: string | null;
  /** As que os Efeitos pedem até o nível atual, na ordem dos níveis. */
  readonly decisoes: readonly DecisaoDescrita[];
}

/** As perícias e as magias têm passo próprio, venham de onde vierem; o resto fica com quem o pede. */
export function passoDaEscolha({ alvo, raiz, dono }: EscolhaDaFicha): ChaveDoPasso {
  if (alvo.linha !== undefined) return "equipamento";
  if (raiz?.entre.de === "pericias" || raiz?.entre.de === "magias") return raiz.entre.de;
  switch (dono) {
    case "raca":
    case "sub-raca":
      return "raca";
    case "classe":
    case "subclasse":
      return "classe";
    case "antecedente":
      return "antecedente";
    case "item-magico":
      return "equipamento";
  }
}

interface OQueHaNaFicha {
  readonly ficha: Pick<FichaCompleta, "classe" | "nivel" | "antecedente">;
  readonly faltaSubclasse: boolean;
  readonly pendencias: readonly Pendencia[];
  readonly decisoes: readonly { readonly passo: ChaveDoPasso; readonly decisao: DecisaoDescrita }[];
  /** Por que não há nada a fazer em um passo, mesmo com tudo o que ele espera escolhido. */
  readonly vazios: Partial<Record<ChaveDoPasso, string>>;
}

export function montarPassos({
  ficha,
  faltaSubclasse,
  pendencias,
  decisoes,
  vazios,
}: OQueHaNaFicha): readonly PassoDaCriacao[] {
  const classe = ficha.classe === null ? ["a classe"] : [];
  const nivel = ficha.nivel === null ? ["o nível"] : [];
  const antecedente = ficha.antecedente === null ? ["o antecedente"] : [];
  const subclasse = faltaSubclasse ? ["a subclasse"] : [];
  const dependeDe: Partial<Record<ChaveDoPasso, readonly string[]>> = {
    pericias: [...classe, ...antecedente],
    equipamento: [...classe, ...antecedente],
    magias: [...classe, ...nivel, ...subclasse],
  };
  return chavesDe(passos).map((passo) => {
    const doPasso = pendencias.filter((pendencia) => pendencia.passo === passo);
    const antes = dependeDe[passo] ?? [];
    const espera = antes.length > 0;
    return {
      passo,
      nome: passos[passo],
      situacao: doPasso.length > 0 ? "falta" : espera ? "espera" : "pronto",
      pendencias: doPasso.map(({ texto }) => texto),
      aviso: espera
        ? `Escolha antes ${enumerar(antes)}: o que há neste passo depende disso.`
        : (vazios[passo] ?? null),
      decisoes: decisoes
        .filter((outra) => outra.passo === passo)
        .map(({ decisao }) => decisao)
        .sort((a, b) => a.nivel - b.nivel),
    };
  });
}

/** Como "a classe, o nível e a subclasse". */
function enumerar(partes: readonly string[]): string {
  return partes.length < 2 ? partes.join() : `${partes.slice(0, -1).join(", ")} e ${partes.at(-1)}`;
}
