import {
  calcularFicha,
  listarValores,
  todasAsPericias,
  todosOsValores,
  valoresQueMuda,
  type ValorDaFicha,
  type ValoresDaFicha,
} from "./calculo-da-ficha";
import { opcoesDeNivel } from "./caracteristicas";
import { escreverMetros } from "./deslocamento";
import { atributos, deslocamentos, type ModoDeDeslocamento, type Pericia } from "./dnd5e";
import { chavesDe, comObservacao, semRepetir } from "./escrita";
import { descreverEstado, escreverEstado, type EstadoDescrito } from "./estado-atual";
import {
  escreverAlvo,
  nomeDoRecurso,
  opcaoDoItem,
  opcoesDasEscolhas,
  reunirEfeitos,
  type AlvoDaDecisao,
  type EfeitoDaFicha,
  type EfeitoDireto,
  type EscolhaDaFicha,
  type GrupoDeTextos,
} from "./efeitos-da-ficha";
import {
  acharItens,
  ehDaClasse,
  ehDaRaca,
  jaEscolheSubclasse,
  subclasseEscolhida,
  type BibliotecaDaFicha,
  type FichaCompleta,
  type ItensDaFicha,
} from "./ficha-completa";
import type { Opcao } from "./formulario";
import type { ConteudoDoResumo } from "./links";
import type { ItemGuardado } from "./tipos-da-biblioteca";

/** O que a tela mostra de uma Ficha completa. */
export interface FichaCompletaDescrita extends ValoresDaFicha {
  readonly tipo: "completa";
  /** Há também uma Ficha simples, fora de uso, que um NPC pode voltar a usar. */
  readonly simplesGuardada: boolean;
  /** Como "Anão da Colina, Guerreiro, 5º nível", só com o que já foi escolhido. */
  readonly descricao: string;
  /** O que o Mestre escolheu; `null` no que falta. */
  readonly escolhas: EscolhasFeitas;
  /** O que a raça, a classe e o resto pedem para escolher até o nível atual, feito ou não. */
  readonly decisoes: readonly DecisaoDescrita[];
  /** Os textos do que ele recebeu até o nível atual, por item. É onde está o que é situacional. */
  readonly caracteristicas: readonly GrupoDeTextos[];
  /** O que falta escolher. A Ficha funciona assim mesmo. */
  readonly pendencias: readonly string[];
  /** O que foi escolhido e não está na Biblioteca deste computador, com o Pacote que falta. */
  readonly ausentes: readonly string[];
  /** Os guardados de valores que ele não tem agora, como os usos de um recurso que perdeu. */
  readonly fixadosSemUso: readonly FixadoSemUso[];
  readonly estado: EstadoDescrito;
}

/** Volta a valer se o Personagem tiver o valor de novo. */
export interface FixadoSemUso {
  readonly chave: string;
  readonly rotulo: string;
  readonly escrito: string;
}

/** Uma escolha pedida por um Efeito, como as perícias da classe. */
export interface DecisaoDescrita {
  readonly id: string;
  /** Vai, com as opções, em `MudancaDaFichaCompleta.decisoes`. */
  readonly alvo: AlvoDaDecisao;
  readonly nome: string;
  /** Como "Guerreiro, Perícias". */
  readonly origem: string;
  /** O nível em que é feita. */
  readonly nivel: number;
  /** Um por opção a escolher, com `null` nos vazios. */
  readonly lugares: readonly { readonly opcao: string | null; readonly nome: string | null }[];
  readonly faltam: number;
  /** O que há de errado com o que foi escolhido, como uma opção repetida. */
  readonly avisos: readonly string[];
}

export interface EscolhasFeitas extends Omit<FichaCompleta, "estado" | "subclasses" | "decisoes" | "fixados"> {
  /** A da classe atual. */
  readonly subclasse: string | null;
}

/** O que oferecer em cada escolha. */
export interface OpcoesDaFicha {
  readonly racas: readonly Opcao<string>[];
  /** Só as da raça escolhida. */
  readonly subRacas: readonly Opcao<string>[];
  readonly classes: readonly Opcao<string>[];
  /** Só as da classe escolhida, a partir do nível em que ela escolhe uma. */
  readonly subclasses: readonly Opcao<string>[];
  readonly antecedentes: readonly Opcao<string>[];
  readonly niveis: readonly Opcao<number>[];
  /** Pelo `id` de cada decisão, o que oferecer em cada lugar dela. */
  readonly decisoes: Readonly<Record<string, readonly (readonly Opcao<string>[])[]>>;
}

