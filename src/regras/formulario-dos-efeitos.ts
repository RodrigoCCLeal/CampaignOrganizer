/**
 * Os Efeitos no formulário de um item: os campos de cada tipo da lista fechada, e a ida e a volta
 * entre a forma em que são guardados e a que o Mestre preenche. Só diferem no que um campo não
 * daria conta: a quantidade, que é um número ou acompanha o Personagem, os usos de uma magia e o
 * recurso que toma o lugar de outro.
 */
import {
  armaduras,
  atributos,
  condicoes,
  descansos,
  deslocamentos,
  gruposDeArmas,
  pericias,
  tiposDeDano,
} from "./dnd5e";
import { opcoesDeNivel } from "./caracteristicas";
import {
  alvosDoBonus,
  descreverEfeitos,
  donoDaOutraEscolha,
  ehListaDeEfeitos,
  situacoesDaArmadura,
  type DonoDaEscolha,
  type Efeito,
  type Escolha,
  type Nomear,
} from "./efeitos";
import { comObservacao, maiuscula, semRepetir } from "./escrita";
import type { Lugar, Problema } from "./esquema";
import { ehObjeto } from "./formato";
import { arrumar, opcoesDe, type Campo, type Opcao, type Rascunho } from "./formulario";
import { opcoesDeNivelDeMagia } from "./magia";
import { ehChaveGerada } from "./pacote";
import type { ItensParaCitar, TipoDaBiblioteca } from "./tipos-da-biblioteca";

/** De onde o formulário tira o que não depende só do Efeito. */
export interface ContextoDosEfeitos {
  readonly tipo: TipoDaBiblioteca;
  readonly citar: ItensParaCitar;
  readonly nomear: Nomear;
  /** O que um Efeito pode dizer que é: de outro recurso ou das opções de outra escolha. */
  readonly referencias: Referencias;
}

/** Pela chave, que o Mestre nunca vê. */
export interface Referencias {
  readonly recursos: readonly Opcao<string>[];
  readonly escolhas: readonly Opcao<string>[];
  readonly dosDonos: ReferenciasDosDonos;
}

/** O que há nos itens de que este faz parte, para os campos dele que não são Efeitos. */
export interface ReferenciasDosDonos {
  /** Só as que têm as opções escritas no item, a que outro pode acrescentar uma. */
  readonly escolhas: readonly Opcao<string>[];
  /** Os nomes delas. */
  readonly caracteristicas: readonly Opcao<string>[];
}

const tiposDeEfeito: Readonly<Record<Efeito["tipo"], string>> = {
  bonus: "Bônus",
  "formula-de-ca": "Fórmula de CA sem armadura",
  proficiencia: "Proficiência",
  especializacao: "Especialização",
  resistencia: "Resistência a dano",
  vulnerabilidade: "Vulnerabilidade a dano",
  imunidade: "Imunidade",
  magia: "Magia concedida",
  "lista-de-magias": "Magias a mais na lista da classe",
  recurso: "Recurso com usos por descanso",
  escolha: "Escolha",
};

const ondeOBonusEntra: Readonly<Record<Extract<Efeito, { tipo: "bonus" }>["em"], string>> = {
  atributo: "Atributo",
  ca: "CA",
  pv: "PV máximos",
  deslocamento: "Deslocamento",
  iniciativa: "Iniciativa",
  sintonizacao: "Limite de itens sintonizados",
  ataque: "Jogadas de ataque",
  dano: "Jogadas de dano",
  pericia: "Perícia",
  salvaguarda: "Testes de resistência",
};

const fontesDaEscolha: Readonly<Record<Extract<Efeito, { tipo: "escolha" }>["entre"]["de"], string>> = {
  opcoes: "Opções escritas aqui",
  pericias: "Perícias",
  magias: "Magias da lista de uma classe",
  talentos: "Talentos",
  escolha: "As opções de outra escolha",
};

/** Só existem no formulário: nos dados, um número fixo e "à vontade" não são objetos. */
const FIXO = "fixo";
const A_VONTADE = "a-vontade";
const POR_DESCANSO = "por-descanso";

const doBonus = (...em: (keyof typeof ondeOBonusEntra)[]) => ({ quando: { campo: "em", valores: em } });
const doTipo = (...tipos: Efeito["tipo"][]) => ({ quando: { campo: "tipo", valores: tipos } });
const daFonte = (...fontes: (keyof typeof fontesDaEscolha)[]) => ({
  quando: { campo: "de", valores: fontes },
});

