import type { ValoresDaFicha } from "./calculo-da-ficha";
import type { Conjuracao } from "./classe";
import { ordemAlfabetica } from "../../colecao";
import {
  acharConjuracao,
  jaConjura,
  maiorNivelDeMagia,
  nivelEmQueComeca,
  temGrimorio,
  type LimiteDeMagias,
} from "./conjuracao";
import { escolasDeMagia, NIVEL_MAXIMO } from "../../dnd5e";
import type { EfeitoDaFicha } from "./efeitos-da-ficha";
import { maiuscula, semRepetir } from "../../escrita";
import {
  jaEscolheSubclasse,
  montarFicha,
  subclasseEscolhida,
  type BibliotecaDaFicha,
  type FichaCompleta,
  type FichaMontada,
  type ItensDaFicha,
} from "./ficha-completa";
import { escreverNivelDaMagia, type DadosDeMagia } from "./magia";
import { contem } from "../../texto";
import { idNaBiblioteca } from "../../tipos-da-biblioteca";

/** As magias que o Mestre escolheu para a classe. As que vêm de Efeitos estão em `magiasConcedidas`. */
export interface MagiasDescritas {
  /** Por que não há limites, se ele poderia ter magias; `null` se nada a dizer. */
  readonly aviso: string | null;
  /** Os truques e as magias que a classe dá. Passar de um limite só é avisado. */
  readonly limites: readonly LimiteDescrito[];
  /** Por nível de magia, com os truques antes. Só os que têm alguma. */
  readonly grupos: readonly GrupoDeMagias[];
}

export interface LimiteDescrito extends LimiteDeMagias {
  readonly usadas: number;
  /** `null` se não passa dele. */
  readonly aviso: string | null;
}

export interface GrupoDeMagias {
  /** Como "Truques" ou "1º nível". */
  readonly titulo: string;
  readonly itens: readonly MagiaDescrita[];
}

export interface MagiaDescrita {
  readonly id: string;
  readonly nome: string;
  /** Como "Evocação, concentração". */
  readonly detalhe: string;
  /** `null` se não há o que marcar: um truque, a de quem só as conhece ou a que um Efeito já prepara. */
  readonly preparada: boolean | null;
  readonly avisos: readonly string[];
}

export interface FiltroDeMagias {
  /** Qualquer parte do nome, em português ou em inglês. */
  readonly busca?: string;
  /** 0 para os truques. Sem ele, todos até o maior para o qual o Personagem tem espaços. */
  readonly nivel?: number;
  /** Também as que não são da lista da classe. */
  readonly deQualquerLista?: boolean;
}

/** Uma que pode entrar na Ficha. */
export interface MagiaParaAFicha {
  readonly id: string;
  readonly nome: string;
  /** Como "1º nível, evocação, concentração". */
  readonly detalhe: string;
  /** Já foi escolhida. */
  readonly naFicha: boolean;
}

/** Por nível e nome. Quem não conjura procura em todas as listas. */
export function procurarMagias(
  ficha: FichaCompleta,
  { busca = "", nivel, deQualquerLista = false }: FiltroDeMagias,
  biblioteca: BibliotecaDaFicha,
): readonly MagiaParaAFicha[] {
  const { itens, efeitos } = montarFicha(ficha, biblioteca);
  const fonte = acharConjuracao(itens, ficha.nivel);
  const serve = fonte && !deQualquerLista ? ehDaLista(fonte.conjuracao.lista, efeitos) : () => true;
  const ate = fonte && jaConjura(fonte, ficha.nivel) ? maiorNivelDeMagia(fonte.conjuracao, ficha.nivel) || null : null;
  const daFicha = new Set(ficha.magias.map(({ magia }) => magia));
  return biblioteca
    .doTipo("magia")
    .filter(
      ({ nome, nomeOriginal, chave, dados }) =>
        (nivel === undefined ? ate === null || dados.nivel <= ate : dados.nivel === nivel) &&
        serve(chave, dados) &&
        (contem(nome, busca) || contem(nomeOriginal, busca)),
    )
    .sort((a, b) => a.dados.nivel - b.dados.nivel)
    .map((item) => {
      const id = idNaBiblioteca(item);
      const { nome, dados } = item;
      const detalhe = [escreverNivelDaMagia(dados.nivel), ...partesDoDetalhe(dados)].join(", ");
      return { id, nome, detalhe, naFicha: daFicha.has(id) };
    });
}

