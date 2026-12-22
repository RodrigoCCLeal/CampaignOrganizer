import {
  atributos,
  comSinal,
  condicoes,
  deslocamentos,
  escreverNivelDeDesafio,
  modificador,
  niveisDeDesafio,
  pericias,
  proficienciaPorDesafio,
  sentidos,
  tamanhos,
  tiposDeCriatura,
  tiposDeDano,
  type Atributo,
  type Condicao,
  type ModoDeDeslocamento,
  type Pericia,
  type Sentido,
  type TamanhoDeCriatura,
  type TipoDeCriatura,
  type TipoDeDano,
} from "./dnd5e";
import {
  formula,
  inteiro,
  lista,
  metros,
  objeto,
  texto,
  textoFormatadoComConteudo,
  textoFormatadoSemLinks,
  umDe,
  type Regra,
} from "./esquema";
import type { TextoFormatado } from "./texto-formatado";
import type { ConteudoDoItem, SecaoDoItem } from "./tipos-da-biblioteca";

/**
 * Os dados de jogo de um Inimigo. Guarda as escolhas, não as contas:
 * modificadores, bônus de perícia e Percepção passiva saem delas. Distâncias em metros.
 */
export interface DadosDeInimigo {
  readonly tamanho: TamanhoDeCriatura;
  readonly tipoDeCriatura: TipoDeCriatura;
  /** O que vai entre parênteses, como "goblinoide". */
  readonly subtipo?: string;
  readonly tendencia: string;
  readonly ca: { readonly valor: number; readonly descricao?: string };
  /** `formula` são os dados de vida, como "2d8+4". */
  readonly pv: { readonly media: number; readonly formula?: string };
  /** O primeiro é o principal. */
  readonly deslocamento: readonly Alcance<"modo", ModoDeDeslocamento>[];
  readonly atributos: Readonly<Record<Atributo, number>>;
  /** Os testes de resistência em que tem proficiência. */
  readonly salvaguardas?: readonly { readonly atributo: Atributo; readonly bonus?: number }[];
  readonly pericias?: readonly PericiaTreinada[];
  readonly vulnerabilidades?: readonly DefesaContraDano[];
  readonly resistencias?: readonly DefesaContraDano[];
  readonly imunidades?: readonly DefesaContraDano[];
  readonly imunidadesACondicoes?: readonly Condicao[];
  readonly sentidos?: readonly Alcance<"sentido", Sentido>[];
  readonly idiomas?: string;
  readonly nd: number;
  readonly xp: number;
  readonly tracos?: readonly Caracteristica[];
  readonly acoes?: readonly Caracteristica[];
  readonly acoesBonus?: readonly Caracteristica[];
  readonly reacoes?: readonly Caracteristica[];
  readonly acoesLendarias?: AcoesLendarias;
}

type Alcance<Campo extends string, Valor> = { readonly [campo in Campo]: Valor } & {
  readonly metros: number;
  /** O que vai entre parênteses, como "planar". */
  readonly observacao?: string;
};

export interface PericiaTreinada {
  readonly pericia: Pericia;
  readonly grau: "proficiente" | "especialista";
  /** Só quando o livro traz um valor diferente do calculado. */
  readonly bonus?: number;
}

export interface DefesaContraDano {
  readonly tipos: readonly TipoDeDano[];
  /** Quando não vale sempre, como "de ataques não mágicos". */
  readonly condicao?: string;
}

/**
 * Um traço ou uma ação. O texto diz tudo; os outros campos repetem o que o
 * aplicativo precisa saber para rolar ataque, teste de resistência e dano.
 */
export interface Caracteristica {
  readonly nome: string;
  /** O limite de uso, como "3/dia" ou "recarga 5–6". */
  readonly uso?: string;
  readonly texto: TextoFormatado;
  /** Bônus para atingir. */
  readonly ataque?: number;
  readonly salvaguarda?: { readonly atributo: Atributo; readonly cd: number };
  readonly danos?: readonly { readonly formula: string; readonly tipo: TipoDeDano }[];
}

export interface AcoesLendarias {
  /** Quantas pode usar entre um turno seu e o próximo. */
  readonly quantidade: number;
  readonly texto: TextoFormatado;
  readonly opcoes: readonly (Caracteristica & { readonly custo: number })[];
}

const umaChaveDe = (termos: object): Regra => umDe(Object.keys(termos));
/** Bônus somado a um d20. */
const bonus = inteiro(-20, 40);

