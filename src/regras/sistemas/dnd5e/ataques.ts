import type { Contas } from "./calculo-da-ficha";
import type { Termo, ValorDaFicha } from "../../valor-da-ficha";
import { tiposDeDano, type TipoDeDano } from "../../dnd5e";
import type { AlvoDoBonus, Bonus } from "./efeitos";
import { origensDe, type EfeitoDaFicha } from "./efeitos-da-ficha";
import type { DadosDeArma, EmUso, Peca } from "../../equipados";
import { escreverPropriedades, identificarEquipamento } from "../../equipamento";
import { comSinal, semRepetir } from "../../escrita";
import { DESARMADO } from "../../valor-fixado";
import { rotulosDaLinha } from "./valores-fixaveis";

/** O que o Personagem pode fazer com uma arma equipada, ou sem nenhuma. */
export interface AtaqueDaFicha {
  /** O `id` da linha do inventário, ou `DESARMADO`. */
  readonly id: string;
  readonly nome: string;
  /** Como "Arma marcial corpo a corpo, versátil (1d10)". */
  readonly detalhe: string;
  readonly ataque: ValorDaFicha;
  /** Um por jeito de usar a arma; vazio se ela não causa dano, como a rede. */
  readonly danos: readonly DanoDaFicha[];
}

export interface DanoDaFicha {
  /** Como "Dano com duas mãos". */
  readonly rotulo: string;
  /** Como "1d8"; `null` se é só um número. */
  readonly dado: string | null;
  /** Como "cortante". */
  readonly tipo: string;
  readonly chaveDoTipo: TipoDeDano;
  /** Só o que se soma ao dado; escrito, já vem com ele, como "1d8+3". */
  readonly valor: ValorDaFicha;
}

/** Um por arma equipada, na ordem do inventário, e o desarmado, que todos têm. */
export function calcularAtaques(
  { armas, escudo }: EmUso,
  efeitos: readonly EfeitoDaFicha[],
  contas: Contas,
): readonly AtaqueDaFicha[] {
  return [...armas.map((arma) => atacarCom(arma)), atacarDesarmado()];

  function atacarCom(arma: Peca<DadosDeArma>): AtaqueDaFicha {
    const { linha, nome, chave, dados } = arma;
    const atributo = atributoDaArma(dados);
    const proficiente = origensDaProficiencia(arma, efeitos);
    const proficiencias = [`proficiencia-em-armas:${dados.grupo}`, `proficiencia-em-armas:${chave}`];
    const alvos = alvosDaArma(arma, armas);
    const comDuasMaos = alvos.filter((alvo) => alvo !== UMA_SO);
    const danos = dados.dano && [
      causar("dano", "Dano", dados.dano.formula, alvos),
      ...(dados.danoComDuasMaos
        ? [causar("dano-duas-maos", "Dano com duas mãos", dados.danoComDuasMaos, comDuasMaos)]
        : []),
    ];
    return {
      id: linha,
      nome,
      detalhe: [identificarEquipamento(dados), ...escreverPropriedades(dados)].join(", "),
      ataque: contas.somar(
        `ataque:${linha}`,
        rotulosDaLinha.ataque(nome),
        comSinal,
        [atributo, ...contas.comProficiencia(proficiente), ...bonusEm("ataque", alvos, linha)],
        contas.ressalvasDe(`ataque:${linha}`, ...incertosEm("ataque", alvos), ...proficiencias),
        lembrarUmaSo("ataque", arma, alvos),
      ),
      danos: danos ?? [],
    };

    function causar(
      familia: "dano" | "dano-duas-maos",
      rotulo: string,
      dado: string,
      quais: readonly AlvoDoBonus[],
    ): DanoDaFicha {
      return {
        rotulo,
        dado,
        tipo: tiposDeDano[dados.dano!.tipo],
        chaveDoTipo: dados.dano!.tipo,
        valor: contas.somar(
          `${familia}:${linha}`,
          rotulosDaLinha[familia](nome),
          (valor) => (valor === 0 ? dado : `${dado}${comSinal(valor)}`),
          [{ origem: nome, valor: 0 }, atributo, ...bonusEm("dano", quais, linha)],
          contas.ressalvasDe(`dano:${linha}`, ...incertosEm("dano", quais)),
          familia === "dano"
            ? lembrarUmaSo("dano", arma, quais)
            : escudo
              ? ["pede as duas mãos, mas há um escudo equipado"]
              : [],
        ),
      };
    }
  }

  /** Golpes desarmados não são armas: só valem os bônus que falam deles. */
  function atacarDesarmado(): AtaqueDaFicha {
    const forca = contas.modificadorDe("for");
    const golpe = [{ origem: "Golpe desarmado", valor: 1 }, forca, ...bonusEm("dano", ["desarmado"])];
    const total = golpe.reduce((soma, { valor }) => soma + (valor ?? Infinity), 0);
    const aCompletar = total < 0 ? [{ origem: "Mínimo de 0", valor: -total }] : [];
    return {
      id: DESARMADO,
      nome: NOME_DO_DESARMADO,
      detalhe: "Corpo a corpo",
      ataque: contas.somar(
        `ataque:${DESARMADO}`,
        NOME_DO_DESARMADO,
        comSinal,
        [forca, ...contas.comProficiencia([NOME_DO_DESARMADO]), ...bonusEm("ataque", ["desarmado"])],
        contas.ressalvasDe(...incertosEm("ataque", ["desarmado"])),
      ),
      danos: [
        {
          rotulo: "Dano",
          dado: null,
          tipo: tiposDeDano.concussao,
          chaveDoTipo: "concussao",
          valor: contas.somar(
            `dano:${DESARMADO}`,
            "Dano do ataque desarmado",
            String,
            [...golpe, ...aCompletar],
            contas.ressalvasDe(...incertosEm("dano", ["desarmado"])),
          ),
        },
      ],
    };
  }

  /** Força corpo a corpo e Destreza à distância, também se arremessada; com acuidade, a maior. */
  function atributoDaArma({ alcance, propriedades }: DadosDeArma): Termo {
    const daArma = contas.modificadorDe(alcance === "a-distancia" ? "des" : "for");
    if (!propriedades.includes("acuidade")) return daArma;
    const outro = contas.modificadorDe(alcance === "a-distancia" ? "for" : "des");
    // Sem um dos dois, não dá para saber qual é o maior.
    if (daArma.valor === null) return daArma;
    return outro.valor === null || outro.valor > daArma.valor ? outro : daArma;
  }

  function bonusEm(em: "ataque" | "dano", alvos: readonly AlvoDoBonus[], arma?: string): Termo[] {
    return contas.somarBonus((bonus, linha) => bonus.em === em && atinge(bonus, linha, alvos, arma));
  }

  function lembrarUmaSo(
    em: "ataque" | "dano",
    { dados }: Peca<DadosDeArma>,
    alvos: readonly AlvoDoBonus[],
  ): string[] {
    if (alvos.includes(UMA_SO) || !cabeEmUmaMao(dados)) return [];
    return contas.lembrar(
      (efeito) => efeito.tipo === "bonus" && efeito.em === em && efeito.com === UMA_SO,
    );
  }
}

