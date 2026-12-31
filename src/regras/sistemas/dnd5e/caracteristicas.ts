import { NIVEL_MAXIMO } from "../../dnd5e";
import { descreverEfeitos, problemasDasEscolhas, regraDosEfeitos, type Efeito } from "./efeitos";
import { comObservacao } from "../../escrita";
import {
  comCondicao,
  inteiro,
  lista,
  objeto,
  texto,
  textoFormatadoComConteudo,
  type Problema,
  type Regra,
} from "../../esquema";
import type { Campo, Opcao } from "../../formulario";
import type { TextoFormatado } from "../../texto-formatado";
import type { Nomear, SecaoDoItem } from "../../tipos-da-biblioteca";

/** Um traço de raça, uma característica de classe ou de antecedente. O texto diz tudo. */
export interface CaracteristicaComEfeitos {
  readonly nome: string;
  /** O nível em que o Personagem a recebe. Ausente, desde o começo. */
  readonly nivel?: number;
  readonly texto: TextoFormatado;
  /** O que dela o aplicativo calcula. */
  readonly efeitos?: readonly Efeito[];
}

/** De uma classe ou subclasse. */
export interface CaracteristicaPorNivel extends CaracteristicaComEfeitos {
  readonly nivel: number;
  /** Os outros níveis em que é recebida de novo, com as mesmas escolhas a fazer. */
  readonly tambemEm?: readonly number[];
}

/** O que têm em comum os itens feitos de características. */
export interface ComCaracteristicas<Caracteristica = CaracteristicaComEfeitos> {
  /** Os que não vêm de uma característica, como as proficiências de uma classe. */
  readonly efeitos?: readonly Efeito[];
  readonly caracteristicas: readonly Caracteristica[];
}

const nivel = inteiro(1, NIVEL_MAXIMO);

const caracteristica = comCondicao<CaracteristicaComEfeitos>(
  objeto({ nome: texto, texto: textoFormatadoComConteudo }, { nivel, efeitos: regraDosEfeitos }),
  problemasDosNiveis,
);

const caracteristicaPorNivel = comCondicao<CaracteristicaPorNivel>(
  objeto(
    { nome: texto, nivel, texto: textoFormatadoComConteudo },
    { tambemEm: niveisEmOrdem(), efeitos: regraDosEfeitos },
  ),
  (dados) => [
    ...problemasDosNiveis(dados),
    ...(dados.tambemEm?.some((outro) => outro <= dados.nivel)
      ? ["os níveis em que é recebida de novo (tambemEm) devem vir depois do primeiro"]
      : []),
  ],
);

export function niveisEmOrdem(): Regra {
  return comCondicao<readonly number[]>(lista(nivel, { minimo: 1 }), (niveis) =>
    niveis.every((valor, indice) => indice === 0 || valor > niveis[indice - 1]!)
      ? []
      : ["os níveis devem estar em ordem, sem repetição"],
  );
}

export function problemasDosNiveis({
  nivel = 1,
  efeitos = [],
}: Pick<CaracteristicaComEfeitos, "nivel" | "efeitos">): Problema[] {
  return efeitos.flatMap((efeito, indice) =>
    efeito.nivel !== undefined && efeito.nivel < nivel
      ? [{ lugar: ["efeitos", indice, "nivel"], texto: "é antes do nível da característica" }]
      : [],
  );
}

export const camposDasCaracteristicas = { caracteristicas: lista(caracteristica) };
export const camposDasCaracteristicasPorNivel = { caracteristicas: lista(caracteristicaPorNivel) };

/** Os dados de um item com Efeitos. A Ficha guarda as escolhas pelas chaves, que valem no item todo. */
export function objetoComEfeitos(
  obrigatorios: Readonly<Record<string, Regra>>,
  opcionais: Readonly<Record<string, Regra>> = {},
): Regra {
  return comCondicao<Partial<ComCaracteristicas>>(
    objeto(obrigatorios, { efeitos: regraDosEfeitos, ...opcionais }),
    (dados) => problemasDasEscolhas(todosOsEfeitosEm(dados)),
  );
}

/** Os de um item, também os das características dele. Os de dentro das escolhas ficam nelas. */
export function todosOsEfeitosEm({
  efeitos = [],
  caracteristicas = [],
}: Partial<ComCaracteristicas>): readonly Efeito[] {
  return [...efeitos, ...caracteristicas.flatMap((caracteristica) => caracteristica.efeitos ?? [])];
}

const textoDaCaracteristica: Campo = { tipo: "texto-formatado", chave: "texto", rotulo: "Texto" };
const nomeDaCaracteristica: Campo = { tipo: "texto", chave: "nome", rotulo: "Nome" };

export const opcoesDeNivel: readonly Opcao<number>[] = Array.from(
  { length: NIVEL_MAXIMO },
  (_, indice) => ({ valor: indice + 1, rotulo: `${indice + 1}º` }),
);

export function campoDasCaracteristicas(rotulo: string, item: string, efeitos: Campo): Campo {
  return {
    tipo: "lista",
    chave: "caracteristicas",
    rotulo,
    item,
    campos: [
      nomeDaCaracteristica,
      {
        tipo: "opcao",
        chave: "nivel",
        rotulo: "Nível do Personagem",
        ajuda: "Em branco se vale desde o começo.",
        opcional: true,
        opcoes: opcoesDeNivel,
      },
      textoDaCaracteristica,
      efeitos,
    ],
  };
}

/** De uma classe ou subclasse. */
export const campoDasCaracteristicasPorNivel = (efeitos: Campo): Campo => ({
  tipo: "lista",
  chave: "caracteristicas",
  rotulo: "Características",
  item: "Característica",
  campos: [
    nomeDaCaracteristica,
    { tipo: "opcao", chave: "nivel", rotulo: "Nível da classe", opcoes: opcoesDeNivel },
    {
      tipo: "opcoes",
      chave: "tambemEm",
      rotulo: "Recebida de novo nos níveis",
      opcional: true,
      opcoes: opcoesDeNivel,
    },
    textoDaCaracteristica,
    efeitos,
  ],
});

export function secaoDosEfeitos(
  efeitos: readonly Efeito[] | undefined,
  nomear: Nomear,
  titulo = "Efeitos",
): SecaoDoItem[] {
  if (!efeitos?.length) return [];
  return [{ titulo, texto: [], efeitos: descreverEfeitos(efeitos, nomear), itens: [] }];
}

export function secaoDasCaracteristicas(
  titulo: string,
  caracteristicas: readonly (CaracteristicaComEfeitos | CaracteristicaPorNivel)[],
  nomear: Nomear,
): SecaoDoItem[] {
  if (caracteristicas.length === 0) return [];
  const itens = caracteristicas.map((caracteristica) => {
    const { nome, nivel, texto, efeitos } = caracteristica;
    const outros = "tambemEm" in caracteristica ? (caracteristica.tambemEm ?? []) : [];
    const niveis = nivel === undefined ? [] : [nivel, ...outros];
    return {
      nome: comObservacao(nome, niveis.length === 0 ? undefined : escreverNiveis(niveis)),
      texto,
      efeitos: descreverEfeitos(efeitos, nomear, nivel),
    };
  });
  return [{ titulo, texto: [], itens }];
}

/** "4º, 6º e 8º níveis". */
export function escreverNiveis(niveis: readonly number[]): string {
  const ordinais = niveis.map((nivel) => `${nivel}º`);
  if (ordinais.length === 1) return `${ordinais[0]} nível`;
  return `${ordinais.slice(0, -1).join(", ")} e ${ordinais.at(-1)} níveis`;
}
