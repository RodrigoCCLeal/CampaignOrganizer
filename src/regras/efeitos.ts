import {
  armaduras,
  atributos,
  comSinal,
  condicoes,
  descansos,
  deslocamentos,
  gruposDeArmas,
  NIVEL_MAXIMO,
  pericias,
  tiposDeDano,
  type Atributo,
  type Condicao,
  type Descanso,
  type GrupoDeArmas,
  type ModoDeDeslocamento,
  type Pericia,
  type TipoDeArmadura,
  type TipoDeDano,
} from "./dnd5e";
import { comObservacao, numero } from "./escrita";
import {
  anotar,
  chave,
  comCondicao,
  inteiro,
  lista,
  logico,
  objeto,
  texto,
  problemasDe,
  textoFormatadoComConteudo,
  umaChaveDe,
  umDe,
  variante,
  type Regra,
} from "./esquema";
import { ehObjeto } from "./formato";
import { escreverNivelDaMagia } from "./magia";
import type { TextoFormatado } from "./texto-formatado";
import type { TipoDaBiblioteca } from "./tipos-da-biblioteca";

/**
 * O que o aplicativo sabe calcular na Ficha. A lista é fechada: não há fórmulas
 * livres nem regras de uma classe só. O que não couber em um destes tipos fica no
 * texto do item.
 *
 * Bônus se somam. Um recurso de mesma `chave` e nível maior substitui o anterior.
 */
export type Efeito = {
  /**
   * O nível em que passa a valer: o da classe, em uma classe ou subclasse, e o do
   * Personagem nos outros itens. Ausente, vale desde que o Personagem tem a
   * característica ou o item.
   */
  readonly nivel?: number;
} & (
  | Bonus
  | FormulaDeCA
  | ({ readonly tipo: "proficiencia" } & Proficiencias)
  /** Dobra o bônus de proficiência de quem já é proficiente. */
  | ({ readonly tipo: "especializacao" } & Pick<Proficiencias, "pericias" | "ferramentas">)
  | Defesa
  | MagiaConcedida
  | ListaDeMagias
  | Recurso
  | Escolha
);

/** Um número fixo ou um que acompanha o Personagem. */
export type Quantidade =
  | number
  | {
      readonly de: "nivel" | "proficiencia" | Atributo;
      /** 1, se ausente. */
      readonly vezes?: number;
      /** Somado depois de multiplicar, como em "1 + modificador de Carisma". */
      readonly mais?: number;
      readonly minimo?: number;
    };

export type Bonus = { readonly tipo: "bonus"; readonly valor: Quantidade } & (
  /** `maximo` é até onde o atributo pode chegar com este bônus; 20, se ausente. */
  | { readonly em: "atributo"; readonly atributo: Atributo; readonly maximo?: number }
  | { readonly em: "ca"; readonly quando?: SituacaoDaArmadura }
  /** PV máximos. */
  | { readonly em: "pv" }
  /** Em metros. */
  | { readonly em: "deslocamento"; readonly modo: ModoDeDeslocamento; readonly quando?: SituacaoDaArmadura }
  | { readonly em: "iniciativa" }
  /** Quantos itens mágicos podem estar sintonizados, além dos de todo Personagem. */
  | { readonly em: "sintonizacao" }
  | { readonly em: "ataque" | "dano"; readonly com: AlvoDoBonus }
  | { readonly em: "pericia"; readonly pericia: Pericia | "todas" }
  | { readonly em: "salvaguarda"; readonly atributo: Atributo | "todas" }
);

export const situacoesDaArmadura = {
  "com-armadura": "usando armadura",
  "sem-armadura": "sem armadura",
  "sem-armadura-nem-escudo": "sem armadura nem escudo",
  "sem-armadura-pesada": "sem armadura pesada",
} as const;
export type SituacaoDaArmadura = keyof typeof situacoesDaArmadura;

