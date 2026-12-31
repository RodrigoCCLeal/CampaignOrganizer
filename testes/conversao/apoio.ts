import {
  criarConversao,
  type Arquivos,
  type Conversao,
  type Livro,
  type SistemaDosLivros,
} from "../../ferramentas/conversao";
import { paragrafo, type Objeto } from "../regras/apoio-da-biblioteca";

/** A pasta de trabalho, em memória. Sobrevive à ferramenta, como o disco entre duas sessões. */
export class ArquivosEmMemoria implements Arquivos {
  readonly #conteudos = new Map<string, string>();

  ler(caminho: string): string | null {
    return this.#conteudos.get(caminho) ?? null;
  }

  gravar(caminho: string, conteudo: string): void {
    this.#conteudos.set(caminho, conteudo);
  }

  /** O que o agente escreve à mão. */
  escrever(caminho: string, valor: unknown): void {
    this.gravar(caminho, JSON.stringify(valor));
  }

  json(caminho: string): unknown {
    return JSON.parse(this.ler(caminho) ?? "null");
  }

  get caminhos(): readonly string[] {
    return [...this.#conteudos.keys()].sort();
  }
}

/** O do aplicativo, com o id de verdade. */
const conhecido: SistemaDosLivros = {
  id: "dnd5e-2014",
  nome: "Sistema Conhecido",
  glossario: "glossario.json",
  livroDeReferencia: "manual",
  medidasEmPes: true,
};

/** Um que o aplicativo ainda não tem. */
const futuro: SistemaDosLivros = {
  id: "futuro",
  nome: "Sistema Futuro",
  glossario: "glossario-futuro.json",
  livroDeReferencia: "basico-futuro",
  medidasEmPes: false,
};

/** O livro do glossário. A capa é a página 1 do PDF; a 2ª já é a página 1 impressa. */
export const manual: Livro = {
  id: "manual",
  titulo: "Manual de Teste",
  sistema: conhecido.id,
  pdf: "manual.pdf",
  publicadoEm: "2014-08-19",
  idioma: "pt",
  deslocamento: 1,
};

export const suplemento: Livro = {
  id: "suplemento",
  titulo: "Test Supplement",
  sistema: conhecido.id,
  pdf: "supplement.pdf",
  publicadoEm: "2017-11-21",
  idioma: "en",
  deslocamento: 0,
};

/** Traduzido por outra pessoa, com outros termos. */
export const traduzido: Livro = { ...manual, id: "traduzido", titulo: "Livro Traduzido", publicadoEm: "2020-11-17" };

export const automatico: Livro = {
  ...manual,
  id: "automatico",
  titulo: "Tradução Automática",
  publicadoEm: "2021-10-26",
  traducaoAutomatica: true,
};

/** Do outro Sistema, com o mais antigo de todos. O de referência está em inglês. */
const futuros: readonly Livro[] = [
  { ...suplemento, id: "basico-futuro", titulo: "Future Rulebook", sistema: futuro.id },
  { ...manual, id: "antigo-futuro", titulo: "Futuro Antigo", sistema: futuro.id, publicadoEm: "2001-01-01" },
];

/** Um livro em dois PDFs, que viram um Pacote só. */
const partes: readonly Livro[] = ["um", "dois"].map((parte) => ({
  ...manual,
  id: `parte-${parte}`,
  titulo: `Obra Partida: ${parte}`,
  pdf: `${parte}.pdf`,
}));

/** Outra sessão é chamar isto de novo com os mesmos arquivos. */
export function abrir(
  arquivos: ArquivosEmMemoria,
  pacotesDoAplicativo: readonly string[] = [],
  livroDeReferencia = conhecido.livroDeReferencia,
): Conversao {
  return criarConversao({
    arquivos,
    livros: [manual, suplemento, traduzido, automatico, ...partes, ...futuros],
    sistemas: [{ ...conhecido, livroDeReferencia }, futuro],
    reunioes: [
      {
        id: "obra",
        titulo: "Obra Partida",
        sistema: conhecido.id,
        publicadoEm: manual.publicadoEm,
        partes: partes.map(({ id }) => id),
      },
    ],
    pacotesDoAplicativo,
    agora: () => new Date("2026-01-02T03:04:05Z"),
  });
}

/** As páginas do PDF, uma por texto; a primeira é a capa. */
export function paginas(...textos: string[]) {
  return textos.map((texto, indice) => ({
    pdf: indice + 1,
    impresso: indice === 0 ? null : indice,
    linhas: texto.split("\n"),
  }));
}

export function magia(chave: string, nome: string, outros: Objeto = {}, dados: Objeto = {}): Objeto {
  return {
    chave,
    tipo: "magia",
    nome,
    nomeOriginal: maiusculas(chave),
    referencia: { pagina: 1 },
    texto: "Uma luz pequena surge na sua mão.",
    dados: {
      nivel: 1,
      escola: "evocacao",
      ritual: false,
      tempoDeConjuracao: "1 ação",
      alcance: "9 metros",
      componentes: { verbal: true, somatico: false },
      concentracao: false,
      duracao: "Instantânea",
      classes: ["wizard"],
      ...dados,
    },
    ...outros,
  };
}

/** "small-light" → "Small Light". */
export function maiusculas(chave: string): string {
  return chave.replace(/(^|-)(\w)/g, (_, hifen, letra) => (hifen ? " " : "") + letra.toUpperCase());
}

/** O que está escrito em uma página de magia, para o texto dela conferir com `magia`. */
export function paginaDeMagia(...nomes: string[]): string {
  return nomes
    .map((nome) => `${nome.toUpperCase()}\n1 ação\n9 metros\nInstantânea\nUma luz pequena\nsurge na sua mão.`)
    .join("\n");
}

export const esperada = (chave: string, nome: string, pagina: number, outros: Objeto = {}): Objeto => ({
  grupo: "magias",
  tipo: "magia",
  nome,
  nomeOriginal: maiusculas(chave),
  pagina,
  ...outros,
});

export { paragrafo };
