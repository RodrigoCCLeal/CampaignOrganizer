import { escolasDeMagia, type EscolaDeMagia } from "./dnd5e";
import { chave, inteiro, lista, logico, objeto, texto, umDe } from "./esquema";
import type { Nomear } from "./efeitos";
import { maiuscula } from "./escrita";
import { opcoesDe, type Campo, type Opcao } from "./formulario";
import type { ConteudoDoItem, ItensParaCitar } from "./tipos-da-biblioteca";

export interface DadosDeMagia {
  /** De 0, os truques, a 9. */
  readonly nivel: number;
  readonly escola: EscolaDeMagia;
  readonly ritual: boolean;
  readonly tempoDeConjuracao: string;
  readonly alcance: string;
  readonly componentes: {
    readonly verbal: boolean;
    readonly somatico: boolean;
    /** Os materiais. Ausente se a magia não tem o componente. */
    readonly material?: string;
  };
  readonly concentracao: boolean;
  /** Sem falar da concentração: "até 1 minuto". */
  readonly duracao: string;
  /** As chaves das classes que têm a magia na lista. */
  readonly classes: readonly string[];
}

export const regraDaMagia = objeto({
  nivel: inteiro(0, 9),
  escola: umDe(Object.keys(escolasDeMagia)),
  ritual: logico,
  tempoDeConjuracao: texto,
  alcance: texto,
  componentes: objeto({ verbal: logico, somatico: logico }, { material: texto }),
  concentracao: logico,
  duracao: texto,
  classes: lista(chave),
});

export const opcoesDeNivelDeMagia: readonly Opcao<number>[] = Array.from({ length: 10 }, (_, nivel) => ({
  valor: nivel,
  rotulo: escreverNivelDaMagia(nivel),
}));

export const camposDaMagia = (citar: ItensParaCitar): readonly Campo[] => [
  {
    tipo: "opcao",
    chave: "nivel",
    rotulo: "Nível",
    opcoes: opcoesDeNivelDeMagia,
  },
  {
    tipo: "opcao",
    chave: "escola",
    rotulo: "Escola",
    opcoes: opcoesDe(escolasDeMagia, maiuscula),
  },
  { tipo: "logico", chave: "ritual", rotulo: "Ritual" },
  { tipo: "logico", chave: "concentracao", rotulo: "Concentração" },
  {
    tipo: "texto",
    chave: "tempoDeConjuracao",
    rotulo: "Tempo de conjuração",
    ajuda: "Como “1 ação”.",
  },
  { tipo: "texto", chave: "alcance", rotulo: "Alcance", ajuda: "Como “18 metros” ou “Toque”." },
  {
    tipo: "texto",
    chave: "duracao",
    rotulo: "Duração",
    ajuda: "Sem falar da concentração, como “até 1 minuto”.",
  },
  {
    tipo: "grupo",
    chave: "componentes",
    rotulo: "Componentes",
    campos: [
      { tipo: "logico", chave: "verbal", rotulo: "Verbal (V)" },
      { tipo: "logico", chave: "somatico", rotulo: "Somático (S)" },
      {
        tipo: "texto",
        chave: "material",
        rotulo: "Materiais (M)",
        ajuda: "Em branco se não há.",
        opcional: true,
      },
    ],
  },
  { tipo: "opcoes", chave: "classes", rotulo: "Classes", opcoes: citar("classe") },
];

export function escreverNivelDaMagia(nivel: number): string {
  return nivel === 0 ? "Truque" : `${nivel}º nível`;
}

export function resumirMagia({ nivel }: DadosDeMagia): string {
  return nivel === 0 ? "Magia, truque" : `Magia de ${escreverNivelDaMagia(nivel)}`;
}

export function descreverMagia(magia: DadosDeMagia, nomear: Nomear): ConteudoDoItem {
  const { nivel, escola, ritual, componentes, concentracao, duracao } = magia;
  const { verbal, somatico, material } = componentes;
  const letras = [verbal && "V", somatico && "S", material !== undefined && `M (${material})`];
  return {
    descricao: `${escreverNivelDaMagia(nivel)} de ${escolasDeMagia[escola]}${ritual ? " (ritual)" : ""}`,
    dados: [
      { rotulo: "Tempo de conjuração", valor: magia.tempoDeConjuracao },
      { rotulo: "Alcance", valor: magia.alcance },
      { rotulo: "Componentes", valor: letras.filter(Boolean).join(", ") },
      { rotulo: "Duração", valor: concentracao ? `Concentração, ${duracao}` : duracao },
      {
        rotulo: "Classes",
        valor: magia.classes.map((chave) => nomear("classe", chave)).join(", "),
      },
    ],
    atributos: [],
    secoes: [],
  };
}
