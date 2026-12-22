import {
  anotar,
  chave,
  data,
  dentro,
  inteiro,
  objeto,
  texto,
  textoFormatadoSemLinks,
  umDe,
  type Regra,
} from "./esquema";
import { ehObjeto, interpretar } from "./formato";
import { falha, type Falha } from "./resultado";
import { sistemas } from "./sistemas";
import {
  ehTipoDaBiblioteca,
  regraDosDados,
  temTexto,
  tiposDaBiblioteca,
  type ItemDoPacote,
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

const VERSAO_DO_PACOTE = 1;
const MAXIMO_DE_PROBLEMAS_NA_MENSAGEM = 3;

/** Um Pacote com qualquer problema é recusado inteiro. O que é aceito não muda mais. */
export function lerPacote(
  conteudo: string,
): { readonly ok: true; readonly pacote: Pacote } | Falha {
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

  const { versaoDoFormato: _, ...dados } = lido.conteudo;
  const problemas: string[] = [];
  regraDoPacote(dados, "", problemas);
  if (problemas.length > 0) return recusar(dados.nome, problemas);
  return { ok: true, pacote: congelar(dados) as unknown as Pacote };
}

const regraDoPacote = objeto(
  {
    id: chave,
    nome: texto,
    versao: inteiro(1),
    sistema: umDe(sistemas.map(({ id }) => id)),
    livro: texto,
    publicadoEm: data,
    itens: conferirItens,
  },
  { atribuicao: texto },
);

function conferirItens(valor: unknown, lugar: string, problemas: string[]): void {
  if (!Array.isArray(valor)) return anotar(problemas, lugar, "deve ser uma lista");
  const vistos = new Set<string>();
  valor.forEach((item: unknown, indice) => {
    const nome = ehObjeto(item) && typeof item.nome === "string" ? ` (${item.nome})` : "";
    const lugarDoItem = `item ${indice + 1}${nome}: `;
    conferirItem(item, lugarDoItem, problemas);
    if (!ehObjeto(item)) return;
    const identidade = `${String(item.tipo)}:${String(item.chave)}`;
    if (vistos.has(identidade)) {
      anotar(problemas, dentro(lugarDoItem, "chave"), "outro item do mesmo tipo já tem esta chave");
    }
    vistos.add(identidade);
  });
}

const conferirItem: Regra = (item, lugar, problemas) => {
  const antes = problemas.length;
  const tipo = ehObjeto(item) ? item.tipo : undefined;
  objeto({
    chave,
    tipo: umDe(tiposDaBiblioteca),
    nome: texto,
    nomeOriginal: texto,
    referencia: objeto({ pagina: inteiro(1) }),
    texto: textoFormatadoSemLinks,
    // Sem o tipo, não há como conferir os dados, e o problema a mostrar é o do tipo.
    dados: ehTipoDaBiblioteca(tipo) ? regraDosDados(tipo) : () => undefined,
  })(item, lugar, problemas);
  if (problemas.length === antes && !temTexto(item as ItemDoPacote)) {
    anotar(problemas, dentro(lugar, "texto"), "o item não tem nenhum texto");
  }
};

function congelar<T extends object>(dados: T): T {
  for (const valor of Object.values(dados)) {
    if (typeof valor === "object" && valor !== null) congelar(valor);
  }
  return Object.freeze(dados);
}

function recusar(nome: unknown, problemas: readonly string[]): Falha {
  const qual = typeof nome === "string" && nome.trim() ? `O Pacote "${nome}"` : "Um Pacote";
  const mostrados = problemas.slice(0, MAXIMO_DE_PROBLEMAS_NA_MENSAGEM).join("; ");
  const resto = problemas.length - MAXIMO_DE_PROBLEMAS_NA_MENSAGEM;
  const mais = resto > 0 ? `; e mais ${resto} ${resto === 1 ? "problema" : "problemas"}` : "";
  return falha("pacote-invalido", `${qual} não foi carregado. ${mostrados}${mais}.`);
}