const opcoesDeAtributo = opcoesDe(atributos);
const opcoesDePericia = opcoesDe(pericias, ({ nome }) => nome);
const opcoesDeDano = opcoesDe(tiposDeDano, maiuscula);
const opcoesDeDescanso = opcoesDe(descansos, maiuscula);
const recupera = {
  tipo: "opcao",
  chave: "recupera",
  rotulo: "Recupera no",
  inicial: "longo",
  opcoes: opcoesDeDescanso,
} as const;

const queAcompanham: readonly Opcao<string>[] = [
  { valor: "nivel", rotulo: "Por nível" },
  { valor: "proficiencia", rotulo: "Bônus de proficiência" },
  ...opcoesDeAtributo.map(({ valor, rotulo }) => ({ valor, rotulo: `Modificador de ${rotulo}` })),
];
const acompanha = { quando: { campo: "de", valores: queAcompanham.map(({ valor }) => valor) } };

/** Um número ou o que acompanha o Personagem. */
const camposDaQuantidade = (decimal: boolean): readonly Campo[] => [
  {
    tipo: "opcao",
    chave: "de",
    rotulo: "Quanto",
    inicial: FIXO,
    opcoes: [{ valor: FIXO, rotulo: "Número fixo" }, ...queAcompanham],
  },
  {
    tipo: "numero",
    chave: "numero",
    rotulo: decimal ? "Número, em metros" : "Número",
    ...(decimal && { decimal }),
    quando: { campo: "de", valores: [FIXO] },
  },
  { tipo: "numero", chave: "vezes", rotulo: "Multiplicado por", opcional: true, ...acompanha },
  { tipo: "numero", chave: "mais", rotulo: "Mais", ajuda: "Somado depois de multiplicar.", opcional: true, ...acompanha },
  { tipo: "numero", chave: "minimo", rotulo: "No mínimo", opcional: true, ...acompanha },
];

const formaDeConjurar: readonly Campo[] = [
  {
    tipo: "opcao",
    chave: "atributo",
    rotulo: "Habilidade de conjuração",
    ajuda: "Em branco, a da classe.",
    opcional: true,
    opcoes: opcoesDeAtributo,
  },
  {
    tipo: "grupo",
    chave: "usos",
    rotulo: "Sem gastar espaços de magia",
    campos: [
      {
        tipo: "opcao",
        chave: "forma",
        rotulo: "Usos",
        opcional: true,
        opcoes: [
          { valor: A_VONTADE, rotulo: "À vontade" },
          { valor: POR_DESCANSO, rotulo: "Um número por descanso" },
        ],
      },
      {
        tipo: "numero",
        chave: "quantidade",
        rotulo: "Quantos usos",
        inicial: 1,
        quando: { campo: "forma", valores: [POR_DESCANSO] },
      },
      { ...recupera, quando: { campo: "forma", valores: [POR_DESCANSO] } },
    ],
  },
  {
    tipo: "logico",
    chave: "preparada",
    rotulo: "Sempre preparada, e pode gastar espaços de magia",
    opcional: true,
  },
];