const NOME_DO_DESARMADO = "Ataque desarmado";
const UMA_SO = "uma-arma-corpo-a-corpo";

export function origensDaProficiencia(
  { chave, dados }: Peca<DadosDeArma>,
  efeitos: readonly EfeitoDaFicha[],
): string[] {
  return semRepetir([
    ...origensDe(efeitos, "proficiencia", "categoriasDeArmas", dados.grupo),
    ...origensDe(efeitos, "proficiencia", "armas", chave),
  ]);
}

/** O que mais uma arma equipada mudaria nos ataques das outras. */
export function valoresDeOutraArma(efeitos: readonly EfeitoDaFicha[]): string[] {
  return efeitos.flatMap(({ efeito }) =>
    efeito.tipo === "bonus" && (efeito.em === "ataque" || efeito.em === "dano") && efeito.com === UMA_SO
      ? [`${efeito.em}/${UMA_SO}`]
      : [],
  );
}

/** Se o bônus já aparece em algum dos ataques, somado ou lembrado. */
export function entraEmAlgumAtaque(
  { efeito, linha }: EfeitoDaFicha,
  { armas }: EmUso,
): boolean {
  if (efeito.tipo !== "bonus" || (efeito.em !== "ataque" && efeito.em !== "dano")) return false;
  if (efeito.com === "desarmado") return true;
  return armas.some((arma) => {
    if (efeito.com === UMA_SO) return cabeEmUmaMao(arma.dados);
    // Uma arma sem dano, como a rede, não mostra os bônus nele.
    if (efeito.em === "dano" && !arma.dados.dano) return false;
    return atinge(efeito, linha, alvosDaArma(arma, armas), arma.linha);
  });
}

function atinge(
  bonus: Bonus,
  linha: string | undefined,
  alvos: readonly AlvoDoBonus[],
  arma: string | undefined,
): boolean {
  if (bonus.em !== "ataque" && bonus.em !== "dano") return false;
  return alvos.includes(bonus.com) && (bonus.com !== "esta-arma" || linha === arma);
}

/** De quais bônus ela se aproveita, com as armas que ele tem nas mãos. */
function alvosDaArma({ dados }: Peca<DadosDeArma>, armas: readonly unknown[]): readonly AlvoDoBonus[] {
  return [
    "armas",
    "esta-arma",
    dados.alcance === "a-distancia" ? "armas-a-distancia" : "armas-corpo-a-corpo",
    ...(armas.length === 1 && cabeEmUmaMao(dados) ? ([UMA_SO] as const) : []),
  ];
}

function cabeEmUmaMao({ alcance, propriedades }: DadosDeArma): boolean {
  return alcance === "corpo-a-corpo" && !propriedades.includes("duas-maos");
}

/** Os de "esta-arma" já vêm com a chave do ataque dela: veja `valoresQueMuda`. */
function incertosEm(em: "ataque" | "dano", alvos: readonly AlvoDoBonus[]): string[] {
  return [em, ...alvos.map((alvo) => `${em}/${alvo}`)];
}
