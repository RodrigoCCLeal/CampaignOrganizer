import {
  listarValores,
  todasAsPericias,
  todosOsValores,
  valoresDaArmadura,
  valoresDaSubclasse,
  valoresQueMuda,
  type RecursoDaFicha,
  type ValorDaFicha,
  type ValoresDaFicha,
} from "./calculo-da-ficha";
import type { AtaqueDaFicha } from "./ataques";
import { opcoesDeNivel } from "./caracteristicas";
import { escreverMetros } from "./deslocamento";
import { atributos, comSinal, deslocamentos, pericias, type ModoDeDeslocamento, type Pericia } from "./dnd5e";
import { rotuloDaConjuracao, type ConjuracaoDaFicha } from "./conjuracao";
import { chavesDe, comObservacao, semRepetir } from "./escrita";
import {
  montarPassos,
  passoDaEscolha,
  type ChaveDoPasso,
  type PassoDaCriacao,
  type Pendencia,
} from "./criacao";
import { descreverMagias, type MagiasDescritas } from "./descricao-das-magias";
import { descreverInventario, type InventarioDescrito } from "./descricao-do-inventario";
import { descreverEquipamentoInicial, type EquipamentoInicialDescrito } from "./equipamento-recebido";
import { descreverEstado, escreverEstado, type EstadoDescrito } from "./estado-atual";
import { donoDaOutraEscolha } from "./efeitos";
import {
  escreverAlvo,
  decisoesSoltas,
  nomeDoRecurso,
  opcaoDoItem,
  opcoesDasEscolhas,
  reunirEfeitos,
  type AlvoDaDecisao,
  type EfeitoDaFicha,
  type EfeitoDireto,
  type EscolhaDaFicha,
  type Fonte,
  type GrupoDeTextos,
} from "./efeitos-da-ficha";
import {
  acharItens,
  ehDaClasse,
  ehDaRaca,
  jaEscolheSubclasse,
  montarFicha,
  subclasseEscolhida,
  type BibliotecaDaFicha,
  type FichaCompleta,
  type FichaMontada,
  type ItensDaFicha,
} from "./ficha-completa";
import { valoresDeOutraArma } from "./ataques";
import {
  acharAusenteDaLinha,
  acharDaLinha,
  baseEscolhida,
  escolherBases,
  nomeDaLinha,
  tipoDeBase,
  type EmUso,
} from "./equipados";
import type { Opcao } from "./formulario";
import type { ConteudoDoResumo, DadoDoResumo } from "./links";
import { ehChaveGerada } from "./pacote";
import type { GrupoDeRolagens, RolagemDisponivel } from "./rolagens";
import type { ItemGuardado, SecaoDoItem } from "./tipos-da-biblioteca";
import { descreverOpcionais, opcionaisAusentes, type OpcionalDaFicha } from "./opcionais-da-ficha";
import { descreverUsos, type UsosDaFicha, type UsosDescritos } from "./usos";
import { DESARMADO, rotulosDaLinha } from "./valor-fixado";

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
  /** As que a classe e a subclasse podem ter até o nível atual, ligadas ou não. Nunca são pendência. */
  readonly caracteristicasOpcionais: readonly OpcionalDaFicha[];
  /** Os textos do que ele recebeu até o nível atual, por item. É onde está o que é situacional. */
  readonly caracteristicas: readonly GrupoDeTextos[];
  /** O que falta escolher. A Ficha funciona assim mesmo. */
  readonly pendencias: readonly string[];
  /** Os da criação guiada, na ordem, com as mesmas pendências e decisões. */
  readonly passos: readonly PassoDaCriacao[];
  /** O que foi escolhido e não está na Biblioteca deste computador, com o Pacote que falta. */
  readonly ausentes: readonly string[];
  /** Algo que ele tem não está na Biblioteca deste computador, e poderia estar em `defesas`. */
  readonly defesasIncompletas: boolean;
  /** Os guardados de valores que ele não tem agora, como os usos de um recurso que perdeu. */
  readonly fixadosSemUso: readonly FixadoSemUso[];
  /** As escolhas que um item dele não pede mais, porque o item mudou. */
  readonly decisoesSemUso: readonly DecisaoSemUso[];
  readonly magias: MagiasDescritas;
  readonly inventario: InventarioDescrito;
  /** O que a classe e o antecedente de agora dão a um Personagem novo, recebido ou não. */
  readonly equipamentoInicial: readonly EquipamentoInicialDescrito[];
  readonly estado: EstadoDescrito;
  /** Os espaços de magia, os recursos e os dados de vida, com o que já foi gasto. */
  readonly usos: UsosDaFicha;
}

