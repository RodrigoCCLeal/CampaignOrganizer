import {
  calcularFicha,
  listarValores,
  type Incerteza,
  type ValoresDaFicha,
} from "./calculo-da-ficha";
import { acharPecas, escolherEmUso, type EmUso } from "../../equipados";
import type { Inventario } from "../../inventario";
import {
  mudarMagias,
  regraDasMagias,
  type MagiaEscolhida,
  type MudancaDasMagias,
} from "./magias-da-ficha";
import { atributos, MAXIMO_DE_UM_ATRIBUTO, NIVEL_MAXIMO, type Atributo } from "../../dnd5e";
import { camposDoEstado, estadoInicial, type EstadoAtual } from "../../estado-atual";
import {
  ehDaBiblioteca,
  ehOAlvo,
  ehOpcaoDe,
  escreverAlvo,
  reunirEfeitos,
  type Decisao,
  type EfeitoDaFicha,
  type Reunido,
} from "./efeitos-da-ficha";
import { chavesDe } from "../../escrita";
import {
  anotar,
  chave,
  comCondicao,
  inteiro,
  lista,
  objeto,
  ouNada,
  problemasDe,
  texto,
  type Regra,
} from "../../esquema";
import { regraDosRecebidos, type EquipamentoRecebido } from "./equipamento-recebido";
import { ehObjeto } from "../../formato";
import { ligarOpcionais, regraDasOpcionais, type MudancaDasOpcionais } from "./opcionais-da-ficha";
import { regraDosPvDigitados, type PvDigitado } from "./pv-digitados";
import { falha, type Falha } from "../../resultado";
import { identificadorDe, idNaBiblioteca, type Nomear } from "../../tipos-da-biblioteca";
import { regraDosGastos, type Gastos } from "../../usos";
import {
  fixadosDaLinha,
  problemaDoFixado,
  regraDosFixados,
  semFixadosDaLinha,
  type Fixados,
} from "../../valor-fixado";
import { familiasDaLinha, valoresFixaveis } from "./valores-fixaveis";
import type { ItemDoDnd5e, TipoDoDnd5e } from "./itens";

/**
 * O que o Mestre escolheu e o que muda em jogo. O que se calcula disso nunca é guardado: veja
 * `calculo-da-ficha.ts`. `null` é o que ainda falta escolher.
 */
export interface FichaCompleta {
  /** Identificadores na Biblioteca. O item pode não estar neste computador. */
  readonly raca: string | null;
  readonly subRaca: string | null;
  readonly classe: string | null;
  /**
   * A subclasse escolhida em cada classe. Só vale a da classe atual; a de uma anterior fica
   * guardada e volta com ela.
   */
  readonly subclasses: Readonly<Record<string, string>>;
  readonly antecedente: string | null;
  readonly nivel: number | null;
  /** Também os de outra classe e os de níveis que ele não tem agora. Nos outros níveis, vale a média. */
  readonly pvDigitados: readonly PvDigitado[];
  /** Como foram rolados ou distribuídos, antes do que a raça e a classe aumentam. */
  readonly atributos: Readonly<Record<Atributo, number | null>>;
  /**
   * Os identificadores das que o Mestre ligou, também das que são de outra classe ou de um nível que
   * ele não tem agora.
   */
  readonly caracteristicasOpcionais: readonly string[];
  /** Também as que o Personagem não tem mais, porque voltam a valer com o nível ou a classe. */
  readonly decisoes: readonly Decisao[];
  /** Também as que não são da classe ou do nível de agora. Na ordem em que foram postas. */
  readonly magias: readonly MagiaEscolhida[];
  /** O do Personagem, que o guarda fora dela: o que está em uso entra nas contas. */
  readonly inventario: Inventario;
  /** De quem o Mestre já recebeu ou dispensou o equipamento inicial, também de uma classe anterior. */
  readonly equipamentosRecebidos: readonly EquipamentoRecebido[];
  /** Também os de valores que o Personagem não tem mais, porque podem voltar. */
  readonly fixados: Fixados;
  readonly estado: EstadoDaFichaCompleta;
}

/** Como o Personagem a guarda. Nunca com o Inventário, que ficaria em dois lugares do arquivo. */
export type FichaGuardada = Omit<FichaCompleta, "inventario"> & { readonly inventario?: never };

export interface EstadoDaFichaCompleta extends EstadoAtual {
  readonly gastos: Gastos;
}

