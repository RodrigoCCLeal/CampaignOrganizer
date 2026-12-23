/**
 * Termos e contas do D&D 5e de 2014. Os nomes seguem o Livro do Jogador em
 * português. As chaves vão para os arquivos: não as mude sem migrar os Pacotes.
 */
import { numero } from "./escrita";

export const atributos = {
  for: "Força",
  des: "Destreza",
  con: "Constituição",
  int: "Inteligência",
  sab: "Sabedoria",
  car: "Carisma",
} as const;
export type Atributo = keyof typeof atributos;

/** Cada perícia com o atributo dela. */
export const pericias = {
  acrobacia: { nome: "Acrobacia", atributo: "des" },
  "adestrar-animais": { nome: "Adestrar Animais", atributo: "sab" },
  arcanismo: { nome: "Arcanismo", atributo: "int" },
  atletismo: { nome: "Atletismo", atributo: "for" },
  atuacao: { nome: "Atuação", atributo: "car" },
  enganacao: { nome: "Enganação", atributo: "car" },
  furtividade: { nome: "Furtividade", atributo: "des" },
  historia: { nome: "História", atributo: "int" },
  intimidacao: { nome: "Intimidação", atributo: "car" },
  intuicao: { nome: "Intuição", atributo: "sab" },
  investigacao: { nome: "Investigação", atributo: "int" },
  medicina: { nome: "Medicina", atributo: "sab" },
  natureza: { nome: "Natureza", atributo: "int" },
  percepcao: { nome: "Percepção", atributo: "sab" },
  persuasao: { nome: "Persuasão", atributo: "car" },
  prestidigitacao: { nome: "Prestidigitação", atributo: "des" },
  religiao: { nome: "Religião", atributo: "int" },
  sobrevivencia: { nome: "Sobrevivência", atributo: "sab" },
} as const satisfies Record<string, { nome: string; atributo: Atributo }>;
export type Pericia = keyof typeof pericias;

export const tiposDeDano = {
  acido: "ácido",
  concussao: "concussão",
  cortante: "cortante",
  eletrico: "elétrico",
  energia: "energia",
  fogo: "fogo",
  frio: "frio",
  necrotico: "necrótico",
  perfurante: "perfurante",
  psiquico: "psíquico",
  radiante: "radiante",
  trovejante: "trovejante",
  veneno: "veneno",
} as const;
export type TipoDeDano = keyof typeof tiposDeDano;

export const condicoes = {
  agarrado: "agarrado",
  amedrontado: "amedrontado",
  atordoado: "atordoado",
  caido: "caído",
  cego: "cego",
  enfeiticado: "enfeitiçado",
  envenenado: "envenenado",
  exausto: "exausto",
  impedido: "impedido",
  incapacitado: "incapacitado",
  inconsciente: "inconsciente",
  invisivel: "invisível",
  paralisado: "paralisado",
  petrificado: "petrificado",
  surdo: "surdo",
} as const;
export type Condicao = keyof typeof condicoes;

/** No masculino e no feminino, para concordar com o tipo da criatura. */
export const tamanhos = {
  miudo: ["Miúdo", "Miúda"],
  pequeno: ["Pequeno", "Pequena"],
  medio: ["Médio", "Média"],
  grande: ["Grande", "Grande"],
  enorme: ["Enorme", "Enorme"],
  imenso: ["Imenso", "Imensa"],
} as const;
export type TamanhoDeCriatura = keyof typeof tamanhos;

export const tiposDeCriatura = {
  aberracao: { nome: "Aberração", feminino: true },
  besta: { nome: "Besta", feminino: true },
  celestial: { nome: "Celestial", feminino: false },
  constructo: { nome: "Constructo", feminino: false },
  corruptor: { nome: "Corruptor", feminino: false },
  dragao: { nome: "Dragão", feminino: false },
  elemental: { nome: "Elemental", feminino: false },
  fada: { nome: "Fada", feminino: true },
  gigante: { nome: "Gigante", feminino: false },
  humanoide: { nome: "Humanoide", feminino: false },
  limo: { nome: "Limo", feminino: false },
  monstruosidade: { nome: "Monstruosidade", feminino: true },
  "morto-vivo": { nome: "Morto-vivo", feminino: false },
  planta: { nome: "Planta", feminino: true },
} as const;
export type TipoDeCriatura = keyof typeof tiposDeCriatura;

export const deslocamentos = {
  caminhada: "caminhada",
  escalada: "escalada",
  escavacao: "escavação",
  natacao: "natação",
  voo: "voo",
} as const;
export type ModoDeDeslocamento = keyof typeof deslocamentos;