export function campoDosEfeitos({ tipo, citar, nomear, referencias }: ContextoDosEfeitos): Campo {
  const daClasse = tipo === "classe" || tipo === "subclasse" || tipo === "caracteristica-opcional";
  const nivelDe = daClasse ? "da classe" : "do Personagem";
  const alvos = opcoesDe(alvosDoBonus, maiuscula).filter(
    ({ valor }) => valor !== "esta-arma" || tipo === "item-magico",
  );
  const daSituacao = opcoesDe(situacoesDaArmadura, maiuscula);

  const fontes: readonly Campo[] = [
    {
      tipo: "opcao",
      chave: "de",
      rotulo: "Escolher entre",
      inicial: "opcoes",
      opcoes: opcoesDe(fontesDaEscolha),
    },
    {
      tipo: "lista",
      chave: "opcoes",
      rotulo: "Opções",
      item: "Opção",
      // Um Efeito pode ter escolhas, e as opções delas, outros Efeitos.
      get campos(): readonly Campo[] {
        return camposDaOpcao;
      },
      resumir: ({ nome }) => String(nome ?? ""),
      ...daFonte("opcoes"),
    },
    {
      tipo: "opcao",
      chave: "efeito",
      rotulo: "O que dá em cada perícia",
      inicial: "proficiencia",
      opcoes: [
        { valor: "proficiencia", rotulo: "Proficiência" },
        { valor: "especializacao", rotulo: "Especialização" },
      ],
      ...daFonte("pericias"),
    },
    {
      tipo: "opcoes",
      chave: "pericias",
      rotulo: "Perícias",
      ajuda: "Sem nenhuma marcada, qualquer uma.",
      opcional: true,
      opcoes: opcoesDePericia,
      ...daFonte("pericias"),
    },
    { tipo: "opcao", chave: "classe", rotulo: "Classe", opcoes: citar("classe"), ...daFonte("magias") },
    {
      tipo: "opcao",
      chave: "nivelDaMagia",
      rotulo: "Nível da magia",
      opcoes: opcoesDeNivelDeMagia,
      ...daFonte("magias"),
    },
    ...formaDeConjurar.map((campo): Campo => ({ ...campo, ...daFonte("magias") })),
    {
      tipo: "opcao",
      chave: "classe",
      rotulo: "De qual classe",
      ajuda: "Em branco, a escolha é uma das que o Personagem tem.",
      opcional: true,
      opcoes: citar("classe"),
      ...daFonte("escolha"),
    },
    {
      tipo: "item",
      chave: "subclasse",
      rotulo: "Ou de qual subclasse",
      de: "subclasse",
      opcional: true,
      ...daFonte("escolha"),
    },
    {
      tipo: "opcao",
      chave: "escolha",
      rotulo: "Qual escolha",
      ajuda: "Oferece o que ainda não foi escolhido nela.",
      opcoes: referencias.escolhas,
      ...daFonte("escolha"),
    },
  ];

  const campos: readonly Campo[] = [
    { tipo: "opcao", chave: "tipo", rotulo: "Tipo de Efeito", opcoes: opcoesDe(tiposDeEfeito) },
    {
      tipo: "opcao",
      chave: "nivel",
      rotulo: `Vale a partir do nível ${nivelDe}`,
      ajuda: "Em branco, vale assim que é recebido.",
      opcional: true,
      opcoes: opcoesDeNivel,
    },
    { tipo: "chave", chave: "chave", rotulo: "", ...doTipo("recurso", "escolha") },
    { tipo: "texto", chave: "nome", rotulo: "Nome", ...doTipo("recurso", "escolha") },

    { tipo: "opcao", chave: "em", rotulo: "Bônus em", opcoes: opcoesDe(ondeOBonusEntra), ...doTipo("bonus") },
    { tipo: "opcao", chave: "atributo", rotulo: "Atributo", opcoes: opcoesDeAtributo, ...doBonus("atributo") },
    {
      tipo: "opcao",
      chave: "atributo",
      rotulo: "Atributo",
      opcoes: [{ valor: "todas", rotulo: "Todos" }, ...opcoesDeAtributo],
      ...doBonus("salvaguarda"),
    },
    {
      tipo: "opcao",
      chave: "pericia",
      rotulo: "Perícia",
      opcoes: [{ valor: "todas", rotulo: "Todas" }, ...opcoesDePericia],
      ...doBonus("pericia"),
    },
    {
      tipo: "opcao",
      chave: "modo",
      rotulo: "Deslocamento de",
      inicial: "caminhada",
      opcoes: opcoesDe(deslocamentos, maiuscula),
      ...doBonus("deslocamento"),
    },
    { tipo: "opcao", chave: "com", rotulo: "Com", opcoes: alvos, ...doBonus("ataque", "dano") },
    {
      tipo: "grupo",
      chave: "valor",
      rotulo: "Valor",
      campos: camposDaQuantidade(false),
      ...doBonus("atributo", "ca", "pv", "iniciativa", "sintonizacao", "ataque", "dano", "pericia", "salvaguarda"),
    },
    {
      tipo: "grupo",
      chave: "valor",
      rotulo: "Valor",
      campos: camposDaQuantidade(true),
      ...doBonus("deslocamento"),
    },
    {
      tipo: "numero",
      chave: "maximo",
      rotulo: "Até o atributo chegar a",
      ajuda: "Em branco, 20.",
      opcional: true,
      ...doBonus("atributo"),
    },
    {
      tipo: "opcao",
      chave: "quando",
      rotulo: "Só vale",
      ajuda: "Em branco, sempre.",
      opcional: true,
      opcoes: daSituacao,
      ...doBonus("ca", "deslocamento"),
    },

    { tipo: "numero", chave: "base", rotulo: "Base", inicial: 10, ...doTipo("formula-de-ca") },
    {
      tipo: "opcoes",
      chave: "atributos",
      rotulo: "Mais os modificadores de",
      opcoes: opcoesDeAtributo,
      ...doTipo("formula-de-ca"),
    },
    { tipo: "logico", chave: "escudo", rotulo: "Pode ser usada com escudo", ...doTipo("formula-de-ca") },

    {
      tipo: "opcoes",
      chave: "pericias",
      rotulo: "Perícias",
      opcional: true,
      opcoes: opcoesDePericia,
      ...doTipo("proficiencia", "especializacao"),
    },
    {
      tipo: "opcoes",
      chave: "salvaguardas",
      rotulo: "Testes de resistência",
      opcional: true,
      opcoes: opcoesDeAtributo,
      ...doTipo("proficiencia"),
    },
    {
      tipo: "opcoes",
      chave: "armaduras",
      rotulo: "Armaduras",
      opcional: true,
      opcoes: opcoesDe(armaduras, ([, plural]) => maiuscula(plural)),
      ...doTipo("proficiencia"),
    },
    {
      tipo: "opcoes",
      chave: "categoriasDeArmas",
      rotulo: "Categorias de armas",
      opcional: true,
      opcoes: opcoesDe(gruposDeArmas, ([, plural]) => maiuscula(plural)),
      ...doTipo("proficiencia"),
    },
    {
      tipo: "itens",
      chave: "armas",
      rotulo: "Armas",
      de: "equipamento",
      filtros: { categoria: "arma" },
      opcional: true,
      ...doTipo("proficiencia"),
    },
    {
      tipo: "itens",
      chave: "ferramentas",
      rotulo: "Ferramentas",
      de: "equipamento",
      filtros: { categoria: "ferramenta" },
      opcional: true,
      ...doTipo("proficiencia", "especializacao"),
    },

    {
      tipo: "opcoes",
      chave: "danos",
      rotulo: "Tipos de dano",
      opcoes: opcoesDeDano,
      ...doTipo("resistencia", "vulnerabilidade"),
    },
    {
      tipo: "opcoes",
      chave: "danos",
      rotulo: "Tipos de dano",
      opcional: true,
      opcoes: opcoesDeDano,
      ...doTipo("imunidade"),
    },
    {
      tipo: "opcoes",
      chave: "condicoes",
      rotulo: "Condições",
      opcional: true,
      opcoes: opcoesDe(condicoes, maiuscula),
      ...doTipo("imunidade"),
    },
    {
      tipo: "texto",
      chave: "condicao",
      rotulo: "Quando não vale sempre",
      ajuda: "Como “de ataques não mágicos”.",
      opcional: true,
      ...doTipo("resistencia", "vulnerabilidade", "imunidade"),
    },

    { tipo: "item", chave: "magia", rotulo: "Magia", de: "magia", ...doTipo("magia") },
    ...formaDeConjurar.map((campo): Campo => ({ ...campo, ...doTipo("magia") })),
    { tipo: "itens", chave: "magias", rotulo: "Magias", de: "magia", ...doTipo("lista-de-magias") },

    {
      tipo: "grupo",
      chave: "usos",
      rotulo: "Usos",
      campos: camposDaQuantidade(false),
      ...doTipo("recurso"),
    },
    { ...recupera, ...doTipo("recurso") },
    {
      tipo: "opcao",
      chave: "substitui",
      rotulo: "Toma o lugar de outro recurso",
      ajuda: "Para um que melhora com o nível: na Ficha, fica só o de maior nível.",
      opcional: true,
      opcoes: referencias.recursos,
      exceto: "chave",
      ...doTipo("recurso"),
    },

    {
      tipo: "numero",
      chave: "quantidade",
      rotulo: "Quantas escolher",
      inicial: 1,
      ...doTipo("escolha"),
    },
    {
      tipo: "logico",
      chave: "repetir",
      rotulo: "Pode escolher a mesma de novo",
      opcional: true,
      ...doTipo("escolha"),
    },
    { tipo: "grupo", chave: "entre", rotulo: "", campos: fontes, ...doTipo("escolha") },
  ];

  const efeitos: Campo = {
    tipo: "lista",
    chave: "efeitos",
    rotulo: "Efeitos",
    item: "Efeito",
    opcional: true,
    campos,
    resumir: (efeito) => {
      const lista = fecharEfeitos({ efeitos: [arrumar(campos, efeito)] }).efeitos;
      if (ehListaDeEfeitos(lista)) return descreverEfeitos(lista, nomear)[0]!.texto;
      return tiposDeEfeito[efeito.tipo as Efeito["tipo"]] ?? "";
    },
  };
  const camposDaOpcao: readonly Campo[] = [
    { tipo: "chave", chave: "chave", rotulo: "" },
    { tipo: "texto", chave: "nome", rotulo: "Nome" },
    { tipo: "texto-formatado", chave: "texto", rotulo: "Texto", opcional: true },
    efeitos,
  ];
  return efeitos;
}