/** Se uma magia é da lista, por ela mesma ou por um Efeito que o Personagem tem. */
function ehDaLista(lista: string, efeitos: readonly EfeitoDaFicha[]) {
  const acrescentadas = new Set(
    efeitos.flatMap(({ efeito }) => (efeito.tipo === "lista-de-magias" ? efeito.magias : [])),
  );
  return (chave: string, { classes }: DadosDeMagia) => classes.includes(lista) || acrescentadas.has(chave);
}

/** Uma da Ficha, com o que a Biblioteca diz dela. */
interface Escolhida extends Pick<MagiaDescrita, "id" | "nome"> {
  /** `null` se ela não está na Biblioteca. */
  readonly dados: DadosDeMagia | null;
  /** Se é da lista com que o Personagem conjura. */
  readonly daLista: boolean;
  readonly preparada: boolean;
  /** Os Efeitos que também a dão. `sempre` é a que está sempre preparada. */
  readonly concedidas: readonly { readonly origem: string; readonly sempre: boolean }[];
}

const estaSemprePreparada = ({ concedidas }: Escolhida) => concedidas.some(({ sempre }) => sempre);

/** As pendências são as que entram na lista da Ficha inteira. */
export function descreverMagias(
  ficha: FichaCompleta,
  { itens, efeitos }: FichaMontada,
  { conjuracao: { limites } }: ValoresDaFicha,
  biblioteca: BibliotecaDaFicha,
): { readonly magias: MagiasDescritas; readonly pendencias: readonly string[] } {
  const fonte = acharConjuracao(itens, ficha.nivel);
  const emVigor = fonte && jaConjura(fonte, ficha.nivel) ? fonte.conjuracao : null;
  const sePrepara = emVigor?.preparadas !== undefined;
  const serve = emVigor && ehDaLista(emVigor.lista, efeitos);
  const escolhidas = ficha.magias.map(({ magia: id, preparada }): Escolhida => {
    const item = biblioteca.conteudo(id);
    if (item?.tipo !== "magia") {
      return { id, nome: biblioteca.nomeDoLink(id), dados: null, daLista: false, preparada, concedidas: [] };
    }
    const { nome, chave, dados } = item;
    const concedidas = efeitos.flatMap(({ efeito, origem }) =>
      efeito.tipo === "magia" && efeito.magia === chave ? [{ origem, sempre: efeito.preparada === true }] : [],
    );
    return { id, nome, dados, daLista: serve !== null && serve(chave, dados), preparada, concedidas };
  });
  const usadasEm = contar(escolhidas, sePrepara);
  const ausentes = escolhidas.filter(({ dados }) => !dados).length;

  const niveis = [...new Set(escolhidas.map(nivelDe))].sort((a, b) => a - b);
  return {
    magias: {
      aviso: avisar(),
      limites: limites.map(descreverLimite),
      grupos: niveis.map((nivel) => ({
        titulo: tituloDoNivel(nivel),
        itens: escolhidas
          .filter((escolhida) => nivelDe(escolhida) === nivel)
          .map(descreverEscolhida)
          .sort((a, b) => ordemAlfabetica.compare(a.nome, b.nome)),
      })),
    },
    // Preparar é de cada dia: não falta para a Ficha ficar pronta.
    pendencias: limites.flatMap(({ de, maximo }) => {
      const faltam = de === "preparadas" ? 0 : (maximo.valor ?? 0) - usadasEm[de] - ausentes;
      return faltam > 0 ? [`${fonte!.nome}, ${maximo.rotulo}: falta escolher ${faltam}.`] : [];
    }),
  };

  function avisar(): string | null {
    if (emVigor) return null;
    const comeca = fonte ? nivelEmQueComeca(fonte.conjuracao) : Infinity;
    if (fonte && comeca <= NIVEL_MAXIMO) return `${fonte.nome} só começa a conjurar no ${comeca}º nível.`;
    if (escolhidas.length === 0) return null;
    const motivo = porQueNaoSeSabe(ficha, itens);
    const situacao = motivo
      ? `Não dá para saber se o Personagem conjura: ${motivo}.`
      : "O Personagem não conjura com a classe e o nível de agora.";
    return `${situacao} As magias escolhidas continuam guardadas.`;
  }

  function avisosDasConcedidas({ nivel }: DadosDeMagia, { concedidas }: Escolhida): string[] {
    const origens = concedidas.filter(({ sempre }) => sempre || nivel === 0).map(({ origem }) => origem);
    if (origens.length === 0) return [];
    const de = semRepetir(origens).join("; ");
    if (nivel === 0) return [`Já vem de ${de}: tê-lo duas vezes não acrescenta nada.`];
    const limite = sePrepara ? "preparadas" : emVigor?.conhecidas ? "conhecidas" : null;
    return [`Já está sempre preparada por ${de}${limite ? `, sem contar no limite de ${limite}` : ""}.`];
  }

  function descreverEscolhida(escolhida: Escolhida): MagiaDescrita {
    const { id, nome, dados, daLista, preparada } = escolhida;
    const sempre = estaSemprePreparada(escolhida);
    if (!dados) {
      const aviso = "Não está na Biblioteca deste computador: não entra nas contas até voltar a ela.";
      return { id, nome, detalhe: "", preparada: null, avisos: [aviso] };
    }
    return {
      id,
      nome,
      detalhe: maiuscula(partesDoDetalhe(dados).join(", ")),
      preparada: sePrepara && dados.nivel > 0 && !sempre ? preparada : null,
      // A sempre preparada vale mesmo fora da lista da classe e acima dos espaços.
      avisos: [
        ...(emVigor && !sempre ? avisosDaClasse(dados.nivel, daLista, emVigor) : []),
        ...avisosDasConcedidas(dados, escolhida),
      ],
    };
  }

  function avisosDaClasse(nivel: number, daLista: boolean, conjuracao: Conjuracao): string[] {
    const maiorNivel = maiorNivelDeMagia(conjuracao, ficha.nivel);
    return [
      ...(daLista
        ? []
        : [`Não está na lista de magias de ${biblioteca.nomear("classe", conjuracao.lista)}.`]),
      ...(maiorNivel !== null && nivel > maiorNivel
        ? [`O Personagem ainda não tem espaços de magia de ${escreverNivelDaMagia(nivel)}.`]
        : []),
    ];
  }

  function descreverLimite({ de, maximo }: LimiteDeMagias): LimiteDescrito {
    const usadas = usadasEm[de];
    const aMais = maximo.valor === null ? 0 : usadas - maximo.valor;
    if (aMais <= 0) return { de, maximo, usadas, aviso: null };
    const aviso =
      de === "conhecidas" && emVigor && temGrimorio(emVigor)
        ? `${aMais} a mais que as ganhas com o nível. As copiadas de pergaminhos ou de outros grimórios não contam no limite.`
        : `Passa do limite: ${aMais} a mais.`;
    const { ressalvas } = maximo.calculado ?? maximo;
    const incerteza = ressalvas.length > 0 ? " O que falta na Ficha pode mudar esta conta." : "";
    return { de, maximo, usadas, aviso: aviso + incerteza };
  }
}

