import { listarValores } from "./calculo-da-ficha";
import { acharConjuracao, type LimiteDeMagias } from "./conjuracao";
import {
  descreverFichaCompleta,
  opcoesDaFicha,
  type DecisaoDescrita,
  type FichaCompletaDescrita,
  type OpcoesDaFicha,
} from "./descricao-da-ficha";
import { procurarMagias, type FiltroDeMagias } from "./descricao-das-magias";
import { mediaDoDado, NIVEL_MAXIMO } from "../../dnd5e";
import { ehOAlvo, reunirEfeitos, type Decisao, type GrupoDeTextos } from "./efeitos-da-ficha";
import { comObservacao, comSinal, semRepetir } from "../../escrita";
import {
  acharItens,
  jaEscolheSubclasse,
  mudarFichaCompleta,
  type BibliotecaDaFicha,
  type FichaCompleta,
} from "./ficha-completa";
import { inteiro, problemasDe } from "../../esquema";
import type { Opcao } from "../../formulario";
import { descreverOpcionais, type MudancaDasOpcionais, type OpcionalDaFicha } from "./opcionais-da-ficha";
import type { MudancaPrevista } from "../../previa";
import { anotarPv } from "./pv-digitados";
import { falha, type Falha } from "../../resultado";

/**
 * O que o Mestre escolhe ao subir um Personagem de nível. As mesmas servem à prévia e à ação. O que o
 * novo nível não pede, ou deixou de pedir por outra escolha, não conta.
 */
export interface EscolhasDaSubida {
  /** O que o dado de vida deu, sem o modificador de Constituição. Ausente, vale a média. */
  readonly pv?: number;
  readonly subclasse?: string | null;
  readonly caracteristicasOpcionais?: MudancaDasOpcionais;
  /** Na ordem dada: uma pode ser a que faz surgir a seguinte. */
  readonly decisoes?: readonly Decisao[];
  /** Os identificadores das novas. */
  readonly magias?: readonly string[];
}

export type ResultadoDaPreviaDaSubida =
  | { readonly ok: true; readonly subida: SubidaDescrita }
  | Falha;

/** O que o próximo nível pede e o que ele muda. */
export interface SubidaDescrita {
  /** O novo. */
  readonly nivel: number;
  readonly pv: PvDoNivel;
  /** `null` se não é escolhida neste nível. */
  readonly subclasse: {
    /** O nome dela na classe, como "Arquétipo Marcial". */
    readonly nome: string;
    readonly escolhida: string | null;
    readonly opcoes: readonly Opcao<string>[];
  } | null;
  /** As que o Mestre passa a poder ligar. Desligadas, não são pendência. */
  readonly caracteristicasOpcionais: readonly OpcionalDaFicha[];
  readonly decisoes: readonly DecisaoDescrita[];
  /** O que oferecer em cada uma, como em `OpcoesDaFicha.decisoes`. */
  readonly opcoes: OpcoesDaFicha["decisoes"];
  /** Os truques e as magias que o nível dá para escolher. */
  readonly magias: readonly MagiasDoNivel[];
  /** O que, deste nível, ainda falta escolher. Não impede de subir. */
  readonly pendencias: readonly string[];
  /** Só os valores que mudam. "—" é o que não há antes ou depois. */
  readonly mudancas: readonly MudancaPrevista[];
  /** As características que chegam. */
  readonly novidades: readonly GrupoDeTextos[];
  /** O mais que ele ganha e não é um número, como "Proficiência em armas: Rapieira". */
  readonly acrescimos: readonly string[];
  /** O que o Mestre precisa saber, como um Valor fixado que não acompanha o cálculo. */
  readonly avisos: readonly string[];
}

export interface PvDoNivel {
  /** O dado de vida, como "1d10", para `acoes.rolar`. */
  readonly formula: string;
  readonly faces: number;
  readonly media: number;
  /** `null` com a média. */
  readonly digitado: number | null;
  /** O modificador de Constituição, que se soma ao dado, como "+2"; "—" se ainda falta. */
  readonly bonusEscrito: string;
}

