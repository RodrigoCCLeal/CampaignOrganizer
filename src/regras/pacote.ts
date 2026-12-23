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
import { ehObjeto, interpretar } from "./formato";
import { congelar } from "./imutavel";
import { temNiveisDemais } from "./json";
import { falha, type Falha } from "./resultado";
import { sistemas } from "./sistemas";
import {
  chaveNaBiblioteca,
  ehTipoDaBiblioteca,
  regraDosDados,
  temTexto,
  tiposDaBiblioteca,
  type ItemDoPacote,
  type ItemGuardado,
} from "./tipos-da-biblioteca";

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
  const problemas = problemasDe(regraDoPacote, dados);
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
  return problemasDe(regraDoPacote, aberto.dados).map((problema) => {
    const { indice, resto } = separarItem(problema.lugar);
    return { item: indice, texto: escreverProblema({ lugar: resto, texto: problema.texto }) };
  });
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

/** O identificador nomeia o arquivo do Pacote importado. */
const TAMANHO_MAXIMO_DO_ID = 100;

const chaveDoPacote: Regra = (valor, lugar, problemas) => {
  chave(valor, lugar, problemas);
  if (typeof valor === "string" && valor.length > TAMANHO_MAXIMO_DO_ID) {
    anotar(problemas, lugar, `não pode ter mais de ${TAMANHO_MAXIMO_DO_ID} letras`);
  }
};

const regraDoPacote = objeto(
  {
    id: chaveDoPacote,
    nome: texto,
    versao: inteiro(1),
    sistema: umDe(sistemas.map(({ id }) => id)),
    livro: texto,
    publicadoEm: data,
    itens: conferirItens,
  },
  { atribuicao: texto },
);

function conferirItens(valor: unknown, lugar: Lugar, problemas: Problema[]): void {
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
}

/** As chaves do Conteúdo próprio começam assim, e nenhum item de Pacote pode ter uma. */
export const PREFIXO_DO_PROPRIO = "proprio-";

/** Pelo identificador, mesmo que o item não esteja na Biblioteca. */
export function ehDeConteudoProprio(id: string): boolean {
  return ehChaveGerada(chaveNaBiblioteca(id) ?? "");
}

/**
 * Se foi o aplicativo que a criou, para um item ou para algo dentro dele. A de um Pacote é o nome
 * em inglês, que ainda diz algo a quem a lê; esta, não.
 */
export function ehChaveGerada(chave: string): boolean {
  return chave.startsWith(PREFIXO_DO_PROPRIO);
}

function chaveDeConteudoBase(valor: unknown, lugar: Lugar, problemas: Problema[]): void {
  chave(valor, lugar, problemas);
  if (typeof valor === "string" && valor.startsWith(PREFIXO_DO_PROPRIO)) {
    anotar(problemas, lugar, `não pode começar com "${PREFIXO_DO_PROPRIO}", que é do Conteúdo próprio`);
  }
}

/** Os campos de cada item. `origem` são os que dizem de onde ele veio. */
export function regraDoItem(origem: Campos, opcionais: Campos = {}): Regra {
  return (item, lugar, problemas) => {
    const antes = problemas.length;
    const tipo = ehObjeto(item) ? item.tipo : undefined;
    objeto(
      {
        chave,
        tipo: umDe(tiposDaBiblioteca),
        nome: texto,
        nomeOriginal: texto,
        ...origem,
        texto: textoFormatadoSemLinks,
        // Sem o tipo, não há como conferir os dados, e o problema a mostrar é o do tipo.
        dados: ehTipoDaBiblioteca(tipo) ? regraDosDados(tipo) : () => undefined,
      },
      opcionais,
    )(item, lugar, problemas);
    if (problemas.length === antes && !temTexto(item as ItemGuardado)) {
      anotar(problemas, [...lugar, "texto"], "o item não tem nenhum texto");
    }
  };
}

const conferirItem = regraDoItem({
  chave: chaveDeConteudoBase,
  referencia: objeto({ pagina: inteiro(1) }),
});

type Dados = Readonly<Record<string, unknown>>;

function recusar({ nome, itens }: Dados, problemas: readonly Problema[]): Falha {
  const qual = typeof nome === "string" && nome.trim() ? `O Pacote "${cortar(nome)}"` : "Um Pacote";
  const escritos = problemas.map((problema) => cortar(escreverNoPacote(problema, itens)));
  return falha("pacote-invalido", `${qual} não foi carregado. ${juntarProblemas(escritos)}.`);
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
