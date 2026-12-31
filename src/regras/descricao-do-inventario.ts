import type { InventarioDoSistema, ItensDoInventario } from "./definicao-de-sistema";
import { maiuscula } from "./escrita";
import type { Opcao } from "./formulario";
import { ehSemLimite, type Inventario } from "./inventario";

export interface LinhaDescrita {
  readonly id: string;
  /** O identificador na Biblioteca; `null` se é só um texto do Mestre. */
  readonly item: string | null;
  readonly nome: string;
  readonly quantidade: number;
  readonly equipado: boolean;
  readonly sintonizado: boolean;
  readonly precisaDeSintonizacao: boolean;
  /** Os preços vêm em `consultas.precosDeVenda`. */
  readonly aVenda: boolean;
  /** Só do que está À venda: a `quantidade` não vale, e o item não entra na carga. */
  readonly semLimite: boolean;
  /** Só do que o Mestre precisa dizer qual é: a escolhida, ou `null`. */
  readonly base: string | null;
  /** Já vezes a quantidade, como "1,5 kg"; `null` se não é conhecido ou se ele é sem limite. */
  readonly peso: string | null;
  /** Se a Biblioteca não o diz. */
  readonly podeAnotarPeso: boolean;
  /** O que o Mestre anotou, de uma unidade, na medida de carga do Sistema. */
  readonly pesoAnotado: number | null;
  /** O que o Mestre precisa saber. Nada disso impede de usar o item. */
  readonly avisos: readonly string[];
}

/** De uma linha, o que só o Sistema sabe dizer. */
export type LinhaDoSistema = Pick<
  LinhaDescrita,
  "nome" | "precisaDeSintonizacao" | "base" | "podeAnotarPeso" | "avisos"
>;

/** A carga, só para consulta: nenhuma Ficha aplica penalidade por ela. */
export interface CargaDescrita {
  /** Do que é conhecido, com as moedas, na medida do Sistema. */
  readonly total: string;
  /** Os nomes do que não entrou nele. */
  readonly semPeso: readonly string[];
}

/** Como o Sistema a mede. */
export interface CargaDoInventario extends CargaDescrita {
  /** O `peso` de cada `LinhaDescrita`, na ordem do Inventário. */
  readonly porLinha: readonly (string | null)[];
}

export interface InventarioDescrito {
  readonly itens: readonly LinhaDescrita[];
  /** Se não, todas as `moedas` vêm em zero, mas não se sabe quanto ele tem. */
  readonly controlaDinheiro: boolean;
  /** As do Sistema, na ordem dele. */
  readonly moedas: readonly { readonly moeda: string; readonly nome: string; readonly quantidade: number }[];
  /** `null` se o Sistema não mede a carga. */
  readonly peso: CargaDescrita | null;
}

export function descreverInventario(
  inventario: Inventario,
  { dinheiro }: InventarioDoSistema,
  { descreverLinha, medirCarga }: ItensDoInventario,
): InventarioDescrito {
  const { itens, moedas } = inventario;
  const carga = medirCarga(inventario);
  return {
    itens: itens.map((linha, indice) => ({
      ...descreverLinha(linha),
      id: linha.id,
      item: linha.item,
      quantidade: linha.quantidade,
      equipado: linha.equipado,
      sintonizado: linha.sintonizado,
      aVenda: linha.venda !== undefined,
      semLimite: ehSemLimite(linha),
      peso: carga?.porLinha[indice] ?? null,
      pesoAnotado: linha.peso,
    })),
    controlaDinheiro: moedas !== null,
    moedas: dinheiro.moedas.map((moeda) => ({
      moeda,
      nome: maiuscula(dinheiro.nomeDe(moeda)),
      quantidade: moedas?.[moeda] ?? 0,
    })),
    peso: carga && { total: carga.total, semPeso: carga.semPeso },
  };
}

/** Pelo `id` da linha, o que o Mestre pode dizer que cada uma é. Só as que precisam que ele o diga. */
export type BasesDoInventario = Readonly<Record<string, readonly Opcao<string>[]>>;

export function basesDoInventario({ itens }: Inventario, { basesDaLinha }: ItensDoInventario): BasesDoInventario {
  return Object.fromEntries(
    itens.flatMap((linha) => {
      const bases = basesDaLinha(linha);
      return bases.length > 0 ? [[linha.id, bases]] : [];
    }),
  );
}