/** Volta a valer se o Personagem tiver o valor de novo. */
export interface FixadoSemUso {
  readonly chave: string;
  readonly rotulo: string;
  readonly escrito: string;
}

/** Não vale mais. Para retirá-la, mude a decisão de `alvo` para nenhuma opção. */
export interface DecisaoSemUso {
  readonly alvo: AlvoDaDecisao;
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

export interface EscolhasFeitas
  extends Pick<FichaCompleta, "raca" | "subRaca" | "classe" | "antecedente" | "nivel" | "atributos"> {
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
  /** Pelo `id` da linha, qual equipamento cada arma ou armadura mágica pode ser. Só as que não o dizem. */
  readonly bases: Readonly<Record<string, readonly Opcao<string>[]>>;
}

export function descreverFichaCompleta(
  ficha: FichaCompleta,
  biblioteca: BibliotecaDaFicha,
  simplesGuardada: boolean,
): FichaCompletaDescrita {
  const { estado, raca, subRaca, classe, antecedente, nivel, atributos: digitados } = ficha;
  const montada = montarFicha(ficha, biblioteca);
  const { itens, efeitos, escolhas: aFazer, caracteristicas } = montada;
  const faltas = acharFaltas(ficha, montada, biblioteca);
  const ausentes = acharAusentes(ficha, montada, biblioteca);
  const equipadosAusentes = acharAusentesEquipados(ficha, biblioteca);
  const abertas = aFazer.flatMap((escolha) => {
    const faltam = quantasFaltam(escolha);
    return faltam > 0 ? [{ ...escolha, faltam }] : [];
  });
  const semValor = chavesDe(atributos).filter(
    (atributo) => ficha.atributos[atributo] === null && ficha.fixados[`atributo:${atributo}`] === undefined,
  );
  const valores = montada.calcular([
    ...faltas.map(({ qual, muda }) => ({ texto: `Falta escolher ${qual}.`, muda })),
    ...ausentes.map(({ qual, muda }) => ({ texto: `${qual} não está na Biblioteca.`, muda })),
    ...equipadosAusentes.map((nome) => ({
      texto: `O item equipado “${nome}” não está na Biblioteca.`,
      muda: todosOsValores,
    })),
    ...abertas.map((escolha) => ({
      texto: `Falta escolher: ${escolha.origem}.`,
      muda:
        escolha.raiz && conta(escolha, montada.emUso)
          ? valoresQueMuda(escolha.raiz, montada.acharRaiz, escolha.alvo.linha)
          : [],
    })),
  ]);
  const { magias, pendencias: dasMagias } = descreverMagias(ficha, montada, valores, biblioteca);
  const subclasse = subclasseEscolhida(ficha);
  // Algo ainda por escolher, ou ausente, pode dar uma proficiência que parece faltar.
  const sabeAsProficiencias = ![...faltas, ...ausentes].some(({ muda }) =>
    todosOsValores.every((valor) => muda.includes(valor)),
  );
  const decisoes = aFazer.map((escolha) => descreverDecisao(escolha, efeitos));
  const equipamentoInicial = descreverEquipamentoInicial(ficha, itens);
  const dosPassos = decisoes.map((decisao, indice) => ({ passo: passoDaEscolha(aFazer[indice]!), decisao }));
  const semDecisoes = (passo: ChaveDoPasso) => !dosPassos.some((outra) => outra.passo === passo);
  // O aviso de `magias`, se houver, já diz mais do que este.
  const semMagias = semDecisoes("magias") && magias.limites.length === 0 && magias.aviso === null;
  const pendencias: Pendencia[] = [
    ...faltas.map(({ qual, passo }) => ({ passo, texto: `Escolha ${qual}.` })),
    ...(semValor.length > 0
      ? [
          {
            passo: "atributos" as const,
            texto: `Preencha os atributos: ${semValor.map((atributo) => atributos[atributo]).join(", ")}.`,
          },
        ]
      : []),
    ...abertas.map((escolha) => ({
      passo: passoDaEscolha(escolha),
      texto: `${escolha.origem}: falta escolher ${escolha.faltam}.`,
    })),
    ...equipamentoInicial.flatMap(({ nome, recebido }) =>
      recebido === null
        ? [{ passo: "equipamento" as const, texto: `${nome}: falta receber o equipamento inicial.` }]
        : [],
    ),
    ...dasMagias.map((texto) => ({ passo: "magias" as const, texto })),
  ];
  return {
    tipo: "completa",
    simplesGuardada,
    descricao: descreverPersonagem(ficha, itens, biblioteca),
    escolhas: {
      raca,
      subRaca,
      classe,
      subclasse: deOutraClasse(subclasse, ficha, biblioteca) ? null : subclasse,
      antecedente,
      nivel,
      atributos: digitados,
    },
    decisoes,
    caracteristicasOpcionais: descreverOpcionais(ficha, itens, biblioteca),
    pendencias: pendencias.map(({ texto }) => texto),
    passos: montarPassos({
      ficha,
      faltaSubclasse: faltaASubclasse(ficha, itens, biblioteca),
      pendencias,
      decisoes: dosPassos,
      vazios: {
        ...(semDecisoes("pericias") && {
          pericias: "Nenhuma perícia a escolher com a raça, a classe e o antecedente de agora.",
        }),
        ...(equipamentoInicial.length === 0 && {
          equipamento: "A classe e o antecedente de agora não dizem o equipamento inicial.",
        }),
        ...(semMagias && { magias: "O Personagem não conjura com a classe e o nível de agora." }),
      },
    }),
    ausentes: semRepetir(
      ausentes.map(
        ({ qual, nome }) =>
          `${qual} não está na Biblioteca deste computador: ${nome}. A escolha está guardada e volta a valer quando ela voltar.`,
      ),
    ),
    defesasIncompletas: ausentes.length > 0 || equipadosAusentes.length > 0,
    ...valores,
    caracteristicas,
    fixadosSemUso: descreverFixadosSemUso(ficha, valores, biblioteca),
    decisoesSemUso: decisoesSoltas(ficha, itens, biblioteca).map(
      ({ decisao: { opcoes: _, ...alvo }, origem, nome, opcoes }) => {
        const quando = alvo.linha === undefined ? `${alvo.nivel}º nível` : undefined;
        const rotulo = `${origem}, ${nome ?? "uma escolha que não existe mais"}`;
        return { alvo, rotulo: comObservacao(rotulo, quando), escrito: opcoes.join(", ") };
      },
    ),
    magias,
    equipamentoInicial,
    inventario: descreverInventario(ficha, montada, valores, sabeAsProficiencias, biblioteca),
    estado: descreverEstado(estado, valores.pv.valor),
    usos: descreverUsos(
      estado.gastos,
      valores,
      itens.classe && { faces: itens.classe.dados.dadoDeVida, total: nivel },
    ),
  };
}

/** Só os destas famílias podem deixar de existir: os outros toda Ficha tem. */
function descreverFixadosSemUso(
  { fixados, inventario }: FichaCompleta,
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
      const familia = chave.slice(0, chave.indexOf(":"));
      if (Object.hasOwn(rotulosDaLinha, familia)) {
        const linha = inventario.find(({ id }) => id === nome);
        const arma = linha ? nomeDaLinha(linha, biblioteca) : nome;
        const rotulo = rotulosDaLinha[familia as keyof typeof rotulosDaLinha](arma);
        return { chave, rotulo, escrito: comSinal(valor) };
      }
      const daConjuracao = rotuloDaConjuracao(chave);
      if (daConjuracao !== null) {
        const escrito = familia === "ataque-de-magia" ? comSinal(valor) : String(valor);
        return { chave, rotulo: daConjuracao, escrito };
      }
      const semNome = ehChaveGerada(nome) ? "um recurso que não existe mais" : nome;
      const recurso = nomeDoRecurso(nome, biblioteca) ?? semNome;
      return { chave, rotulo: `Usos de ${recurso}`, escrito: String(valor) };
    });
}