export const fichaEmBranco: FichaGuardada = {
  raca: null,
  subRaca: null,
  classe: null,
  subclasses: {},
  antecedente: null,
  nivel: null,
  pvDigitados: [],
  atributos: { for: null, des: null, con: null, int: null, sab: null, car: null },
  caracteristicasOpcionais: [],
  decisoes: [],
  magias: [],
  equipamentosRecebidos: [],
  fixados: {},
  estado: { ...estadoInicial, gastos: {} },
};

/** Só o que for dado muda. `null` volta a ser algo por escolher. */
export interface MudancaDaFichaCompleta
  extends Partial<Pick<FichaCompleta, "raca" | "subRaca" | "classe" | "antecedente" | "nivel">> {
  /** A da classe atual ou da que vier na mesma mudança. */
  readonly subclasse?: string | null;
  readonly atributos?: Partial<FichaCompleta["atributos"]>;
  readonly caracteristicasOpcionais?: MudancaDasOpcionais;
  /**
   * Trocam só as de mesmo alvo, na ordem dada e depois do resto da mudança: uma pode ser a que
   * faz surgir a seguinte.
   */
  readonly decisoes?: readonly Decisao[];
  readonly magias?: MudancaDasMagias;
  /** Pela `chave` de cada valor. `null` o volta ao cálculo. */
  readonly fixados?: Readonly<Record<string, number | null>>;
}

const nivel = inteiro(1, NIVEL_MAXIMO);
const valorDeAtributo = inteiro(1, MAXIMO_DE_UM_ATRIBUTO);

function itemDoTipo(tipo: TipoDoDnd5e): Regra {
  return ouNada(identificadorDe(tipo));
}

const identificador: Regra = (valor, lugar, problemas) => {
  if (typeof valor !== "string" || !ehDaBiblioteca(valor)) {
    anotar(problemas, lugar, "deve ser o identificador de um item da Biblioteca");
  }
};

const opcaoEscolhida: Regra = (valor, lugar, problemas) => {
  if (typeof valor !== "string" || !ehDaBiblioteca(valor)) chave(valor, lugar, problemas);
};

const porClasse: Regra = (valor, lugar, problemas) => {
  if (!ehObjeto(valor)) return anotar(problemas, lugar, "deve ser um objeto");
  for (const [classe, subclasse] of Object.entries(valor)) {
    itemDoTipo("classe")(classe, [...lugar, classe], problemas);
    if (subclasse === null) anotar(problemas, [...lugar, classe], "não pode ser null");
    itemDoTipo("subclasse")(subclasse, [...lugar, classe], problemas);
  }
};

const regraDaFichaCompleta = objeto({
  raca: itemDoTipo("raca"),
  subRaca: itemDoTipo("sub-raca"),
  classe: itemDoTipo("classe"),
  subclasses: porClasse,
  antecedente: itemDoTipo("antecedente"),
  nivel: ouNada(nivel),
  pvDigitados: regraDosPvDigitados,
  atributos: objeto(
    Object.fromEntries(chavesDe(atributos).map((atributo) => [atributo, ouNada(valorDeAtributo)])),
  ),
  caracteristicasOpcionais: regraDasOpcionais,
  decisoes: comCondicao<readonly Decisao[]>(
    lista(
      objeto(
        {
          origem: identificador,
          chave,
          nivel,
          vez: inteiro(1),
          opcoes: lista(ouNada(opcaoEscolhida), { minimo: 1 }),
        },
        { linha: texto },
      ),
    ),
    (decisoes) =>
      new Set(decisoes.map(escreverAlvo)).size === decisoes.length
        ? []
        : ["não pode repetir uma escolha"],
  ),
  magias: regraDasMagias,
  equipamentosRecebidos: regraDosRecebidos,
  fixados: regraDosFixados(valoresFixaveis),
  estado: objeto({ ...camposDoEstado, gastos: regraDosGastos }),
});

export function ehFichaCompleta(valor: unknown): valor is FichaGuardada {
  return problemasDe(regraDaFichaCompleta, valor).length === 0;
}

export type ItemDoTipo<Tipo extends TipoDoDnd5e> = Extract<ItemDoDnd5e, { tipo: Tipo }>;

/** O que o cálculo da Ficha usa da Biblioteca. */
export interface BibliotecaDaFicha {
  /** `null` se o item não está nela. */
  conteudo(id: string): ItemDoDnd5e | null;
  /** Em ordem alfabética. */
  doTipo<Tipo extends TipoDoDnd5e>(tipo: Tipo): readonly ItemDoTipo<Tipo>[];
  readonly nomear: Nomear;
  /** Pelo identificador; de um item ausente, diz também em qual Pacote ele está. */
  nomeDoLink(id: string): string;
}