/**
 * Os dados de um item com os Efeitos na forma do formulário. Nos dados, um recurso toma o lugar de
 * outro por ter a mesma chave; aqui, cada um tem a sua, e `substitui` diz de qual ele toma o lugar:
 * do primeiro que o Personagem recebe ou de um dos `herdados`, que são os do item de que este faz
 * parte.
 */
export function abrirEfeitos(dados: Rascunho, herdados: readonly unknown[]): Rascunho {
  const originais = primeirosRecursos(dados);
  const deFora = new Set(herdados.flatMap((outros) => [...primeirosRecursos(outros).keys()]));
  const abrir = (efeito: Rascunho): Rascunho => {
    const aberto = abrirEfeito(efeito, abrir);
    if (efeito.tipo !== "recurso") return aberto;
    const chave = String(efeito.chave);
    const substitui = deFora.has(chave) || originais.get(chave)?.efeito !== efeito;
    return substitui ? { ...aberto, chave: null, substitui: chave } : aberto;
  };
  return emCadaLista(dados, abrir);
}

/** O contrário de `abrirEfeitos`. */
export function fecharEfeitos(dados: Rascunho): Rascunho {
  const substituidos = new Map<unknown, unknown>();
  percorrer(dados, (efeito) => {
    if (efeito.tipo === "recurso" && efeito.substitui) substituidos.set(efeito.chave, efeito.substitui);
  });
  /** O que toma o lugar de um que toma o lugar de outro é do primeiro. */
  const original = (chave: unknown): unknown => {
    const vistas = new Set<unknown>();
    let atual = chave;
    while (substituidos.has(atual) && !vistas.has(atual)) {
      vistas.add(atual);
      atual = substituidos.get(atual);
    }
    return atual;
  };
  const fechar = (efeito: Rascunho): Rascunho => {
    const { substitui: _, ...fechado } = fecharEfeito(efeito, fechar);
    return efeito.tipo === "recurso" ? { ...fechado, chave: original(efeito.chave) } : fechado;
  };
  return emCadaLista(dados, fechar);
}