export interface MagiasDoNivel {
  readonly de: LimiteDeMagias["de"];
  /** Como "Magias no grimório". */
  readonly nome: string;
  /** Quantas o nível dá. */
  readonly ganhas: number;
  /** Os identificadores, na ordem das escolhas. */
  readonly escolhidas: readonly string[];
  /** Também as já escolhidas. Vazia se a Biblioteca não tem nenhuma que sirva. */
  readonly opcoes: readonly Opcao<string>[];
}

/** A Ficha no próximo nível, com o que muda nela. */
export function subirDeNivel(
  ficha: FichaCompleta,
  { pv, subclasse, caracteristicasOpcionais = {}, decisoes = [], magias = [] }: EscolhasDaSubida = {},
  biblioteca: BibliotecaDaFicha,
): { readonly ok: true; readonly ficha: FichaCompleta; readonly subida: SubidaDescrita } | Falha {
  if (ficha.classe === null || ficha.nivel === null) return faltaClasseOuNivel;
  if (ficha.nivel >= NIVEL_MAXIMO) return noMaximo;
  const { classe } = acharItens(ficha, biblioteca);
  if (!classe) {
    const nome = biblioteca.nomeDoLink(ficha.classe);
    return falha("item-nao-encontrado", `A classe escolhida não está na Biblioteca deste computador: ${nome}.`);
  }
  const faces = classe.dados.dadoDeVida;
  if (pv !== undefined && problemasDe(inteiro(1, faces), pv).length > 0) {
    return falha("dados-invalidos", `O d${faces} dá um número inteiro de 1 a ${faces}.`);
  }
  const nivel = ficha.nivel + 1;
  const pvDigitados = anotarPv(ficha.pvDigitados, ficha.classe, nivel, pv ?? null);
  const escolheSubclasse = !jaEscolheSubclasse(ficha, classe) && jaEscolheSubclasse({ ...ficha, nivel }, classe);
  let mudada = mudarFichaCompleta(
    { ...ficha, pvDigitados },
    { nivel, ...(escolheSubclasse && subclasse !== undefined && { subclasse }) },
    biblioteca,
  );
  if (!mudada.ok) return mudada;
  const antes = descreverFichaCompleta(ficha, biblioteca, false);
  const acharNovas = (opcionais: readonly OpcionalDaFicha[]) =>
    opcionais.filter(({ id }) => !antes.caracteristicasOpcionais.some((outra) => outra.id === id));
  const novasOpcionais = acharNovas(
    descreverOpcionais(mudada.ficha, acharItens(mudada.ficha, biblioteca), biblioteca),
  );
  const ligadas = Object.fromEntries(
    novasOpcionais.map(({ id, ligada }) => [id, caracteristicasOpcionais[id] ?? ligada]),
  );
  mudada = mudarFichaCompleta(mudada.ficha, { caracteristicasOpcionais: ligadas }, biblioteca);
  for (const decisao of decisoes) {
    if (!mudada.ok) return mudada;
    const { escolhas } = reunirEfeitos(mudada.ficha, acharItens(mudada.ficha, biblioteca), biblioteca);
    if (decisao.nivel !== nivel || !escolhas.some(({ alvo }) => ehOAlvo(alvo, decisao))) continue;
    mudada = mudarFichaCompleta(mudada.ficha, { decisoes: [decisao] }, biblioteca);
  }
  if (!mudada.ok) return mudada;
  const semMagias = mudada.ficha;
  const doNivel = acharMagias(antes, descreverFichaCompleta(semMagias, biblioteca, false), semMagias, magias, biblioteca);
  const novas = Object.fromEntries(doNivel.flatMap(({ escolhidas }) => escolhidas.map((magia) => [magia, {}])));
  mudada = mudarFichaCompleta(semMagias, { magias: novas }, biblioteca);
  if (!mudada.ok) return mudada;

  const nova = mudada.ficha;
  const depois = descreverFichaCompleta(nova, biblioteca, false);
  const opcoes = opcoesDaFicha(nova, biblioteca);
  const constituicao = depois.atributos.find(({ atributo }) => atributo === "con")!.modificador.valor;
  const doProprioNivel = depois.decisoes.filter((decisao) => decisao.nivel === nivel);
  const daSubclasse = escolheSubclasse
    ? {
        nome: classe.dados.subclasse?.nome ?? "Subclasse",
        escolhida: depois.escolhas.subclasse,
        opcoes: opcoes.subclasses,
      }
    : null;
  return {
    ok: true,
    ficha: nova,
    subida: {
      nivel,
      pv: {
        formula: `1d${faces}`,
        faces,
        media: mediaDoDado(faces),
        digitado: pv ?? null,
        bonusEscrito: constituicao === null ? NADA : comSinal(constituicao),
      },
      subclasse: daSubclasse,
      caracteristicasOpcionais: acharNovas(depois.caracteristicasOpcionais),
      decisoes: doProprioNivel,
      opcoes: opcoes.decisoes,
      magias: doNivel,
      pendencias: [
        ...(daSubclasse?.escolhida === null ? [`Escolha a subclasse (${daSubclasse.nome}).`] : []),
        ...doProprioNivel.flatMap(({ origem, faltam }) =>
          faltam > 0 ? [`${origem}: falta escolher ${faltam}.`] : [],
        ),
        ...acharMagiasQueFaltam(doNivel, nova, depois, biblioteca),
      ],
      mudancas: comparar(antes, depois),
      novidades: acharNovidades(antes, depois),
      acrescimos: acharAcrescimos(antes, depois),
      avisos: avisar(antes, depois),
    },
  };
}

