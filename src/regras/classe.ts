import {
  campoDasCaracteristicasPorNivel,
  camposDasCaracteristicasPorNivel,
  escreverNiveis,
  niveisEmOrdem,
  objetoComEfeitos,
  opcoesDeNivel,
  secaoDasCaracteristicas,
  secaoDosEfeitos,
  type CaracteristicaPorNivel,
  type ComCaracteristicas,
} from "./caracteristicas";
import {
  atributos,
  comSinal,
  descansos,
  mediaDoDado,
  NIVEL_MAXIMO,
  proficienciaPorNivel,
  type Atributo,
  type Descanso,
} from "./dnd5e";
import type { Nomear } from "./efeitos";
import {
  campoDoEquipamentoInicial,
  regraDoEquipamentoInicial,
  secaoDoEquipamento,
  type EquipamentoInicial,
} from "./equipamento-inicial";
import { chave, inteiro, lista, objeto, texto, umaChaveDe, umDe, type Regra } from "./esquema";
import { comObservacao, maiuscula } from "./escrita";
import { opcoesDe, type Campo } from "./formulario";
import type { DadoDoResumo } from "./links";
import type { ConteudoDoItem, DestaquesDoItem, ItensParaCitar, TabelaDoItem } from "./tipos-da-biblioteca";

export interface DadosDeClasse extends ComCaracteristicas<CaracteristicaPorNivel> {
  /** Os lados do dado de vida. Os PV de cada nível saem dele. */
  readonly dadoDeVida: number;
  readonly equipamentoInicial?: EquipamentoInicial;
  readonly subclasse?: {
    /** Como a classe a chama, como "Arquétipo Marcial". */
    readonly nome: string;
    /** No primeiro, é escolhida; em todos, dá características. */
    readonly niveis: readonly number[];
  };
  readonly conjuracao?: Conjuracao;
}

/** Soma-se à classe: traz só o que muda. */
export interface DadosDeSubclasse extends ComCaracteristicas<CaracteristicaPorNivel> {
  /** A chave da classe. */
  readonly classe: string;
  readonly conjuracao?: Conjuracao;
}

/** As listas têm 20 posições, uma por nível da classe. */
export interface Conjuracao {
  readonly atributo: Atributo;
  /** A chave da classe que tem as magias na lista. */
  readonly lista: string;
  /** Em cada nível, os espaços de 1º, 2º... até o último círculo que tiver algum. */
  readonly espacos: readonly (readonly number[])[];
  /** `curto` é a magia de pacto. */
  readonly recupera: Descanso;
  /** Quantos conhece. */
  readonly truques?: readonly number[];
  /** Quantas magias de 1º nível em diante o Personagem tem, sem contar as que achar. */
  readonly conhecidas?: {
    /** Como "Magias conhecidas" ou "Magias no grimório". */
    readonly nome: string;
    readonly quantidades: readonly number[];
  };
  /** Pode preparar o modificador do atributo mais o nível da classe, ou metade dele, e no mínimo 1. */
  readonly preparadas?: "nivel" | "metade-do-nivel";
}

const porNivel = (regra: Regra): Regra =>
  lista(regra, { minimo: NIVEL_MAXIMO, maximo: NIVEL_MAXIMO });

const conjuracao = objeto(
  {
    atributo: umaChaveDe(atributos),
    lista: chave,
    espacos: porNivel(lista(inteiro(0, 9), { maximo: 9 })),
    recupera: umaChaveDe(descansos),
  },
  {
    truques: porNivel(inteiro(0, 20)),
    conhecidas: objeto({ nome: texto, quantidades: porNivel(inteiro(0, 99)) }),
    preparadas: umDe(["nivel", "metade-do-nivel"]),
  },
);

const dadosDeVida = [6, 8, 10, 12] as const;

export const regraDaClasse = objetoComEfeitos(
  { dadoDeVida: umDe(dadosDeVida), ...camposDasCaracteristicasPorNivel },
  {
    equipamentoInicial: regraDoEquipamentoInicial,
    subclasse: objeto({ nome: texto, niveis: niveisEmOrdem() }),
    conjuracao,
  },
);

export const regraDaSubclasse = objetoComEfeitos(
  { classe: chave, ...camposDasCaracteristicasPorNivel },
  { conjuracao },
);