interface Recebido {
  readonly efeito: Rascunho;
  readonly nivel: number;
}

/**
 * Chama `visitar` com cada Efeito, também os das opções, o nível em que o Personagem o recebe e o
 * lugar dele nos dados.
 */
function percorrer(
  dados: unknown,
  visitar: (efeito: Rascunho, nivel: number, lugar: Lugar) => void,
  desde = 1,
  lugar: Lugar = [],
): void {
  if (!ehObjeto(dados)) return;
  const nivelDe = (onde: Rascunho) => Math.max(desde, Number(onde.nivel ?? 1));
  objetosEm(dados.efeitos).forEach((efeito, indice) => {
    const daqui = [...lugar, "efeitos", indice];
    visitar(efeito, nivelDe(efeito), daqui);
    const { entre } = efeito;
    if (efeito.tipo !== "escolha" || !ehObjeto(entre) || entre.de !== "opcoes") return;
    objetosEm(entre.opcoes).forEach((opcao, qual) =>
      percorrer(opcao, visitar, nivelDe(efeito), [...daqui, "entre", "opcoes", qual]),
    );
  });
  objetosEm(dados.caracteristicas).forEach((caracteristica, indice) =>
    percorrer(caracteristica, visitar, nivelDe(caracteristica), [...lugar, "caracteristicas", indice]),
  );
}