export const alvosDoBonus = {
  armas: "armas",
  "armas-corpo-a-corpo": "armas corpo a corpo",
  "armas-a-distancia": "armas à distância",
  /** Empunhada em uma das mãos, sem nenhuma outra arma. */
  "uma-arma-corpo-a-corpo": "uma arma corpo a corpo em uma das mãos e nenhuma outra arma",
  desarmado: "golpes desarmados",
  /** Só em um item mágico que é uma arma. */
  "esta-arma": "esta arma",
  magias: "magias",
} as const;
export type AlvoDoBonus = keyof typeof alvosDoBonus;

/** Vale só sem armadura, e a Ficha usa a maior das CA possíveis. */
interface FormulaDeCA {
  readonly tipo: "formula-de-ca";
  readonly base: number;
  /** Os modificadores somados à base. */
  readonly atributos: readonly Atributo[];
  /** Se pode ser usada com escudo. */
  readonly escudo: boolean;
}

export interface Proficiencias {
  readonly pericias?: readonly Pericia[];
  readonly salvaguardas?: readonly Atributo[];
  readonly armaduras?: readonly TipoDeArmadura[];
  readonly categoriasDeArmas?: readonly GrupoDeArmas[];
  /** Chaves de equipamentos. */
  readonly armas?: readonly string[];
  /** Chaves de equipamentos. */
  readonly ferramentas?: readonly string[];
}

type Defesa =
  | {
      readonly tipo: "resistencia" | "vulnerabilidade";
      readonly danos: readonly TipoDeDano[];
      /** Quando não vale sempre, como "de ataques não mágicos". */
      readonly condicao?: string;
    }
  | {
      readonly tipo: "imunidade";
      readonly danos?: readonly TipoDeDano[];
      readonly condicoes?: readonly Condicao[];
      readonly condicao?: string;
    };

interface FormaDeConjurar {
  /** A habilidade de conjuração. Ausente, a da classe. */
  readonly atributo?: Atributo;
  /** O quanto pode ser conjurada sem gastar espaços de magia. */
  readonly usos?: "a-vontade" | { readonly quantidade: number; readonly recupera: Descanso };
  /** Está sempre preparada, fora do limite, e pode gastar espaços de magia. */
  readonly preparada?: true;
}

type MagiaConcedida = {
  readonly tipo: "magia";
  /** A chave da magia. */
  readonly magia: string;
} & FormaDeConjurar;

/**
 * Magias que contam como da lista da classe com que o Personagem conjura, mesmo sem dizerem isso.
 * As de uma classe são da lista dela para qualquer um.
 */
interface ListaDeMagias {
  readonly tipo: "lista-de-magias";
  /** As chaves delas. */
  readonly magias: readonly string[];
}

interface Recurso {
  readonly tipo: "recurso";
  readonly chave: string;
  readonly nome: string;
  readonly usos: Quantidade;
  /** `curto`: volta também no descanso longo. */
  readonly recupera: Descanso;
}

/** O que o Mestre precisa escolher. Uma opção só pode ser escolhida de novo com `repetir`. */
export interface Escolha {
  readonly tipo: "escolha";
  /** Não se repete no item: é por ela que a Ficha guarda o que foi escolhido. */
  readonly chave: string;
  readonly nome: string;
  readonly quantidade: number;
  readonly repetir?: true;
  readonly entre:
    | { readonly de: "opcoes"; readonly opcoes: readonly Opcao[] }
    /** Sem `pericias`, qualquer uma. */
    | {
        readonly de: "pericias";
        readonly pericias?: readonly Pericia[];
        readonly efeito: "proficiencia" | "especializacao";
      }
    /** As magias da lista de uma classe. */
    | ({ readonly de: "magias"; readonly classe: string; readonly nivelDaMagia: number } & FormaDeConjurar)
    | { readonly de: "talentos" }
    /** As opções de outra escolha, talvez de outro item, sem as que o Personagem já escolheu nela. */
    | OutraEscolha;
}