function estaAusente(id: string | null, biblioteca: BibliotecaDaFicha): boolean {
  return id !== null && biblioteca.conteudo(id) === null;
}

function faltaASubclasse(
  ficha: FichaCompleta,
  { classe, subclasse }: ItensDaFicha,
  biblioteca: BibliotecaDaFicha,
): boolean {
  return (
    classe?.dados.subclasse !== undefined &&
    jaEscolheSubclasse(ficha, classe) &&
    subclasse === null &&
    !estaAusente(subclasseEscolhida(ficha), biblioteca)
  );
}

/** O que falta escolher além das decisões, e os valores que isso pode mudar. */
function acharFaltas(
  ficha: FichaCompleta,
  { itens, efeitos }: FichaMontada,
  biblioteca: BibliotecaDaFicha,
): { readonly qual: string; readonly passo: ChaveDoPasso; readonly muda: readonly string[] }[] {
  const { raca, subRaca, classe } = itens;
  const faltaSubRaca =
    raca !== null &&
    subRaca === null &&
    !estaAusente(ficha.subRaca, biblioteca) &&
    biblioteca.doTipo("sub-raca").some((outra) => ehDaRaca(outra, ficha.raca));
  const muda = todosOsValores;
  return [
    ...(ficha.raca === null ? [{ qual: "a raça", passo: "raca" as const, muda }] : []),
    ...(faltaSubRaca ? [{ qual: "a sub-raça", passo: "raca" as const, muda }] : []),
    ...(ficha.classe === null ? [{ qual: "a classe", passo: "classe" as const, muda }] : []),
    ...(ficha.nivel === null ? [{ qual: "o nível", passo: "classe" as const, muda }] : []),
    ...(faltaASubclasse(ficha, itens, biblioteca)
      ? [
          {
            qual: `a subclasse (${classe!.dados.subclasse!.nome})`,
            passo: "classe" as const,
            muda: valoresDaSubclasse,
          },
        ]
      : []),
    // Nas regras, um antecedente só muda perícias: os outros valores não ficam parciais por ele.
    ...(ficha.antecedente === null
      ? [{ qual: "o antecedente", passo: "antecedente" as const, muda: todasAsPericias }]
      : []),
    ...ficha.inventario.flatMap((linha) => {
      const { magico } = acharDaLinha(linha, biblioteca);
      const tipo = magico && tipoDeBase(magico);
      if (!tipo || baseEscolhida(linha, biblioteca) !== null) return [];
      const muda = tipo === "armadura" ? valoresDaArmadura : valoresDeOutraArma(efeitos);
      return [
        {
          qual: `qual ${tipo} é “${magico.nome}”`,
          passo: "equipamento" as const,
          muda: linha.equipado ? muda : [],
        },
      ];
    }),
  ];
}