/**
 * De dois recursos de mesma chave, a Ficha usa o de maior nível e, no mesmo nível, o último. Um que
 * tomasse o lugar de outro que vem depois dele nunca valeria.
 */
export function problemasDosSubstitutos(dados: unknown): readonly Problema[] {
  const recursos: { efeito: Rascunho; nivel: number; lugar: Lugar }[] = [];
  percorrer(dados, (efeito, nivel, lugar) => {
    if (efeito.tipo === "recurso") recursos.push({ efeito, nivel, lugar });
  });
  return recursos.flatMap(({ efeito, nivel, lugar }, ordem) => {
    const original = recursos.findIndex((outro) => outro.efeito.chave === efeito.substitui);
    if (!efeito.substitui || original < 0) return [];
    const antes = recursos[original]!.nivel;
    if (antes < nivel || (antes === nivel && original < ordem)) return [];
    const texto = "o outro deve ser de um nível menor ou, no mesmo nível, vir antes deste";
    return [{ lugar: [...lugar, "substitui"], texto }];
  });
}

/** As chaves das escolhas de outros itens cujas opções os Efeitos de `dados` usam. */
export function escolhasDeOutros(dados: unknown): readonly string[] {
  const daqui = escolhasEm(dados);
  return asQueUsamOutra(dados).flatMap(({ escolha }) => (daqui.has(String(escolha)) ? [] : [String(escolha)]));
}

/** De quem são as outras escolhas, quando os Efeitos de `dados` o dizem. */
export function donosDasEscolhas(dados: unknown): readonly DonoDaEscolha[] {
  return asQueUsamOutra(dados).flatMap((entre) => donoDaOutraEscolha(entre as unknown as Escolha["entre"]) ?? []);
}

/** O `entre` de cada escolha cujas opções são as de outra. */
function asQueUsamOutra(dados: unknown): readonly Rascunho[] {
  const achadas: Rascunho[] = [];
  percorrer(dados, ({ tipo, entre }) => {
    if (tipo === "escolha" && ehObjeto(entre) && entre.de === "escolha") achadas.push(entre);
  });
  return achadas;
}

export function temEscolha(dados: unknown, chave: string): boolean {
  return escolhasEm(dados).has(chave);
}

/** `null` se os Efeitos de `dados` não têm essa escolha, com opções próprias. */
export function nomeDaEscolhaEm(dados: unknown, chave: string): string | null {
  const achada = escolhasEm(dados).get(chave);
  return achada ? nomeDe(achada.efeito) : null;
}

/**
 * Os dados para uma cópia: o que o aplicativo identificou ganha outra chave, para o recurso de um
 * não tomar o lugar do recurso do outro na Ficha. As chaves de um Pacote ficam, e também as que são
 * dos `herdados`.
 */
export function comChavesNovas<T>(dados: T, herdados: readonly unknown[], nova: () => string): T {
  const novas = new Map<unknown, string>();
  const deFora = new Set(herdados.flatMap((outros) => [...primeirosRecursos(outros).keys()]));
  const renovar = (chave: unknown) => {
    if (typeof chave !== "string" || !ehChaveGerada(chave) || deFora.has(chave)) return;
    if (!novas.has(chave)) novas.set(chave, nova());
  };
  percorrer(dados, ({ chave, entre }) => {
    renovar(chave);
    if (ehObjeto(entre)) objetosEm(entre.opcoes).forEach((opcao) => renovar(opcao.chave));
  });
  const trocar = (valor: unknown): unknown => {
    if (Array.isArray(valor)) return valor.map(trocar);
    if (!ehObjeto(valor)) return valor;
    return Object.fromEntries(
      Object.entries(valor).map(([campo, dentro]) => [
        campo,
        campo === "chave" || campo === "escolha" ? (novas.get(dentro) ?? dentro) : trocar(dentro),
      ]),
    );
  };
  return novas.size > 0 ? (trocar(dados) as T) : dados;
}

function objetosEm(lista: unknown): readonly Rascunho[] {
  return Array.isArray(lista) ? lista.filter(ehObjeto) : [];
}