/** `semMagias` é a do novo nível antes das que o Mestre escolheu agora, e `depois` é a descrição dela. */
function acharMagias(
  antes: FichaCompletaDescrita,
  depois: FichaCompletaDescrita,
  semMagias: FichaCompleta,
  pedidas: readonly string[],
  biblioteca: BibliotecaDaFicha,
): MagiasDoNivel[] {
  const livres = (filtro: FiltroDeMagias) =>
    procurarMagias(semMagias, filtro, biblioteca)
      .filter(({ naFicha }) => !naFicha)
      .map(({ id, nome, detalhe }) => ({ valor: id, rotulo: comObservacao(nome, detalhe) }));
  const truques = livres({ nivel: 0 });
  const outras = livres({}).filter(({ valor }) => !truques.some((truque) => truque.valor === valor));
  return depois.magias.limites.flatMap(({ de, maximo }) => {
    // Preparar é de cada dia, e não do nível.
    if (de === "preparadas") return [];
    const jaTinha = antes.magias.limites.find((limite) => limite.de === de)?.maximo.valor ?? 0;
    const ganhas = (maximo.valor ?? 0) - jaTinha;
    if (ganhas <= 0) return [];
    const opcoes = de === "truques" ? truques : outras;
    const escolhidas = semRepetir(pedidas)
      .filter((magia) => opcoes.some(({ valor }) => valor === magia))
      .slice(0, ganhas);
    return [{ de, nome: maximo.rotulo, ganhas, escolhidas, opcoes }];
  });
}

/** Nunca mais do que falta na Ficha, que pode já ter magias além do que os níveis deram. */
function acharMagiasQueFaltam(
  doNivel: readonly MagiasDoNivel[],
  ficha: FichaCompleta,
  { magias: { limites } }: FichaCompletaDescrita,
  biblioteca: BibliotecaDaFicha,
): string[] {
  const fonte = acharConjuracao(acharItens(ficha, biblioteca), ficha.nivel);
  // Não se sabe em qual limite as ausentes entram: a Ficha também as desconta de todos.
  const ausentes = ficha.magias.filter(({ magia }) => biblioteca.conteudo(magia) === null).length;
  return doNivel.flatMap(({ de, nome, ganhas, escolhidas }) => {
    const { maximo, usadas } = limites.find((limite) => limite.de === de)!;
    const faltam = Math.min(ganhas - escolhidas.length, (maximo.valor ?? 0) - usadas - ausentes);
    return faltam > 0 ? [`${fonte!.nome}, ${nome}: falta escolher ${faltam}.`] : [];
  });
}

