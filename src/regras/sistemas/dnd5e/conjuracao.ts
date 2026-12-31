import type { Contas } from "./calculo-da-ficha";
import type { Termo, ValorDaFicha } from "../../valor-da-ficha";
import type { Conjuracao } from "./classe";
import { atributos, descansos, NIVEL_MAXIMO, type Atributo, type Descanso } from "../../dnd5e";
import type { EfeitoDaFicha } from "./efeitos-da-ficha";
import { comSinal, semRepetir } from "../../escrita";
import type { ItensDaFicha } from "./ficha-completa";

/** O que o Personagem tem para conjurar. Tudo vazio se ele não conjura. */
export interface ConjuracaoDaFicha {
  /** Uma por atributo com que ele conjura. */
  readonly habilidades: readonly HabilidadeDeConjuracao[];
  /** Só dos níveis em que há algum. */
  readonly espacos: readonly EspacosDaFicha[];
  /** Só os que a classe tem. */
  readonly limites: readonly LimiteDeMagias[];
  /** O menor descanso em que os espaços voltam; `null` se a classe não conjura. */
  readonly descanso: Descanso | null;
  /** O mesmo por escrito, como "descanso longo". */
  readonly recupera: string | null;
}

export interface HabilidadeDeConjuracao {
  readonly atributo: Atributo;
  readonly cd: ValorDaFicha;
  readonly ataque: ValorDaFicha;
}

/** Os espaços de um nível de magia. */
export interface EspacosDaFicha {
  readonly nivel: number;
  /** Quantos ele tem, sem contar o que gastou. */
  readonly total: ValorDaFicha;
}

/** Quantas magias a classe dá. */
export interface LimiteDeMagias {
  readonly de: "truques" | "conhecidas" | "preparadas";
  readonly maximo: ValorDaFicha;
}

/** Os rótulos, pela família da chave de cada valor. */
export const rotulosDaConjuracao = {
  "cd-de-magia": (atributo: Atributo) => `CD de magia (${atributos[atributo]})`,
  "ataque-de-magia": (atributo: Atributo) => `Ataque de magia (${atributos[atributo]})`,
  espacos: (nivel: number) => `Espaços de ${nivel}º nível`,
} as const;

const rotulosDosLimites = {
  truques: "Truques conhecidos",
  "magias-conhecidas": "Magias conhecidas",
  "magias-no-grimorio": "Magias no grimório",
  "magias-preparadas": "Magias preparadas",
} as const;

/** O de um valor pela `chave`; `null` se ele não é da conjuração. */
export function rotuloDaConjuracao(chave: string): string | null {
  const [familia, qual] = chave.split(":") as [string, string?];
  if (familia === "cd-de-magia" || familia === "ataque-de-magia") {
    return rotulosDaConjuracao[familia](qual as Atributo);
  }
  if (familia === "espacos") return rotulosDaConjuracao.espacos(Number(qual));
  return Object.hasOwn(rotulosDosLimites, familia)
    ? rotulosDosLimites[familia as keyof typeof rotulosDosLimites]
    : null;
}

/** A conjuração da classe ou da subclasse e quem a dá. */
export interface FonteDaConjuracao {
  readonly nome: string;
  readonly conjuracao: Conjuracao;
}

/**
 * A da subclasse, quando começa, toma o lugar da que a classe tem. Se nenhuma começou, a que ainda vai
 * começar.
 */
export function acharConjuracao(
  { classe, subclasse }: ItensDaFicha,
  nivel: number | null,
): FonteDaConjuracao | null {
  const fontes = [subclasse, classe].flatMap((item) =>
    item?.dados.conjuracao ? [{ nome: item.nome, conjuracao: item.dados.conjuracao }] : [],
  );
  return fontes.find((fonte) => jaConjura(fonte, nivel)) ?? fontes[0] ?? null;
}

/** Prepara só do que já tem escrito, e não da lista inteira. */
export function temGrimorio({ conhecidas, preparadas }: Conjuracao): boolean {
  return conhecidas !== undefined && preparadas !== undefined;
}

/** O primeiro nível com algo para conjurar: um Paladino só começa no 2º. */
export function nivelEmQueComeca({ espacos, truques, conhecidas }: Conjuracao): number {
  const primeiro = espacos.findIndex(
    (doNivel, indice) =>
      doNivel.some((quantos) => quantos > 0) ||
      (truques?.[indice] ?? 0) > 0 ||
      (conhecidas?.quantidades[indice] ?? 0) > 0,
  );
  return primeiro < 0 ? Infinity : primeiro + 1;
}

/** Sem o nível, conta como já começada. */
export function jaConjura({ conjuracao }: FonteDaConjuracao, nivel: number | null): boolean {
  return nivelEmQueComeca(conjuracao) <= (nivel ?? NIVEL_MAXIMO);
}

/** O maior nível de magia para o qual a classe dá espaços: 0 se nenhum, `null` sem o nível. */
export function maiorNivelDeMagia({ espacos }: Conjuracao, nivel: number | null): number | null {
  return nivel === null ? null : espacos[nivel - 1]!.findLastIndex((quantos) => quantos > 0) + 1;
}

