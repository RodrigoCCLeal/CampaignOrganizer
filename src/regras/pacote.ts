import {
  anotar,
  chave,
  data,
  escreverProblema,
  inteiro,
  juntarProblemas,
  objeto,
  texto,
  textoFormatadoSemLinks,
  umDe,
  type Campos,
  type Lugar,
  type Problema,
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

const VERSAO_DO_PACOTE = 1;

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
  const problemas: Problema[] = [];
  regraDoPacote(dados, [], problemas);
  if (problemas.length > 0) return recusar(dados, problemas);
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

function conferirItens(valor: unknown, lugar: Lugar, problemas: Problema[]): void {
  if (!Array.isArray(valor)) return anotar(problemas, lugar, "deve ser uma lista");
  const vistos = new Set<string>();
  valor.forEach((item: unknown, indice) => {
    const lugarDoItem = [...lugar, indice];
    conferirItem(item, lugarDoItem, problemas);
    if (!ehObjeto(item)) return;
    const identidade = `${String(item.tipo)}:${String(item.chave)}`;
    if (vistos.has(identidade)) {
      anotar(problemas, [...lugarDoItem, "chave"], "outro item do mesmo tipo já tem esta chave");
    }
    vistos.add(identidade);
  });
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

const conferirItem = regraDoItem({ referencia: objeto({ pagina: inteiro(1) }) });

export function congelar<T extends object>(dados: T): T {
  for (const valor of Object.values(dados)) {
    if (typeof valor === "object" && valor !== null) congelar(valor);
  }
  return Object.freeze(dados);
}

type Dados = Readonly<Record<string, unknown>>;

function recusar({ nome, itens }: Dados, problemas: readonly Problema[]): Falha {
  const qual = typeof nome === "string" && nome.trim() ? `O Pacote "${nome}"` : "Um Pacote";
  const escritos = problemas.map((problema) => escreverNoPacote(problema, itens));
  return falha("pacote-invalido", `${qual} não foi carregado. ${juntarProblemas(escritos)}.`);
}

/** Diz também qual é o item, pela posição e pelo nome. */
function escreverNoPacote({ lugar, texto }: Problema, itens: unknown): string {
  const [campo, indice, ...resto] = lugar;
  if (campo !== "itens" || typeof indice !== "number") return escreverProblema({ lugar, texto });
  const item: unknown = Array.isArray(itens) ? itens[indice] : undefined;
  const nome = ehObjeto(item) && typeof item.nome === "string" ? ` (${item.nome})` : "";
  return `item ${indice + 1}${nome}: ${escreverProblema({ lugar: resto, texto })}`;
}
