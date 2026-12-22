import {
  escreverNiveis,
  type CaracteristicaComEfeitos,
  type CaracteristicaPorNivel,
  type ComCaracteristicas,
} from "./caracteristicas";
import {
  atributos,
  comSinal,
  modificador,
  pericias,
  proficienciaPorNivel,
  type Atributo,
  type Pericia,
} from "./dnd5e";
import { descreverEfeitos, type Efeito, type Nomear } from "./efeitos";
import { chavesDe, comObservacao } from "./escrita";
import type { FichaCompleta, ItensDaFicha } from "./ficha-completa";

/** Uma parte de um valor e de onde ela vem. A soma das parcelas é sempre o valor. */
export interface Parcela {
  readonly origem: string;
  readonly valor: number;
  /** Pronta para a tela, como "+2". */
  readonly escrito: string;
}

export interface ValorDaFicha {
  /** Não se repete na Ficha, como "pv", "modificador:for" ou "pericia:atletismo". */
  readonly chave: string;
  readonly rotulo: string;
  /** `null` se ainda falta algo para calculá-lo. */
  readonly valor: number | null;
  /** Pronto para a tela; "—" sem o valor. */
  readonly escrito: string;
  /** Só as que já se conhecem, se `valor` for `null`. */
  readonly parcelas: readonly Parcela[];
  /** O que falta para calculá-lo, como "o nível"; vazio se há um valor. */
  readonly faltam: readonly string[];
  /** O que pode mudá-lo e ainda não entrou na conta. Com alguma, o valor é parcial. */
  readonly ressalvas: readonly string[];
}

/** Um Efeito que o Personagem tem e que a Ficha ainda não calcula. */
export interface EfeitoForaDoCalculo {
  /** De onde vem, como "Anão, Resiliência Anã". */
  readonly origem: string;
  readonly texto: string;
}

export interface AtributoDaFicha {
  readonly atributo: Atributo;
  readonly nome: string;
  readonly valor: ValorDaFicha;
  readonly modificador: ValorDaFicha;
  readonly salvaguarda: ValorDaFicha;
}

export interface ValoresDaFicha {
  readonly atributos: readonly AtributoDaFicha[];
  readonly pericias: readonly ValorDaFicha[];
  readonly proficiencia: ValorDaFicha;
  readonly pv: ValorDaFicha;
  /** Sem armadura nem escudo. */
  readonly ca: ValorDaFicha;
  readonly iniciativa: ValorDaFicha;
  readonly foraDoCalculo: readonly EfeitoForaDoCalculo[];
}

/** Uma parcela que pode ainda não ser conhecida. */
interface Termo {
  readonly origem: string;
  readonly valor: number | null;
  readonly faltam?: readonly string[];
  readonly ressalvas?: readonly string[];
}

/** Um Efeito que já vale no nível do Personagem. */
interface EfeitoDaFicha {
  readonly efeito: Efeito;
  readonly origem: string;
  /** Quantas vezes foi recebido, em uma característica que volta em outros níveis. */
  readonly vezes: number;
}

/** Até onde um aumento leva um atributo, se o Efeito não disser outro limite. */
const MAXIMO_DO_ATRIBUTO = 20;
const FALTA_O_NIVEL = "o nível";

/**
 * O cálculo base: das escolhas aos valores. Dos Efeitos, só entram os que não dependem de uma
 * escolha e são da raça, da sub-raça ou da classe: aumentos de atributo e proficiências em
 * perícias e salvaguardas. Os outros vão para `foraDoCalculo` e, se mudariam um valor, viram uma
 * ressalva dele. `indefinidas` são escolhas por fazer que podem mudar qualquer valor.
 */
