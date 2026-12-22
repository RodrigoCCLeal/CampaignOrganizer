import {
  atributos,
  comSinal,
  condicoes,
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
  type Pericia,
  type Sentido,
  type TamanhoDeCriatura,
  type TipoDeCriatura,
  type TipoDeDano,
} from "./dnd5e";
import {
  campoDoDeslocamento,
  escreverDeslocamento,
  regraDoDeslocamento,
  type Deslocamento,
} from "./deslocamento";
import { chavesDe, comObservacao, maiuscula, numero } from "./escrita";
import {
  formula,
  inteiro,
  lista,
  metros,
  objeto,
  texto,
  textoFormatadoComConteudo,
  textoFormatadoSemLinks,
  umaChaveDe,
  umDe,
} from "./esquema";
import { campoDaObservacao, opcoesDe, type Campo } from "./formulario";
import type { TextoFormatado } from "./texto-formatado";
import type { DadoDoResumo } from "./links";
import type { ConteudoDoItem, DestaquesDoItem, SecaoDoItem } from "./tipos-da-biblioteca";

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
  readonly deslocamento: Deslocamento;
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
    deslocamento: regraDoDeslocamento,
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

const opcoesDeAtributo = opcoesDe(atributos);
const opcoesDeDano = opcoesDe(tiposDeDano, maiuscula);

/** Só quando o livro traz um valor diferente do calculado. */
const campoDoBonus: Campo = {
  tipo: "numero",
  chave: "bonus",
  rotulo: "Bônus",
  ajuda: "Só se for diferente do calculado.",
  opcional: true,
};

const camposDeCadaCaracteristica: readonly Campo[] = [
  { tipo: "texto", chave: "nome", rotulo: "Nome" },
  {
    tipo: "texto",
    chave: "uso",
    rotulo: "Uso",
    ajuda: "Como “3/dia” ou “recarga 5–6”.",
    opcional: true,
  },
  { tipo: "texto-formatado", chave: "texto", rotulo: "Texto" },
  { tipo: "numero", chave: "ataque", rotulo: "Bônus de ataque", opcional: true },
  {
    tipo: "grupo",
    chave: "salvaguarda",
    rotulo: "Teste de resistência",
    opcional: true,
    campos: [
      { tipo: "opcao", chave: "atributo", rotulo: "Atributo", opcoes: opcoesDeAtributo },
      { tipo: "numero", chave: "cd", rotulo: "CD" },
    ],
  },
  {
    tipo: "lista",
    chave: "danos",
    rotulo: "Danos",
    item: "Dano",
    opcional: true,
    campos: [
      { tipo: "texto", chave: "formula", rotulo: "Fórmula", ajuda: "Como 2d6+3." },
      { tipo: "opcao", chave: "tipo", rotulo: "Tipo", opcoes: opcoesDeDano },
    ],
  },
];

function campoDeCaracteristicas(chave: string, rotulo: string, item: string): Campo {
  return { tipo: "lista", chave, rotulo, item, opcional: true, campos: camposDeCadaCaracteristica };
}

function campoDeDefesas(chave: string, rotulo: string): Campo {
  return {
    tipo: "lista",
    chave,
    rotulo,
    item: rotulo,
    opcional: true,
    campos: [
      { tipo: "opcoes", chave: "tipos", rotulo: "Tipos de dano", opcoes: opcoesDeDano },
      {
        tipo: "texto",
        chave: "condicao",
        rotulo: "Quando",
        ajuda: "Se não vale sempre, como “de ataques não mágicos”.",
        opcional: true,
      },
    ],
  };
}

