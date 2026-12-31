/** As Fichas do D&D 5e como o Personagem as guarda, sem as conhecer. */
import { definirFichaCompleta, definirFichaSimples } from "../../definicao-de-sistema";
import { comExaustao, estadoInicial } from "./estado-atual";
import { ehObjeto } from "../../formato";
import { semMoedas } from "../../inventario";
import { fichaSimplesEmUso, type Personagem } from "../../personagem";
import { foraDaBiblioteca } from "../../resultado";
import { bibliotecaDasFichas } from "./biblioteca-da-ficha";
import { resumirFichaCompleta } from "./descricao-da-ficha";
import {
  comLinha,
  ehFichaCompleta,
  fichaEmBranco,
  guardadoDaLinha,
  linksDaFicha,
  semLinha,
  type FichaCompleta,
  type FichaGuardada,
  type GuardadoDaLinha,
} from "./ficha-completa";
import { ehFichaSimples, fichaDoZero, resumirFichaSimples, type FichaSimples } from "./ficha-simples";
import { comoItemDoDnd5e } from "./itens";
import { rolagensGerais } from "../../rolagens-do-inimigo";
import { descreverXp } from "./xp";

export const fichaCompleta = definirFichaCompleta<FichaGuardada, GuardadoDaLinha>({
  ehValida: ehFichaCompleta,
  migrar: migrarFichaCompleta,
  linksDe: linksDaFicha,
  guardadoDaLinha,
  semLinha,
  comLinha,
  resumir(personagem, { biblioteca, nomeDoLink, evolucao }, paraRolar) {
    const ficha = fichaDe(personagem);
    const bibliotecaDaFicha = bibliotecaDasFichas(() => biblioteca, nomeDoLink);
    const { dados = [], ...resto } = resumirFichaCompleta(ficha, bibliotecaDaFicha, paraRolar);
    const usaXp = personagem.tipo === "pc" && evolucao !== "marco";
    const xp = usaXp ? [{ rotulo: "XP", valor: descreverXp(personagem.xp, ficha.nivel).escrito }] : [];
    return { ...resto, dados: [...xp, ...dados] };
  },
});

export const fichaSimples = definirFichaSimples<FichaSimples>({
  ehValida: ehFichaSimples,
  // Até a versão 12, a exaustão era só uma condição, sem nível. Com limite: depois, o nível já está em
  // `exaustao`, sem a condição, e seria zerado.
  migrar: (ficha, versao) => (versao <= 12 ? comExaustao(ficha) : ficha),
  // O texto e as ações dela não aceitam links.
  linksDe: () => [],
  doZero: fichaDoZero,
  copiar(id, biblioteca) {
    const guardado = biblioteca.conteudo(id);
    const item = guardado && comoItemDoDnd5e(guardado);
    if (item?.tipo !== "inimigo") return foraDaBiblioteca;
    const { dados, texto } = item;
    const atribuicao = biblioteca.atribuicaoDe(id);
    return {
      ok: true,
      ficha: { dados, texto, ...(atribuicao !== null && { atribuicao }), estado: estadoInicial },
    };
  },
  resumir: (ficha, paraRolar) => ({
    ...resumirFichaSimples(ficha),
    ...(paraRolar && { rolagens: rolagensGerais(ficha.dados) }),
  }),
});

/** A simples que ele usa; `null` se usa a completa. Como `comoFichaDoDnd5e`, só para uma Campanha de D&D 5e. */
export function fichaSimplesDe(personagem: Personagem): FichaSimples | null {
  return fichaSimplesEmUso(personagem) as FichaSimples | null;
}

/** Como as contas a usam, em branco se nada foi preenchido. */
export function fichaDe({ fichaCompleta, inventario }: Pick<Personagem, "fichaCompleta" | "inventario">): FichaCompleta {
  return { ...(fichaCompleta ? comoFichaDoDnd5e(fichaCompleta) : fichaEmBranco), inventario };
}

/**
 * O único ponto em que a Ficha completa de um Personagem volta a ter os tipos do D&D 5e. Só para os de uma
 * Campanha dele: cada uma passou por `ehValida` ao abri-la ou nasceu de uma ação do D&D 5e.
 */
function comoFichaDoDnd5e(ficha: object): FichaGuardada {
  return ficha as FichaGuardada;
}

/**
 * Na versão 6 de `personagens.json`, não havia subclasse, antecedente nem outras escolhas; até a 7, nem
 * Valores fixados; até a 8, nem inventário; até a 9, nem magias; até a 10, nem o que foi gasto dos
 * espaços de magia e dos recursos; até a 11, nem de quem recebeu o equipamento; até a 12, a exaustão era
 * só uma condição, sem nível; até a 13, os PV de todos os níveis depois do 1º eram a média; até a 14,
 * não havia Características opcionais. O inventário e as moedas, que até a 16 estavam aqui, ficam: é o
 * Personagem que os tira.
 */
function migrarFichaCompleta(
  original: Readonly<Record<string, unknown>>,
  versao: number,
): Readonly<Record<string, unknown>> {
  // Com limites: o que uma versão já traz não pode ser esvaziado.
  if (versao > 14) return original;
  const ficha = versao <= 12 ? comExaustao(original) : original;
  return {
    ...ficha,
    ...(versao === 6 && { subclasses: {}, antecedente: null, decisoes: [] }),
    ...(versao <= 7 && { fixados: {} }),
    ...(versao <= 8 && { inventario: [], moedas: semMoedas }),
    ...(versao <= 9 && { magias: [] }),
    ...(versao <= 10 && { estado: comGastos(ficha.estado) }),
    ...(versao <= 11 && { equipamentosRecebidos: jaRecebidos(ficha) }),
    ...(versao <= 13 && { pvDigitados: [] }),
    caracteristicasOpcionais: [],
  };
}

/** Um estado que não é um objeto fica como está, para o arquivo ser dado como danificado. */
function comGastos(estado: unknown): unknown {
  return ehObjeto(estado) ? { ...estado, gastos: {} } : estado;
}

/**
 * Quem já tem algo no inventário não pode passar a dever o equipamento inicial: o da classe e o do
 * antecedente ficam dispensados.
 */
function jaRecebidos({ classe, antecedente, inventario, moedas }: Readonly<Record<string, unknown>>): unknown {
  const temItens = Array.isArray(inventario) && inventario.length > 0;
  const temMoedas = ehObjeto(moedas) && Object.values(moedas).some((quantidade) => quantidade !== 0);
  if (!temItens && !temMoedas) return [];
  return [classe, antecedente]
    .filter((origem) => typeof origem === "string")
    .map((origem) => ({ origem, textos: [] }));
}