const camposDaCaracteristica = [
  { nome: texto, texto: textoFormatadoComConteudo },
  {
    uso: texto,
    ataque: bonus,
    salvaguarda: objeto({ atributo: umaChaveDe(atributos), cd: inteiro(1, 40) }),
    danos: lista(objeto({ formula, tipo: umaChaveDe(tiposDeDano) }), { minimo: 1 }),
  },
] as const;
const caracteristicas = lista(objeto(...camposDaCaracteristica));
const defesas = lista(
  objeto({ tipos: lista(umaChaveDe(tiposDeDano), { minimo: 1 }) }, { condicao: texto }),
);

export const regraDoInimigo = objeto(
  {
    tamanho: umaChaveDe(tamanhos),
    tipoDeCriatura: umaChaveDe(tiposDeCriatura),
    tendencia: texto,
    ca: objeto({ valor: inteiro(0) }, { descricao: texto }),
    pv: objeto({ media: inteiro(1) }, { formula }),
    deslocamento: lista(
      objeto({ modo: umaChaveDe(deslocamentos), metros }, { observacao: texto }),
      { minimo: 1 },
    ),
    atributos: objeto(
      Object.fromEntries(Object.keys(atributos).map((atributo) => [atributo, inteiro(0, 30)])),
    ),
    nd: umDe(niveisDeDesafio),
    xp: inteiro(0),
  },
  {
    subtipo: texto,
    salvaguardas: lista(objeto({ atributo: umaChaveDe(atributos) }, { bonus })),
    pericias: lista(
      objeto(
        { pericia: umaChaveDe(pericias), grau: umDe(["proficiente", "especialista"]) },
        { bonus },
      ),
    ),
    vulnerabilidades: defesas,
    resistencias: defesas,
    imunidades: defesas,
    imunidadesACondicoes: lista(umaChaveDe(condicoes)),
    sentidos: lista(objeto({ sentido: umaChaveDe(sentidos), metros }, { observacao: texto })),
    idiomas: texto,
    tracos: caracteristicas,
    acoes: caracteristicas,
    acoesBonus: caracteristicas,
    reacoes: caracteristicas,
    acoesLendarias: objeto({
      quantidade: inteiro(1),
      texto: textoFormatadoSemLinks,
      opcoes: lista(
        objeto({ ...camposDaCaracteristica[0], custo: inteiro(1) }, camposDaCaracteristica[1]),
        { minimo: 1 },
      ),
    }),
  },
);

export function resumirInimigo({ nd }: DadosDeInimigo): string {
  return `Inimigo, ND ${escreverNivelDeDesafio(nd)}`;
}

export function descreverInimigo(inimigo: DadosDeInimigo): ConteudoDoItem {
  const { ca, pv, nd } = inimigo;
  const opcionais: [string, string][] = [
    ["Testes de resistência", escreverSalvaguardas(inimigo)],
    ["Perícias", escreverPericias(inimigo)],
    ["Vulnerabilidade a dano", escreverDefesas(inimigo.vulnerabilidades)],
    ["Resistência a dano", escreverDefesas(inimigo.resistencias)],
    ["Imunidade a dano", escreverDefesas(inimigo.imunidades)],
    [
      "Imunidade a condições",
      (inimigo.imunidadesACondicoes ?? []).map((condicao) => condicoes[condicao]).join(", "),
    ],
  ];
  return {
    descricao: identificar(inimigo),
    dados: [
      { rotulo: "CA", valor: comObservacao(String(ca.valor), ca.descricao) },
      { rotulo: "PV", valor: comObservacao(String(pv.media), pv.formula) },
      { rotulo: "Deslocamento", valor: escreverDeslocamento(inimigo) },
      ...opcionais
        .filter(([, valor]) => valor !== "")
        .map(([rotulo, valor]) => ({ rotulo, valor })),
      { rotulo: "Sentidos", valor: escreverSentidos(inimigo) },
      { rotulo: "Idiomas", valor: inimigo.idiomas ?? "—" },
      {
        rotulo: "Nível de desafio",
        valor: `${escreverNivelDeDesafio(nd)} (${numero.format(inimigo.xp)} XP)`,
      },
    ],
    atributos: chavesDe(atributos).map((atributo) => ({
      nome: atributos[atributo],
      valor: inimigo.atributos[atributo],
      modificador: comSinal(modificador(inimigo.atributos[atributo])),
    })),
    secoes: listarSecoes(inimigo),
  };
}