/** Sem `classe` nem `subclasse`, é uma das que o Personagem tem. */
interface OutraEscolha {
  readonly de: "escolha";
  readonly escolha: string;
  /** A chave da classe que a tem, mesmo que não seja a do Personagem. */
  readonly classe?: string;
  /** O mesmo de uma subclasse. Só uma das duas. */
  readonly subclasse?: string;
}

interface Opcao {
  readonly chave: string;
  readonly nome: string;
  readonly texto?: TextoFormatado;
  readonly efeitos?: readonly Efeito[];
}

/**
 * O nome de um item da Biblioteca pela chave; a própria chave, se ele não estiver nela. Com `escolha`,
 * o da escolha dele que tem essa chave, ou `ESCOLHA_SEM_NOME`.
 */
export type Nomear = (tipo: TipoDaBiblioteca, chave: string, escolha?: string) => string;

export const ESCOLHA_SEM_NOME = "uma escolha que não está na Biblioteca";

/** Um Efeito como a tela o mostra. */
export interface EfeitoDescrito {
  readonly texto: string;
  /** O que há para escolher; vazio se o texto já diz tudo. */
  readonly opcoes: readonly OpcaoDescrita[];
}

export interface OpcaoDescrita {
  readonly nome: string;
  readonly texto: TextoFormatado;
  readonly efeitos: readonly EfeitoDescrito[];
}

const opcionais = { nivel: inteiro(1, NIVEL_MAXIMO) };
/** O campo já conferido por `variante`. */
const jaConferido: Regra = () => undefined;
const listaDe = (termos: object) => lista(umaChaveDe(termos), { minimo: 1 });

function quantidade(minimo: number, maximo: number, passo = 1): Regra {
  const fixa: Regra = (valor, lugar, problemas) => {
    const multiplo = typeof valor === "number" && Number.isInteger(valor / passo);
    if (!multiplo || valor < minimo || valor > maximo || valor === 0) {
      anotar(
        problemas,
        lugar,
        `deve ser um número ${passo === 1 ? "inteiro" : `múltiplo de ${numero.format(passo)}`} de ${minimo} a ${maximo}, menos 0, ou depender do nível, da proficiência ou de um atributo`,
      );
    }
  };
  const variavel = objeto(
    { de: umDe(["nivel", "proficiencia", ...Object.keys(atributos)]) },
    { vezes: inteiro(1, 20), mais: inteiro(1, 20), minimo: inteiro(1, 20) },
  );
  return (valor, lugar, problemas) =>
    (ehObjeto(valor) ? variavel : fixa)(valor, lugar, problemas);
}

const bonus = quantidade(-20, 40);

function regraDoBonus(campos: Readonly<Record<string, Regra>>, outros = {}, valor = bonus): Regra {
  return objeto({ tipo: jaConferido, em: jaConferido, valor, ...campos }, { ...opcionais, ...outros });
}

const quando = { quando: umaChaveDe(situacoesDaArmadura) };
const com = { com: umaChaveDe(alvosDoBonus) };

const regraDosBonus = variante("em", {
  atributo: regraDoBonus({ atributo: umaChaveDe(atributos) }, { maximo: inteiro(1, 30) }),
  ca: regraDoBonus({}, quando),
  pv: regraDoBonus({}),
  deslocamento: regraDoBonus({ modo: umaChaveDe(deslocamentos) }, quando, quantidade(-30, 60, 0.5)),
  iniciativa: regraDoBonus({}),
  sintonizacao: regraDoBonus({}),
  ataque: regraDoBonus(com),
  dano: regraDoBonus(com),
  pericia: regraDoBonus({ pericia: umDe([...Object.keys(pericias), "todas"]) }),
  salvaguarda: regraDoBonus({ atributo: umDe([...Object.keys(atributos), "todas"]) }),
});

