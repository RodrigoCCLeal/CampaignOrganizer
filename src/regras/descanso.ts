import type { FichaCompletaDescrita } from "./descricao-da-ficha";
import { comSinal, type Descanso } from "./dnd5e";
import { inteiro, problemasDe } from "./esquema";
import { descreverEstado, MAXIMO_DE_EXAUSTAO, receberCura, type EstadoDescrito } from "./estado-atual";
import type { EstadoDaFichaCompleta } from "./ficha-completa";
import { falha, type Falha } from "./resultado";
import { DADOS_DE_VIDA, descreverUsos, type Gastos, type UsosDaFicha, type UsosDescritos } from "./usos";

/** Um descanso de um ou mais Personagens. O mesmo pedido serve à prévia e à ação. */
export interface PedidoDeDescanso {
  readonly tipo: Descanso;
  /** Os ids de quem descansa. Todos precisam usar a Ficha completa. */
  readonly de: readonly string[];
  /**
   * Só no curto: pelo id de cada um, o que deu cada dado de vida gasto, digitado ou rolado no app, sem o
   * modificador de Constituição. Os de quem não está em `de` não contam.
   */
  readonly dadosDeVida?: Readonly<Record<string, readonly number[]>>;
}

export type ResultadoDoDescanso =
  | { readonly ok: true; readonly descansos: readonly DescansoDescrito[] }
  | Falha;

/** O que o descanso faz por um Personagem. */
export interface DescansoDescrito {
  readonly id: string;
  readonly nome: string;
  /** Só o que muda. */
  readonly mudancas: readonly MudancaNoDescanso[];
  /** Por que ele não se beneficia do descanso, que não muda nada nele; `null` se ele se beneficia. */
  readonly impedimento: string | null;
  /** O que o Mestre precisa saber ou fazer à parte. */
  readonly avisos: readonly string[];
  /** Para gastar no descanso curto; `null` no longo ou se falta algo para usá-los, dito em `avisos`. */
  readonly dadosDeVida: DadosDeVidaNoDescanso | null;
}

/** Como "PV", de "10 de 44" para "25 de 44". */
export interface MudancaNoDescanso {
  readonly nome: string;
  readonly antes: string;
  readonly depois: string;
}

export interface DadosDeVidaNoDescanso {
  /** Um dado, como "1d10", para `acoes.rolar`. */
  readonly formula: string;
  readonly faces: number;
  /** Quantos ainda pode gastar, já sem os do pedido. */
  readonly restam: number;
  /** O modificador de Constituição, que se soma a cada dado, como "+2". */
  readonly bonusEscrito: string;
  /** Quanto os do pedido curam, antes do limite dos PV máximos. */
  readonly cura: number;
}

type Descansado =
  | {
      readonly ok: true;
      readonly estado: EstadoDaFichaCompleta;
      readonly descricao: Omit<DescansoDescrito, "id" | "nome">;
    }
  | Falha;

/** `ficha` é a descrição da que tem o `estado`. */
export function descansar(
  nome: string,
  estado: EstadoDaFichaCompleta,
  ficha: FichaCompletaDescrita,
  { tipo, valores }: { readonly tipo: Descanso; readonly valores: readonly number[] },
): Descansado {
  if (tipo === "longo" && valores.length > 0) return soNoCurto;
  const impedimento = acharImpedimento(tipo, ficha.estado);
  if (impedimento) {
    return { ok: true, estado, descricao: { mudancas: [], impedimento, avisos: [], dadosDeVida: null } };
  }
  const descansado = tipo === "curto" ? descansoCurto(nome, estado, ficha, valores) : descansoLongo(estado, ficha);
  if (!descansado.ok) return descansado;
  const { estado: novo, avisos, dadosDeVida } = descansado;
  const antes = escrever(ficha.estado, ficha.usos);
  const depois = escrever(descreverEstado(novo, ficha.pv.valor), descreverUsos(novo.gastos, ficha, ficha.usos.dadosDeVida));
  return {
    ok: true,
    estado: novo,
    descricao: {
      mudancas: antes.flatMap(({ nome, valor }, indice) => {
        const novoValor = depois[indice]!.valor;
        return valor === novoValor ? [] : [{ nome, antes: valor, depois: novoValor }];
      }),
      impedimento: null,
      avisos: novo.exaustao >= 4 ? [...avisos, PV_PELA_METADE] : avisos,
      dadosDeVida,
    },
  };
}

function acharImpedimento(tipo: Descanso, { pvAtuais, exaustao }: EstadoDescrito): string | null {
  if (exaustao === MAXIMO_DE_EXAUSTAO) {
    return `Não se beneficia: o ${MAXIMO_DE_EXAUSTAO}º nível de exaustão é a morte.`;
  }
  return tipo === "longo" && pvAtuais === 0
    ? "Não se beneficia: está com 0 PV, e o descanso longo pede pelo menos 1 no começo."
    : null;
}

type Recuperado =
  | {
      readonly ok: true;
      readonly estado: EstadoDaFichaCompleta;
      readonly avisos: readonly string[];
      readonly dadosDeVida: DadosDeVidaNoDescanso | null;
    }
  | Falha;

