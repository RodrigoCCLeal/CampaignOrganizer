import type { Formato, Item } from "./colecao";
import { anotar, comCondicao, inteiro, lista, logico, objeto, problemasDe, type Regra } from "./esquema";
import { falha } from "./resultado";
import { ehTextoFormatado, linksDoTexto, type TextoFormatado } from "./texto-formatado";
import { chaveNaBiblioteca, idNaBiblioteca } from "./tipos-da-biblioteca";

/** O que o Mestre prepara. O que acontece na luta é do Combate e não entra aqui. */
export interface Encontro extends Item {
  readonly nome: string;
  readonly anotacoes: TextoFormatado;
  /** Na ordem em que entraram, cada um uma vez. Um deles pode não estar neste computador. */
  readonly inimigos: readonly InimigoNoEncontro[];
  /** Também os que foram para a Lixeira, porque podem voltar. */
  readonly npcs: readonly NpcNoEncontro[];
  /** Os PCs que não vão participar. Um PC novo participa. */
  readonly pcsDeFora: readonly string[];
}

export interface InimigoNoEncontro {
  /** O identificador na Biblioteca. */
  readonly inimigo: string;
  readonly quantidade: number;
  readonly contaNoMultiplicador: boolean;
}

export interface NpcNoEncontro {
  /** O identificador do Personagem. */
  readonly npc: string;
  /** Se luta ao lado dos PCs. */
  readonly aliado: boolean;
  readonly contaNoMultiplicador: boolean;
}

/** No Combate, cada um é um Participante, com turno e PV próprios. */
const QUANTIDADE_MAXIMA = 100;
const quantidade = inteiro(1, QUANTIDADE_MAXIMA);

export function ehQuantidade(valor: unknown): boolean {
  return problemasDe(quantidade, valor).length === 0;
}

export const quantidadeInvalida = falha(
  "dados-invalidos",
  `A quantidade deve ser um número inteiro de 1 a ${QUANTIDADE_MAXIMA}.`,
);

const idDeInimigo: Regra = (valor, lugar, problemas) => {
  const chave = typeof valor === "string" ? chaveNaBiblioteca(valor) : null;
  if (chave === null || valor !== idNaBiblioteca({ tipo: "inimigo", chave })) {
    anotar(problemas, lugar, "deve ser o identificador de um Inimigo");
  }
};

const idDePersonagem: Regra = (valor, lugar, problemas) => {
  if (typeof valor !== "string" || valor === "") {
    anotar(problemas, lugar, "deve ser o identificador de um Personagem");
  }
};

function listaSemRepetir<T>(regra: Regra, idDe: (item: T) => string): Regra {
  return comCondicao<readonly T[]>(lista(regra), (itens) =>
    new Set(itens.map(idDe)).size === itens.length ? [] : ["não pode repetir um item"],
  );
}

const regraDosInimigos = listaSemRepetir<InimigoNoEncontro>(
  objeto({ inimigo: idDeInimigo, quantidade, contaNoMultiplicador: logico }),
  ({ inimigo }) => inimigo,
);
const regraDosNpcs = listaSemRepetir<NpcNoEncontro>(
  objeto({ npc: idDePersonagem, aliado: logico, contaNoMultiplicador: logico }),
  ({ npc }) => npc,
);
const regraDosPcs = listaSemRepetir<string>(idDePersonagem, (pc) => pc);

/** Os Inimigos e os NPCs. */
export function quemEstaEm({ inimigos, npcs }: Encontro): readonly string[] {
  return [...inimigos.map(({ inimigo }) => inimigo), ...npcs.map(({ npc }) => npc)];
}

/** Sem o que depende dos Personagens e da Biblioteca: veja `Encontros`. */
export const formatoDosEncontros: Omit<Formato<Encontro>, "distinguir" | "resumir"> = {
  tipo: "encontro",
  arquivo: "encontros.json",
  versao: 1,
  campo: "encontros",
  ehValido: ({ nome, anotacoes, inimigos, npcs, pcsDeFora }) =>
    typeof nome === "string" &&
    nome.trim() !== "" &&
    ehTextoFormatado(anotacoes) &&
    problemasDe(regraDosInimigos, inimigos).length === 0 &&
    problemasDe(regraDosNpcs, npcs).length === 0 &&
    problemasDe(regraDosPcs, pcsDeFora).length === 0,
  descricao: "os Encontros",
  nomeDe: ({ nome }) => nome,
  // Quem fica de fora não é uma ligação: um PC não é citado por um Encontro em que não está.
  linksDe: (encontro) => [
    { links: [...quemEstaEm(encontro), ...linksDoTexto(encontro.anotacoes)] },
  ],
  naoEncontrado: falha("item-nao-encontrado", "Este Encontro não existe mais."),
};
