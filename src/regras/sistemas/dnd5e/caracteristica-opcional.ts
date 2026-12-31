import { objetoComEfeitos, opcoesDeNivel, problemasDosNiveis, secaoDosEfeitos } from "./caracteristicas";
import { NIVEL_MAXIMO } from "../../dnd5e";
import { ESCOLHA_SEM_NOME, type Efeito } from "./efeitos";
import { chave, comCondicao, inteiro, lista, texto } from "../../esquema";
import type { Campo } from "../../formulario";
import type { ReferenciasDosDonos } from "./formulario-dos-efeitos";
import type { DadoDoResumo } from "../../links";
import type { ConteudoDoItem, ItemGuardado, ItensParaCitar, Nomear } from "../../tipos-da-biblioteca";

/**
 * Uma característica que um livro oferece a uma classe de outro, ou da qual o Mestre decide se vale. O
 * item da classe nunca muda: é este que diz de quem é.
 */
export interface DadosDeCaracteristicaOpcional {
  /** As chaves das classes que podem tê-la. */
  readonly classes?: readonly string[];
  /** As chaves das subclasses que podem tê-la. */
  readonly subclasses?: readonly string[];
  /** O da classe em que pode ser ligada. Ausente, desde o 1º. */
  readonly nivel?: number;
  /** Os nomes das características da classe ou da subclasse que ela substitui. */
  readonly substitui?: readonly string[];
  /** A chave da escolha delas em que é mais uma opção. */
  readonly escolha?: string;
  readonly efeitos?: readonly Efeito[];
}

export const regraDaCaracteristicaOpcional = comCondicao<DadosDeCaracteristicaOpcional>(
  objetoComEfeitos(
    {},
    {
      classes: lista(chave, { minimo: 1 }),
      subclasses: lista(chave, { minimo: 1 }),
      nivel: inteiro(1, NIVEL_MAXIMO),
      substitui: lista(texto, { minimo: 1 }),
      escolha: chave,
    },
  ),
  (dados) => [
    ...problemasDosNiveis(dados),
    ...(donosDe(dados).length === 0
      ? [{ lugar: ["classes"], texto: "deve ser de ao menos uma classe ou subclasse" }]
      : []),
    ...(["nivel", "substitui"] as const)
      .filter((campo) => dados.escolha !== undefined && dados[campo] !== undefined)
      .map((campo) => ({ lugar: [campo], texto: "só vale para a que o Mestre liga, e não para uma opção" })),
  ],
);

type Dono = Pick<ItemGuardado, "tipo" | "chave">;

export function donosDe({ classes = [], subclasses = [] }: DadosDeCaracteristicaOpcional): readonly Dono[] {
  return [
    ...classes.map((chave) => ({ tipo: "classe" as const, chave })),
    ...subclasses.map((chave) => ({ tipo: "subclasse" as const, chave })),
  ];
}

/** Se é desta classe ou subclasse. */
export function ehOpcionalDe(dados: DadosDeCaracteristicaOpcional, { tipo, chave }: Dono): boolean {
  return donosDe(dados).some((dono) => dono.tipo === tipo && dono.chave === chave);
}

const ligadaPeloMestre = { quando: { campo: "escolha", valores: [null] } };

export const camposDaCaracteristicaOpcional = (
  citar: ItensParaCitar,
  efeitos: Campo,
  dosDonos: ReferenciasDosDonos,
): readonly Campo[] => [
  {
    tipo: "opcoes",
    chave: "classes",
    rotulo: "Classes",
    ajuda: "As que podem tê-la.",
    opcional: true,
    opcoes: citar("classe"),
  },
  {
    tipo: "itens",
    chave: "subclasses",
    rotulo: "Subclasses",
    ajuda: "Para a que não é da classe toda.",
    de: "subclasse",
    opcional: true,
  },
  {
    tipo: "opcao",
    chave: "escolha",
    rotulo: "Mais uma opção de",
    ajuda: "Uma escolha da classe ou da subclasse. Em branco, o Mestre a liga em cada Ficha.",
    opcional: true,
    opcoes: dosDonos.escolhas,
  },
  {
    tipo: "opcao",
    chave: "nivel",
    rotulo: "Pode ser ligada a partir do nível",
    ajuda: "Em branco, desde o 1º nível da classe.",
    opcional: true,
    opcoes: opcoesDeNivel,
    ...ligadaPeloMestre,
  },
  {
    tipo: "opcoes",
    chave: "substitui",
    rotulo: "Toma o lugar de",
    ajuda: "As características que o Personagem deixa de ter com ela.",
    opcional: true,
    opcoes: dosDonos.caracteristicas,
    ...ligadaPeloMestre,
  },
  efeitos,
];

/** Basta que um dos donos esteja na Biblioteca. */
function nomeDaEscolha(donos: readonly Dono[], escolha: string, nomear: Nomear): string {
  const nomes = donos.map(({ tipo, chave }) => nomear(tipo, chave, escolha));
  return nomes.find((nome) => nome !== ESCOLHA_SEM_NOME) ?? ESCOLHA_SEM_NOME;
}

export function resumirCaracteristicaOpcional(dados: DadosDeCaracteristicaOpcional, nomear: Nomear): string {
  const { nivel = 1, escolha } = dados;
  const donos = donosDe(dados);
  const nomes = donos.map(({ tipo, chave }) => nomear(tipo, chave)).join(", ");
  return escolha === undefined
    ? `Característica opcional de ${nomes}, ${nivel}º nível`
    : `Opção de ${nomeDaEscolha(donos, escolha, nomear)} (${nomes})`;
}

export function descreverCaracteristicaOpcional(
  dados: DadosDeCaracteristicaOpcional,
  nomear: Nomear,
): ConteudoDoItem {
  const { classes = [], subclasses = [], nivel = 1, substitui = [], escolha, efeitos } = dados;
  const nomes = (tipo: Dono["tipo"], chaves: readonly string[], um: string, varios: string): DadoDoResumo[] =>
    chaves.length === 0
      ? []
      : [
          {
            rotulo: chaves.length === 1 ? um : varios,
            valor: chaves.map((chave) => nomear(tipo, chave)).join(", "),
          },
        ];
  return {
    descricao: resumirCaracteristicaOpcional(dados, nomear),
    dados: [
      ...nomes("classe", classes, "Classe", "Classes"),
      ...nomes("subclasse", subclasses, "Subclasse", "Subclasses"),
      escolha === undefined
        ? { rotulo: "Pode ser ligada", valor: `a partir do ${nivel}º nível` }
        : { rotulo: "Mais uma opção de", valor: nomeDaEscolha(donosDe(dados), escolha, nomear) },
      ...(substitui.length > 0 ? [{ rotulo: "No lugar de", valor: substitui.join(", ") }] : []),
    ],
    atributos: [],
    secoes: secaoDosEfeitos(efeitos, nomear),
  };
}
