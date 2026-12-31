import { itensCitadosNosDados } from "../../src/regras";
import { idDe, type ItemEscrito } from "./itens";
import type { Livro } from "./livros";
import { impressao, type Lote, type Lotes, type SituacaoDoLote } from "./lotes";
import { tiposDeSuspeita, type Suspeita } from "./suspeitas";
import { abrirBiblioteca, livroDoPacote, type ProblemaDoItem } from "./validacao";

export interface Relatorio {
  readonly caminho: string;
  readonly contagem: readonly {
    readonly tipo: string;
    readonly convertidos: number;
    readonly esperados: number;
  }[];
  /** Da lista de esperados. */
  readonly faltando: readonly string[];
  readonly foraDaLista: readonly string[];
  readonly repetidos: readonly string[];
  readonly emOutrosLivros: readonly {
    readonly item: string;
    readonly livros: readonly string[];
    /** O livro de onde vem a versão que o app mostra. */
    readonly vale: string;
  }[];
  /** Nem sempre são erros: o item citado pode estar em um lote ou livro por converter. */
  readonly citacoesSemItem: readonly { readonly citado: string; readonly por: readonly string[] }[];
  readonly problemas: readonly ProblemaDoItem[];
  readonly suspeitas: readonly Suspeita[];
  /** Para uma pessoa conferir com o livro. */
  readonly amostra: readonly ItemDaAmostra[];
}

export interface ItemDaAmostra {
  readonly item: string;
  readonly nome: string;
  readonly pagina: number;
  readonly pdf: number;
}

export interface OpcoesDoRelatorio {
  /** Outro número sorteia outra amostra. */
  readonly sorteio?: number;
}

/** Um livro com o que já foi convertido dele. */
export interface LivroConvertido {
  readonly livro: Livro;
  readonly itens: readonly ItemEscrito[];
}

const MENOR_AMOSTRA = 5;
const PARTE_DA_AMOSTRA = 0.1;

export interface PartesDoRelatorio {
  readonly livro: Livro;
  readonly lotes: Lotes;
  /** Todos os do mesmo Sistema, inclusive este. */
  readonly convertidos: readonly LivroConvertido[];
  readonly pacotesDoAplicativo: readonly string[];
  readonly problemas: readonly ProblemaDoItem[];
  readonly suspeitas: readonly Suspeita[];
  readonly sorteio: number;
}

export async function montarRelatorio(partes: PartesDoRelatorio): Promise<Relatorio> {
  const { livro, lotes, convertidos, pacotesDoAplicativo, problemas, suspeitas, sorteio } = partes;
  const porLote = lotes.lista.map(({ id }) => ({ lote: id, itens: lotes.itens(id) }));
  const itens = porLote.flatMap((lote) => lote.itens);
  const escritos = new Set(itens.map(idDe));
  const esperados = new Set(lotes.esperados.map(({ id }) => id));

  const biblioteca = await abrirBiblioteca(livro.sistema, convertidos, pacotesDoAplicativo);
  const doApp = pacotesDoAplicativo.map(livroDoPacote).filter(({ sistema }) => sistema === livro.sistema);
  const emLivros = Map.groupBy(
    [...convertidos.map(({ livro: { titulo }, itens: deles }) => ({ titulo, itens: deles })), ...doApp].flatMap(
      ({ titulo, itens: deles }) => [...new Set(deles.map(idDe))].map((id) => ({ id, titulo })),
    ),
    ({ id }) => id,
  );

  const citacoes = Map.groupBy(
    itens.flatMap((item) =>
      [...new Set(itensCitadosNosDados(livro.sistema, item.dados))].map((citado) => ({ citado, por: idDe(item) })),
    ),
    ({ citado }) => citado,
  );

  return {
    caminho: `${livro.id}/relatorio.md`,
    contagem: contar(lotes, escritos),
    faltando: [...esperados].filter((id) => !escritos.has(id)).sort(),
    foraDaLista: [...escritos].filter((id) => !esperados.has(id)).sort(),
    repetidos: [...repetidosPorChave(porLote), ...repetidosPorNome(itens)],
    emOutrosLivros: [...escritos].flatMap((item) => {
      const livros = (emLivros.get(item) ?? []).map(({ titulo }) => titulo);
      if (livros.length < 2) return [];
      return [{ item, livros, vale: biblioteca.itemDaBiblioteca(item)?.livro ?? "nenhum: tem problemas" }];
    }),
    citacoesSemItem: [...citacoes]
      .filter(([citado]) => !emLivros.has(citado))
      .map(([citado, quem]) => ({ citado, por: quem.map(({ por }) => por) })),
    problemas,
    suspeitas,
    amostra: sortear(itens, livro, sorteio),
  };
}

function contar(lotes: Lotes, escritos: ReadonlySet<string>): Relatorio["contagem"] {
  return [...Map.groupBy(lotes.esperados, ({ tipo }) => tipo)].map(([tipo, deles]) => ({
    tipo,
    convertidos: deles.filter(({ id }) => escritos.has(id)).length,
    esperados: deles.length,
  }));
}