export function calcularFicha(
  { nivel, atributos: digitados }: FichaCompleta,
  { raca, subRaca, classe }: ItensDaFicha,
  indefinidas: readonly string[],
  nomear: Nomear,
): ValoresDaFicha {
  const efeitos = [raca, subRaca, classe].flatMap((item) =>
    item ? efeitosDe(item.nome, item.dados, nivel ?? 1) : [],
  );

  const restantes = efeitos.flatMap(({ efeito, origem }) => {
    const resto = foraDaConta(efeito);
    if (!resto) return [];
    const muda = valoresQueMuda(resto);
    // O nível já passou: não precisa estar escrito.
    return descreverEfeitos([resto], nomear, resto.nivel).map(({ texto }) => ({
      origem,
      texto,
      muda,
    }));
  });
  /** As de um valor, além das que vêm com as parcelas dele. */
  const ressalvasDe = (chave: string): string[] => [
    ...indefinidas,
    ...restantes
      .filter(({ muda }) => muda.includes(chave))
      .map(({ origem, texto }) => `Ainda não conta: ${origem} (${texto}).`),
  ];

  const proficiencia = somar("proficiencia", "Bônus de proficiência", comSinal, [
    {
      origem: `${nivel}º nível`,
      valor: nivel === null ? null : proficienciaPorNivel(nivel),
      faltam: [FALTA_O_NIVEL],
    },
  ]);
  /** Vazio se não há proficiência. Mais de uma origem não a dobra. */
  const comProficiencia = (origens: readonly string[]): Termo[] =>
    origens.length === 0
      ? []
      : [{ ...termoDe(proficiencia), origem: `${proficiencia.rotulo} (${origens.join("; ")})` }];

  const calcularAtributo = (atributo: Atributo): AtributoDaFicha => {
    const nome = atributos[atributo];
    const valor = somar(
      `atributo:${atributo}`,
      nome,
      String,
      termosDoAtributo(atributo, digitados[atributo], efeitos),
      ressalvasDe(`atributo:${atributo}`),
    );
    const mod = somar(`modificador:${atributo}`, `Modificador de ${nome}`, comSinal, [
      {
        ...termoDe(valor),
        origem: `${nome} ${valor.escrito}`,
        valor: valor.valor === null ? null : modificador(valor.valor),
      },
    ]);
    const salvaguarda = somar(
      `salvaguarda:${atributo}`,
      `Salvaguarda de ${nome}`,
      comSinal,
      [termoDe(mod), ...comProficiencia(origensDe(efeitos, "salvaguardas", atributo))],
      ressalvasDe(`salvaguarda:${atributo}`),
    );
    return { atributo, nome, valor, modificador: mod, salvaguarda };
  };
  const todos = chavesDe(atributos).map(calcularAtributo);
  const modificadorDe = (atributo: Atributo) =>
    termoDe(todos.find((outro) => outro.atributo === atributo)!.modificador);

  return {
    atributos: todos,
    pericias: chavesDe(pericias).map((pericia: Pericia) =>
      somar(
        `pericia:${pericia}`,
        pericias[pericia].nome,
        comSinal,
        [
          modificadorDe(pericias[pericia].atributo),
          ...comProficiencia(origensDe(efeitos, "pericias", pericia)),
        ],
        ressalvasDe(`pericia:${pericia}`),
      ),
    ),
    proficiencia,
    pv: somar(
      "pv",
      "PV máximos",
      String,
      termosDosPv(
        classe && { nome: classe.nome, dado: classe.dados.dadoDeVida },
        nivel,
        modificadorDe("con"),
      ),
      ressalvasDe("pv"),
    ),
    ca: somar(
      "ca",
      "CA sem armadura",
      String,
      [{ origem: "Base", valor: 10 }, modificadorDe("des")],
      ressalvasDe("ca"),
    ),
    iniciativa: somar(
      "iniciativa",
      "Iniciativa",
      comSinal,
      [modificadorDe("des")],
      ressalvasDe("iniciativa"),
    ),
    foraDoCalculo: restantes.map(({ origem, texto }) => ({ origem, texto })),
  };
}