export function descreverFichaCompleta(
  ficha: FichaCompleta,
  biblioteca: BibliotecaDaFicha,
  simplesGuardada: boolean,
): FichaCompletaDescrita {
  const { estado, subclasses: _subclasses, decisoes: _decisoes, fixados: _fixados, ...escolhas } = ficha;
  const itens = acharItens(ficha, biblioteca);
  const { efeitos, escolhas: aFazer, caracteristicas } = reunirEfeitos(ficha, itens, biblioteca);
  const faltas = acharFaltas(ficha, itens, biblioteca);
  const ausentes = acharAusentes(ficha, itens, aFazer, biblioteca);
  const abertas = aFazer.flatMap((escolha) => {
    const faltam = quantasFaltam(escolha);
    return faltam > 0 ? [{ ...escolha, faltam }] : [];
  });
  const semValor = chavesDe(atributos).filter(
    (atributo) => ficha.atributos[atributo] === null && ficha.fixados[`atributo:${atributo}`] === undefined,
  );
  const valores = calcularFicha(
    ficha,
    itens,
    efeitos,
    [
      ...faltas.map(({ qual, muda }) => ({ texto: `Falta escolher ${qual}.`, muda })),
      ...ausentes.map(({ qual, muda }) => ({ texto: `${qual} não está na Biblioteca.`, muda })),
      ...abertas.map(({ origem, raiz }) => ({
        texto: `Falta escolher: ${origem}.`,
        muda: raiz ? valoresQueMuda(raiz.entre) : [],
      })),
    ],
    biblioteca,
  );
  const subclasse = subclasseEscolhida(ficha);
  return {
    tipo: "completa",
    simplesGuardada,
    descricao: descreverPersonagem(ficha, itens, biblioteca),
    escolhas: { ...escolhas, subclasse: deOutraClasse(subclasse, ficha, biblioteca) ? null : subclasse },
    decisoes: aFazer.map((escolha) => descreverDecisao(escolha, efeitos)),
    pendencias: [
      ...faltas.map(({ qual }) => `Escolha ${qual}.`),
      ...(semValor.length > 0
        ? [`Preencha os atributos: ${semValor.map((atributo) => atributos[atributo]).join(", ")}.`]
        : []),
      ...abertas.map(({ origem, faltam }) => `${origem}: falta escolher ${faltam}.`),
    ],
    ausentes: semRepetir(
      ausentes.map(
        ({ qual, nome }) =>
          `${qual} não está na Biblioteca deste computador: ${nome}. A escolha está guardada e volta a valer quando ela voltar.`,
      ),
    ),
    ...valores,
    caracteristicas,
    fixadosSemUso: descreverFixadosSemUso(ficha, valores, biblioteca),
    estado: descreverEstado(estado, valores.pv.valor),
  };
}

/** Só um deslocamento e um recurso podem deixar de existir: os outros valores toda Ficha tem. */
function descreverFixadosSemUso(
  { fixados }: FichaCompleta,
  valores: ValoresDaFicha,
  biblioteca: BibliotecaDaFicha,
): FixadoSemUso[] {
  const daFicha = new Set(listarValores(valores).map(({ chave }) => chave));
  return Object.entries(fixados)
    .filter(([chave]) => !daFicha.has(chave))
    .map(([chave, valor]) => {
      const nome = chave.slice(chave.indexOf(":") + 1);
      if (chave.startsWith("deslocamento:")) {
        const modo = deslocamentos[nome as ModoDeDeslocamento];
        return { chave, rotulo: `Deslocamento de ${modo}`, escrito: escreverMetros(valor) };
      }
      return { chave, rotulo: `Usos de ${nomeDoRecurso(nome, biblioteca) ?? nome}`, escrito: String(valor) };
    });
}

function estaAusente(id: string | null, biblioteca: BibliotecaDaFicha): boolean {
  return id !== null && biblioteca.conteudo(id) === null;
}