function campoDaConjuracao(citar: ItensParaCitar): Campo {
  return {
    tipo: "grupo",
    chave: "conjuracao",
    rotulo: "Conjura magias",
    opcional: true,
    campos: [
      {
        tipo: "opcao",
        chave: "atributo",
        rotulo: "Habilidade de conjuração",
        opcoes: opcoesDe(atributos),
      },
      {
        tipo: "opcao",
        chave: "lista",
        rotulo: "Lista de magias",
        ajuda: "A classe que tem as magias na lista.",
        opcoes: citar("classe"),
      },
      {
        tipo: "opcao",
        chave: "recupera",
        rotulo: "Recupera os espaços no",
        inicial: "longo",
        opcoes: opcoesDe(descansos, maiuscula),
      },
      {
        tipo: "opcao",
        chave: "preparadas",
        rotulo: "Magias que pode preparar",
        ajuda: "Em branco se não prepara.",
        opcional: true,
        opcoes: [
          { valor: "nivel", rotulo: "Modificador + nível da classe" },
          { valor: "metade-do-nivel", rotulo: "Modificador + metade do nível da classe" },
        ],
      },
      {
        tipo: "por-nivel",
        chave: "espacos",
        rotulo: "Espaços de magia de cada círculo",
        niveis: NIVEL_MAXIMO,
        colunas: Array.from({ length: 9 }, (_, circulo) => `${circulo + 1}º`),
      },
      {
        tipo: "por-nivel",
        chave: "truques",
        rotulo: "Truques conhecidos",
        opcional: true,
        niveis: NIVEL_MAXIMO,
      },
      {
        tipo: "grupo",
        chave: "conhecidas",
        rotulo: "Número de magias por nível",
        opcional: true,
        campos: [
          {
            tipo: "texto",
            chave: "nome",
            rotulo: "Nome da coluna",
            inicial: "Magias conhecidas",
          },
          {
            tipo: "por-nivel",
            chave: "quantidades",
            rotulo: "Quantidades",
            niveis: NIVEL_MAXIMO,
          },
        ],
      },
    ],
  };
}

export const camposDaClasse = (citar: ItensParaCitar, efeitos: Campo): readonly Campo[] => [
  {
    tipo: "opcao",
    chave: "dadoDeVida",
    rotulo: "Dado de vida",
    opcoes: dadosDeVida.map((lados) => ({ valor: lados, rotulo: `d${lados}` })),
  },
  {
    tipo: "grupo",
    chave: "subclasse",
    rotulo: "Tem subclasses",
    opcional: true,
    campos: [
      {
        tipo: "texto",
        chave: "nome",
        rotulo: "Como a classe as chama",
        ajuda: "Como “Arquétipo Marcial”.",
      },
      {
        tipo: "opcoes",
        chave: "niveis",
        rotulo: "Níveis em que dão características",
        ajuda: "No primeiro, a subclasse é escolhida.",
        opcoes: opcoesDeNivel,
      },
    ],
  },
  campoDasCaracteristicasPorNivel(efeitos),
  campoDaConjuracao(citar),
  campoDoEquipamentoInicial(citar),
  efeitos,
];

export const camposDaSubclasse = (citar: ItensParaCitar, efeitos: Campo): readonly Campo[] => [
  { tipo: "opcao", chave: "classe", rotulo: "Classe", opcoes: citar("classe") },
  campoDasCaracteristicasPorNivel(efeitos),
  campoDaConjuracao(citar),
  efeitos,
];

export function resumirClasse({ dadoDeVida }: DadosDeClasse): string {
  return `Classe, d${dadoDeVida}`;
}

export function descreverClasse(classe: DadosDeClasse, nomear: Nomear): ConteudoDoItem {
  const { dadoDeVida, subclasse } = classe;
  return {
    descricao: classe.conjuracao ? "Classe conjuradora" : "Classe",
    dados: [
      { rotulo: "Dado de vida", valor: `1d${dadoDeVida} por nível` },
      { rotulo: "PV no 1º nível", valor: `${dadoDeVida} + modificador de Constituição` },
      {
        rotulo: "PV nos níveis seguintes",
        valor: `1d${dadoDeVida} (ou ${mediaDoDado(dadoDeVida)}) + modificador de Constituição`,
      },
      ...(subclasse
        ? [{ rotulo: subclasse.nome, valor: escreverNiveis(subclasse.niveis) }]
        : []),
      ...dadosDaConjuracao(classe.conjuracao, nomear),
    ],
    atributos: [],
    tabela: tabelaDosNiveis(classe),
    secoes: [
      ...secaoDosEfeitos(classe.efeitos, nomear, "Proficiências"),
      ...secaoDoEquipamento(classe.equipamentoInicial),
      ...secaoDasCaracteristicas("Características", classe.caracteristicas, nomear),
    ],
  };
}

