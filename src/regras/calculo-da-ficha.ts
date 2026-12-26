import { calcularAtaques, entraEmAlgumAtaque, type AtaqueDaFicha } from "./ataques";
import { acharConjuracao, calcularConjuracao, type ConjuracaoDaFicha } from "./conjuracao";
import { escreverNiveis } from "./caracteristicas";
import { escreverMetros } from "./deslocamento";
import {
  armaduras,
  atributos,
  comSinal,
  condicoes,
  descansos,
  deslocamentos,
  gruposDeArmas,
  mediaDoDado,
  modificador,
  pericias,
  proficienciaPorNivel,
  tiposDeDano,
  type Atributo,
  type Descanso,
  type ModoDeDeslocamento,
  type Pericia,
} from "./dnd5e";
import { defesasDosEfeitos, type Defesa } from "./dano";
import type { DadosDeArmadura, EmUso, Peca } from "./equipados";
import {
  escreverEfeito,
  escreverFormaDeConjurar,
  type Bonus,
  type Nomear,
  type Proficiencias,
  type Quantidade,
  type SituacaoDaArmadura,
} from "./efeitos";
import {
  origensDe,
  type EfeitoDaFicha,
  type EfeitoDireto,
  type Raiz,
  type Reunido,
} from "./efeitos-da-ficha";
import { chavesDe, comObservacao, semRepetir } from "./escrita";
import type { BibliotecaDaFicha, FichaCompleta, ItensDaFicha } from "./ficha-completa";
import { LIMITE_DE_SINTONIZACAO } from "./inventario";
import type { PvDigitado } from "./pv-digitados";
import { SALVAGUARDA_CONTRA_A_MORTE } from "./rolagens-do-inimigo";
import { idNaBiblioteca } from "./tipos-da-biblioteca";

/** Uma parte de um valor e de onde ela vem. A soma das parcelas é sempre o valor. */
export interface Parcela {
  readonly origem: string;
  readonly valor: number;
  /** Pronta para a tela, como "+2". */
  readonly escrito: string;
}

