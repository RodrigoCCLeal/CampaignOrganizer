import {
  anotar,
  chave,
  data,
  escreverProblema,
  inteiro,
  juntarProblemas,
  objeto,
  problemasDe,
  texto,
  textoFormatadoSemLinks,
  umDe,
  type Campos,
  type Lugar,
  type Problema,
  type Regra,
} from "./esquema";
import {
  ehTipoDe,
  tipoDeItem,
  tiposDe,
  type BibliotecaDoSistema,
} from "./definicao-de-sistema";
import { ehObjeto, interpretar } from "./formato";
import { congelar } from "./imutavel";
import { temNiveisDemais } from "./json";
import { falha, type Falha } from "./resultado";
import { acharDefinicao, sistemas } from "./sistemas";
import { temConteudo } from "./texto-formatado";
import { itensCitadosEm, PREFIXO_DO_PROPRIO, type ItemGuardado } from "./tipos-da-biblioteca";

/** Um item do Conteúdo base como vai no arquivo. */
interface ItemDoPacote extends ItemGuardado {
  /** Com o livro do Pacote, forma a Referência. */
  readonly referencia: { readonly pagina: number };
}

/** Conteúdo base de uma mesma origem, em um arquivo só. */
export interface Pacote {
  /** Não muda entre as versões do mesmo Pacote. */
  readonly id: string;
  readonly nome: string;
  /** Cresce a cada correção do Pacote. */
  readonly versao: number;
  readonly sistema: string;
  /** Vários Pacotes podem ser do mesmo livro. */
  readonly livro: string;
  /** Data de publicação do livro, como "2014-08-19". */
  readonly publicadoEm: string;
  /** O que a licença do conteúdo exige que o aplicativo mostre. */
  readonly atribuicao?: string;
  readonly itens: readonly ItemDoPacote[];
}

export type PacoteLido = { readonly ok: true; readonly pacote: Pacote } | Falha;

const VERSAO_DO_PACOTE = 1;

/** Um Pacote com qualquer problema é recusado inteiro. O que é aceito não muda mais. */
export function lerPacote(conteudo: string): PacoteLido {
  const aberto = abrirPacote(conteudo);
  if (!aberto.ok) return aberto;
  const { dados } = aberto;
  const deOutro = recusarSistemaDesconhecido(dados);
  if (deOutro) return deOutro;
  const problemas = problemasDe(regraDoPacote(dados), dados);
  if (problemas.length > 0) return recusar(dados, problemas);
  return { ok: true, pacote: congelar(dados) as unknown as Pacote };
}

export interface ProblemaDoPacote {
  /** A posição do item, a partir de 0; `null` se o problema não é de um deles. */
  readonly item: number | null;
  readonly texto: string;
}

/**
 * Todos os problemas pelos quais `lerPacote` recusaria o Pacote; vazio se ele serve. É para quem o
 * produz: a mensagem de `lerPacote` precisa caber na tela e só traz os primeiros.
 */
export function problemasDoPacote(conteudo: string): readonly ProblemaDoPacote[] {
  const aberto = abrirPacote(conteudo);
  if (!aberto.ok) return [{ item: null, texto: aberto.erro.mensagem }];
  const deOutro = recusarSistemaDesconhecido(aberto.dados);
  if (deOutro) return [{ item: null, texto: deOutro.erro.mensagem }];
  return problemasDe(regraDoPacote(aberto.dados), aberto.dados).map((problema) => {
    const { indice, resto } = separarItem(problema.lugar);
    return { item: indice, texto: escreverProblema({ lugar: resto, texto: problema.texto }) };
  });
}

/** O que os `dados` de um item citam, pelo identificador. Nada, de um Sistema que o aplicativo não conhece. */
export function itensCitadosNosDados(sistema: string, dados: unknown): readonly string[] {
  return itensCitadosEm(dados, acharDefinicao(sistema)?.biblioteca.camposQueCitam ?? {});
}

/** O que diz um Pacote recusado, por qualquer motivo; `null` se nem isso dá para saber. */
export function sistemaDeclarado(conteudo: string): string | null {
  try {
    const dados: unknown = JSON.parse(conteudo);
    if (!ehObjeto(dados) || typeof dados.sistema !== "string") return null;
    return dados.sistema.trim() ? dados.sistema : null;
  } catch {
    return null;
  }
}

/** O conteúdo do arquivo, ainda sem conferir os campos. */
function abrirPacote(conteudo: string): { readonly ok: true; readonly dados: Dados } | Falha {
  const lido = interpretar(conteudo, VERSAO_DO_PACOTE);
  if (lido.situacao === "danificado") {
    return falha("pacote-invalido", "Um Pacote não foi carregado: o arquivo não é um Pacote ou está danificado.");
  }
  if (lido.situacao === "versao-mais-nova") {
    return falha(
      "versao-mais-nova",
      "Um Pacote não foi carregado: ele foi feito para uma versão mais nova do aplicativo.",
    );
  }

  if (temNiveisDemais(lido.conteudo)) {
    return falha(
      "pacote-invalido",
      "Um Pacote não foi carregado: ele tem níveis demais, uns dentro dos outros.",
    );
  }

  const { versaoDoFormato: _, ...dados } = lido.conteudo;
  return { ok: true, dados };
}

/**
 * `null` se o aplicativo o conhece ou se o Pacote não diz qual é, o que já é um problema dos campos.
 * Os outros problemas não interessam: sem as regras do Sistema, não dá para saber quais são.
 */