/** De cada recurso, por chave, o de menor nível. */
function primeirosRecursos(dados: unknown): ReadonlyMap<string, Recebido> {
  const primeiros = new Map<string, Recebido>();
  percorrer(dados, (efeito, nivel) => {
    if (efeito.tipo !== "recurso" || !efeito.chave || efeito.substitui) return;
    const chave = String(efeito.chave);
    if (nivel < (primeiros.get(chave)?.nivel ?? Infinity)) primeiros.set(chave, { efeito, nivel });
  });
  return primeiros;
}

/** As que têm opções próprias: a que usa as de outra não teria o que oferecer a uma terceira. */
function escolhasEm(dados: unknown): ReadonlyMap<string, Recebido> {
  const escolhas = new Map<string, Recebido>();
  percorrer(dados, (efeito, nivel) => {
    const { tipo, chave, entre } = efeito;
    if (tipo !== "escolha" || !chave || !ehObjeto(entre) || entre.de === "escolha") return;
    escolhas.set(String(chave), { efeito, nivel });
  });
  return escolhas;
}

function escolhasComOpcoesEm(dados: unknown): ReadonlyMap<string, Recebido> {
  return new Map(
    [...escolhasEm(dados)].filter(([, { efeito }]) => ehObjeto(efeito.entre) && efeito.entre.de === "opcoes"),
  );
}

interface ItemComNome {
  readonly nome: string;
  readonly dados: unknown;
}

/**
 * O que `dados`, na forma do formulário, podem citar: o que há neles, nos `donos`, que são os itens
 * de que este faz parte, e nos `comEscolhas`. O que já citam e não existe mais também entra, para o
 * Mestre ver que falta algo.
 */
export function acharReferencias(
  dados: unknown,
  { donos, comEscolhas }: { readonly donos: readonly ItemComNome[]; readonly comEscolhas: readonly ItemComNome[] },
): Referencias {
  const recursos = new Set<unknown>();
  percorrer(dados, ({ tipo, substitui }) => {
    if (tipo === "recurso" && substitui) recursos.add(substitui);
  });
  const escolhas = new Set(asQueUsamOutra(dados).flatMap(({ escolha }) => (escolha ? [escolha] : [])));
  return {
    recursos: oferecer(primeirosRecursos, dados, donos, recursos, "Um recurso que não está mais aqui"),
    escolhas: oferecer(escolhasEm, dados, comEscolhas, escolhas, ESCOLHA_PERDIDA),
    dosDonos: acharNosDonos(ehObjeto(dados) ? dados : {}, donos),
  };
}

function acharNosDonos({ escolha, substitui }: Rascunho, donos: readonly ItemComNome[]): ReferenciasDosDonos {
  const citadas = Array.isArray(substitui) ? substitui.map(String) : [];
  const nomes = donos.flatMap(({ dados }) =>
    objetosEm(ehObjeto(dados) && dados.caracteristicas).map(({ nome }) => String(nome)),
  );
  return {
    escolhas: oferecer(escolhasComOpcoesEm, undefined, donos, new Set(escolha ? [escolha] : []), ESCOLHA_PERDIDA),
    caracteristicas: semRepetir([...nomes, ...citadas]).map((nome) => ({ valor: nome, rotulo: nome })),
  };
}

const ESCOLHA_PERDIDA = "Uma escolha que não está mais aqui";

function oferecer(
  achar: (dados: unknown) => ReadonlyMap<string, Recebido>,
  dados: unknown,
  outros: readonly ItemComNome[],
  citados: ReadonlySet<unknown>,
  semNenhum: string,
): readonly Opcao<string>[] {
  const daqui = [...achar(dados)].map(([valor, { efeito, nivel }]) => ({
    valor,
    rotulo: comObservacao(nomeDe(efeito), nivel > 1 ? `${nivel}º nível` : undefined),
  }));
  // A mesma chave em vários itens é uma opção só, com o nome de todos.
  const deFora = new Map<string, { readonly nome: string; readonly donos: string[] }>();
  for (const { nome, dados: dele } of outros) {
    for (const [chave, { efeito }] of achar(dele)) {
      const achado = deFora.get(chave) ?? { nome: nomeDe(efeito), donos: [] };
      achado.donos.push(nome);
      deFora.set(chave, achado);
    }
  }
  const todas = [
    ...daqui,
    ...[...deFora]
      .filter(([chave]) => !daqui.some(({ valor }) => valor === chave))
      .map(([valor, { nome, donos }]) => ({ valor, rotulo: comObservacao(nome, juntarDonos(donos)) })),
  ];
  const perdidos = [...citados].filter((chave) => !todas.some(({ valor }) => valor === chave));
  return [...todas, ...perdidos.map((chave) => ({ valor: String(chave), rotulo: semNenhum }))];
}