const nomesDosAusentes: Readonly<Record<Fonte["de"], string>> = {
  opcoes: "A opção escolhida",
  pericias: "A perícia escolhida",
  magias: "A magia escolhida",
  talentos: "O talento escolhido",
};

/** O que foi escolhido e não está na Biblioteca. Não se sabe o que mudaria. */
function acharAusentes(
  ficha: FichaCompleta,
  { itens: { classe }, escolhas, emUso, acharRaiz }: FichaMontada,
  biblioteca: BibliotecaDaFicha,
): { readonly qual: string; readonly nome: string; readonly muda: readonly string[] }[] {
  const itens = [
    { qual: "A raça escolhida", id: ficha.raca, muda: todosOsValores },
    { qual: "A sub-raça escolhida", id: ficha.subRaca, muda: todosOsValores },
    { qual: "A classe escolhida", id: ficha.classe, muda: todosOsValores },
    {
      qual: "A subclasse escolhida",
      id: jaEscolheSubclasse(ficha, classe) ? subclasseEscolhida(ficha) : null,
      muda: valoresDaSubclasse,
    },
    { qual: "O antecedente escolhido", id: ficha.antecedente, muda: todosOsValores },
    ...opcionaisAusentes(ficha, biblioteca).map((id) => ({
      qual: "A característica opcional ligada",
      id,
      muda: todosOsValores,
    })),
  ].flatMap(({ qual, id, muda }) =>
    id !== null && estaAusente(id, biblioteca)
      ? [{ qual, nome: biblioteca.nomeDoLink(id), muda }]
      : [],
  );
  const dasEscolhas = escolhas.flatMap((escolha) => {
    const { raiz, lugares, alvo } = escolha;
    if (!raiz) return [];
    // As outras opções não dizem o que esta daria.
    const podeMudar = () =>
      raiz.entre.de === "opcoes" ? todosOsValores : valoresQueMuda(raiz, acharRaiz, alvo.linha);
    return lugares.flatMap(({ situacao, nome }) =>
      situacao === "ausente"
        ? [
            {
              qual: nomesDosAusentes[raiz.entre.de],
              nome: nome ?? "",
              muda: conta(escolha, emUso) ? podeMudar() : [],
            },
          ]
        : [],
    );
  });
  return [...itens, ...dasEscolhas];
}