function repetidosPorChave(
  porLote: readonly { readonly lote: string; readonly itens: readonly ItemEscrito[] }[],
): string[] {
  const lugares = Map.groupBy(
    porLote.flatMap(({ lote, itens }) => itens.map((item) => ({ id: idDe(item), lote }))),
    ({ id }) => id,
  );
  return [...lugares].flatMap(([id, onde]) => {
    if (onde.length === 1) return [];
    const lotes = [...new Set(onde.map(({ lote }) => lote))].join(" e ");
    return [`${id} está ${onde.length} vezes: em ${lotes}`];
  });
}

function repetidosPorNome(itens: readonly ItemEscrito[]): string[] {
  return [...Map.groupBy(itens, ({ tipo, nome }) => `${String(tipo)} ${String(nome).toLowerCase()}`).values()].flatMap(
    (iguais) => {
      const ids = [...new Set(iguais.map(idDe))];
      return ids.length > 1 ? [`“${String(iguais[0]!.nome)}” é o nome de ${ids.join(" e ")}`] : [];
    },
  );
}

/** Pela impressão de cada item, e não ao acaso: a mesma amostra pode ser conferida em duas sessões. */
function sortear(itens: readonly ItemEscrito[], livro: Livro, sorteio: number): readonly ItemDaAmostra[] {
  const quantos = Math.max(MENOR_AMOSTRA, Math.ceil(itens.length * PARTE_DA_AMOSTRA));
  return itens
    .map((item) => ({ item, ordem: impressao(`${sorteio} ${livro.id} ${idDe(item)}`) }))
    .sort((a, b) => a.ordem.localeCompare(b.ordem))
    .slice(0, quantos)
    .map(({ item }) => {
      const pagina = Number((item.referencia as { pagina?: unknown } | undefined)?.pagina);
      return { item: idDe(item), nome: String(item.nome), pagina, pdf: pagina + livro.deslocamento };
    })
    .sort((a, b) => a.pagina - b.pagina);
}

const situacoes: Readonly<Record<SituacaoDoLote, string>> = {
  "a-fazer": "a fazer",
  "em-andamento": "em andamento",
  pronto: "pronto",
  "itens-mudaram": "os itens mudaram depois de concluído",
  "texto-mudou": "o texto do livro mudou depois de concluído",
};

export function descreverLote({ id, situacao, convertidos, itens, de, ate }: Lote): string {
  return `${id}: ${convertidos} de ${itens.length}, páginas ${de} a ${ate}, ${situacoes[situacao]}`;
}

export function descreverSuspeita({ id, item, tipo, texto }: Suspeita): string {
  return `${id} ${item}: ${tiposDeSuspeita[tipo].toLowerCase()}: ${texto}`;
}

export function escreverRelatorio(
  relatorio: Relatorio,
  { livro, lotes }: Pick<PartesDoRelatorio, "livro" | "lotes">,
  aceitas: readonly { readonly item: string; readonly texto: string; readonly motivo: string }[],
): string {
  const secao = (titulo: string, linhas: readonly string[]) => [
    `## ${titulo} (${linhas.length})`,
    "",
    ...(linhas.length === 0 ? ["Nada."] : linhas.map((linha) => `- ${linha.replaceAll("\n", " ")}`)),
    "",
  ];
  const { correcoes } = lotes.paginas;
  const linhas = [
    `# Relatório: ${livro.titulo}`,
    "",
    ...relatorio.contagem.map(
      ({ tipo, convertidos, esperados }) => `- ${tipo}: ${convertidos} de ${esperados}`,
    ),
    "",
    ...secao("Lotes", lotes.lista.map(descreverLote)),
    ...secao("Itens da lista ainda sem lote", lotes.semLote.map(({ id }) => id)),
    ...secao("Faltando", relatorio.faltando),
    ...secao("Fora da lista de esperados", relatorio.foraDaLista),
    ...secao("Repetidos no livro", relatorio.repetidos),
    ...secao(
      "Também em outros livros",
      relatorio.emOutrosLivros.map(({ item, livros, vale }) => `${item}: ${livros.join(", ")}. Vale: ${vale}`),
    ),
    ...secao(
      "Problemas",
      relatorio.problemas.map(({ item, texto }) => `${item ?? "Pacote"}: ${texto}`),
    ),
    ...secao(
      "Suspeitas",
      relatorio.suspeitas.map(descreverSuspeita),
    ),
    ...secao("Suspeitas aceitas", aceitas.map(({ item, texto, motivo }) => `${item}: ${texto}. Motivo: ${motivo}`)),
    ...secao(
      "Citações de itens que ainda não existem",
      relatorio.citacoesSemItem.map(({ citado, por }) => `${citado}, por ${por.join(", ")}`),
    ),
    ...secao(
      "Correções anotadas",
      correcoes.map(({ pagina, trecho, correto, motivo, problema }) => {
        const estado = problema ? ` NÃO APLICADA: ${problema}.` : "";
        return `página ${pagina}: “${trecho}” → “${correto}”. ${motivo}${estado}`;
      }),
    ),
    ...secao(
      "Amostra para conferir com o livro",
      relatorio.amostra.map(
        ({ item, nome, pagina, pdf }) => `[ ] ${nome} (${item}): página ${pagina} (PDF ${pdf})`,
      ),
    ),
  ];
  return linhas.join("\n");
}