/** O que as contas dizem de um valor. */
export interface Calculo {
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

export interface ValorDaFicha extends Calculo {
  /** Não se repete na Ficha, como "pv", "modificador:for" ou "pericia:atletismo". */
  readonly chave: string;
  readonly rotulo: string;
  /** O que ele seria sem o Valor fixado que está no lugar dele; `null` se é o próprio calculado. */
  readonly calculado: Calculo | null;
  /** O que o muda só em certas situações, e por isso não está nele. */
  readonly situacionais: readonly string[];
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
  /** Com a armadura e o escudo que ele usa. */
  readonly ca: ValorDaFicha;
  readonly iniciativa: ValorDaFicha;
  /** Sem o modificador de um atributo: só o que vale em toda salvaguarda. É só para rolar. */
  readonly testeContraAMorte: ValorDaFicha;
  /** Quantos itens mágicos podem estar sintonizados. */
  readonly limiteDeSintonizacao: number;
  /** Um por modo que o Personagem tem. O de caminhada vem sempre, e é o primeiro. */
  readonly deslocamentos: readonly ValorDaFicha[];
  readonly recursos: readonly RecursoDaFicha[];
  readonly ataques: readonly AtaqueDaFicha[];
  readonly conjuracao: ConjuracaoDaFicha;
  /** À parte das que o Mestre escolhe para a classe. */
  readonly magiasConcedidas: readonly MagiaConcedidaNaFicha[];
  /** O que o Personagem tem e não é um número dele. Só as que têm algo. */
  readonly listas: readonly ListaDaFicha[];
  /** As contra dano, que também estão por escrito em `listas`. */
  readonly defesas: readonly Defesa[];
  readonly foraDoCalculo: readonly EfeitoForaDoCalculo[];
}

export interface RecursoDaFicha {
  /** A mesma nos níveis em que o recurso melhora. */
  readonly chave: string;
  readonly nome: string;
  readonly usos: ValorDaFicha;
  /** O menor descanso em que os usos voltam. */
  readonly descanso: Descanso;
  /** O mesmo por escrito, como "descanso curto ou longo". */
  readonly recupera: string;
}

/** Uma magia que vem de um Efeito, à parte das que a classe conjura. */
export interface MagiaConcedidaNaFicha {
  /** `null` se ela não está na Biblioteca. */
  readonly id: string | null;
  readonly nome: string;
  /** Como "à vontade, com Inteligência". */
  readonly forma: string;
  readonly origem: string;
}

/** Como as resistências. Nada se repete: o que vem de dois lugares tem as duas origens. */
export interface ListaDaFicha {
  readonly titulo: string;
  readonly itens: readonly { readonly nome: string; readonly origem: string }[];
}

export const todasAsPericias = chavesDe(pericias).map((pericia) => `pericia:${pericia}`);
const todasAsSalvaguardas = [
  ...chavesDe(atributos).map((atributo) => `salvaguarda:${atributo}`),
  SALVAGUARDA_CONTRA_A_MORTE,
];
const todosOsDeslocamentos = chavesDe(deslocamentos).map((modo) => `deslocamento:${modo}`);
/** As chaves dos que um Efeito pode mudar por si, sem contar os que dependem deles. */
export const todosOsValores: readonly string[] = [
  ...chavesDe(atributos).map((atributo) => `atributo:${atributo}`),
  ...todasAsSalvaguardas,
  ...todasAsPericias,
  ...todosOsDeslocamentos,
  "pv",
  "ca",
  "iniciativa",
  "ataque",
  "dano",
];

/** Os que mudam conforme a armadura ou o escudo que ele usa. */
export const valoresDaArmadura: readonly string[] = ["ca", "pericia:furtividade", ...todosOsDeslocamentos];

/** Uma subclasse também pode trazer outra conjuração, com outros espaços e limites. */
export const valoresDaSubclasse: readonly string[] = [...todosOsValores, "conjuracao"];

/** Todos, um a um, sem os agrupar. */
export function listarValores(valores: ValoresDaFicha): ValorDaFicha[] {
  const { atributos, pericias, proficiencia, pv, ca, iniciativa, deslocamentos, recursos, ataques, conjuracao } =
    valores;
  return [
    ...atributos.flatMap(({ valor, modificador, salvaguarda }) => [valor, modificador, salvaguarda]),
    ...pericias,
    proficiencia,
    pv,
    ca,
    iniciativa,
    ...deslocamentos,
    ...recursos.map(({ usos }) => usos),
    ...ataques.flatMap(({ ataque, danos }) => [ataque, ...danos.map(({ valor }) => valor)]),
    ...conjuracao.habilidades.flatMap(({ cd, ataque }) => [cd, ataque]),
    ...conjuracao.espacos.map(({ total }) => total),
    ...conjuracao.limites.map(({ maximo }) => maximo),
  ];
}

/** Uma parcela que pode ainda não ser conhecida. */
export interface Termo {
  readonly origem: string;
  readonly valor: number | null;
  readonly faltam?: readonly string[];
  readonly ressalvas?: readonly string[];
  /** O rótulo do Valor fixado de onde ele sai, se sai de um. */
  readonly fixado?: string | undefined;
}

/** Até onde um aumento leva um atributo, se o Efeito não disser outro limite. */
const MAXIMO_DO_ATRIBUTO = 20;
const FALTA_O_NIVEL = "o nível";

/** O que falta saber e quais valores isso pode mudar. */
export interface Incerteza {
  readonly texto: string;
  /**
   * As chaves deles. Com "/", só em uma situação, como "ca/com-armadura", ou com certas armas, como
   * "dano/armas-a-distancia"; "ataque" e "dano" são os de todas.
   */
  readonly muda: readonly string[];
}

/** O que as contas usam além das escolhas. */
interface Base {
  readonly efeitos: readonly EfeitoDaFicha[];
  readonly emUso: EmUso;
  readonly incertezas: readonly Incerteza[];
}

/** Com o que cada valor é montado. */
export interface Contas {
  somar(
    chave: string,
    rotulo: string,
    escrever: (valor: number) => string,
    termos: readonly Termo[],
    ressalvas?: readonly string[],
    situacionais?: readonly string[],
  ): ValorDaFicha;
  /** Vazio se não há proficiência. Mais de uma origem não a dobra. */
  comProficiencia(origens: readonly string[], rotulo?: string): Termo[];
  /** `linha` é a do inventário de onde o bônus vem, se vem de uma. */
  somarBonus(serve: (bonus: Bonus, linha: string | undefined) => boolean): Termo[];
  /** Os Efeitos que não valem na situação de agora, por extenso. */
  lembrar(serve: (efeito: EfeitoDireto) => boolean): string[];
  modificadorDe(atributo: Atributo): Termo;
  /** As de um valor, pelas chaves em que uma `Incerteza` pode falar dele. */
  ressalvasDe(...chaves: readonly string[]): string[];
}

/** Das escolhas e dos Efeitos que já valem aos valores. */
export function calcularFicha(
  { classe: daClasse, nivel, pvDigitados, atributos: digitados, fixados }: FichaCompleta,
  itens: ItensDaFicha,
  { efeitos, emUso, incertezas }: Base,
  { nomear, conteudo }: Pick<BibliotecaDaFicha, "nomear" | "conteudo">,
): ValoresDaFicha {
  const { raca, classe } = itens;
  /** O fixado, se houver, já entra aqui no lugar do calculado: é ele que os outros valores usam. */
  const somar: Contas["somar"] = (chave, rotulo, escrever, termos, ressalvas = [], situacionais = []) => {
    const calculado = calcular(escrever, termos, ressalvas);
    const fixado = fixados[chave];
    if (fixado === undefined) return { chave, rotulo, ...calculado, calculado: null, situacionais };
    const parcela = { origem: "Alterado à mão", valor: fixado, escrito: escrever(fixado) };
    return {
      chave,
      rotulo,
      valor: fixado,
      escrito: parcela.escrito,
      parcelas: [parcela],
      faltam: [],
      ressalvas: [],
      calculado,
      situacionais,
    };
  };

  const foraDoCalculo = efeitos.flatMap(({ efeito, origem }) =>
    ehAumento(efeito) && dependeDeAtributo(efeito.valor)
      ? [{ origem, texto: escreverEfeito(efeito, nomear), muda: `atributo:${efeito.atributo}` }]
      : [],
  );
  const situacoes: Readonly<Record<SituacaoDaArmadura, boolean>> = {
    "com-armadura": emUso.armadura !== null,
    "sem-armadura": emUso.armadura === null,
    "sem-armadura-nem-escudo": emUso.armadura === null && emUso.escudo === null,
    "sem-armadura-pesada": emUso.armadura?.dados.armadura !== "pesada",
  };
  const vale = (quando: SituacaoDaArmadura | undefined): boolean =>
    quando === undefined || situacoes[quando];
  /** Uma chave e ela em cada situação que vale agora. */
  const nestaSituacao = (chave: string): string[] => [
    chave,
    ...chavesDe(situacoes)
      .filter(vale)
      .map((quando) => naSituacao(chave, quando)),
  ];
  const ressalvasDe: Contas["ressalvasDe"] = (...chaves) => [
    ...incertezas.filter(({ muda }) => muda.some((chave) => chaves.includes(chave))).map(({ texto }) => texto),
    ...foraDoCalculo
      .filter(({ muda }) => chaves.includes(muda))
      .map(({ origem, texto }) => `Ainda não conta: ${origem} (${texto}).`),
  ];

  const proficiencia = somar("proficiencia", "Bônus de proficiência", comSinal, [
    {
      origem: `${nivel}º nível`,
      valor: nivel === null ? null : proficienciaPorNivel(nivel),
      faltam: [FALTA_O_NIVEL],
    },
  ]);
  const comProficiencia: Contas["comProficiencia"] = (origens, rotulo = proficiencia.rotulo) =>
    origens.length === 0
      ? []
      : [citarFixado(termoDe(proficiencia), `${rotulo} (${origens.join("; ")})`, rotulo)];

  const medir = (quantidade: Quantidade, origem: string): Termo => {
    if (typeof quantidade === "number") return { origem, valor: quantidade };
    const { de, vezes = 1, mais = 0, minimo = -Infinity } = quantidade;
    const base: Termo =
      de === "nivel"
        ? { origem, valor: nivel, faltam: [FALTA_O_NIVEL] }
        : de === "proficiencia"
          ? termoDe(proficiencia)
          : modificadorDe(de);
    return {
      ...citarFixado(base, origem),
      valor: base.valor === null ? null : Math.max(minimo, base.valor * vezes + mais),
    };
  };
  const somarBonus: Contas["somarBonus"] = (serve) =>
    efeitos.flatMap(({ efeito, origem, linha }) =>
      efeito.tipo === "bonus" && serve(efeito, linha) ? [medir(efeito.valor, origem)] : [],
    );
  const lembrar: Contas["lembrar"] = (serve) =>
    efeitos.flatMap(({ efeito, origem }) =>
      serve(efeito) ? [comObservacao(escreverEfeito(efeito, nomear), origem)] : [],
    );

  const calcularAtributo = (atributo: Atributo) => {
    const nome = atributos[atributo];
    const valor = somar(
      `atributo:${atributo}`,
      nome,
      String,
      termosDoAtributo(atributo, digitados[atributo], efeitos, medir),
      ressalvasDe(`atributo:${atributo}`),
    );
    const mod = somar(`modificador:${atributo}`, `Modificador de ${nome}`, comSinal, [
      {
        ...citarFixado(termoDe(valor), `${nome} ${valor.escrito}`, nome),
        valor: valor.valor === null ? null : modificador(valor.valor),
      },
    ]);
    return { atributo, nome, valor, modificador: mod };
  };
  // Nenhum depende do modificador de outro: veja `foraDoCalculo`.
  const semSalvaguardas = chavesDe(atributos).map(calcularAtributo);
  function modificadorDe(atributo: Atributo): Termo {
    const { valor, modificador } = semSalvaguardas.find((outro) => outro.atributo === atributo)!;
    if (modificador.calculado) return termoDe(modificador);
    return citarFixado({ ...termoDe(modificador), fixado: termoDe(valor).fixado }, modificador.rotulo);
  }

  const contas: Contas = { somar, comProficiencia, somarBonus, lembrar, modificadorDe, ressalvasDe };
  const conjuracao = calcularConjuracao(acharConjuracao(itens, nivel), nivel, efeitos, contas);

  return {
    atributos: semSalvaguardas.map((calculado) => {
      const { atributo, nome } = calculado;
      const salvaguarda = somar(
        `salvaguarda:${atributo}`,
        `Salvaguarda de ${nome}`,
        comSinal,
        [
          modificadorDe(atributo),
          ...comProficiencia(origensDe(efeitos, "proficiencia", "salvaguardas", atributo)),
          ...somarBonus((bonus) => bonus.em === "salvaguarda" && [atributo, "todas"].includes(bonus.atributo)),
        ],
        ressalvasDe(`salvaguarda:${atributo}`),
      );
      return { ...calculado, salvaguarda };
    }),
    pericias: chavesDe(pericias).map((pericia: Pericia) => {
      const proficiente = origensDe(efeitos, "proficiencia", "pericias", pericia);
      const especialista = origensDe(efeitos, "especializacao", "pericias", pericia);
      return somar(
        `pericia:${pericia}`,
        pericias[pericia].nome,
        comSinal,
        [
          modificadorDe(pericias[pericia].atributo),
          ...comProficiencia(proficiente),
          ...comProficiencia(proficiente.length > 0 ? especialista : [], "Especialização"),
          ...somarBonus((bonus) => bonus.em === "pericia" && [pericia, "todas"].includes(bonus.pericia)),
        ],
        ressalvasDe(`pericia:${pericia}`),
        pericia === "furtividade" && emUso.armadura?.dados.desvantagemEmFurtividade
          ? [`desvantagem, por ${emUso.armadura.nome}`]
          : [],
      );
    }),
    proficiencia,
    pv: somar(
      "pv",
      "PV máximos",
      String,
      [
        ...termosDosPv(
          classe && { nome: classe.nome, dado: classe.dados.dadoDeVida },
          nivel,
          modificadorDe("con"),
          pvDigitados.filter(({ classe }) => classe === daClasse),
        ),
        ...somarBonus(({ em }) => em === "pv"),
      ],
      ressalvasDe("pv"),
    ),
    ca: calcularCA(),
    iniciativa: somar(
      "iniciativa",
      "Iniciativa",
      comSinal,
      [modificadorDe("des"), ...somarBonus(({ em }) => em === "iniciativa")],
      ressalvasDe("iniciativa"),
    ),
    testeContraAMorte: somar(
      SALVAGUARDA_CONTRA_A_MORTE,
      "Teste contra a morte",
      comSinal,
      somarBonus((bonus) => bonus.em === "salvaguarda" && bonus.atributo === "todas"),
      ressalvasDe(SALVAGUARDA_CONTRA_A_MORTE),
    ),
    limiteDeSintonizacao: somarBonus(({ em }) => em === "sintonizacao").reduce(
      (limite, { valor }) => limite + (valor ?? 0),
      LIMITE_DE_SINTONIZACAO,
    ),
    deslocamentos: calcularDeslocamentos(),
    recursos: calcularRecursos(),
    ataques: calcularAtaques(emUso, efeitos, contas),
    conjuracao,
    magiasConcedidas: efeitos.flatMap(({ efeito, origem }) => {
      if (efeito.tipo !== "magia") return [];
      const id = idNaBiblioteca({ tipo: "magia", chave: efeito.magia });
      return [
        {
          id: conteudo(id) ? id : null,
          nome: nomear("magia", efeito.magia),
          forma: escreverFormaDeConjurar(efeito).join(", "),
          origem,
        },
      ];
    }),
    listas: listar(efeitos, emUso, conjuracao.habilidades.length > 0, nomear),
    defesas: defesasDosEfeitos(efeitos),
    foraDoCalculo: foraDoCalculo.map(({ origem, texto }) => ({ origem, texto })),
  };

  /**
   * A da armadura vestida ou, sem nenhuma, a de uma das fórmulas possíveis: a de maior resultado.
   * As fórmulas não se somam, nem entre si nem com a armadura.
   */
  function calcularCA(): ValorDaFicha {
    const { armadura, escudo } = emUso;
    const podeUsar = (efeito: EfeitoDireto) =>
      efeito.tipo === "formula-de-ca" && !armadura && (efeito.escudo || !escudo);
    const semArmadura = [
      { origem: "Base", base: 10, atributos: ["des"] as readonly Atributo[] },
      ...efeitos.flatMap(({ efeito, origem }) =>
        efeito.tipo === "formula-de-ca" && podeUsar(efeito)
          ? [{ ...efeito, origem: `Base (${origem})` }]
          : [],
      ),
    ].map(({ origem, base, atributos }): Termo[] => [
      { origem, valor: base },
      ...atributos.map(modificadorDe),
    ]);
    const formulas = (armadura ? [termosDaArmadura(armadura)] : semArmadura).map((termos) => {
      // Uma que ainda não dá para calcular pode ser a maior: a CA fica sem valor até lá.
      const total = termos.reduce((soma, { valor }) => soma + (valor ?? Infinity), 0);
      return { termos, total };
    });
    const melhor = formulas.reduce((maior, outra) => (outra.total > maior.total ? outra : maior));
    const deTodas = formulas.flatMap(({ termos }) => termos.flatMap(({ ressalvas = [] }) => ressalvas));
    return somar(
      "ca",
      "CA",
      String,
      [
        ...melhor.termos,
        ...(escudo ? [{ origem: escudo.nome, valor: escudo.dados.ca }] : []),
        ...somarBonus((bonus) => bonus.em === "ca" && vale(bonus.quando)),
      ],
      [...ressalvasDe(...nestaSituacao("ca")), ...deTodas],
      lembrar(
        (efeito) =>
          (efeito.tipo === "bonus" && efeito.em === "ca" && !vale(efeito.quando)) ||
          (efeito.tipo === "formula-de-ca" && !podeUsar(efeito)),
      ),
    );
  }

  function termosDaArmadura({ nome, dados }: Peca<DadosDeArmadura>): Termo[] {
    const base = { origem: nome, valor: dados.ca };
    if (dados.armadura === "pesada") return [base];
    const destreza = modificadorDe("des");
    if (dados.armadura === "leve") return [base, destreza];
    const valor = destreza.valor === null ? null : Math.min(destreza.valor, 2);
    return [base, { ...destreza, origem: `${destreza.origem}, até +2`, valor }];
  }

  function calcularDeslocamentos(): ValorDaFicha[] {
    const daRaca = raca?.dados.deslocamento ?? [];
    return chavesDe(deslocamentos).flatMap((modo: ModoDeDeslocamento) => {
      const chave = `deslocamento:${modo}`;
      const doModo = daRaca.find((outro) => outro.modo === modo);
      const doBonus = (efeito: EfeitoDireto, agora: boolean) =>
        efeito.tipo === "bonus" &&
        efeito.em === "deslocamento" &&
        efeito.modo === modo &&
        vale(efeito.quando) === agora;
      const valendo = somarBonus((bonus) => doBonus(bonus, true));
      const situacionais = lembrar((efeito) => doBonus(efeito, false));
      const tem = doModo || valendo.length > 0 || situacionais.length > 0;
      if (!tem && modo !== "caminhada") return [];
      const base: Termo[] = doModo
        ? [{ origem: raca!.nome, valor: doModo.metros }]
        : modo === "caminhada"
          ? [raca ? { origem: raca.nome, valor: 0 } : { origem: "Raça", valor: null, faltam: ["a raça"] }]
          : [];
      return [
        somar(
          chave,
          comObservacao(`Deslocamento de ${deslocamentos[modo]}`, doModo?.observacao),
          escreverMetros,
          [...base, ...valendo],
          ressalvasDe(...nestaSituacao(chave)),
          situacionais,
        ),
      ];
    });
  }

  /** De cada um, só o do maior nível. */
  function calcularRecursos(): RecursoDaFicha[] {
    const porChave = new Map<string, EfeitoDaFicha>();
    for (const recebido of efeitos) {
      if (recebido.efeito.tipo !== "recurso") continue;
      const anterior = porChave.get(recebido.efeito.chave);
      if (!anterior || recebido.nivel >= anterior.nivel) porChave.set(recebido.efeito.chave, recebido);
    }
    return [...porChave.values()].flatMap(({ efeito, origem }) => {
      if (efeito.tipo !== "recurso") return [];
      const { chave, nome, usos, recupera } = efeito;
      const quantos = medir(usos, origem);
      const valor = quantos.valor === null ? null : Math.max(0, quantos.valor);
      return [
        {
          chave,
          nome,
          usos: somar(`recurso:${chave}`, `Usos de ${nome}`, String, [{ ...quantos, valor }]),
          descanso: recupera,
          recupera: descansos[recupera],
        },
      ];
    });
  }
}

type AumentoDeAtributo = Extract<EfeitoDireto, { tipo: "bonus"; em: "atributo" }>;

function ehAumento(efeito: EfeitoDireto): efeito is AumentoDeAtributo {
  return efeito.tipo === "bonus" && efeito.em === "atributo";
}

/** Um atributo que dependesse do modificador de outro poderia acabar dependendo de si mesmo. */
function dependeDeAtributo(valor: Quantidade): boolean {
  return typeof valor === "object" && Object.hasOwn(atributos, valor.de);
}

function listar(
  efeitos: readonly EfeitoDaFicha[],
  emUso: EmUso,
  conjura: boolean,
  nomear: Nomear,
): ListaDaFicha[] {
  /** Com mais de uma forma de tirar nomes de um Efeito, os da primeira vêm antes. */
  const montar = (
    titulo: string,
    ...formas: ((efeito: EfeitoDireto, daFicha: EfeitoDaFicha) => readonly string[])[]
  ) => {
    const origens = new Map<string, string[]>();
    for (const nomesDe of formas) {
      for (const daFicha of efeitos) {
        const { efeito, origem } = daFicha;
        for (const nome of nomesDe(efeito, daFicha)) {
          origens.set(nome, semRepetir([...(origens.get(nome) ?? []), origem]));
        }
      }
    }
    const itens = [...origens].map(([nome, deles]) => ({ nome, origem: deles.join("; ") }));
    return itens.length > 0 ? [{ titulo, itens }] : [];
  };
  const comEspecializacao = new Set(
    efeitos.flatMap(({ efeito }) => (efeito.tipo === "especializacao" ? (efeito.ferramentas ?? []) : [])),
  );
  const danos =
    (tipo: "resistencia" | "vulnerabilidade" | "imunidade") =>
    (efeito: EfeitoDireto): string[] => {
      if (efeito.tipo !== tipo) return [];
      const { danos = [], condicao } = efeito;
      return danos.map((dano) => [tiposDeDano[dano], condicao].filter(Boolean).join(" "));
    };
  const proficiencias = (efeito: EfeitoDireto): Proficiencias => (efeito.tipo === "proficiencia" ? efeito : {});
  return [
    ...montar("Resistência a dano", danos("resistencia")),
    ...montar("Vulnerabilidade a dano", danos("vulnerabilidade")),
    ...montar("Imunidade a dano", danos("imunidade")),
    ...montar("Imunidade a condições", (efeito) =>
      efeito.tipo === "imunidade"
        ? (efeito.condicoes ?? []).map((qual) =>
            [condicoes[qual], efeito.condicao].filter(Boolean).join(" "),
          )
        : [],
    ),
    // Só os que ainda não aparecem em um ataque, como os de armas que ele não empunha.
    ...montar("Bônus em ataques e dano", (efeito, daFicha) =>
      efeito.tipo === "bonus" &&
      (efeito.em === "ataque" || efeito.em === "dano") &&
      !(conjura && efeito.em === "ataque" && efeito.com === "magias") &&
      !entraEmAlgumAtaque(daFicha, emUso)
        ? [escreverEfeito(efeito, nomear)]
        : [],
    ),
    ...montar("Proficiência em armaduras", (efeito) =>
      (proficiencias(efeito).armaduras ?? []).map((armadura) => armaduras[armadura][1]),
    ),
    ...montar(
      "Proficiência em armas",
      (efeito) => (proficiencias(efeito).categoriasDeArmas ?? []).map((grupo) => gruposDeArmas[grupo][1]),
      (efeito) => (proficiencias(efeito).armas ?? []).map((arma) => nomear("equipamento", arma)),
    ),
    ...montar("Proficiência em ferramentas", (efeito) =>
      (proficiencias(efeito).ferramentas ?? []).map((ferramenta) =>
        [
          nomear("equipamento", ferramenta),
          ...(comEspecializacao.has(ferramenta) ? ["com especialização"] : []),
        ].join(", "),
      ),
    ),
  ];
}

/**
 * As chaves dos valores que uma escolha ainda por fazer pode mudar. `linha` é a do item que a pede, e
 * `vistas` são as escolhas em que esta já está dentro.
 */
export function valoresQueMuda(
  { item, chave, entre }: Raiz,
  acharRaiz: Reunido["acharRaiz"],
  linha?: string,
  vistas: readonly string[] = [],
): readonly string[] {
  const esta = `${idNaBiblioteca(item)}|${chave}`;
  if (vistas.includes(esta)) return [];
  switch (entre.de) {
    case "opcoes":
      return entre.opcoes.flatMap(({ efeitos = [], item: deOutro = item }) =>
        efeitos.flatMap((efeito) => {
          if (efeito.tipo !== "escolha") return valoresDoEfeito(efeito, linha);
          const dentro = acharRaiz(efeito, deOutro);
          return dentro ? valoresQueMuda(dentro, acharRaiz, linha, [...vistas, esta]) : [];
        }),
      );
    case "pericias":
      return entre.pericias?.map((pericia) => `pericia:${pericia}`) ?? todasAsPericias;
    case "magias":
      return [];
    case "talentos":
      return todosOsValores;
  }
}

function valoresDoEfeito(efeito: EfeitoDireto, linha: string | undefined): readonly string[] {
  switch (efeito.tipo) {
    case "bonus":
      return valoresDoBonus(efeito, linha);
    case "formula-de-ca":
      return ["ca/sem-armadura"];
    case "proficiencia":
      return [
        ...(efeito.pericias ?? []).map((pericia) => `pericia:${pericia}`),
        ...(efeito.salvaguardas ?? []).map((atributo) => `salvaguarda:${atributo}`),
        ...[...(efeito.categoriasDeArmas ?? []), ...(efeito.armas ?? [])].map(
          (quais) => `proficiencia-em-armas:${quais}`,
        ),
      ];
    case "especializacao":
      return (efeito.pericias ?? []).map((pericia) => `pericia:${pericia}`);
    default:
      return [];
  }
}

function valoresDoBonus(bonus: Bonus, linha: string | undefined): readonly string[] {
  switch (bonus.em) {
    case "atributo":
      return [`atributo:${bonus.atributo}`];
    case "ca":
      return [naSituacao("ca", bonus.quando)];
    case "deslocamento":
      return [naSituacao(`deslocamento:${bonus.modo}`, bonus.quando)];
    case "pericia":
      return bonus.pericia === "todas" ? todasAsPericias : [`pericia:${bonus.pericia}`];
    case "salvaguarda":
      return bonus.atributo === "todas" ? todasAsSalvaguardas : [`salvaguarda:${bonus.atributo}`];
    case "pv":
    case "iniciativa":
      return [bonus.em];
    case "sintonizacao":
      return []; // um limite, e não um valor da Ficha
    case "ataque":
    case "dano":
      return [bonus.com === "esta-arma" ? `${bonus.em}:${linha}` : `${bonus.em}/${bonus.com}`];
  }
}

function naSituacao(chave: string, quando: SituacaoDaArmadura | undefined): string {
  return quando === undefined ? chave : `${chave}/${quando}`;
}

/**
 * O dado inteiro no 1º nível e, em cada um dos outros, o valor digitado ou a média do dado, com a
 * Constituição em todos.
 */
function termosDosPv(
  classe: { readonly nome: string; readonly dado: number } | null,
  nivel: number | null,
  constituicao: Termo,
  digitados: readonly PvDigitado[],
): Termo[] {
  if (!classe || nivel === null) {
    const faltam = [...(classe ? [] : ["a classe"]), ...(nivel === null ? [FALTA_O_NIVEL] : [])];
    return [{ origem: "Classe e nível", valor: null, faltam }, constituicao];
  }
  const { nome, dado } = classe;
  const media = mediaDoDado(dado);
  const porNivel = constituicao.valor;
  const contam = digitados.filter((digitado) => digitado.nivel <= nivel).sort((a, b) => a.nivel - b.nivel);
  const naMedia = Array.from({ length: nivel - 1 }, (_, indice) => indice + 2).filter(
    (outro) => !contam.some((digitado) => digitado.nivel === outro),
  );
  const quais =
    contam.length === 0 && naMedia.length > 1 ? `2º ao ${nivel}º nível` : escreverNiveis(naMedia);
  const escritos = contam.map(({ nivel, valor }) => `${valor} no ${nivel}º nível`).join(", ");
  // Cada nível depois do primeiro dá pelo menos 1 PV.
  const aCompletar = [...contam.map(({ valor }) => valor), ...naMedia.map(() => media)].reduce(
    (soma, valor) => soma + (porNivel === null ? 0 : Math.max(0, 1 - valor - porNivel)),
    0,
  );
  return [
    { origem: `${nome}, 1º nível: d${dado} inteiro`, valor: dado },
    ...(naMedia.length > 0
      ? [{ origem: `${nome}, ${quais}: ${media} por nível, a média do d${dado}`, valor: media * naMedia.length }]
      : []),
    ...(contam.length > 0
      ? [
          {
            origem: `${nome}, valores digitados: ${escritos}`,
            valor: contam.reduce((soma, { valor }) => soma + valor, 0),
          },
        ]
      : []),
    {
      ...constituicao,
      origem: porNivel === null ? constituicao.origem : `${constituicao.origem}, ${comSinal(porNivel)} em cada nível`,
      valor: porNivel === null ? null : porNivel * nivel,
    },
    ...(aCompletar > 0 ? [{ origem: "Mínimo de 1 PV por nível", valor: aCompletar }] : []),
  ];
}

/** Na ordem dos níveis; os de itens do inventário, que se tiram e se põem, vêm depois de todos. */
function naOrdem(a: EfeitoDaFicha, b: EfeitoDaFicha): number {
  return Number(a.linha !== undefined) - Number(b.linha !== undefined) || a.nivel - b.nivel;
}

/** Cada aumento, na ordem deles, soma até o limite dele, mas não baixa um valor que já o passava. */
function termosDoAtributo(
  atributo: Atributo,
  digitado: number | null,
  efeitos: readonly EfeitoDaFicha[],
  medir: (quantidade: Quantidade, origem: string) => Termo,
): Termo[] {
  const faltam = [`o valor de ${atributos[atributo]}`];
  const termos: Termo[] = [{ origem: "Valor digitado", valor: digitado, faltam }];
  let atual = digitado;
  for (const { efeito, origem } of [...efeitos].sort(naOrdem)) {
    if (!ehAumento(efeito) || efeito.atributo !== atributo || dependeDeAtributo(efeito.valor)) continue;
    if (atual === null) continue;
    const aumento = medir(efeito.valor, origem);
    if (aumento.valor === null) {
      termos.push(aumento);
      continue;
    }
    const somado = atual + aumento.valor;
    const novo =
      aumento.valor < 0
        ? Math.max(1, somado)
        : Math.max(atual, Math.min(somado, efeito.maximo ?? MAXIMO_DO_ATRIBUTO));
    termos.push({ ...aumento, valor: novo - atual });
    atual = novo;
  }
  return juntarIguais(termos);
}

/** Uma parcela só para o que veio duas vezes do mesmo lugar, como +1 e +1 no mesmo atributo. */
function juntarIguais(termos: readonly Termo[]): Termo[] {
  const juntos: Termo[] = [];
  for (const termo of termos) {
    const anterior = juntos.at(-1);
    if (anterior?.origem === termo.origem && anterior.valor !== null && termo.valor !== null) {
      juntos[juntos.length - 1] = { ...anterior, valor: anterior.valor + termo.valor };
    } else juntos.push(termo);
  }
  return juntos;
}

function termoDe({ rotulo, valor, faltam, ressalvas, calculado }: ValorDaFicha): Termo {
  const fixado = calculado ? rotulo : undefined;
  return citarFixado({ origem: rotulo, valor, faltam, ressalvas, fixado }, rotulo, rotulo);
}

/** O termo com outra origem, que diz se ele sai de um Valor fixado. `proprio` é o rótulo que ela já traz. */
function citarFixado(termo: Termo, origem: string, proprio?: string): Termo {
  const { fixado } = termo;
  if (fixado === undefined) return { ...termo, origem };
  const qual = fixado === proprio ? "" : `com “${fixado}” `;
  return { ...termo, origem: `${origem}, ${qual}alterado à mão` };
}

function calcular(
  escrever: (valor: number) => string,
  termos: readonly Termo[],
  ressalvas: readonly string[],
): Calculo {
  const conhecidos = termos.flatMap(({ origem, valor }) => (valor === null ? [] : [{ origem, valor }]));
  const valor =
    conhecidos.length < termos.length
      ? null
      : conhecidos.reduce((soma, parcela) => soma + parcela.valor, 0);
  return {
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