/** Se o que se escolhe nela já vale: a de um item do inventário, só com ele em uso. */
function conta({ ativa, alvo: { linha } }: EscolhaDaFicha, { foraDeUso }: EmUso): boolean {
  return ativa && (linha === undefined || !foraDeUso.has(linha));
}

/** Os nomes do que está equipado e não se sabe o que faz. */
function acharAusentesEquipados({ inventario }: FichaCompleta, biblioteca: BibliotecaDaFicha): string[] {
  return inventario.flatMap((linha) => {
    const ausente = linha.equipado ? acharAusenteDaLinha(linha, biblioteca) : null;
    return ausente === null ? [] : [biblioteca.nomeDoLink(ausente)];
  });
}

/** A ausente não falta: volta com o item. */
function quantasFaltam({ lugares }: EscolhaDaFicha): number {
  return lugares.filter(({ situacao }) => situacao !== "vale" && situacao !== "ausente").length;
}

function descreverDecisao(daFicha: EscolhaDaFicha, efeitos: readonly EfeitoDaFicha[]): DecisaoDescrita {
  const { alvo, escolha, origem, lugares, sobras } = daFicha;
  return {
    id: escreverAlvo(alvo),
    alvo,
    nome: escolha.nome,
    origem,
    nivel: alvo.nivel,
    lugares: lugares.map(({ opcao, nome }) => ({ opcao, nome })),
    faltam: quantasFaltam(daFicha),
    avisos: semRepetir([
      ...avisosDaEscolha(daFicha, efeitos),
      ...(sobras.length > 0
        ? [`Não conta mais, porque a escolha agora pede menos: ${sobras.join(", ")}.`]
        : []),
    ]),
  };
}