/**
 * Quantas ocupam cada limite. A que um Efeito deixa sempre preparada fica fora dele: do de
 * preparadas ou, em quem não prepara, do de conhecidas. Uma ausente não se sabe se é um truque.
 */
function contar(
  escolhidas: readonly Escolhida[],
  sePrepara: boolean,
): Readonly<Record<LimiteDeMagias["de"], number>> {
  const truques = escolhidas.filter(({ dados }) => dados?.nivel === 0);
  const outras = escolhidas.filter(({ dados }) => dados && dados.nivel > 0);
  return {
    truques: truques.length,
    conhecidas: outras.filter((magia) => sePrepara || !estaSemprePreparada(magia)).length,
    preparadas: outras.filter((magia) => magia.preparada && !estaSemprePreparada(magia)).length,
  };
}

/** O que falta para dizer se um Personagem sem conjuração à vista conjura; `null` se nada. */
function porQueNaoSeSabe(ficha: FichaCompleta, { classe, subclasse }: ItensDaFicha): string | null {
  if (ficha.classe === null) return "falta escolher a classe";
  if (!classe) return "a classe escolhida não está na Biblioteca";
  if (!classe.dados.subclasse || subclasse) return null;
  if (ficha.nivel === null) return "falta escolher o nível";
  if (!jaEscolheSubclasse(ficha, classe)) return null;
  return subclasseEscolhida(ficha) === null
    ? "falta escolher a subclasse"
    : "a subclasse escolhida não está na Biblioteca";
}

/** Uma ausente vem depois de todas. */
function nivelDe({ dados }: Escolhida): number {
  return dados?.nivel ?? Infinity;
}

function tituloDoNivel(nivel: number): string {
  if (nivel === Infinity) return "Ausentes da Biblioteca";
  return nivel === 0 ? "Truques" : escreverNivelDaMagia(nivel);
}

function partesDoDetalhe({ escola, concentracao, ritual }: DadosDeMagia): string[] {
  return [
    escolasDeMagia[escola].toLowerCase(),
    ...(concentracao ? ["concentração"] : []),
    ...(ritual ? ["ritual"] : []),
  ];
}