const formaDeConjurar = {
  atributo: umaChaveDe(atributos),
  usos: ((valor, lugar, problemas) =>
    ehObjeto(valor)
      ? objeto({ quantidade: inteiro(1, 20), recupera: umaChaveDe(descansos) })(valor, lugar, problemas)
      : umDe(["a-vontade"])(valor, lugar, problemas)) satisfies Regra,
  preparada: umDe([true]),
};

/** Recusa o Efeito que não tem nenhum dos campos: não faria nada. */
function comAlgum(regra: Regra, campos: readonly string[], problema: string): Regra {
  return comCondicao<object>(regra, (efeito) =>
    campos.some((campo) => campo in efeito) ? [] : [problema],
  );
}

const comoEConjurada = (regra: Regra) =>
  comAlgum(
    regra,
    ["usos", "preparada"],
    "não diz como é conjurada: com usos sem gastar espaços ou sempre preparada",
  );

const camposDeProficiencia = {
  pericias: listaDe(pericias),
  salvaguardas: listaDe(atributos),
  armaduras: listaDe(armaduras),
  categoriasDeArmas: listaDe(gruposDeArmas),
  armas: lista(chave, { minimo: 1 }),
  ferramentas: lista(chave, { minimo: 1 }),
};
const camposDeEspecializacao = {
  pericias: camposDeProficiencia.pericias,
  ferramentas: camposDeProficiencia.ferramentas,
};

function regraDaProficiencia(campos: Readonly<Record<string, Regra>>): Regra {
  return comAlgum(
    objeto({ tipo: jaConferido }, { ...opcionais, ...campos }),
    Object.keys(campos),
    "não diz em quê",
  );
}

const regraDoDano = objeto(
  { tipo: jaConferido, danos: listaDe(tiposDeDano) },
  { ...opcionais, condicao: texto },
);

const regraDoEfeito = variante("tipo", {
  bonus: regraDosBonus,
  "formula-de-ca": objeto(
    { tipo: jaConferido, base: inteiro(1, 30), atributos: lista(umaChaveDe(atributos)), escudo: logico },
    opcionais,
  ),
  proficiencia: regraDaProficiencia(camposDeProficiencia),
  especializacao: regraDaProficiencia(camposDeEspecializacao),
  resistencia: regraDoDano,
  vulnerabilidade: regraDoDano,
  imunidade: comAlgum(
    objeto(
      { tipo: jaConferido },
      { ...opcionais, danos: listaDe(tiposDeDano), condicoes: listaDe(condicoes), condicao: texto },
    ),
    ["danos", "condicoes"],
    "não diz a quê",
  ),
  magia: comoEConjurada(
    objeto({ tipo: jaConferido, magia: chave }, { ...opcionais, ...formaDeConjurar }),
  ),
  "lista-de-magias": objeto({ tipo: jaConferido, magias: lista(chave, { minimo: 1 }) }, opcionais),
  recurso: objeto(
    {
      tipo: jaConferido,
      chave,
      nome: texto,
      usos: quantidade(1, 100),
      recupera: umaChaveDe(descansos),
    },
    opcionais,
  ),
  escolha: comCondicao<Escolha>(
    objeto(
      {
        tipo: jaConferido,
        chave,
        nome: texto,
        quantidade: inteiro(1, 20),
        entre: variante("de", {
          opcoes: objeto({
            de: jaConferido,
            opcoes: lista(
              objeto(
                { chave, nome: texto },
                { texto: textoFormatadoComConteudo, efeitos: (...dados) => regraDosEfeitos(...dados) },
              ),
              { minimo: 1 },
            ),
          }),
          pericias: objeto(
            { de: jaConferido, efeito: umDe(["proficiencia", "especializacao"]) },
            { pericias: listaDe(pericias) },
          ),
          magias: comoEConjurada(
            objeto({ de: jaConferido, classe: chave, nivelDaMagia: inteiro(0, 9) }, formaDeConjurar),
          ),
          talentos: objeto({ de: jaConferido }),
          escolha: comCondicao<OutraEscolha>(
            objeto({ de: jaConferido, escolha: chave }, { classe: chave, subclasse: chave }),
            ({ classe, subclasse }) =>
              classe && subclasse ? ["a outra escolha é de uma classe ou de uma subclasse, e não das duas"] : [],
          ),
        }),
      },
      { ...opcionais, repetir: umDe([true]) },
    ),
    problemasDaEscolha,
  ),
});