/** `null` se ainda não foi escolhido ou se não está na Biblioteca. */
export interface ItensDaFicha {
  readonly raca: ItemDoTipo<"raca"> | null;
  readonly subRaca: ItemDoTipo<"sub-raca"> | null;
  readonly classe: ItemDoTipo<"classe"> | null;
  /** Só a partir do nível em que a classe a escolhe. */
  readonly subclasse: ItemDoTipo<"subclasse"> | null;
  readonly antecedente: ItemDoTipo<"antecedente"> | null;
}

export function acharItens(ficha: FichaCompleta, biblioteca: BibliotecaDaFicha): ItensDaFicha {
  const { raca, subRaca, classe, antecedente } = ficha;
  const achar = <Tipo extends TipoDoDnd5e>(tipo: Tipo, id: string | null) => {
    const item = id === null ? null : biblioteca.conteudo(id);
    return item?.tipo === tipo ? (item as ItemDoTipo<Tipo>) : null;
  };
  const daRaca = achar("sub-raca", subRaca);
  const daClasse = achar("classe", classe);
  const subclasse = achar("subclasse", subclasseEscolhida(ficha));
  return {
    raca: achar("raca", raca),
    // Uma sub-raça de Conteúdo próprio pode ter passado a ser de outra raça.
    subRaca: daRaca && ehDaRaca(daRaca, raca) ? daRaca : null,
    classe: daClasse,
    subclasse: jaEscolheSubclasse(ficha, daClasse) && subclasse && ehDaClasse(subclasse, classe) ? subclasse : null,
    antecedente: achar("antecedente", antecedente),
  };
}

/** Tudo o que se tira das escolhas, antes das contas. */
export interface FichaMontada extends Reunido {
  readonly itens: ItensDaFicha;
  readonly emUso: EmUso;
  /** Só os que valem. */
  readonly efeitos: readonly EfeitoDaFicha[];
  calcular(incertezas?: readonly Incerteza[]): ValoresDaFicha;
}

export function montarFicha(ficha: FichaCompleta, biblioteca: BibliotecaDaFicha): FichaMontada {
  const itens = acharItens(ficha, biblioteca);
  const reunido = reunirEfeitos(ficha, itens, biblioteca);
  const valendo = ({ foraDeUso }: EmUso) =>
    reunido.efeitos.filter(({ linha }) => linha === undefined || !foraDeUso.has(linha));
  const calcular = (emUso: EmUso, incertezas: readonly Incerteza[] = []) =>
    calcularFicha(ficha, itens, { efeitos: valendo(emUso), emUso, incertezas }, biblioteca);
  const emUso = escolherEmUso(acharPecas(ficha.inventario.itens, biblioteca), (candidato) => {
    const { ca } = calcular(candidato);
    return (ca.calculado ?? ca).valor;
  });
  return {
    ...reunido,
    itens,
    emUso,
    efeitos: valendo(emUso),
    calcular: (incertezas) => calcular(emUso, incertezas),
  };
}

/** A da classe atual, mesmo que não esteja na Biblioteca. */
export function subclasseEscolhida({ classe, subclasses }: FichaCompleta): string | null {
  return classe !== null && Object.hasOwn(subclasses, classe) ? subclasses[classe]! : null;
}

/** O nível em que a classe escolhe a subclasse; o 1º, se ela não disser. */
function nivelDaSubclasse({ dados }: ItemDoTipo<"classe">): number {
  return dados.subclasse?.niveis[0] ?? 1;
}

export function jaEscolheSubclasse(
  { nivel }: FichaCompleta,
  classe: ItemDoTipo<"classe"> | null,
): boolean {
  return classe !== null && (nivel ?? 1) >= nivelDaSubclasse(classe);
}

export function ehDaClasse({ dados }: ItemDoTipo<"subclasse">, classe: string | null): boolean {
  return idNaBiblioteca({ tipo: "classe", chave: dados.classe }) === classe;
}

export function ehDaRaca({ dados }: ItemDoTipo<"sub-raca">, raca: string | null): boolean {
  return idNaBiblioteca({ tipo: "raca", chave: dados.raca }) === raca;
}

/** Os itens da Biblioteca que a Ficha guarda, também os que só voltam a valer com outra classe. */
export function linksDaFicha(ficha: FichaGuardada): string[] {
  const { raca, subRaca, classe, subclasses, antecedente, decisoes, magias } = ficha;
  const escolhidos = decisoes
    .flatMap(({ opcoes }) => opcoes)
    .filter((opcao) => opcao !== null && ehDaBiblioteca(opcao));
  return [
    ...[raca, subRaca, classe, antecedente, ...Object.values(subclasses), ...escolhidos],
    ...ficha.caracteristicasOpcionais,
    ...magias.map(({ magia }) => magia),
  ].filter((id) => id !== null);
}