function recusarSistemaDesconhecido(dados: Dados): Falha | null {
  const { sistema } = dados;
  if (typeof sistema !== "string" || !sistema.trim() || acharDefinicao(sistema)) return null;
  return falha(
    "pacote-invalido",
    `${identificar(dados)} não foi carregado: ele é do Sistema "${cortar(sistema)}", que este aplicativo não conhece.`,
  );
}

/** O identificador nomeia o arquivo do Pacote importado. */
const TAMANHO_MAXIMO_DO_ID = 100;

const chaveDoPacote: Regra = (valor, lugar, problemas) => {
  chave(valor, lugar, problemas);
  if (typeof valor === "string" && valor.length > TAMANHO_MAXIMO_DO_ID) {
    anotar(problemas, lugar, `não pode ter mais de ${TAMANHO_MAXIMO_DO_ID} letras`);
  }
};

/** As regras são as do Sistema que o Pacote declara. */
function regraDoPacote({ sistema }: Dados): Regra {
  const definicao = acharDefinicao(sistema);
  return objeto(
    {
      id: chaveDoPacote,
      nome: texto,
      versao: inteiro(1),
      sistema: umDe(sistemas.map(({ id }) => id)),
      livro: texto,
      publicadoEm: data,
      // Sem o Sistema, não há como conferir os itens, e o problema a mostrar é o dele.
      itens: definicao ? regraDosItens(definicao.biblioteca) : () => undefined,
    },
    { atribuicao: texto },
  );
}

function regraDosItens(biblioteca: BibliotecaDoSistema): Regra {
  const conferirItem = regraDoItem(biblioteca, {
    chave: chaveDeConteudoBase,
    referencia: objeto({ pagina: inteiro(1) }),
  });
  return (valor, lugar, problemas) => {
    if (!Array.isArray(valor)) return anotar(problemas, lugar, "deve ser uma lista");
    const vistos = new Set<string>();
    valor.forEach((item: unknown, indice) => {
      const lugarDoItem = [...lugar, indice];
      conferirItem(item, lugarDoItem, problemas);
      if (!ehObjeto(item)) return;
      const { tipo, chave } = item;
      if (typeof tipo !== "string" || typeof chave !== "string") return;
      const identidade = `${tipo}:${chave}`;
      if (vistos.has(identidade)) {
        anotar(problemas, [...lugarDoItem, "chave"], "outro item do mesmo tipo já tem esta chave");
      }
      vistos.add(identidade);
    });
  };
}

function chaveDeConteudoBase(valor: unknown, lugar: Lugar, problemas: Problema[]): void {
  chave(valor, lugar, problemas);
  if (typeof valor === "string" && valor.startsWith(PREFIXO_DO_PROPRIO)) {
    anotar(problemas, lugar, `não pode começar com "${PREFIXO_DO_PROPRIO}", que é do Conteúdo próprio`);
  }
}

/** Os campos de cada item. `origem` são os que dizem de onde ele veio. */
export function regraDoItem(
  biblioteca: BibliotecaDoSistema,
  origem: Campos,
  opcionais: Campos = {},
): Regra {
  const ehDoSistema = umDe(tiposDe(biblioteca));
  return (item, lugar, problemas) => {
    const antes = problemas.length;
    const nome = ehObjeto(item) ? item.tipo : undefined;
    const tipo = ehTipoDe(biblioteca, nome) ? tipoDeItem(biblioteca, nome) : null;
    objeto(
      {
        chave,
        tipo: ehDoSistema,
        nome: texto,
        nomeOriginal: texto,
        ...origem,
        texto: textoFormatadoSemLinks,
        // Sem o tipo, não há como conferir os dados, e o problema a mostrar é o do tipo.
        dados: tipo ? tipo.regra : () => undefined,
      },
      opcionais,
    )(item, lugar, problemas);
    if (!tipo || problemas.length > antes) return;
    const { texto: escrito, dados } = item as ItemGuardado;
    if (!temConteudo(escrito) && !tipo.temTexto(dados)) {
      anotar(problemas, [...lugar, "texto"], "o item não tem nenhum texto");
    }
  };
}

type Dados = Readonly<Record<string, unknown>>;

function recusar(dados: Dados, problemas: readonly Problema[]): Falha {
  const escritos = problemas.map((problema) => cortar(escreverNoPacote(problema, dados.itens)));
  return falha("pacote-invalido", `${identificar(dados)} não foi carregado. ${juntarProblemas(escritos)}.`);
}

function identificar({ nome }: Dados): string {
  return typeof nome === "string" && nome.trim() ? `O Pacote "${cortar(nome)}"` : "Um Pacote";
}

/** O que vem do arquivo pode ter qualquer tamanho, e a mensagem precisa caber na tela. */
function cortar(texto: string): string {
  return texto.length > 200 ? `${texto.slice(0, 200)}…` : texto;
}

/** Diz também qual é o item, pela posição e pelo nome. */
function escreverNoPacote({ lugar, texto }: Problema, itens: unknown): string {
  const { indice, resto } = separarItem(lugar);
  if (indice === null) return escreverProblema({ lugar, texto });
  const item: unknown = Array.isArray(itens) ? itens[indice] : undefined;
  const nome = ehObjeto(item) && typeof item.nome === "string" ? ` (${cortar(item.nome)})` : "";
  return `item ${indice + 1}${nome}: ${escreverProblema({ lugar: resto, texto })}`;
}

/** O item em que está o lugar, se for o de um, e o resto do caminho dentro dele. */
function separarItem(lugar: Lugar): { readonly indice: number | null; readonly resto: Lugar } {
  const [campo, indice, ...resto] = lugar;
  return campo === "itens" && typeof indice === "number"
    ? { indice, resto }
    : { indice: null, resto: lugar };
}