const formulario: readonly Campo[] = [
  {
    tipo: "opcao",
    chave: "tipoDeCriatura",
    rotulo: "Tipo de criatura",
    opcoes: opcoesDe(tiposDeCriatura, ({ nome }) => nome),
  },
  {
    tipo: "texto",
    chave: "subtipo",
    rotulo: "Subtipo",
    ajuda: "Como “goblinoide”.",
    opcional: true,
  },
  {
    tipo: "opcao",
    chave: "tamanho",
    rotulo: "Tamanho",
    opcoes: opcoesDe(tamanhos, ([nome]) => nome),
  },
  { tipo: "texto", chave: "tendencia", rotulo: "Tendência", ajuda: "Como “neutro e mau”." },
  {
    tipo: "opcao",
    chave: "nd",
    rotulo: "Nível de desafio",
    opcoes: niveisDeDesafio.map((nd) => ({ valor: nd, rotulo: escreverNivelDeDesafio(nd) })),
  },
  { tipo: "numero", chave: "xp", rotulo: "XP" },
  {
    tipo: "grupo",
    chave: "ca",
    rotulo: "Classe de Armadura",
    campos: [
      { tipo: "numero", chave: "valor", rotulo: "CA" },
      {
        tipo: "texto",
        chave: "descricao",
        rotulo: "De onde vem",
        ajuda: "Como “armadura natural”.",
        opcional: true,
      },
    ],
  },
  {
    tipo: "grupo",
    chave: "pv",
    rotulo: "Pontos de vida",
    campos: [
      { tipo: "numero", chave: "media", rotulo: "PV" },
      {
        tipo: "texto",
        chave: "formula",
        rotulo: "Dados de vida",
        ajuda: "Como 2d8+4.",
        opcional: true,
      },
    ],
  },
  {
    tipo: "grupo",
    chave: "atributos",
    rotulo: "Atributos",
    campos: opcoesDeAtributo.map(({ valor, rotulo }) => ({
      tipo: "numero",
      chave: valor,
      rotulo,
      inicial: 10,
    })),
  },
  campoDoDeslocamento,
  {
    tipo: "lista",
    chave: "salvaguardas",
    rotulo: "Testes de resistência",
    item: "Teste de resistência",
    opcional: true,
    campos: [
      { tipo: "opcao", chave: "atributo", rotulo: "Atributo", opcoes: opcoesDeAtributo },
      campoDoBonus,
    ],
  },
  {
    tipo: "lista",
    chave: "pericias",
    rotulo: "Perícias",
    item: "Perícia",
    opcional: true,
    campos: [
      {
        tipo: "opcao",
        chave: "pericia",
        rotulo: "Perícia",
        opcoes: opcoesDe(pericias, ({ nome }) => nome),
      },
      {
        tipo: "opcao",
        chave: "grau",
        rotulo: "Grau",
        inicial: "proficiente",
        opcoes: [
          { valor: "proficiente", rotulo: "Proficiente" },
          { valor: "especialista", rotulo: "Especialista (dobro da proficiência)" },
        ],
      },
      campoDoBonus,
    ],
  },
  campoDeDefesas("vulnerabilidades", "Vulnerabilidade a dano"),
  campoDeDefesas("resistencias", "Resistência a dano"),
  campoDeDefesas("imunidades", "Imunidade a dano"),
  {
    tipo: "opcoes",
    chave: "imunidadesACondicoes",
    rotulo: "Imunidade a condições",
    opcional: true,
    opcoes: opcoesDe(condicoes, maiuscula),
  },
  {
    tipo: "lista",
    chave: "sentidos",
    rotulo: "Sentidos",
    item: "Sentido",
    opcional: true,
    campos: [
      {
        tipo: "opcao",
        chave: "sentido",
        rotulo: "Sentido",
        opcoes: opcoesDe(sentidos, maiuscula),
      },
      { tipo: "numero", chave: "metros", rotulo: "Metros", decimal: true },
      campoDaObservacao("Como “cego além deste alcance”."),
    ],
  },
  { tipo: "texto", chave: "idiomas", rotulo: "Idiomas", opcional: true },
  campoDeCaracteristicas("tracos", "Traços", "Traço"),
  campoDeCaracteristicas("acoes", "Ações", "Ação"),
  campoDeCaracteristicas("acoesBonus", "Ações bônus", "Ação bônus"),
  campoDeCaracteristicas("reacoes", "Reações", "Reação"),
  {
    tipo: "grupo",
    chave: "acoesLendarias",
    rotulo: "Ações lendárias",
    opcional: true,
    campos: [
      { tipo: "numero", chave: "quantidade", rotulo: "Quantas por rodada", inicial: 3 },
      { tipo: "texto-formatado", chave: "texto", rotulo: "Texto que vale para todas" },
      {
        tipo: "lista",
        chave: "opcoes",
        rotulo: "Opções",
        item: "Opção",
        campos: [
          ...camposDeCadaCaracteristica,
          { tipo: "numero", chave: "custo", rotulo: "Custo em ações", inicial: 1 },
        ],
      },
    ],
  },
];

export const camposDoInimigo = (): readonly Campo[] => formulario;

export function resumirInimigo({ nd }: DadosDeInimigo): string {
  return `Inimigo, ND ${escreverNivelDeDesafio(nd)}`;
}

export function descreverInimigo(inimigo: DadosDeInimigo): ConteudoDoItem {
  const { nd } = inimigo;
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
      ...defesasEDeslocamento(inimigo),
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

export function escreverCa({ valor, descricao }: DadosDeInimigo["ca"]): string {
  return comObservacao(String(valor), descricao);
}

/** Como no livro: "Besta Média, imparcial". */
function identificar({ tamanho, tipoDeCriatura, subtipo, tendencia }: DadosDeInimigo): string {
  const { nome, feminino } = tiposDeCriatura[tipoDeCriatura];
  return `${comObservacao(`${nome} ${tamanhos[tamanho][feminino ? 1 : 0]}`, subtipo)}, ${tendencia}`;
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

/** O bastante para conduzi-lo na mesa. O resto está na tela dele. */
export function destacarInimigo(inimigo: DadosDeInimigo): DestaquesDoItem {
  return { dados: defesasEDeslocamento(inimigo), secoes: secoesDasAcoes(inimigo) };
}

function defesasEDeslocamento({ ca, pv, deslocamento }: DadosDeInimigo): DadoDoResumo[] {
  return [
    { rotulo: "CA", valor: escreverCa(ca) },
    { rotulo: "PV", valor: comObservacao(String(pv.media), pv.formula) },
    { rotulo: "Deslocamento", valor: escreverDeslocamento(deslocamento) },
  ];
}

/** O que ele pode fazer em combate, para consultar de relance. */
export function secoesDasAcoes({ tracos: _, ...inimigo }: DadosDeInimigo): SecaoDoItem[] {
  return listarSecoes(inimigo);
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