/** O que falta escolher além das decisões, e os valores que isso pode mudar. */
function acharFaltas(
  ficha: FichaCompleta,
  { raca, subRaca, classe, subclasse }: ItensDaFicha,
  biblioteca: BibliotecaDaFicha,
): { readonly qual: string; readonly muda: readonly string[] }[] {
  const faltaSubRaca =
    raca !== null &&
    subRaca === null &&
    !estaAusente(ficha.subRaca, biblioteca) &&
    biblioteca.doTipo("sub-raca").some((outra) => ehDaRaca(outra, ficha.raca));
  const daClasse = jaEscolheSubclasse(ficha, classe) ? classe?.dados.subclasse : undefined;
  const faltaSubclasse =
    daClasse && subclasse === null && !estaAusente(subclasseEscolhida(ficha), biblioteca);
  const faltas = [
    ...(ficha.raca === null ? ["a raça"] : []),
    ...(faltaSubRaca ? ["a sub-raça"] : []),
    ...(ficha.classe === null ? ["a classe"] : []),
    ...(faltaSubclasse ? [`a subclasse (${daClasse.nome})`] : []),
    ...(ficha.nivel === null ? ["o nível"] : []),
  ];
  return [
    ...faltas.map((qual) => ({ qual, muda: todosOsValores })),
    // Nas regras, um antecedente só muda perícias: os outros valores não ficam parciais por ele.
    ...(ficha.antecedente === null ? [{ qual: "o antecedente", muda: todasAsPericias }] : []),
  ];
}

/** O que foi escolhido e não está na Biblioteca. Não se sabe o que mudaria. */
function acharAusentes(
  ficha: FichaCompleta,
  { classe }: ItensDaFicha,
  escolhas: readonly EscolhaDaFicha[],
  biblioteca: BibliotecaDaFicha,
): { readonly qual: string; readonly nome: string; readonly muda: readonly string[] }[] {
  const itens = [
    { qual: "A raça escolhida", id: ficha.raca },
    { qual: "A sub-raça escolhida", id: ficha.subRaca },
    { qual: "A classe escolhida", id: ficha.classe },
    {
      qual: "A subclasse escolhida",
      id: jaEscolheSubclasse(ficha, classe) ? subclasseEscolhida(ficha) : null,
    },
    { qual: "O antecedente escolhido", id: ficha.antecedente },
  ].flatMap(({ qual, id }) =>
    id !== null && estaAusente(id, biblioteca)
      ? [{ qual, nome: biblioteca.nomeDoLink(id), muda: todosOsValores }]
      : [],
  );
  const dasEscolhas = escolhas.flatMap(({ raiz, lugares }) =>
    lugares.flatMap(({ situacao, nome }) =>
      raiz && situacao === "ausente"
        ? [
            {
              qual: raiz.entre.de === "talentos" ? "O talento escolhido" : "A magia escolhida",
              nome: nome ?? "",
              muda: valoresQueMuda(raiz.entre),
            },
          ]
        : [],
    ),
  );
  return [...itens, ...dasEscolhas];
}

/** A ausente não falta: volta com o item. */
function quantasFaltam({ lugares }: EscolhaDaFicha): number {
  return lugares.filter(({ situacao }) => situacao !== "vale" && situacao !== "ausente").length;
}

function descreverDecisao(daFicha: EscolhaDaFicha, efeitos: readonly EfeitoDaFicha[]): DecisaoDescrita {
  const { alvo, escolha, origem, lugares } = daFicha;
  return {
    id: escreverAlvo(alvo),
    alvo,
    nome: escolha.nome,
    origem,
    nivel: alvo.nivel,
    lugares: lugares.map(({ opcao, nome }) => ({ opcao, nome })),
    faltam: quantasFaltam(daFicha),
    avisos: semRepetir(avisosDaEscolha(daFicha, efeitos)),
  };
}