export function descreverSubclasse(subclasse: DadosDeSubclasse, nomear: Nomear): ConteudoDoItem {
  return {
    descricao: "Subclasse",
    dados: [
      { rotulo: "Classe", valor: nomear("classe", subclasse.classe) },
      ...dadosDaConjuracao(subclasse.conjuracao, nomear),
    ],
    atributos: [],
    ...(subclasse.conjuracao && { tabela: tabelaDosNiveis(subclasse) }),
    secoes: [
      ...secaoDosEfeitos(subclasse.efeitos, nomear),
      ...secaoDasCaracteristicas("Características", subclasse.caracteristicas, nomear),
    ],
  };
}

/** Os textos das características de vinte níveis não são consulta rápida: vão só os nomes. */
export function destacarClasse(classe: DadosDeClasse, nomear: Nomear): DestaquesDoItem {
  return soOsNomes(descreverClasse(classe, nomear), classe);
}

export function destacarSubclasse(subclasse: DadosDeSubclasse, nomear: Nomear): DestaquesDoItem {
  return soOsNomes(descreverSubclasse(subclasse, nomear), subclasse);
}

function soOsNomes(
  { dados }: ConteudoDoItem,
  { caracteristicas }: Pick<DadosDeClasse, "caracteristicas">,
): DestaquesDoItem {
  const nomes = caracteristicas.map(({ nome, nivel, tambemEm = [] }) =>
    comObservacao(nome, escreverNiveis([nivel, ...tambemEm])),
  );
  if (nomes.length === 0) return { dados, secoes: [] };
  return {
    dados: [...dados, { rotulo: "Características", valor: nomes.join(", ") }],
    secoes: [],
  };
}

function dadosDaConjuracao(conjuracao: Conjuracao | undefined, nomear: Nomear): DadoDoResumo[] {
  if (!conjuracao) return [];
  const { atributo, lista, recupera, preparadas } = conjuracao;
  const nome = atributos[atributo];
  const parte = preparadas === "nivel" ? "nível" : "metade do nível";
  return [
    { rotulo: "Habilidade de conjuração", valor: nome },
    { rotulo: "Lista de magias", valor: nomear("classe", lista) },
    { rotulo: "Espaços de magia", valor: `voltam no ${descansos[recupera]}` },
    ...(preparadas
      ? [
          {
            rotulo: "Magias preparadas",
            valor: `modificador de ${nome} + ${parte} da classe (mínimo 1)`,
          },
        ]
      : []),
  ];
}

/** O que se recebe em cada um dos 20 níveis. */
function tabelaDosNiveis({
  caracteristicas,
  conjuracao,
  subclasse,
}: Pick<DadosDeClasse, "caracteristicas" | "conjuracao" | "subclasse">): TabelaDoItem {
  const circulos = Math.max(0, ...(conjuracao?.espacos ?? []).map((espacos) => espacos.length));
  const { truques, conhecidas, espacos } = conjuracao ?? {};
  return {
    // As últimas colunas, de "1º" a "9º", são os espaços.
    titulo: circulos > 0 ? "Níveis e espaços de magia" : "Níveis",
    colunas: [
      "Nível",
      "Bônus de proficiência",
      "Características",
      ...(truques ? ["Truques"] : []),
      ...(conhecidas ? [conhecidas.nome] : []),
      ...Array.from({ length: circulos }, (_, circulo) => `${circulo + 1}º`),
    ],
    linhas: Array.from({ length: NIVEL_MAXIMO }, (_, indice) => {
      const nivel = indice + 1;
      const nomes = caracteristicas
        .filter(({ nivel: primeiro, tambemEm = [] }) => [primeiro, ...tambemEm].includes(nivel))
        .map(({ nome }) => nome);
      if (subclasse?.niveis.includes(nivel)) {
        const escolhida = nivel === subclasse.niveis[0];
        const daSubclasse = escolhida ? subclasse.nome : `Característica de ${subclasse.nome}`;
        if (!nomes.includes(daSubclasse)) nomes.push(daSubclasse);
      }
      return [
        `${nivel}º`,
        comSinal(proficienciaPorNivel(nivel)),
        nomes.join(", ") || "—",
        ...(truques ? [String(truques[indice])] : []),
        ...(conhecidas ? [String(conhecidas.quantidades[indice])] : []),
        ...Array.from({ length: circulos }, (_, circulo) => {
          const quantos = espacos?.[indice]?.[circulo] ?? 0;
          return quantos === 0 ? "—" : String(quantos);
        }),
      ];
    }),
  };
}