/** Como no livro: "Besta Média, imparcial". */
function identificar({ tamanho, tipoDeCriatura, subtipo, tendencia }: DadosDeInimigo): string {
  const { nome, feminino } = tiposDeCriatura[tipoDeCriatura];
  return `${comObservacao(`${nome} ${tamanhos[tamanho][feminino ? 1 : 0]}`, subtipo)}, ${tendencia}`;
}

function escreverDeslocamento({ deslocamento }: DadosDeInimigo): string {
  return deslocamento
    .map(({ modo, metros, observacao }) => {
      const distancia = `${numero.format(metros)} m`;
      const escrito = modo === "caminhada" ? distancia : `${deslocamentos[modo]} ${distancia}`;
      return comObservacao(escrito, observacao);
    })
    .join(", ");
}

function escreverSalvaguardas(inimigo: DadosDeInimigo): string {
  return (inimigo.salvaguardas ?? [])
    .map(({ atributo, bonus }) => {
      const calculado =
        modificador(inimigo.atributos[atributo]) + proficienciaPorDesafio(inimigo.nd);
      return `${atributos[atributo]} ${comSinal(bonus ?? calculado)}`;
    })
    .join(", ");
}

function escreverPericias(inimigo: DadosDeInimigo): string {
  return (inimigo.pericias ?? [])
    .map(({ pericia }) => `${pericias[pericia].nome} ${comSinal(bonusDaPericia(inimigo, pericia))}`)
    .join(", ");
}

function bonusDaPericia(inimigo: DadosDeInimigo, pericia: Pericia): number {
  const base = modificador(inimigo.atributos[pericias[pericia].atributo]);
  const treinada = inimigo.pericias?.find((outra) => outra.pericia === pericia);
  if (!treinada) return base;
  if (treinada.bonus !== undefined) return treinada.bonus;
  const vezes = treinada.grau === "especialista" ? 2 : 1;
  return base + vezes * proficienciaPorDesafio(inimigo.nd);
}

function escreverSentidos(inimigo: DadosDeInimigo): string {
  const especiais = (inimigo.sentidos ?? []).map(({ sentido, metros, observacao }) =>
    comObservacao(`${sentidos[sentido]} ${numero.format(metros)} m`, observacao),
  );
  const passiva = 10 + bonusDaPericia(inimigo, "percepcao");
  return [...especiais, `Percepção passiva ${passiva}`].join(", ");
}

function escreverDefesas(defesas: readonly DefesaContraDano[] = []): string {
  return defesas
    .map(({ tipos, condicao }) => {
      const nomes = tipos.map((tipo) => tiposDeDano[tipo]).join(", ");
      return condicao === undefined ? nomes : `${nomes} ${condicao}`;
    })
    .join("; ");
}

function listarSecoes(inimigo: DadosDeInimigo): SecaoDoItem[] {
  const { acoesLendarias } = inimigo;
  const grupos: [string, readonly Caracteristica[] | undefined][] = [
    ["Traços", inimigo.tracos],
    ["Ações", inimigo.acoes],
    ["Ações bônus", inimigo.acoesBonus],
    ["Reações", inimigo.reacoes],
  ];
  const secoes: SecaoDoItem[] = grupos.flatMap(([titulo, itens = []]) =>
    itens.length === 0
      ? []
      : [
          {
            titulo,
            texto: [],
            itens: itens.map(({ nome, uso, texto }) => ({ nome: comObservacao(nome, uso), texto })),
          },
        ],
  );
  if (!acoesLendarias) return secoes;
  const itens = acoesLendarias.opcoes.map(({ nome, custo, texto }) => ({
    nome: comObservacao(nome, custo > 1 ? `custa ${custo} ações` : undefined),
    texto,
  }));
  return [...secoes, { titulo: "Ações lendárias", texto: acoesLendarias.texto, itens }];
}

function comObservacao(texto: string, observacao: string | undefined): string {
  return observacao === undefined ? texto : `${texto} (${observacao})`;
}

function chavesDe<T extends object>(objeto: T): (keyof T)[] {
  return Object.keys(objeto) as (keyof T)[];
}

/** "7,5" e "18.000". */
const numero = new Intl.NumberFormat("pt-BR");