export const regraDosEfeitos: Regra = lista(regraDoEfeito);

export function ehListaDeEfeitos(valor: unknown): valor is readonly Efeito[] {
  return problemasDe(regraDosEfeitos, valor).length === 0;
}

/** O que só se vê com todos os Efeitos do item: as chaves são o que a Ficha guarda. */
export function problemasDasEscolhas(efeitos: readonly Efeito[]): string[] {
  const chaves = escolhasDe(efeitos).map((escolha) => escolha.chave);
  return repetidos(chaves).map((chave) => `há duas escolhas com a chave "${chave}"`);
}

function problemasDaEscolha({ nome, quantidade, repetir, entre }: Escolha): string[] {
  const disponiveis =
    entre.de === "opcoes"
      ? entre.opcoes.map((opcao) => opcao.chave)
      : entre.de === "pericias"
        ? entre.pericias
        : undefined;
  if (!disponiveis) return [];
  const poucas = !repetir && disponiveis.length < quantidade;
  return [
    ...repetidos(disponiveis).map(
      (opcao) => `a escolha “${nome}” tem duas opções com a chave "${opcao}"`,
    ),
    ...(poucas ? [`a escolha “${nome}” tem menos opções do que pede`] : []),
  ];
}

/** De quem é a escolha que dá as opções a outra. */
export interface DonoDaEscolha {
  readonly tipo: "classe" | "subclasse";
  readonly chave: string;
}

/** `null` se `entre` não o diz: as opções estão ali mesmo ou são de uma escolha do Personagem. */
export function donoDaOutraEscolha(entre: Escolha["entre"]): DonoDaEscolha | null {
  if (entre.de !== "escolha") return null;
  if (entre.classe) return { tipo: "classe", chave: entre.classe };
  return entre.subclasse ? { tipo: "subclasse", chave: entre.subclasse } : null;
}

/** As de uma opção vêm logo depois da escolha em que ela está. */
export function escolhasDe(efeitos: readonly Efeito[]): Escolha[] {
  return efeitos.flatMap((efeito) => {
    if (efeito.tipo !== "escolha") return [];
    const { entre } = efeito;
    const opcoes = entre.de === "opcoes" ? entre.opcoes : [];
    return [efeito, ...escolhasDe(opcoes.flatMap((opcao) => opcao.efeitos ?? []))];
  });
}

function repetidos(valores: readonly string[]): string[] {
  return [...new Set(valores.filter((valor, indice) => valores.indexOf(valor) !== indice))];
}

/** `desde` é o nível em que o Personagem recebe os Efeitos; só os posteriores o mencionam. */
export function descreverEfeitos(
  efeitos: readonly Efeito[] = [],
  nomear: Nomear,
  desde = 1,
): EfeitoDescrito[] {
  return efeitos.map((efeito) => {
    const nivel = efeito.nivel ?? desde;
    const inicio = nivel > desde ? `A partir do ${nivel}º nível: ` : "";
    const opcoes =
      efeito.tipo === "escolha" && efeito.entre.de === "opcoes" ? efeito.entre.opcoes : [];
    return {
      texto: inicio + escreverEfeito(efeito, nomear),
      opcoes: opcoes.map(({ nome, texto = [], efeitos }) => ({
        nome,
        texto,
        efeitos: descreverEfeitos(efeitos, nomear, nivel),
      })),
    };
  });
}