function nomeDe({ nome }: Rascunho): string {
  return typeof nome === "string" && nome.trim() ? nome.trim() : "Sem nome";
}

function juntarDonos(donos: readonly string[]): string {
  const outros = donos.length - 3;
  return donos.slice(0, 3).join(", ") + (outros > 0 ? ` e mais ${outros}` : "");
}

/** Troca os Efeitos de `dados`, também os das características. O que não é uma lista fica como está. */
function emCadaLista(dados: Rascunho, trocar: (efeito: Rascunho) => Rascunho): Rascunho {
  const daqui = (onde: unknown): unknown => {
    if (!ehObjeto(onde)) return onde;
    const { efeitos, caracteristicas } = onde;
    return {
      ...onde,
      ...(Array.isArray(efeitos) && {
        efeitos: efeitos.map((efeito: unknown) => (ehObjeto(efeito) ? trocar(efeito) : efeito)),
      }),
      ...(Array.isArray(caracteristicas) && { caracteristicas: caracteristicas.map(daqui) }),
    };
  };
  return daqui(dados) as Rascunho;
}

function abrirEfeito(efeito: Rascunho, abrir: (efeito: Rascunho) => Rascunho): Rascunho {
  return {
    ...efeito,
    ...("valor" in efeito && { valor: abrirQuantidade(efeito.valor) }),
    ...("usos" in efeito && {
      usos: efeito.tipo === "recurso" ? abrirQuantidade(efeito.usos) : abrirUsos(efeito.usos),
    }),
    ...(ehObjeto(efeito.entre) && { entre: trocarNaFonte(efeito.entre, abrirUsos, abrir) }),
  };
}

function fecharEfeito(efeito: Rascunho, fechar: (efeito: Rascunho) => Rascunho): Rascunho {
  const { valor, usos, ...resto } = efeito;
  const usosFechados = efeito.tipo === "recurso" ? fecharQuantidade(usos) : fecharUsos(usos);
  return {
    ...resto,
    ...("valor" in efeito && { valor: fecharQuantidade(valor) }),
    ...(usosFechados !== undefined && { usos: usosFechados }),
    ...(ehObjeto(efeito.entre) && { entre: trocarNaFonte(efeito.entre, fecharUsos, fechar) }),
  };
}

/** O que há dentro de uma escolha: a forma de conjurar as magias dela ou os Efeitos das opções. */
function trocarNaFonte(
  entre: Rascunho,
  trocarUsos: (usos: unknown) => unknown,
  trocar: (efeito: Rascunho) => Rascunho,
): Rascunho {
  const { usos: antigos, ...resto } = entre;
  const usos = trocarUsos(antigos);
  const { opcoes } = entre;
  return {
    ...resto,
    ...(usos !== undefined && { usos }),
    ...(Array.isArray(opcoes) && {
      opcoes: opcoes.map((opcao: unknown) => (ehObjeto(opcao) ? emCadaLista(opcao, trocar) : opcao)),
    }),
  };
}

const abrirQuantidade = (valor: unknown): unknown =>
  typeof valor === "number" ? { de: FIXO, numero: valor } : valor;

const fecharQuantidade = (valor: unknown): unknown =>
  ehObjeto(valor) && valor.de === FIXO ? valor.numero : valor;

function abrirUsos(usos: unknown): unknown {
  if (usos === A_VONTADE) return { forma: A_VONTADE };
  return ehObjeto(usos) ? { forma: POR_DESCANSO, ...usos } : usos;
}

function fecharUsos(usos: unknown): unknown {
  if (!ehObjeto(usos) || !("forma" in usos || Object.keys(usos).length === 0)) return usos;
  const { forma, ...contados } = usos;
  return forma === POR_DESCANSO ? contados : forma;
}