export function calcularConjuracao(
  possivel: FonteDaConjuracao | null,
  nivel: number | null,
  efeitos: readonly EfeitoDaFicha[],
  contas: Contas,
): ConjuracaoDaFicha {
  const fonte = possivel && jaConjura(possivel, nivel) ? possivel : null;
  /** A de uma subclasse que falta pode tomar o lugar desta. */
  const daSubclasse = contas.ressalvasDe("conjuracao");
  return {
    habilidades: [...origensPorAtributo()].map(([atributo, origens]) =>
      calcularHabilidade(atributo, origens),
    ),
    espacos: fonte && nivel !== null ? calcularEspacos(fonte, nivel) : [],
    limites: fonte ? calcularLimites(fonte) : [],
    descanso: fonte && fonte.conjuracao.recupera,
    recupera: fonte && descansos[fonte.conjuracao.recupera],
  };

  /** A da classe e as das magias concedidas que dizem outra. */
  function origensPorAtributo(): ReadonlyMap<Atributo, readonly string[]> {
    const origens = new Map<Atributo, readonly string[]>();
    if (fonte) origens.set(fonte.conjuracao.atributo, [fonte.nome]);
    for (const { efeito, origem } of efeitos) {
      if (efeito.tipo !== "magia" || !efeito.atributo) continue;
      if (efeito.atributo === fonte?.conjuracao.atributo) continue;
      origens.set(efeito.atributo, semRepetir([...(origens.get(efeito.atributo) ?? []), origem]));
    }
    return origens;
  }

  function calcularHabilidade(atributo: Atributo, origens: readonly string[]): HabilidadeDeConjuracao {
    const termos: Termo[] = [...contas.comProficiencia(origens), contas.modificadorDe(atributo)];
    return {
      atributo,
      cd: contas.somar(`cd-de-magia:${atributo}`, rotulosDaConjuracao["cd-de-magia"](atributo), String, [
        { origem: "Base", valor: 8 },
        ...termos,
      ]),
      ataque: contas.somar(
        `ataque-de-magia:${atributo}`,
        rotulosDaConjuracao["ataque-de-magia"](atributo),
        comSinal,
        [...termos, ...contas.somarBonus((bonus) => bonus.em === "ataque" && bonus.com === "magias")],
        contas.ressalvasDe("ataque", "ataque/magias"),
      ),
    };
  }

  function calcularEspacos({ nome, conjuracao }: FonteDaConjuracao, nivel: number): EspacosDaFicha[] {
    return conjuracao.espacos[nivel - 1]!.flatMap((quantos, indice) => {
      if (quantos === 0) return [];
      const daMagia = indice + 1;
      const termo = { origem: `${nome}, ${nivel}º nível`, valor: quantos };
      const total = contas.somar(`espacos:${daMagia}`, rotulosDaConjuracao.espacos(daMagia), String, [termo], daSubclasse);
      return [{ nivel: daMagia, total }];
    });
  }

  function calcularLimites({ nome, conjuracao }: FonteDaConjuracao): LimiteDeMagias[] {
    const { atributo, truques, conhecidas, preparadas } = conjuracao;
    const faltam = ["o nível"];
    const daTabela = (quantos: readonly number[]): Termo => ({
      origem: `${nome}, ${nivel}º nível`,
      valor: nivel === null ? null : quantos[nivel - 1]!,
      faltam,
    });
    const limitar = (
      de: LimiteDeMagias["de"],
      chave: keyof typeof rotulosDosLimites,
      termos: readonly Termo[],
      rotulo: string = rotulosDosLimites[chave],
    ): LimiteDeMagias => ({ de, maximo: contas.somar(chave, rotulo, String, termos, daSubclasse) });
    return [
      ...(truques ? [limitar("truques", "truques", [daTabela(truques)])] : []),
      ...(conhecidas
        ? [
            limitar(
              "conhecidas",
              temGrimorio(conjuracao) ? "magias-no-grimorio" : "magias-conhecidas",
              [daTabela(conhecidas.quantidades)],
              conhecidas.nome,
            ),
          ]
        : []),
      ...(preparadas ? [limitar("preparadas", "magias-preparadas", termosDasPreparadas(preparadas))] : []),
    ];

    function termosDasPreparadas(parte: NonNullable<Conjuracao["preparadas"]>): Termo[] {
      const metade = parte === "metade-do-nivel";
      const doNivel = {
        origem: `${nome}, ${metade ? "metade do " : ""}${nivel}º nível`,
        valor: nivel === null ? null : metade ? Math.floor(nivel / 2) : nivel,
        faltam,
      };
      const modificador = contas.modificadorDe(atributo);
      const total = (doNivel.valor ?? Infinity) + (modificador.valor ?? Infinity);
      const aCompletar = total < 1 ? [{ origem: "Mínimo de 1", valor: 1 - total }] : [];
      return [doNivel, modificador, ...aCompletar];
    }
  }
}
