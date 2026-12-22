import { atributos, NIVEL_MAXIMO, type Atributo } from "./dnd5e";
import { estadoInicial, regraDoEstado, type EstadoAtual } from "./estado-atual";
import type { Nomear } from "./efeitos";
import { chavesDe } from "./escrita";
import { anotar, inteiro, objeto, problemasDe, type Regra } from "./esquema";
import { falha, type Falha } from "./resultado";
import {
  chaveNaBiblioteca,
  idNaBiblioteca,
  type ItemGuardado,
  type TipoDaBiblioteca,
} from "./tipos-da-biblioteca";

/**
 * O que o Mestre escolheu e o que muda em jogo. O que se calcula disso nunca é guardado: veja
 * `calculo-da-ficha.ts`. `null` é o que ainda falta escolher.
 */
export interface FichaCompleta {
  /** Identificadores na Biblioteca. O item pode não estar neste computador. */
  readonly raca: string | null;
  readonly subRaca: string | null;
  readonly classe: string | null;
  readonly nivel: number | null;
  /** Como foram rolados ou distribuídos, antes do que a raça e a classe aumentam. */
  readonly atributos: Readonly<Record<Atributo, number | null>>;
  readonly estado: EstadoAtual;
}

export const fichaEmBranco: FichaCompleta = {
  raca: null,
  subRaca: null,
  classe: null,
  nivel: null,
  atributos: { for: null, des: null, con: null, int: null, sab: null, car: null },
  estado: estadoInicial,
};

/** Só o que for dado muda. `null` volta a ser algo por escolher. */
export interface MudancaDaFichaCompleta extends Partial<Omit<FichaCompleta, "atributos" | "estado">> {
  readonly atributos?: Partial<FichaCompleta["atributos"]>;
}

const nivel = inteiro(1, NIVEL_MAXIMO);
const MAXIMO_DE_UM_ATRIBUTO = 30;
const valorDeAtributo = inteiro(1, MAXIMO_DE_UM_ATRIBUTO);

function ouNada(regra: Regra): Regra {
  return (valor, lugar, problemas) => {
    if (valor !== null) regra(valor, lugar, problemas);
  };
}

function itemDoTipo(tipo: TipoDaBiblioteca): Regra {
  return ouNada((valor, lugar, problemas) => {
    const chave = typeof valor === "string" ? chaveNaBiblioteca(valor) : null;
    if (chave === null || valor !== idNaBiblioteca({ tipo, chave })) {
      anotar(problemas, lugar, "deve ser o identificador de um item da Biblioteca");
    }
  });
}

const regraDaFichaCompleta = objeto({
  raca: itemDoTipo("raca"),
  subRaca: itemDoTipo("sub-raca"),
  classe: itemDoTipo("classe"),
  nivel: ouNada(nivel),
  atributos: objeto(
    Object.fromEntries(chavesDe(atributos).map((atributo) => [atributo, ouNada(valorDeAtributo)])),
  ),
  estado: regraDoEstado,
});

export function ehFichaCompleta(valor: unknown): valor is FichaCompleta {
  return problemasDe(regraDaFichaCompleta, valor).length === 0;
}

type ItemDoTipo<Tipo extends TipoDaBiblioteca> = Extract<ItemGuardado, { tipo: Tipo }>;

/** O que o cálculo da Ficha usa da Biblioteca. */
export interface BibliotecaDaFicha {
  /** `null` se o item não está nela. */
  conteudo(id: string): ItemGuardado | null;
  /** Em ordem alfabética. */
  doTipo<Tipo extends TipoDaBiblioteca>(tipo: Tipo): readonly ItemDoTipo<Tipo>[];
  readonly nomear: Nomear;
  /** Pelo identificador; de um item ausente, diz também em qual Pacote ele está. */
  nomeDoLink(id: string): string;
}

/** `null` se ainda não foi escolhido ou se não está na Biblioteca. */
export interface ItensDaFicha {
  readonly raca: ItemDoTipo<"raca"> | null;
  readonly subRaca: ItemDoTipo<"sub-raca"> | null;
  readonly classe: ItemDoTipo<"classe"> | null;
}

export function acharItens(
  { raca, subRaca, classe }: FichaCompleta,
  biblioteca: BibliotecaDaFicha,
): ItensDaFicha {
  const achar = <Tipo extends TipoDaBiblioteca>(tipo: Tipo, id: string | null) => {
    const item = id === null ? null : biblioteca.conteudo(id);
    return item?.tipo === tipo ? (item as ItemDoTipo<Tipo>) : null;
  };
  const daRaca = achar("sub-raca", subRaca);
  return {
    raca: achar("raca", raca),
    // Uma sub-raça de Conteúdo próprio pode ter passado a ser de outra raça.
    subRaca: daRaca && ehDaRaca(daRaca, raca) ? daRaca : null,
    classe: achar("classe", classe),
  };
}

export function ehDaRaca({ dados }: ItemDoTipo<"sub-raca">, raca: string | null): boolean {
  return idNaBiblioteca({ tipo: "raca", chave: dados.raca }) === raca;
}

/** Os itens da Biblioteca de que a Ficha depende. */
export function linksDaFicha({ raca, subRaca, classe }: FichaCompleta): string[] {
  return [raca, subRaca, classe].filter((id) => id !== null);
}

export function mudarFichaCompleta(
  ficha: FichaCompleta,
  mudanca: MudancaDaFichaCompleta,
  biblioteca: BibliotecaDaFicha,
): { readonly ok: true; readonly ficha: FichaCompleta } | Falha {
  const nova = { ...ficha, ...mudanca, atributos: { ...ficha.atributos, ...mudanca.atributos } };
  // A escolha anterior pode estar ausente da Biblioteca; uma nova, não.
  const foraDela = (tipo: TipoDaBiblioteca, id: string | null, antes: string | null) =>
    id !== null && id !== antes && biblioteca.conteudo(id)?.tipo !== tipo;
  if (
    foraDela("raca", nova.raca, ficha.raca) ||
    foraDela("sub-raca", nova.subRaca, ficha.subRaca) ||
    foraDela("classe", nova.classe, ficha.classe)
  ) {
    return foraDaBiblioteca;
  }
  const trocouDeRaca = nova.raca !== ficha.raca;
  if (trocouDeRaca && !mudanca.subRaca) nova.subRaca = null;
  const conferir = trocouDeRaca || nova.subRaca !== ficha.subRaca;
  if (conferir && nova.subRaca !== null && !acharItens(nova, biblioteca).subRaca) {
    return subRacaDeOutra;
  }
  if (problemasDe(ouNada(nivel), nova.nivel).length > 0) return nivelInvalido;
  const errado = chavesDe(atributos).find(
    (atributo) => problemasDe(ouNada(valorDeAtributo), nova.atributos[atributo]).length > 0,
  );
  if (errado) {
    return falha(
      "dados-invalidos",
      `${atributos[errado]} deve ser um número inteiro de 1 a ${MAXIMO_DE_UM_ATRIBUTO}.`,
    );
  }
  return { ok: true, ficha: nova };
}

const foraDaBiblioteca = falha("item-nao-encontrado", "Este item não está mais na Biblioteca.");
const subRacaDeOutra = falha("dados-invalidos", "Esta sub-raça não é da raça escolhida.");
const nivelInvalido = falha(
  "dados-invalidos",
  `O nível deve ser um número inteiro de 1 a ${NIVEL_MAXIMO}.`,
);