function avisar(antes: FichaCompletaDescrita, depois: FichaCompletaDescrita): string[] {
  const velhos = new Map(listarValores(antes).map((valor) => [valor.chave, valor]));
  const { pv } = depois;
  return [
    ...listarValores(depois).flatMap(({ chave, rotulo, escrito, calculado }) => {
      const velho = velhos.get(chave)?.calculado;
      return calculado && velho && calculado.escrito !== velho.escrito
        ? [
            `“${rotulo}” foi alterado à mão e continua ${escrito}. O cálculo passa de ${velho.escrito} para ${calculado.escrito}.`,
          ]
        : [];
    }),
    ...(pv.valor === null ? [`Ainda não dá para calcular os PV máximos. Falta: ${pv.faltam.join(", ")}.`] : []),
    ...(antes.pendencias.length > 0 ? ["O que já faltava escolher nesta Ficha continua pendente nela."] : []),
  ];
}

function comparar(antes: FichaCompletaDescrita, depois: FichaCompletaDescrita): MudancaPrevista[] {
  const [velhos, novos] = [escrever(antes), escrever(depois)];
  const chaves = new Set([...novos.keys(), ...velhos.keys()]);
  return [...chaves].flatMap((chave) => {
    const [velho, novo] = [velhos.get(chave), novos.get(chave)];
    const mudanca = {
      nome: (novo ?? velho)!.nome,
      antes: velho?.valor ?? NADA,
      depois: novo?.valor ?? NADA,
    };
    return mudanca.antes === mudanca.depois ? [] : [mudanca];
  });
}

/** Na ordem em que a prévia os mostra, pela chave de cada um. */
function escrever(ficha: FichaCompletaDescrita): ReadonlyMap<string, { readonly nome: string; readonly valor: string }> {
  const { escolhas, estado, pv, usos } = ficha;
  const { dadosDeVida: dados } = usos;
  return new Map([
    ["nivel", { nome: "Nível", valor: String(escolhas.nivel) }],
    [pv.chave, { nome: pv.rotulo, valor: pv.escrito }],
    ["pv-atuais", { nome: "PV atuais", valor: String(estado.pvAtuais ?? NADA) }],
    ...(dados ? [[dados.chave, { nome: dados.nome, valor: `${dados.disponiveis} de ${dados.total}` }] as const] : []),
    // Os PV máximos também estão entre estes, mas a posição é a primeira.
    ...listarValores(ficha).map(
      ({ chave, rotulo, escrito }) => [chave, { nome: rotulo, valor: escrito }] as const,
    ),
  ]);
}

/** Uma que melhora volta com outro nome, como a que diz em quais níveis foi recebida. */
function acharNovidades(antes: FichaCompletaDescrita, depois: FichaCompletaDescrita): GrupoDeTextos[] {
  return depois.caracteristicas.flatMap(({ titulo, itens }) => {
    const ja = new Set(
      antes.caracteristicas.filter((grupo) => grupo.titulo === titulo).flatMap((grupo) => grupo.itens.map(({ nome }) => nome)),
    );
    const novas = itens.filter(({ nome }) => !ja.has(nome));
    return novas.length > 0 ? [{ titulo, itens: novas }] : [];
  });
}

function acharAcrescimos(antes: FichaCompletaDescrita, depois: FichaCompletaDescrita): string[] {
  const listar = ({ magias, magiasConcedidas, listas }: FichaCompletaDescrita) => [
    ...magias.grupos.flatMap(({ itens }) => itens.map(({ nome }) => `Magia: ${nome}`)),
    ...magiasConcedidas.map(({ nome, forma }) => `Magia concedida: ${comObservacao(nome, forma || undefined)}`),
    ...listas.flatMap(({ titulo, itens }) => itens.map(({ nome }) => `${titulo}: ${nome}`)),
  ];
  const ja = new Set(listar(antes));
  return semRepetir(listar(depois)).filter((acrescimo) => !ja.has(acrescimo));
}

const NADA = "—";
const faltaClasseOuNivel = falha("dados-invalidos", "Escolha antes a classe e o nível do Personagem.");
const noMaximo = falha("dados-invalidos", `O Personagem já está no ${NIVEL_MAXIMO}º nível, o último.`);