/** Devolve o que volta em um descanso curto e cura com os dados de vida gastos. */
function descansoCurto(
  nome: string,
  estado: EstadoDaFichaCompleta,
  { pv, atributos, usos, escolhas }: FichaCompletaDescrita,
  valores: readonly number[],
): Recuperado {
  const voltam = new Set(
    [...usos.espacos, ...usos.recursos].filter(({ descanso }) => descanso === "curto").map(({ chave }) => chave),
  );
  const gastos: Gastos = Object.fromEntries(
    Object.entries(estado.gastos).filter(([chave]) => !voltam.has(chave)),
  );
  const { dadosDeVida: dados } = usos;
  const bonus = atributos.find(({ atributo }) => atributo === "con")!.modificador.valor;
  if (!dados || dados.disponiveis === null || bonus === null) {
    const faltam = [
      ...(dados ? [] : ["a classe"]),
      ...(escolhas.nivel === null ? ["o nível"] : []),
      ...(bonus === null ? ["a Constituição"] : []),
    ];
    const aviso = `Para gastar dados de vida, falta: ${faltam.join(", ")}.`;
    if (valores.length > 0) return falha("dados-invalidos", `${nome}: ${aviso}`);
    return { ok: true, estado: { ...estado, gastos }, avisos: [aviso], dadosDeVida: null };
  }
  const { faces, disponiveis } = dados;
  if (valores.length > disponiveis) {
    const quantos = disponiveis === 1 ? "1 dado de vida" : `${disponiveis} dados de vida`;
    return falha("dados-invalidos", `${nome} só tem ${quantos} para gastar.`);
  }
  if (valores.some((valor) => problemasDe(inteiro(1, faces), valor).length > 0)) {
    return falha("dados-invalidos", `${nome}: o d${faces} dá um número inteiro de 1 a ${faces}.`);
  }
  // Cada dado é rolado à parte: uma Constituição baixa não tira de um o que outro deu.
  const cura = valores.reduce((soma, valor) => soma + Math.max(0, valor + bonus), 0);
  const curado = receberCura(
    {
      ...estado,
      gastos: valores.length > 0 ? { ...gastos, [DADOS_DE_VIDA]: dados.gastos + valores.length } : gastos,
    },
    pv.valor,
    cura,
  );
  // Sem os PV atuais, só quem gasta dados precisa anotá-los.
  if (!curado.ok && valores.length > 0) {
    return falha("dados-invalidos", `${nome}: ${curado.erro.mensagem}`);
  }
  return {
    ok: true,
    estado: curado.ok ? curado.estado : { ...estado, gastos },
    avisos: [],
    dadosDeVida: {
      formula: `1d${faces}`,
      faces,
      restam: disponiveis - valores.length,
      bonusEscrito: comSinal(bonus),
      cura,
    },
  };
}

/**
 * Devolve todos os PV, os espaços e os recursos, também os do que o Personagem não tem mais, e até
 * metade dos dados de vida. Os PV temporários acabam, e a exaustão diminui 1 nível.
 */
function descansoLongo(
  estado: EstadoDaFichaCompleta,
  { usos: { dadosDeVida: dados } }: FichaCompletaDescrita,
): Recuperado {
  const gastos = estado.gastos[DADOS_DE_VIDA] ?? 0;
  const semTotal = !dados || dados.total === null;
  const continuam = semTotal ? gastos : Math.max(0, dados.gastos - Math.max(1, Math.floor(dados.total / 2)));
  return {
    ok: true,
    estado: {
      ...estado,
      pvAtuais: null,
      pvTemporarios: 0,
      exaustao: Math.max(0, estado.exaustao - 1),
      gastos: continuam > 0 ? { [DADOS_DE_VIDA]: continuam } : {},
    },
    avisos:
      semTotal && gastos > 0
        ? [`Sem ${dados ? "o nível" : "a classe"}, não dá para saber quantos dados de vida voltam.`]
        : [],
    dadosDeVida: null,
  };
}

/** Sempre as mesmas linhas para a mesma Ficha, na ordem em que a prévia as mostra. */
function escrever(
  { pvAtuais, pvMaximos, pvTemporarios, exaustao }: EstadoDescrito,
  { dadosDeVida, espacos, recursos }: UsosDaFicha,
): { readonly nome: string; readonly valor: string }[] {
  const pv = pvAtuais ?? "todos";
  return [
    { nome: "PV", valor: pvMaximos === null ? String(pv) : `${pv} de ${pvMaximos}` },
    { nome: "PV temporários", valor: String(pvTemporarios) },
    { nome: "Exaustão", valor: exaustao === 0 ? "nenhuma" : `nível ${exaustao}` },
    ...[...(dadosDeVida ? [dadosDeVida] : []), ...espacos, ...recursos].map((usos) => ({
      nome: usos.nome,
      valor: escreverDisponiveis(usos),
    })),
  ];
}

function escreverDisponiveis({ total, gastos, disponiveis }: UsosDescritos): string {
  if (disponiveis !== null) return `${disponiveis} de ${total}`;
  return gastos === 1 ? "1 usado" : `${gastos} usados`;
}

const PV_PELA_METADE =
  "A partir do 4º nível de exaustão, os PV máximos caem à metade, e a Ficha não faz essa conta: confira os PV depois do descanso.";
const soNoCurto = falha("dados-invalidos", "Só se gastam dados de vida em um descanso curto.");
export const ninguemDescansa = falha("dados-invalidos", "Escolha quem descansa.");