function avisosDaEscolha(
  { raiz, lugares }: EscolhaDaFicha,
  efeitos: readonly EfeitoDaFicha[],
): string[] {
  if (!raiz) return ["As opções são as de outra escolha, que este Personagem não tem."];
  const outrasOrigens = (pericia: Pericia, exceto: EfeitoDireto) =>
    efeitos.flatMap(({ efeito, origem }) =>
      efeito !== exceto && efeito.tipo === "proficiencia" && efeito.pericias?.includes(pericia)
        ? [origem]
        : [],
    );
  return lugares.flatMap(({ opcao, nome, situacao, efeito }) => {
    if (situacao === "repetida") return [`${nome} já foi escolhido e não conta de novo.`];
    if (situacao === "retirada") return [`A opção “${nome}” não está mais entre as desta escolha.`];
    if (!efeito || raiz.entre.de !== "pericias") return [];
    const proficiente = outrasOrigens(opcao as Pericia, efeito);
    if (efeito.tipo === "especializacao") {
      return proficiente.length > 0
        ? []
        : [`Falta a proficiência em ${nome}: a especialização só conta com ela.`];
    }
    return proficiente.length > 0
      ? [`${nome} já vem de ${proficiente.join("; ")}: escolha outra para não a desperdiçar.`]
      : [];
  });
}

function descreverPersonagem(
  ficha: FichaCompleta,
  { subRaca, classe }: ItensDaFicha,
  biblioteca: BibliotecaDaFicha,
): string {
  const daRaca = subRaca || estaAusente(ficha.subRaca, biblioteca) ? ficha.subRaca : ficha.raca;
  const subclasse = subclasseEscolhida(ficha);
  const comSubclasse =
    subclasse !== null &&
    jaEscolheSubclasse(ficha, classe) &&
    !deOutraClasse(subclasse, ficha, biblioteca);
  const partes = [
    daRaca && biblioteca.nomeDoLink(daRaca),
    ficha.classe &&
      comObservacao(
        biblioteca.nomeDoLink(ficha.classe),
        comSubclasse ? biblioteca.nomeDoLink(subclasse) : undefined,
      ),
    ficha.nivel !== null && `${ficha.nivel}º nível`,
  ];
  return partes.filter(Boolean).join(", ");
}

/** Uma de Conteúdo próprio pode ter passado a ser de outra. */
function deOutraClasse(
  subclasse: string | null,
  { classe }: FichaCompleta,
  biblioteca: BibliotecaDaFicha,
): boolean {
  const item = subclasse === null ? null : biblioteca.conteudo(subclasse);
  return item?.tipo === "subclasse" && !ehDaClasse(item, classe);
}

/** O que consultar no meio da mesa. O que ainda não dá para calcular não aparece. */
export function resumirFichaCompleta(
  ficha: FichaCompleta,
  biblioteca: BibliotecaDaFicha,
): Pick<ConteudoDoResumo, "descricao" | "dados"> {
  const { descricao, ca, pv, iniciativa } = descreverFichaCompleta(ficha, biblioteca, false);
  const observar = ({ calculado, ressalvas }: ValorDaFicha) => {
    if (calculado) return "alterado à mão";
    return ressalvas.length > 0 ? "parcial" : undefined;
  };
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
    const opcoes = itens.map(opcaoDoItem);
    if (escolhida === null || biblioteca.conteudo(escolhida)) return opcoes;
    return [{ valor: escolhida, rotulo: biblioteca.nomeDoLink(escolhida) }, ...opcoes];
  };
  const itens = acharItens(ficha, biblioteca);
  const { escolhas } = reunirEfeitos(ficha, itens, biblioteca);
  return {
    racas: montar(biblioteca.doTipo("raca"), ficha.raca),
    subRacas: montar(
      biblioteca.doTipo("sub-raca").filter((subRaca) => ehDaRaca(subRaca, ficha.raca)),
      ficha.subRaca,
    ),
    classes: montar(biblioteca.doTipo("classe"), ficha.classe),
    subclasses: jaEscolheSubclasse(ficha, itens.classe)
      ? montar(
          biblioteca.doTipo("subclasse").filter((subclasse) => ehDaClasse(subclasse, ficha.classe)),
          subclasseEscolhida(ficha),
        )
      : [],
    antecedentes: montar(biblioteca.doTipo("antecedente"), ficha.antecedente),
    niveis: opcoesDeNivel,
    decisoes: opcoesDasEscolhas(escolhas, biblioteca),
  };
}