export const sentidos = {
  "percepcao-as-cegas": "percepção às cegas",
  "sentido-sismico": "sentido sísmico",
  "visao-no-escuro": "visão no escuro",
  "visao-verdadeira": "visão verdadeira",
} as const;
export type Sentido = keyof typeof sentidos;

export const escolasDeMagia = {
  abjuracao: "abjuração",
  adivinhacao: "adivinhação",
  conjuracao: "conjuração",
  encantamento: "encantamento",
  evocacao: "evocação",
  ilusao: "ilusão",
  necromancia: "necromancia",
  transmutacao: "transmutação",
} as const;
export type EscolaDeMagia = keyof typeof escolasDeMagia;

/** 1/8, 1/4 e 1/2 são os únicos abaixo de 1, além de 0. */
export const niveisDeDesafio: readonly number[] = [
  0, 0.125, 0.25, 0.5,
  ...Array.from({ length: 30 }, (_, indice) => indice + 1),
];

/** O nome das classes conjuradoras, pela chave que as magias citam. */
export const classesConjuradoras: Readonly<Record<string, string>> = {
  artificer: "Artífice",
  bard: "Bardo",
  cleric: "Clérigo",
  druid: "Druida",
  paladin: "Paladino",
  ranger: "Patrulheiro",
  sorcerer: "Feiticeiro",
  warlock: "Bruxo",
  wizard: "Mago",
};

export function modificador(valor: number): number {
  return Math.floor((valor - 10) / 2);
}

/** De 2, até o nível de desafio 4, a 9, no 29 e no 30. */
export function proficienciaPorDesafio(nd: number): number {
  return nd < 1 ? 2 : 2 + Math.floor((nd - 1) / 4);
}

export function comSinal(valor: number): string {
  return valor < 0 ? `−${numero.format(-valor)}` : `+${numero.format(valor)}`;
}

export function escreverNivelDeDesafio(nd: number): string {
  return nd > 0 && nd < 1 ? `1/${1 / nd}` : String(nd);
}

export function proficienciaPorNivel(nivel: number): number {
  return 2 + Math.floor((nivel - 1) / 4);
}

/** A de um dado de vida ao subir de nível: a média dele, arredondada para cima. */
export function mediaDoDado(faces: number): number {
  return faces / 2 + 1;
}

export const NIVEL_MAXIMO = 20;
export const MAXIMO_DE_UM_ATRIBUTO = 30;

/** No singular, como na descrição de um item, e no plural, como em uma proficiência. */
export const armaduras = {
  leve: ["Armadura leve", "armaduras leves"],
  media: ["Armadura média", "armaduras médias"],
  pesada: ["Armadura pesada", "armaduras pesadas"],
  escudo: ["Escudo", "escudos"],
} as const;
export type TipoDeArmadura = keyof typeof armaduras;

export const gruposDeArmas = {
  simples: ["Arma simples", "armas simples"],
  marcial: ["Arma marcial", "armas marciais"],
} as const;
export type GrupoDeArmas = keyof typeof gruposDeArmas;

export const propriedadesDeArma = {
  acuidade: "acuidade",
  alcance: "alcance",
  arremesso: "arremesso",
  "duas-maos": "duas mãos",
  especial: "especial",
  leve: "leve",
  municao: "munição",
  pesada: "pesada",
  recarga: "recarga",
  versatil: "versátil",
} as const;
export type PropriedadeDeArma = keyof typeof propriedadesDeArma;

export const moedas = {
  pc: "peças de cobre",
  pp: "peças de prata",
  pe: "peças de electro",
  po: "peças de ouro",
  pl: "peças de platina",
} as const;
export type Moeda = keyof typeof moedas;

/** Da mais comum à mais rara. */
export const raridades = {
  comum: "comum",
  incomum: "incomum",
  raro: "raro",
  "muito-raro": "muito raro",
  lendario: "lendário",
  artefato: "artefato",
  variavel: "raridade variável",
} as const;
export type Raridade = keyof typeof raridades;

export const tiposDeItemMagico = {
  anel: "Anel",
  arma: "Arma",
  armadura: "Armadura",
  bastao: "Bastão",
  cajado: "Cajado",
  maravilhoso: "Item maravilhoso",
  pergaminho: "Pergaminho",
  pocao: "Poção",
  varinha: "Varinha",
} as const;
export type TipoDeItemMagico = keyof typeof tiposDeItemMagico;

export const descansos = {
  curto: "descanso curto ou longo",
  longo: "descanso longo",
} as const;
export type Descanso = keyof typeof descansos;
