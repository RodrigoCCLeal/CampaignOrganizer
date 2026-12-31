import {
  armaduras,
  gruposDeArmas,
  propriedadesDeArma,
  tiposDeDano,
  type GrupoDeArmas,
  type PropriedadeDeArma,
  type TipoDeArmadura,
  type TipoDeDano,
} from "../../dnd5e";
import { moedas, type Moeda } from "./dinheiro";
import { comObservacao, comSinal, maiuscula, numero } from "../../escrita";
import {
  comCondicao,
  formula,
  inteiro,
  lista,
  medida,
  metros,
  objeto,
  umaChaveDe,
  umDe,
  variante,
  type Regra,
} from "../../esquema";
import { opcoesDe, type Campo } from "../../formulario";
import type { DadoDoResumo } from "../../links";
import type { ConteudoDoItem } from "../../tipos-da-biblioteca";

/** Do item como é vendido: "Flechas (20)" é um item só. */
export type DadosDeEquipamento = {
  readonly preco?: { readonly quantidade: number; readonly moeda: Moeda };
  /** Em quilogramas. */
  readonly peso?: number;
} & (Arma | Armadura | { readonly categoria: "ferramenta" | "equipamento" | "pacote" });

interface Arma {
  readonly categoria: "arma";
  readonly grupo: GrupoDeArmas;
  readonly alcance: "corpo-a-corpo" | "a-distancia";
  /** Ausente na rede, por exemplo. */
  readonly dano?: { readonly formula: string; readonly tipo: TipoDeDano };
  readonly propriedades: readonly PropriedadeDeArma[];
  /** O dado da propriedade versátil. */
  readonly danoComDuasMaos?: string;
  /** Com munição ou arremesso, em metros. */
  readonly distancia?: { readonly normal: number; readonly maxima: number };
}

interface Armadura {
  readonly categoria: "armadura";
  readonly armadura: TipoDeArmadura;
  /**
   * A CA da armadura ou, em um escudo, o que ele soma a ela. Quanto da Destreza
   * entra vem do tipo: toda na leve, até +2 na média e nada na pesada.
   */
  readonly ca: number;
  /** O valor sem o qual ela reduz o deslocamento. */
  readonly forcaMinima?: number;
  readonly desvantagemEmFurtividade?: true;
}

export const categoriasDeEquipamento = {
  arma: "Arma",
  armadura: "Armadura e escudo",
  ferramenta: "Ferramenta",
  equipamento: "Equipamento de aventura",
  pacote: "Pacote de equipamento",
} as const;

const comuns = { preco: objeto({ quantidade: inteiro(1), moeda: umaChaveDe(moedas) }), peso: medida };
const jaConferida: Regra = () => undefined;
const semMais = objeto({ categoria: jaConferida }, comuns);

export const regraDoEquipamento = variante("categoria", {
  arma: comCondicao<Arma>(
    objeto(
      {
        categoria: jaConferida,
        grupo: umaChaveDe(gruposDeArmas),
        alcance: umDe(["corpo-a-corpo", "a-distancia"]),
        propriedades: lista(umaChaveDe(propriedadesDeArma)),
      },
      {
        ...comuns,
        dano: objeto({ formula, tipo: umaChaveDe(tiposDeDano) }),
        danoComDuasMaos: formula,
        distancia: objeto({ normal: metros, maxima: metros }),
      },
    ),
    ({ propriedades, danoComDuasMaos, distancia }) => [
      ...(propriedades.includes("versatil") === (danoComDuasMaos !== undefined)
        ? []
        : ["versatil e danoComDuasMaos precisam vir juntos"]),
      ...((propriedades.includes("municao") || propriedades.includes("arremesso")) ===
      (distancia !== undefined)
        ? []
        : ["distancia precisa vir com municao ou arremesso"]),
    ],
  ),
  armadura: objeto(
    { categoria: jaConferida, armadura: umaChaveDe(armaduras), ca: inteiro(1, 30) },
    {
      ...comuns,
      forcaMinima: inteiro(1, 30),
      desvantagemEmFurtividade: umDe([true]),
    },
  ),
  ferramenta: semMais,
  equipamento: semMais,
  pacote: semMais,
});

export const camposDasMoedas: readonly Campo[] = [
  { tipo: "numero", chave: "quantidade", rotulo: "Quantidade" },
  {
    tipo: "opcao",
    chave: "moeda",
    rotulo: "Moeda",
    inicial: "po",
    opcoes: opcoesDe(moedas, ({ nome }) => maiuscula(nome)),
  },
];

export const campoDoPeso: Campo = {
  tipo: "numero",
  chave: "peso",
  rotulo: "Peso em quilogramas",
  decimal: true,
  opcional: true,
};

const naArma = { quando: { campo: "categoria", valores: ["arma"] } };
const naArmadura = { quando: { campo: "categoria", valores: ["armadura"] } };