function avisosDaEscolha(
  { escolha, raiz, lugares }: EscolhaDaFicha,
  efeitos: readonly EfeitoDaFicha[],
): string[] {
  if (!raiz) {
    const falta = donoDaOutraEscolha(escolha.entre) ? "não está na Biblioteca" : "este Personagem não tem";
    return [`As opções são as de outra escolha, que ${falta}.`];
  }
  const outrasOrigens = (pericia: Pericia, exceto: EfeitoDireto) =>
    efeitos.flatMap(({ efeito, origem }) =>
      efeito !== exceto && efeito.tipo === "proficiencia" && efeito.pericias?.includes(pericia)
        ? [origem]
        : [],
    );
  const especializacaoSemProficiencia = (pericia: Pericia, efeito: EfeitoDireto) =>
    outrasOrigens(pericia, efeito).length > 0
      ? []
      : [`Falta a proficiência em ${pericias[pericia].nome}: a especialização só conta com ela.`];
  return lugares.flatMap(({ opcao, nome, situacao, efeito }) => {
    if (situacao === "repetida") return [`${nome} já foi escolhido e não conta de novo.`];
    if (situacao === "retirada") {
      return nome === null
        ? ["A opção escolhida não existe mais nesta escolha."]
        : [`A opção “${nome}” não está mais entre as desta escolha.`];
    }
    if (raiz.entre.de === "opcoes") {
      // Só o que já vale: um Efeito da opção pode vir em um nível maior.
      const daOpcao = raiz.entre.opcoes.find(({ chave }) => chave === opcao)?.efeitos ?? [];
      return efeitos.flatMap(({ efeito: dado }) =>
        dado.tipo === "especializacao" && daOpcao.includes(dado)
          ? (dado.pericias ?? []).flatMap((pericia) => especializacaoSemProficiencia(pericia, dado))
          : [],
      );
    }
    if (!efeito || raiz.entre.de !== "pericias") return [];
    const pericia = opcao as Pericia;
    if (efeito.tipo === "especializacao") return especializacaoSemProficiencia(pericia, efeito);
    const proficiente = outrasOrigens(pericia, efeito);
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

function observar({ calculado, ressalvas }: ValorDaFicha): string | undefined {
  if (calculado) return "alterado à mão";
  return ressalvas.length > 0 ? "parcial" : undefined;
}

/** Como "+5, 1d8+3 cortante (1d10+3 com duas mãos)". */
function resumirAtaque({ nome, ataque, danos }: AtaqueDaFicha): DadoDoResumo[] {
  const valores = [ataque, ...danos.map(({ valor }) => valor)];
  if (valores.some(({ valor }) => valor === null)) return [];
  const [dano, comDuasMaos] = danos;
  const observacoes = semRepetir([
    ...(comDuasMaos ? [`${comDuasMaos.valor.escrito} com duas mãos`] : []),
    ...valores.flatMap((valor) => observar(valor) ?? []),
  ]);
  const valor = [ataque.escrito, ...(dano ? [`${dano.valor.escrito} ${dano.tipo}`] : [])].join(", ");
  return [{ rotulo: nome, valor: comObservacao(valor, observacoes.join("; ") || undefined) }];
}

/** Como "1 de 4", ou só o total se nada foi gasto. */
function escreverUso(total: ValorDaFicha, { gastos, disponiveis }: UsosDescritos): string {
  const escrito = gastos > 0 ? `${disponiveis} de ${total.escrito}` : total.escrito;
  return comObservacao(escrito, observar(total));
}

function resumirEspacos({ espacos }: ConjuracaoDaFicha, usos: UsosDaFicha): DadoDoResumo[] {
  if (espacos.length === 0) return [];
  const valor = espacos
    .map(({ nivel, total }, indice) => `${nivel}º nível, ${escreverUso(total, usos.espacos[indice]!)}`)
    .join("; ");
  return [{ rotulo: "Espaços de magia", valor }];
}

/** Só os que já foram usados: os outros estão na Ficha. */
function resumirRecursos(recursos: readonly RecursoDaFicha[], usos: UsosDaFicha): DadoDoResumo[] {
  return recursos.flatMap(({ nome, usos: total }, indice) => {
    const uso = usos.recursos[indice]!;
    return uso.gastos > 0 && total.valor !== null ? [{ rotulo: nome, valor: escreverUso(total, uso) }] : [];
  });
}

/** Como "+5 (parcial)". O que ainda não dá para calcular não se oferece. */
function oferecerRolagem(nome: string, valor: ValorDaFicha, tipo?: string): RolagemDisponivel[] {
  if (valor.valor === null) return [];
  const escrito = tipo === undefined ? valor.escrito : `${valor.escrito} ${tipo}`;
  return [{ chave: valor.chave, nome, escrito: comObservacao(escrito, observar(valor)) }];
}

function rolagensDaFicha({ atributos, pericias, ataques, conjuracao }: ValoresDaFicha): {
  readonly rolagens: readonly GrupoDeRolagens[];
  readonly secoes: readonly SecaoDoItem[];
} {
  const grupos = [
    { titulo: "Salvaguardas", itens: atributos.flatMap(({ nome, salvaguarda }) => oferecerRolagem(nome, salvaguarda)) },
    { titulo: "Perícias", itens: pericias.flatMap((pericia) => oferecerRolagem(pericia.rotulo, pericia)) },
  ];
  const dosAtaques = [
    ...ataques.map(({ nome, ataque, danos }) => ({
      nome,
      rolagens: [
        ...oferecerRolagem("Ataque", ataque),
        ...danos.flatMap(({ rotulo, dado, tipo, valor }) => (dado === null ? [] : oferecerRolagem(rotulo, valor, tipo))),
      ],
    })),
    ...conjuracao.habilidades.map(({ ataque }) => ({
      nome: ataque.rotulo,
      rolagens: oferecerRolagem("Ataque", ataque),
    })),
  ].filter(({ rolagens }) => rolagens.length > 0);
  const itens = dosAtaques.map((ataque) => ({ ...ataque, texto: [] }));
  return {
    rolagens: grupos.filter((grupo) => grupo.itens.length > 0),
    secoes: itens.length > 0 ? [{ titulo: "Ataques", texto: [], itens }] : [],
  };
}

/**
 * O que consultar no meio da mesa. O que ainda não dá para calcular não aparece. Com `paraRolar`, os
 * ataques vêm como rolagens, e não por escrito, junto das salvaguardas e das perícias.
 */
export function resumirFichaCompleta(
  ficha: FichaCompleta,
  biblioteca: BibliotecaDaFicha,
  paraRolar = false,
): Pick<ConteudoDoResumo, "descricao" | "dados" | "rolagens" | "secoes"> {
  const descrita = descreverFichaCompleta(ficha, biblioteca, false);
  const { descricao, ca, pv, iniciativa, ataques, conjuracao, recursos, usos } = descrita;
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
      ...(paraRolar ? [] : ataques).flatMap((ataque) => (ataque.id === DESARMADO ? [] : resumirAtaque(ataque))),
      ...conjuracao.habilidades.flatMap(({ cd, ataque }) => [
        ...escrever(cd),
        ...(paraRolar ? [] : escrever(ataque)),
      ]),
      ...resumirEspacos(conjuracao, usos),
      ...resumirRecursos(recursos, usos),
    ],
    ...(paraRolar && rolagensDaFicha(descrita)),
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
    bases: Object.fromEntries(
      ficha.inventario.flatMap((linha) => {
        const bases = escolherBases(linha, biblioteca);
        return bases.length > 0 ? [[linha.id, bases]] : [];
      }),
    ),
  };
}