/** As escolhas e os Valores fixados de uma linha do Inventário. */
export type GuardadoDaLinha = Pick<FichaGuardada, "decisoes" | "fixados">;

/** `null` se nada nela é desta linha. */
export function guardadoDaLinha(ficha: FichaGuardada, id: string): GuardadoDaLinha | null {
  const decisoes = ficha.decisoes.filter(({ linha }) => linha === id);
  const fixados = fixadosDaLinha(ficha.fixados, id, familiasDaLinha);
  return decisoes.length + Object.keys(fixados).length > 0 ? { decisoes, fixados } : null;
}

/** Com o que ela guardava de uma linha que volta ao Inventário. */
export function comLinha(ficha: FichaGuardada, { decisoes, fixados }: GuardadoDaLinha): FichaGuardada {
  return {
    ...ficha,
    decisoes: [...ficha.decisoes, ...decisoes],
    fixados: { ...ficha.fixados, ...fixados },
  };
}

/** Sem as escolhas e os Valores fixados de uma linha que saiu do Inventário: não teriam como voltar a valer. */
export function semLinha(ficha: FichaGuardada, id: string): FichaGuardada {
  return {
    ...ficha,
    decisoes: ficha.decisoes.filter(({ linha }) => linha !== id),
    fixados: semFixadosDaLinha(ficha.fixados, id, familiasDaLinha),
  };
}

export type FichaMudada = { readonly ok: true; readonly ficha: FichaCompleta } | Falha;

export function mudarFichaCompleta(
  ficha: FichaCompleta,
  mudanca: MudancaDaFichaCompleta,
  biblioteca: BibliotecaDaFicha,
): FichaMudada {
  const {
    subclasse,
    caracteristicasOpcionais = {},
    decisoes = [],
    atributos: digitados,
    magias = {},
    fixados = {},
    ...outras
  } = mudanca;
  const nova = {
    ...ficha,
    ...outras,
    atributos: { ...ficha.atributos, ...digitados },
  };
  // A escolha anterior pode estar ausente da Biblioteca; uma nova, não.
  const foraDela = (tipo: TipoDoDnd5e, id: string | null, antes: string | null) =>
    id !== null && id !== antes && biblioteca.conteudo(id)?.tipo !== tipo;
  if (
    foraDela("raca", nova.raca, ficha.raca) ||
    foraDela("sub-raca", nova.subRaca, ficha.subRaca) ||
    foraDela("classe", nova.classe, ficha.classe) ||
    foraDela("antecedente", nova.antecedente, ficha.antecedente)
  ) {
    return foraDaBiblioteca;
  }
  const trocouDeRaca = nova.raca !== ficha.raca;
  if (trocouDeRaca && !mudanca.subRaca) nova.subRaca = null;
  const conferir = trocouDeRaca || nova.subRaca !== ficha.subRaca;
  if (conferir && nova.subRaca !== null && !acharItens(nova, biblioteca).subRaca) {
    return subRacaDeOutra;
  }
  if (problemasDe(ouNada(nivel), nova.nivel).length > 0) return nivelInvalido;
  const errado = chavesDe(atributos).find(
    (atributo) => problemasDe(ouNada(valorDeAtributo), nova.atributos[atributo]).length > 0,
  );
  if (errado) {
    return falha(
      "dados-invalidos",
      `${atributos[errado]} deve ser um número inteiro de 1 a ${MAXIMO_DE_UM_ATRIBUTO}.`,
    );
  }
  let mudada: FichaMudada =
    subclasse === undefined
      ? { ok: true, ficha: nova }
      : escolherSubclasse(nova, subclasse, biblioteca);
  if (mudada.ok) {
    const itens = acharItens(mudada.ficha, biblioteca);
    mudada = ligarOpcionais(mudada.ficha, caracteristicasOpcionais, itens, biblioteca);
  }
  for (const decisao of decisoes) {
    if (!mudada.ok) break;
    mudada = decidir(mudada.ficha, decisao, biblioteca);
  }
  if (mudada.ok) mudada = mudarMagias(mudada.ficha, magias, biblioteca);
  return mudada.ok ? fixarValores(mudada.ficha, fixados, biblioteca) : mudada;
}