const formulario: readonly Campo[] = [
  {
    tipo: "opcao",
    chave: "categoria",
    rotulo: "Categoria",
    opcoes: opcoesDe(categoriasDeEquipamento),
  },
  {
    tipo: "opcao",
    chave: "grupo",
    rotulo: "Grupo",
    opcoes: opcoesDe(gruposDeArmas, ([nome]) => nome),
    ...naArma,
  },
  {
    tipo: "opcao",
    chave: "alcance",
    rotulo: "Alcance",
    opcoes: [
      { valor: "corpo-a-corpo", rotulo: "Corpo a corpo" },
      { valor: "a-distancia", rotulo: "À distância" },
    ],
    ...naArma,
  },
  {
    tipo: "opcoes",
    chave: "propriedades",
    rotulo: "Propriedades",
    opcoes: opcoesDe(propriedadesDeArma, maiuscula),
    ...naArma,
  },
  {
    tipo: "grupo",
    chave: "dano",
    rotulo: "Dano",
    opcional: true,
    campos: [
      { tipo: "texto", chave: "formula", rotulo: "Fórmula", ajuda: "Como 1d8." },
      { tipo: "opcao", chave: "tipo", rotulo: "Tipo", opcoes: opcoesDe(tiposDeDano, maiuscula) },
    ],
    ...naArma,
  },
  {
    tipo: "texto",
    chave: "danoComDuasMaos",
    rotulo: "Dano com duas mãos",
    ajuda: "Só o dado, como 1d10.",
    quando: { campo: "propriedades", valores: ["versatil"] },
  },
  {
    tipo: "grupo",
    chave: "distancia",
    rotulo: "Distância",
    campos: [
      { tipo: "numero", chave: "normal", rotulo: "Normal, em metros", decimal: true },
      { tipo: "numero", chave: "maxima", rotulo: "Máxima, em metros", decimal: true },
    ],
    quando: { campo: "propriedades", valores: ["municao", "arremesso"] },
  },
  {
    tipo: "opcao",
    chave: "armadura",
    rotulo: "Tipo de armadura",
    opcoes: opcoesDe(armaduras, ([nome]) => nome),
    ...naArmadura,
  },
  {
    tipo: "numero",
    chave: "ca",
    rotulo: "CA",
    ajuda: "Em um escudo, o que ele soma.",
    ...naArmadura,
  },
  { tipo: "numero", chave: "forcaMinima", rotulo: "Força mínima", opcional: true, ...naArmadura },
  {
    tipo: "logico",
    chave: "desvantagemEmFurtividade",
    rotulo: "Desvantagem em Furtividade",
    opcional: true,
    ...naArmadura,
  },
  { tipo: "grupo", chave: "preco", rotulo: "Preço", opcional: true, campos: camposDasMoedas },
  campoDoPeso,
];

export const camposDoEquipamento = (): readonly Campo[] => formulario;

export function identificarEquipamento(equipamento: DadosDeEquipamento): string {
  switch (equipamento.categoria) {
    case "arma": {
      const alcance = equipamento.alcance === "a-distancia" ? "à distância" : "corpo a corpo";
      return `${gruposDeArmas[equipamento.grupo][0]} ${alcance}`;
    }
    case "armadura":
      return armaduras[equipamento.armadura][0];
    default:
      return categoriasDeEquipamento[equipamento.categoria];
  }
}

export function descreverEquipamento(equipamento: DadosDeEquipamento): ConteudoDoItem {
  const { preco, peso } = equipamento;
  return {
    descricao: identificarEquipamento(equipamento),
    dados: [
      ...(equipamento.categoria === "arma" ? dadosDaArma(equipamento) : []),
      ...(equipamento.categoria === "armadura" ? dadosDaArmadura(equipamento) : []),
      ...(preco
        ? [{ rotulo: "Preço", valor: `${numero.format(preco.quantidade)} ${preco.moeda}` }]
        : []),
      ...(peso === undefined ? [] : [{ rotulo: "Peso", valor: escreverPeso(peso) }]),
    ],
    atributos: [],
    secoes: [],
  };
}

const pesoEscrito = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });

export function escreverPeso(peso: number): string {
  return `${pesoEscrito.format(peso)} kg`;
}

/** Uma a uma, como "versátil (1d10)". */
export function escreverPropriedades({ propriedades, danoComDuasMaos, distancia }: Arma): string[] {
  const alcances = distancia
    ? `distância ${numero.format(distancia.normal)}/${numero.format(distancia.maxima)} m`
    : undefined;
  const observacoes: Partial<Record<PropriedadeDeArma, string>> = {
    ...(alcances && { municao: alcances, arremesso: alcances }),
    ...(danoComDuasMaos && { versatil: danoComDuasMaos }),
  };
  return propriedades.map((propriedade) =>
    comObservacao(propriedadesDeArma[propriedade], observacoes[propriedade]),
  );
}

function dadosDaArma(arma: Arma): DadoDoResumo[] {
  const { dano } = arma;
  return [
    { rotulo: "Dano", valor: dano ? `${dano.formula} ${tiposDeDano[dano.tipo]}` : "—" },
    { rotulo: "Propriedades", valor: escreverPropriedades(arma).join(", ") || "—" },
  ];
}

function dadosDaArmadura({
  armadura,
  ca,
  forcaMinima,
  desvantagemEmFurtividade,
}: Armadura): DadoDoResumo[] {
  const valor = {
    leve: `${ca} + modificador de Destreza`,
    media: `${ca} + modificador de Destreza (máximo 2)`,
    pesada: String(ca),
    escudo: comSinal(ca),
  }[armadura];
  return [
    { rotulo: "CA", valor },
    ...(forcaMinima === undefined ? [] : [{ rotulo: "Força mínima", valor: String(forcaMinima) }]),
    ...(desvantagemEmFurtividade ? [{ rotulo: "Furtividade", valor: "desvantagem" }] : []),
  ];
}