/** Sem o nível em que passa a valer. */
export function escreverEfeito(efeito: Efeito, nomear: Nomear): string {
  switch (efeito.tipo) {
    case "bonus":
      return escreverBonus(efeito);
    case "formula-de-ca": {
      const parcelas = [efeito.base, ...efeito.atributos.map((atributo) => atributos[atributo])];
      return `CA sem armadura: ${parcelas.join(" + ")}; ${efeito.escudo ? "pode" : "não pode"} usar escudo`;
    }
    case "proficiencia":
      return `Proficiência em ${escreverProficiencias(efeito, nomear)}`;
    case "especializacao":
      return `Especialização (dobro do bônus de proficiência) em ${escreverProficiencias(efeito, nomear)}`;
    case "resistencia":
      return `Resistência a dano: ${escreverDanos(efeito)}`;
    case "vulnerabilidade":
      return `Vulnerabilidade a dano: ${escreverDanos(efeito)}`;
    case "imunidade": {
      const partes = [
        efeito.danos && `a dano: ${escreverDanos(efeito)}`,
        efeito.condicoes &&
          `a condições: ${efeito.condicoes.map((condicao) => condicoes[condicao]).join(", ")}`,
      ];
      return `Imunidade ${partes.filter(Boolean).join("; ")}`;
    }
    case "magia":
      return [
        `Magia concedida: ${nomear("magia", efeito.magia)}`,
        ...escreverFormaDeConjurar(efeito),
      ].join(", ");
    case "lista-de-magias":
      return `Magias acrescentadas à lista da classe: ${efeito.magias
        .map((magia) => nomear("magia", magia))
        .join(", ")}`;
    case "recurso":
      return `Recurso: ${efeito.nome}, ${escreverUsos(efeito)}`;
    case "escolha":
      return `${efeito.nome}: ${escreverEscolha(efeito, nomear)}`;
  }
}

function escreverBonus(bonus: Bonus): string {
  const valor = escreverValorDoBonus(bonus.valor);
  switch (bonus.em) {
    case "atributo": {
      const maximo = bonus.maximo === undefined ? undefined : `máximo ${bonus.maximo}`;
      return comObservacao(`${valor} em ${atributos[bonus.atributo]}`, maximo);
    }
    case "ca":
      return `${valor} na CA${escreverSituacao(bonus.quando)}`;
    case "pv":
      return `${valor} nos PV máximos`;
    case "deslocamento":
      return `${valor} m no deslocamento de ${deslocamentos[bonus.modo]}${escreverSituacao(bonus.quando)}`;
    case "iniciativa":
      return `${valor} na iniciativa`;
    case "sintonizacao":
      return `${valor} no limite de itens sintonizados`;
    case "ataque":
    case "dano":
      return `${valor} nas jogadas de ${bonus.em} com ${alvosDoBonus[bonus.com]}`;
    case "pericia":
      return `${valor} em ${bonus.pericia === "todas" ? "todas as perícias" : pericias[bonus.pericia].nome}`;
    case "salvaguarda":
      return bonus.atributo === "todas"
        ? `${valor} em todos os testes de resistência`
        : `${valor} nos testes de resistência de ${atributos[bonus.atributo]}`;
  }
}

function escreverSituacao(quando: SituacaoDaArmadura | undefined): string {
  return quando === undefined ? "" : `, ${situacoesDaArmadura[quando]}`;
}

function escreverValorDoBonus(valor: Quantidade): string {
  if (typeof valor === "number") return comSinal(valor);
  const { de, vezes = 1, mais, minimo } = valor;
  if (de === "nivel" && !mais) return comObservacao(`+${vezes} por nível`, escreverMinimo(minimo));
  return `+ ${escreverQuantidade(valor)}`;
}