function efeitosDe(
  item: string,
  { efeitos = [], caracteristicas }: ComCaracteristicas<CaracteristicaComEfeitos | CaracteristicaPorNivel>,
  nivel: number,
): EfeitoDaFicha[] {
  const jaValem = (deles: readonly Efeito[], origem: string, vezes: number) =>
    deles
      .filter((efeito) => (efeito.nivel ?? 1) <= nivel)
      .map((efeito) => ({ efeito, origem, vezes }));
  return [
    ...jaValem(efeitos, item, 1),
    ...caracteristicas.flatMap((caracteristica) => {
      const { nome, nivel: primeiro = 1, efeitos: dela = [] } = caracteristica;
      const tambemEm = "tambemEm" in caracteristica ? (caracteristica.tambemEm ?? []) : [];
      const recebida = [primeiro, ...tambemEm].filter((quando) => quando <= nivel);
      if (recebida.length === 0) return [];
      const quando = tambemEm.length > 0 ? escreverNiveis(recebida) : undefined;
      return jaValem(dela, comObservacao(`${item}, ${nome}`, quando), recebida.length);
    }),
  ];
}

type AumentoDeAtributo = Extract<Efeito, { tipo: "bonus"; em: "atributo" }>;

function ehAumentoFixo(efeito: Efeito): efeito is AumentoDeAtributo & { readonly valor: number } {
  return efeito.tipo === "bonus" && efeito.em === "atributo" && typeof efeito.valor === "number";
}

/** O que sobra de um Efeito, sem o que este cálculo aplica; `null` se nada. */
function foraDaConta(efeito: Efeito): Efeito | null {
  if (ehAumentoFixo(efeito)) return null;
  if (efeito.tipo !== "proficiencia") return efeito;
  const { pericias: _pericias, salvaguardas: _salvaguardas, ...resto } = efeito;
  const { tipo: _tipo, nivel: _nivel, ...outras } = resto;
  return Object.keys(outras).length > 0 ? resto : null;
}

const todasAsPericias = chavesDe(pericias).map((pericia) => `pericia:${pericia}`);
const todasAsSalvaguardas = chavesDe(atributos).map((atributo) => `salvaguarda:${atributo}`);
const todosOsValores = [
  ...chavesDe(atributos).map((atributo) => `atributo:${atributo}`),
  ...todasAsSalvaguardas,
  ...todasAsPericias,
  "pv",
  "ca",
  "iniciativa",
];

/** As chaves dos valores que um Efeito muda ou, em uma escolha, pode mudar. */
function valoresQueMuda(efeito: Efeito): readonly string[] {
  switch (efeito.tipo) {
    case "bonus":
      return valoresDoBonus(efeito);
    case "formula-de-ca":
      return ["ca"];
    case "proficiencia":
      return [
        ...(efeito.pericias ?? []).map((pericia) => `pericia:${pericia}`),
        ...(efeito.salvaguardas ?? []).map((atributo) => `salvaguarda:${atributo}`),
      ];
    case "especializacao":
      return (efeito.pericias ?? []).map((pericia) => `pericia:${pericia}`);
    case "escolha": {
      const { entre } = efeito;
      if (entre.de === "opcoes") {
        return entre.opcoes.flatMap(({ efeitos = [] }) => efeitos.flatMap(valoresQueMuda));
      }
      if (entre.de === "pericias") {
        return entre.pericias?.map((pericia) => `pericia:${pericia}`) ?? todasAsPericias;
      }
      return entre.de === "talentos" ? todosOsValores : [];
    }
    default:
      return [];
  }
}

function valoresDoBonus(bonus: Extract<Efeito, { tipo: "bonus" }>): readonly string[] {
  switch (bonus.em) {
    case "atributo":
      return [`atributo:${bonus.atributo}`];
    case "ca":
      // A CA desta Ficha é a de quem está sem armadura.
      return bonus.quando === "com-armadura" ? [] : ["ca"];
    case "pv":
    case "iniciativa":
      return [bonus.em];
    case "pericia":
      return bonus.pericia === "todas" ? todasAsPericias : [`pericia:${bonus.pericia}`];
    case "salvaguarda":
      return bonus.atributo === "todas" ? todasAsSalvaguardas : [`salvaguarda:${bonus.atributo}`];
    default:
      return [];
  }
}

/** De onde vem a proficiência em uma perícia ou salvaguarda. */
function origensDe(
  efeitos: readonly EfeitoDaFicha[],
  campo: "pericias" | "salvaguardas",
  procurada: Pericia | Atributo,
): string[] {
  const origens = efeitos.flatMap(({ efeito, origem }) => {
    const dadas: readonly string[] = efeito.tipo === "proficiencia" ? (efeito[campo] ?? []) : [];
    return dadas.includes(procurada) ? [origem] : [];
  });
  return semRepetir(origens);
}

