import { calcularFicha, type ValorDaFicha, type ValoresDaFicha } from "./calculo-da-ficha";
import { opcoesDeNivel } from "./caracteristicas";
import { atributos } from "./dnd5e";
import { chavesDe, comObservacao } from "./escrita";
import { descreverEstado, escreverEstado, type EstadoDescrito } from "./estado-atual";
import {
  acharItens,
  ehDaRaca,
  type BibliotecaDaFicha,
  type FichaCompleta,
} from "./ficha-completa";
import type { Opcao } from "./formulario";
import type { ConteudoDoResumo } from "./links";
import { ehDeConteudoProprio } from "./pacote";
import { idNaBiblioteca, type ItemGuardado } from "./tipos-da-biblioteca";

/** O que a tela mostra de uma Ficha completa. */
export interface FichaCompletaDescrita extends ValoresDaFicha {
  readonly tipo: "completa";
  /** Há também uma Ficha simples, fora de uso, que um NPC pode voltar a usar. */
  readonly simplesGuardada: boolean;
  /** Como "Anão da Colina, Guerreiro, 5º nível", só com o que já foi escolhido. */
  readonly descricao: string;
  /** O que o Mestre escolheu; `null` no que falta. */
  readonly escolhas: Omit<FichaCompleta, "estado">;
  /** O que falta escolher. A Ficha funciona assim mesmo. */
  readonly pendencias: readonly string[];
  /** O que foi escolhido e não está na Biblioteca deste computador, com o Pacote que falta. */
  readonly ausentes: readonly string[];
  readonly estado: EstadoDescrito;
}

/** O que oferecer em cada escolha. */
export interface OpcoesDaFicha {
  readonly racas: readonly Opcao<string>[];
  /** Só as da raça escolhida. */
  readonly subRacas: readonly Opcao<string>[];
  readonly classes: readonly Opcao<string>[];
  readonly niveis: readonly Opcao<number>[];
}

export function descreverFichaCompleta(
  ficha: FichaCompleta,
  biblioteca: BibliotecaDaFicha,
  simplesGuardada: boolean,
): FichaCompletaDescrita {
  const { estado, ...escolhas } = ficha;
  const itens = acharItens(ficha, biblioteca);
  const { raca, subRaca } = itens;
  const ausente = (id: string | null) => id !== null && biblioteca.conteudo(id) === null;
  const nomesDosAusentes = [
    { qual: "raça", id: ficha.raca },
    { qual: "sub-raça", id: ficha.subRaca },
    { qual: "classe", id: ficha.classe },
  ].flatMap(({ qual, id }) =>
    id !== null && ausente(id) ? [{ qual, nome: biblioteca.nomeDoLink(id) }] : [],
  );
  const faltaSubRaca =
    raca !== null &&
    subRaca === null &&
    !ausente(ficha.subRaca) &&
    biblioteca.doTipo("sub-raca").some((outra) => ehDaRaca(outra, ficha.raca));
  const faltas = [
    ...(ficha.raca === null ? ["a raça"] : []),
    ...(faltaSubRaca ? ["a sub-raça"] : []),
    ...(ficha.classe === null ? ["a classe"] : []),
    ...(ficha.nivel === null ? ["o nível"] : []),
  ];
  const semValor = chavesDe(atributos).filter((atributo) => ficha.atributos[atributo] === null);
  const valores = calcularFicha(
    ficha,
    itens,
    [
      ...faltas.map((falta) => `Falta escolher ${falta}.`),
      ...nomesDosAusentes.map(({ qual }) => `A ${qual} escolhida não está na Biblioteca.`),
    ],
    biblioteca.nomear,
  );
  const daRaca = subRaca || ausente(ficha.subRaca) ? ficha.subRaca : ficha.raca;
  return {
    tipo: "completa",
    simplesGuardada,
    descricao: [
      ...[daRaca, ficha.classe].flatMap((id) => (id === null ? [] : [biblioteca.nomeDoLink(id)])),
      ...(ficha.nivel === null ? [] : [`${ficha.nivel}º nível`]),
    ].join(", "),
    escolhas,
    pendencias: [
      ...faltas.map((falta) => `Escolha ${falta}.`),
      ...(semValor.length > 0
        ? [`Preencha os atributos: ${semValor.map((atributo) => atributos[atributo]).join(", ")}.`]
        : []),
    ],
    ausentes: nomesDosAusentes.map(
      ({ qual, nome }) =>
        `A ${qual} escolhida não está na Biblioteca deste computador: ${nome}. A escolha está guardada e volta a valer quando ela voltar.`,
    ),
    ...valores,
    estado: descreverEstado(estado, valores.pv.valor),
  };
}

/** O que consultar no meio da mesa. O que ainda não dá para calcular não aparece. */
export function resumirFichaCompleta(
  ficha: FichaCompleta,
  biblioteca: BibliotecaDaFicha,
): Pick<ConteudoDoResumo, "descricao" | "dados"> {
  const { descricao, ca, pv, iniciativa } = descreverFichaCompleta(ficha, biblioteca, false);
  const observar = ({ ressalvas }: ValorDaFicha) => (ressalvas.length > 0 ? "parcial" : undefined);
  const escrever = (valor: ValorDaFicha) =>
    valor.valor === null
      ? []
      : [{ rotulo: valor.rotulo, valor: comObservacao(valor.escrito, observar(valor)) }];
  return {
    ...(descricao && { descricao }),
    dados: [
      ...escrever(ca),
      ...escreverEstado(ficha.estado, pv.valor, pv.valor === null ? undefined : observar(pv)),
      ...escrever(iniciativa),
    ],
  };
}

export function opcoesDaFicha(ficha: FichaCompleta, biblioteca: BibliotecaDaFicha): OpcoesDaFicha {
  /** A escolhida entra mesmo que não esteja na Biblioteca, para a tela a mostrar. */
  const montar = (itens: readonly ItemGuardado[], escolhida: string | null): Opcao<string>[] => {
    const opcoes = itens.map((item) => {
      const valor = idNaBiblioteca(item);
      const observacao = ehDeConteudoProprio(valor) ? "Conteúdo próprio" : undefined;
      return { valor, rotulo: comObservacao(item.nome, observacao) };
    });
    if (escolhida === null || biblioteca.conteudo(escolhida)) return opcoes;
    return [{ valor: escolhida, rotulo: biblioteca.nomeDoLink(escolhida) }, ...opcoes];
  };
  return {
    racas: montar(biblioteca.doTipo("raca"), ficha.raca),
    subRacas: montar(
      biblioteca.doTipo("sub-raca").filter((subRaca) => ehDaRaca(subRaca, ficha.raca)),
      ficha.subRaca,
    ),
    classes: montar(biblioteca.doTipo("classe"), ficha.classe),
    niveis: opcoesDeNivel,
  };
}