function escreverQuantidade({ de, vezes = 1, mais, minimo }: Exclude<Quantidade, number>): string {
  const base =
    de === "nivel"
      ? "nível"
      : de === "proficiencia"
        ? "bônus de proficiência"
        : `modificador de ${atributos[de]}`;
  const multiplicada = vezes === 1 ? base : `${vezes} × ${base}`;
  return comObservacao(mais ? `${mais} + ${multiplicada}` : multiplicada, escreverMinimo(minimo));
}

function escreverMinimo(minimo: number | undefined): string | undefined {
  return minimo === undefined ? undefined : `mínimo ${minimo}`;
}

function escreverUsos({ usos, recupera }: Pick<Recurso, "usos" | "recupera">): string {
  return typeof usos === "number"
    ? `${usos} ${usos === 1 ? "uso" : "usos"} por ${descansos[recupera]}`
    : `usos por ${descansos[recupera]} iguais a ${escreverQuantidade(usos)}`;
}

function escreverProficiencias(em: Proficiencias, nomear: Nomear): string {
  return [
    ...(em.pericias ?? []).map((pericia) => pericias[pericia].nome),
    ...(em.salvaguardas ?? []).map((atributo) => `testes de resistência de ${atributos[atributo]}`),
    ...(em.armaduras ?? []).map((armadura) => armaduras[armadura][1]),
    ...(em.categoriasDeArmas ?? []).map((grupo) => gruposDeArmas[grupo][1]),
    ...(em.armas ?? []).map((arma) => nomear("equipamento", arma)),
    ...(em.ferramentas ?? []).map((ferramenta) => nomear("equipamento", ferramenta)),
  ].join(", ");
}

function escreverDanos({ danos = [], condicao }: { danos?: readonly TipoDeDano[]; condicao?: string }) {
  const nomes = danos.map((dano) => tiposDeDano[dano]).join(", ");
  return condicao === undefined ? nomes : `${nomes} ${condicao}`;
}

export function escreverFormaDeConjurar({ atributo, usos, preparada }: FormaDeConjurar): string[] {
  return [
    ...(usos === "a-vontade" ? ["à vontade"] : []),
    ...(typeof usos === "object"
      ? [`${escreverUsos({ usos: usos.quantidade, recupera: usos.recupera })} sem gastar espaço`]
      : []),
    ...(preparada ? ["sempre preparada"] : []),
    ...(atributo ? [`com ${atributos[atributo]}`] : []),
  ];
}

function escreverEscolha({ quantidade, repetir, entre }: Escolha, nomear: Nomear): string {
  const repeticao = repetir ? " (pode repetir)" : "";
  switch (entre.de) {
    case "opcoes":
      return `escolha ${quantidade}${repeticao}`;
    case "pericias": {
      const quais = entre.pericias
        ? `entre ${entre.pericias.map((pericia) => pericias[pericia].nome).join(", ")}`
        : quantidade === 1
          ? "perícia qualquer"
          : "perícias quaisquer";
      const efeito = entre.efeito === "proficiencia" ? "proficiência" : "especialização";
      return `escolha ${quantidade} ${quais} (${efeito})${repeticao}`;
    }
    case "magias": {
      const classe = nomear("classe", entre.classe);
      const nivel = escreverNivelDaMagia(entre.nivelDaMagia).toLowerCase();
      return [
        `escolha ${quantidade} entre as magias de ${classe} (${nivel})${repeticao}`,
        ...escreverFormaDeConjurar(entre),
      ].join(", ");
    }
    case "talentos":
      return `escolha ${quantidade} entre os talentos${repeticao}`;
    case "escolha": {
      const dono = donoDaOutraEscolha(entre);
      if (!dono) return `escolha mais ${quantidade}, diferente das que já tem${repeticao}`;
      const outra = comObservacao(nomear(dono.tipo, dono.chave, entre.escolha), nomear(dono.tipo, dono.chave));
      return `escolha ${quantidade} entre as opções de ${outra}${repeticao}`;
    }
  }
}