/** O dado inteiro no 1º nível e a média dele nos outros, com a Constituição em todos. */
function termosDosPv(
  classe: { readonly nome: string; readonly dado: number } | null,
  nivel: number | null,
  constituicao: Termo,
): Termo[] {
  if (!classe || nivel === null) {
    const faltam = [...(classe ? [] : ["a classe"]), ...(nivel === null ? [FALTA_O_NIVEL] : [])];
    return [{ origem: "Classe e nível", valor: null, faltam }, constituicao];
  }
  const { nome, dado } = classe;
  const seguintes = nivel - 1;
  const media = dado / 2 + 1;
  const porNivel = constituicao.valor;
  const quais = nivel === 2 ? "2º nível" : `2º ao ${nivel}º nível`;
  // Cada nível depois do primeiro dá pelo menos 1 PV.
  const aCompletar = porNivel === null ? 0 : Math.max(0, 1 - media - porNivel) * seguintes;
  return [
    { origem: `${nome}, 1º nível: d${dado} inteiro`, valor: dado },
    ...(seguintes > 0
      ? [{ origem: `${nome}, ${quais}: ${media} por nível, a média do d${dado}`, valor: media * seguintes }]
      : []),
    {
      ...constituicao,
      origem: porNivel === null ? constituicao.origem : `${constituicao.origem}, ${comSinal(porNivel)} em cada nível`,
      valor: porNivel === null ? null : porNivel * nivel,
    },
    ...(aCompletar > 0 ? [{ origem: "Mínimo de 1 PV por nível", valor: aCompletar }] : []),
  ];
}

/** Cada aumento soma até o limite dele, mas não baixa um valor que já o passava. */
function termosDoAtributo(
  atributo: Atributo,
  digitado: number | null,
  efeitos: readonly EfeitoDaFicha[],
): Termo[] {
  const faltam = [`o valor de ${atributos[atributo]}`];
  const termos: Termo[] = [{ origem: "Valor digitado", valor: digitado, faltam }];
  let atual = digitado;
  for (const { efeito, origem, vezes } of efeitos) {
    if (!ehAumentoFixo(efeito) || efeito.atributo !== atributo || atual === null) continue;
    const somado = atual + efeito.valor * vezes;
    const novo =
      efeito.valor < 0
        ? Math.max(1, somado)
        : Math.max(atual, Math.min(somado, efeito.maximo ?? MAXIMO_DO_ATRIBUTO));
    termos.push({ origem, valor: novo - atual });
    atual = novo;
  }
  return termos;
}

function termoDe({ rotulo, valor, faltam, ressalvas }: ValorDaFicha): Termo {
  return { origem: rotulo, valor, faltam, ressalvas };
}

function somar(
  chave: string,
  rotulo: string,
  escrever: (valor: number) => string,
  termos: readonly Termo[],
  ressalvas: readonly string[] = [],
): ValorDaFicha {
  const conhecidos = termos.flatMap(({ origem, valor }) => (valor === null ? [] : [{ origem, valor }]));
  const valor =
    conhecidos.length < termos.length
      ? null
      : conhecidos.reduce((soma, parcela) => soma + parcela.valor, 0);
  return {
    chave,
    rotulo,
    valor,
    escrito: valor === null ? "—" : escrever(valor),
    parcelas: conhecidos.map((parcela, indice) => ({
      ...parcela,
      // Só a primeira de um valor sem sinal, como o 10 da CA, vai sem ele.
      escrito: (indice === 0 ? escrever : comSinal)(parcela.valor),
    })),
    faltam: semRepetir(termos.flatMap((termo) => (termo.valor === null ? (termo.faltam ?? []) : []))),
    ressalvas: semRepetir([...ressalvas, ...termos.flatMap((termo) => termo.ressalvas ?? [])]),
  };
}

function semRepetir(textos: readonly string[]): string[] {
  return [...new Set(textos)];
}