function fixarValores(
  ficha: FichaCompleta,
  mudancas: NonNullable<MudancaDaFichaCompleta["fixados"]>,
  biblioteca: BibliotecaDaFicha,
): FichaMudada {
  const fixados = { ...ficha.fixados };
  const novos: [string, number][] = [];
  for (const [chave, valor] of Object.entries(mudancas)) {
    if (valor === null) delete fixados[chave];
    else novos.push([chave, valor]);
  }
  if (novos.length > 0) {
    const valores = listarValores(montarFicha(ficha, biblioteca).calcular());
    for (const [chave, valor] of novos) {
      const daFicha = valores.find((outro) => outro.chave === chave);
      if (!daFicha) return semEsseValor;
      const problema = problemaDoFixado(valoresFixaveis, chave, valor);
      if (problema) return falha("dados-invalidos", `“${daFicha.rotulo}” ${problema}.`);
      // Sem isto, -0 apareceria com o sinal.
      fixados[chave] = valor + 0;
    }
  }
  return { ok: true, ficha: { ...ficha, fixados } };
}

function decidir(
  ficha: FichaCompleta,
  { origem, chave, nivel, vez, linha, opcoes }: Decisao,
  biblioteca: BibliotecaDaFicha,
): FichaMudada {
  const alvo = { origem, chave, nivel, vez, ...(linha !== undefined && { linha }) };
  const { escolhas } = reunirEfeitos(ficha, acharItens(ficha, biblioteca), biblioteca);
  const escolha = escolhas.find((outra) => ehOAlvo(outra.alvo, alvo));
  if (!escolha) {
    // Uma que nenhum item pede mais só pode ser retirada.
    const outras = ficha.decisoes.filter((outra) => !ehOAlvo(outra, alvo));
    const retira = opcoes.length === 0 && outras.length < ficha.decisoes.length;
    return retira ? { ok: true, ficha: { ...ficha, decisoes: outras } } : semEssaEscolha;
  }
  const { quantidade, nome } = escolha.escolha;
  if (opcoes.length > quantidade) {
    return falha("dados-invalidos", `A escolha “${nome}” pede ${quantidade}.`);
  }
  const antes = escolha.lugares.map(({ opcao }) => opcao);
  // A que já estava pode não servir mais; uma nova, não.
  const fora = opcoes.some(
    (opcao) => opcao !== null && !antes.includes(opcao) && !ehOpcaoDe(escolha, opcao, biblioteca),
  );
  if (fora) return falha("dados-invalidos", `A opção escolhida não está entre as opções de “${nome}”.`);
  const preenchidas = opcoes.slice(0, opcoes.findLastIndex((opcao) => opcao !== null) + 1);
  const nova = preenchidas.length > 0 ? [{ ...alvo, opcoes: preenchidas }] : [];
  const outras = ficha.decisoes.filter((outra) => !ehOAlvo(outra, alvo));
  return { ok: true, ficha: { ...ficha, decisoes: [...outras, ...nova] } };
}

function escolherSubclasse(
  ficha: FichaCompleta,
  subclasse: string | null,
  biblioteca: BibliotecaDaFicha,
): FichaMudada {
  const { classe, subclasses } = ficha;
  if (subclasse === subclasseEscolhida(ficha)) return { ok: true, ficha };
  if (classe === null) return faltaAClasse;
  if (subclasse === null) {
    const { [classe]: _retirada, ...outras } = subclasses;
    return { ok: true, ficha: { ...ficha, subclasses: outras } };
  }
  const item = biblioteca.conteudo(subclasse);
  if (item?.tipo !== "subclasse") return foraDaBiblioteca;
  if (!ehDaClasse(item, classe)) return subclasseDeOutra;
  const nova = { ...ficha, subclasses: { ...subclasses, [classe]: subclasse } };
  const { classe: daFicha, subclasse: emVigor } = acharItens(nova, biblioteca);
  if (daFicha && !emVigor) {
    return falha(
      "dados-invalidos",
      `${daFicha.nome} só escolhe a subclasse no ${nivelDaSubclasse(daFicha)}º nível.`,
    );
  }
  return { ok: true, ficha: nova };
}

const foraDaBiblioteca = falha("item-nao-encontrado", "Este item não está mais na Biblioteca.");
const subRacaDeOutra = falha("dados-invalidos", "Esta sub-raça não é da raça escolhida.");
const semEsseValor = falha("dados-invalidos", "Este Personagem não tem este valor na Ficha.");
const semEssaEscolha = falha("dados-invalidos", "Este Personagem não tem esta escolha.");
const subclasseDeOutra = falha("dados-invalidos", "Esta subclasse não é da classe escolhida.");
const faltaAClasse = falha("dados-invalidos", "Escolha antes a classe.");
const nivelInvalido = falha(
  "dados-invalidos",
  `O nível deve ser um número inteiro de 1 a ${NIVEL_MAXIMO}.`,
);
