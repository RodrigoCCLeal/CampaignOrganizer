/**
 * Transforma os livros do Mestre em Pacotes, em lotes que podem ser interrompidos e retomados.
 * O uso está em docs/conversao-dos-livros.md. Aqui não há acesso a disco nem a PDF: quem chama
 * (`principal.mjs` ou um teste) entrega os arquivos.
 */
import { sistemas as sistemasDoAplicativo } from "../../src/regras";
import { ErroDeConversao, gravarJson, lerLista, type Arquivos } from "./arquivos";
import { Glossario, type TermoDoLote } from "./glossario";
import { idDe, type ItemEscrito } from "./itens";
import type { Livro, Reuniao } from "./livros";
import { Lotes, mudouDepoisDePronto, paginasDoLote, type LimitesDoLote, type Lote } from "./lotes";
import {
  Paginas,
  type ConferenciaDasPaginas,
  type CorrecaoConferida,
  type PaginaExtraida,
} from "./paginas";
import { lerReconhecida, type PaginaReconhecida } from "./reconhecimento";
import {
  escreverRelatorio,
  montarRelatorio,
  type OpcoesDoRelatorio,
  type Relatorio,
} from "./relatorio";
import type { SistemaDosLivros } from "./sistemas";
import { suspeitasDoItem, type Suspeita } from "./suspeitas";
import { TextoDoLivro } from "./texto-do-livro";
import {
  caminhoDoPacote,
  caminhoParaImportar,
  escreverPacote,
  lerNaBiblioteca,
  problemasDosItens,
  versaoDoPacote,
  type ProblemaDoItem,
} from "./validacao";

export { ErroDeConversao, type Arquivos } from "./arquivos";
export { livros, reunioes, type Livro, type Reuniao } from "./livros";
export { type LinhaReconhecida, type PaginaReconhecida } from "./reconhecimento";
export { descreverLote, descreverSuspeita } from "./relatorio";
export { sistemasDosLivros, type SistemaDosLivros } from "./sistemas";

export interface PortasDaConversao {
  readonly arquivos: Arquivos;
  readonly livros: readonly Livro[];
  /** Os livros que estão em mais de um PDF. */
  readonly reunioes: readonly Reuniao[];
  /** Os dos livros e das reuniões. O app pode ainda não ter todos. */
  readonly sistemas: readonly SistemaDosLivros[];
  /** O texto dos Pacotes que acompanham o app. */
  readonly pacotesDoAplicativo: readonly string[];
  readonly agora: () => Date;
}

/** O que a conferência de um lote achou. */
export interface ConferenciaDoLote {
  readonly faltando: readonly string[];
  /** O que faria o app recusar o Pacote, e as correções que não se aplicam às páginas do lote. */
  readonly problemas: readonly ProblemaDoItem[];
  /** O que o app aceitaria, mas pode estar errado, sem as já aceitas. Só dos itens sem problemas. */
  readonly suspeitas: readonly Suspeita[];
}

/** Uma suspeita que alguém conferiu e está certa como está. */
export interface SuspeitaAceita {
  readonly suspeita: string;
  readonly item: string;
  readonly texto: string;
  readonly motivo: string;
}

export interface PacoteJuntado {
  readonly caminho: string;
  readonly versao: number;
  readonly itens: number;
  /** Falso se já havia um Pacote igual. */
  readonly mudou: boolean;
  /** Os lotes que ainda não entraram, com o livro à frente se o Pacote reúne vários. */
  readonly porFazer: readonly string[];
}

export type Conversao = ReturnType<typeof criarConversao>;

function correcoesPerdidas(lotes: Lotes, lote: Lote): readonly ProblemaDoItem[] {
  const paginas = new Set(paginasDoLote(lote));
  return lotes.paginas.correcoes
    .filter(({ pagina, problema }) => problema !== null && paginas.has(pagina))
    .map(({ pagina, trecho, problema }) => ({
      item: null,
      texto: `a correção de “${trecho}”, na página ${pagina}, não foi aplicada: ${problema}`,
    }));
}

export function criarConversao(portas: PortasDaConversao) {
  const { arquivos, livros, reunioes } = portas;

  const livroDe = (id: string): Livro => {
    const livro = livros.find((outro) => outro.id === id);
    if (livro) return livro;
    throw new ErroDeConversao(
      `Não há o livro “${id}”. Os livros são: ${livros.map((outro) => outro.id).join(", ")}.`,
    );
  };
  const paginasDe = (id: string) => new Paginas(arquivos, livroDe(id));
  const lotesDe = (id: string) => new Lotes(arquivos, livroDe(id));

  const sistemaDe = ({ sistema }: Livro | Reuniao) => portas.sistemas.find(({ id }) => id === sistema)!;
  const lerGlossario = (livro: Livro) => new Glossario(arquivos, livros, sistemaDe(livro));

  /** Por que os itens do livro ainda não podem ser conferidos; `null` se o app já tem o Sistema. */
  const faltaDoSistema = (livro: Livro | Reuniao): string | null => {
    const { id, nome } = sistemaDe(livro);
    if (sistemasDoAplicativo.some((outro) => outro.id === id)) return null;
    return `o aplicativo ainda não tem o Sistema “${nome}”, que diz como são os itens`;
  };

  const aceitasDe = (id: string) =>
    lerLista<SuspeitaAceita>(arquivos, `${livroDe(id).id}/aceitas.json`, {
      suspeita: "texto",
      item: "texto",
      texto: "texto",
      motivo: "texto",
    });

  const conferir = (idDoLivro: string, lotes: Lotes, lote: Lote): ConferenciaDoLote => {
    const livro = livroDe(idDoLivro);
    const falta = faltaDoSistema(livro);
    if (falta) return { faltando: lote.faltando, problemas: [{ item: null, texto: falta }, ...correcoesPerdidas(lotes, lote)], suspeitas: [] };
    const itens = lotes.itens(lote.id);
    const dosItens = problemasDosItens(livro, itens);
    const recusados = new Set(dosItens.map(({ item }) => item));
    const problemas = [...dosItens, ...correcoesPerdidas(lotes, lote)];
    const aceitas = new Set(aceitasDe(idDoLivro).map(({ suspeita }) => suspeita));
    const glossario = lerGlossario(livro);
    const texto = new TextoDoLivro(lotes.textoCorrido(lote), glossario.uniformizador(livro));
    const { vocabulario } = lotes;
    const aceitaveis = itens.filter((item) => !recusados.has(idDe(item)));
    const suspeitas = aceitaveis.flatMap((item) =>
      suspeitasDoItem(item, {
        livro,
        sistema: sistemaDe(livro),
        lote,
        texto,
        vocabulario,
        glossario,
        esperado: lotes.esperado(idDe(item)),
      }),
    );
    return {
      faltando: lote.faltando,
      problemas,
      suspeitas: suspeitas.filter(({ id }) => !aceitas.has(id)),
    };
  };

  /** Os livros que vão no Pacote: o próprio, ou as partes de uma reunião. */
  const partesDe = (id: string): readonly string[] =>
    reunioes.find((reuniao) => reuniao.id === id)?.partes ?? [livroDe(id).id];

  /** Um item que está em dois lotes entra uma vez só. */
  const itensConvertidos = (id: string): readonly ItemEscrito[] => {
    const lotes = lotesDe(id);
    const itens = lotes.lista.flatMap((lote) => lotes.itens(lote.id));
    return [...new Map(itens.map((item) => [idDe(item), item])).values()];
  };

  return {
    guardarTexto(livro: string, paginas: readonly PaginaExtraida[]): void {
      Paginas.guardar(arquivos, livroDe(livro), paginas);
    },
    /** O texto de um livro que é só imagem, lido por OCR. */
    guardarReconhecido(livro: string, paginas: readonly PaginaReconhecida[]): void {
      Paginas.guardar(arquivos, livroDe(livro), paginas.map(lerReconhecida));
    },
    /** `pagina` é a impressa. O texto já vem com as correções anotadas. */
    textoDaPagina: (livro: string, pagina: number): string => paginasDe(livro).texto(pagina),
    conferirPaginas: (livro: string): ConferenciaDasPaginas => paginasDe(livro).conferir(),
    correcoes: (livro: string): readonly CorrecaoConferida[] => paginasDe(livro).correcoes,

    /** Cria lotes para os itens de `esperados.json` que ainda não estão em nenhum. */
    dividir(livro: string, limites?: LimitesDoLote): readonly Lote[] {
      const novos = lotesDe(livro).dividir(limites);
      return lotesDe(livro).lista.filter(({ id }) => novos.includes(id));
    },
    lotes: (livro: string): readonly Lote[] => lotesDe(livro).lista,
    /** Os itens de `esperados.json` que `dividir` ainda não pôs em um lote. */
    semLote: (livro: string): readonly string[] => lotesDe(livro).semLote.map(({ id }) => id),
    /** O primeiro que não está pronto; `null` se todos estão. */
    proximo: (livro: string): Lote | null =>
      lotesDe(livro).lista.find(({ situacao }) => situacao !== "pronto") ?? null,
    textoDoLote(livro: string, lote: string): string {
      const lotes = lotesDe(livro);
      return lotes.texto(lotes.achar(lote));
    },
    /** Os do glossário e os nomes de itens de outros livros que aparecem no texto do lote. */
    termosDoLote(livro: string, lote: string): readonly TermoDoLote[] {
      const lotes = lotesDe(livro);
      return lerGlossario(livroDe(livro)).termosEm(lotes.textoCorrido(lotes.achar(lote)), livroDe(livro));
    },
    /** Os itens escritos, já como vão para o Pacote. */
    itensDoLote: (livro: string, lote: string): readonly ItemEscrito[] => lotesDe(livro).itens(lote),
    conferirLote(livro: string, lote: string): ConferenciaDoLote {
      const lotes = lotesDe(livro);
      return conferir(livro, lotes, lotes.achar(lote));
    },
    /** Confere e, se não houver nada a resolver, registra que o lote está pronto. */
    concluir(livro: string, id: string): ConferenciaDoLote & { readonly concluido: boolean } {
      const lotes = lotesDe(livro);
      const lote = lotes.achar(id);
      const conferencia = conferir(livro, lotes, lote);
      const { faltando, problemas, suspeitas } = conferencia;
      const concluido = faltando.length + problemas.length + suspeitas.length === 0;
      if (concluido) lotes.concluir(lote, portas.agora());
      return { ...conferencia, concluido };
    },

    /** Registra que alguém conferiu a suspeita com o livro e ela está certa como está. */
    aceitar(livro: string, suspeita: string, motivo: string): void {
      if (!motivo.trim()) throw new ErroDeConversao("Escreva o motivo de aceitar a suspeita.");
      const lotes = lotesDe(livro);
      const achada = lotes.lista
        .flatMap((lote) => conferir(livro, lotes, lote).suspeitas)
        .find(({ id }) => id === suspeita);
      if (!achada) throw new ErroDeConversao(`Não há uma suspeita “${suspeita}” em aberto.`);
      const { item, texto } = achada;
      gravarJson(arquivos, `${livro}/aceitas.json`, [...aceitasDe(livro), { suspeita, item, texto, motivo }]);
    },
    aceitas: (livro: string): readonly SuspeitaAceita[] => aceitasDe(livro),

    partesDe,

    /** Junta os lotes prontos no Pacote do livro ou da reunião, se o app o aceitar. */
    async juntar(id: string): Promise<PacoteJuntado> {
      const reuniao = reunioes.find(({ partes }) => partes.includes(id));
      if (reuniao) {
        throw new ErroDeConversao(
          `${livroDe(id).titulo} vai no Pacote de ${reuniao.titulo}: use juntar ${reuniao.id}.`,
        );
      }
      const livro = reunioes.find((outra) => outra.id === id) ?? livroDe(id);
      const falta = faltaDoSistema(livro);
      if (falta) throw new ErroDeConversao(`${livro.titulo} não pode virar um Pacote: ${falta}.`);
      const partes = partesDe(id);
      const todos = partes.flatMap((parte) => {
        const lotes = lotesDe(parte);
        return lotes.lista.map((lote) => ({
          parte,
          lotes,
          lote,
          situacao: lote.situacao,
          nome: partes.length > 1 ? `${parte}/${lote.id}` : lote.id,
        }));
      });
      const mudados = todos.filter(({ situacao }) => mudouDepoisDePronto(situacao));
      if (mudados.length > 0) {
        const quais = mudados.map(({ nome }) => nome).join(", ");
        throw new ErroDeConversao(`Mudou depois de concluído: ${quais}. Confira e conclua de novo.`);
      }
      const prontos = todos.filter(({ situacao }) => situacao === "pronto");
      if (prontos.length === 0) throw new ErroDeConversao(`${livro.titulo} não tem nenhum lote pronto.`);
      // O glossário e os nomes dos outros livros mudam sem o lote mudar.
      const pendentes = prontos.filter(({ parte, lotes, lote }) => {
        const { problemas, suspeitas } = conferir(parte, lotes, lote);
        return problemas.length + suspeitas.length > 0;
      });
      if (pendentes.length > 0) {
        const quais = pendentes.map(({ nome }) => nome).join(", ");
        throw new ErroDeConversao(`Há o que resolver em lotes prontos: ${quais}. Confira cada um.`);
      }
      const itens = prontos.flatMap(({ lotes, lote }) => lotes.itens(lote.id));

      const caminho = caminhoDoPacote(livro);
      const anterior = arquivos.ler(caminho);
      const versaoAnterior = versaoDoPacote(arquivos, livro);
      const mudou = anterior !== escreverPacote(livro, versaoAnterior, itens);
      const versao = mudou ? versaoAnterior + 1 : versaoAnterior;
      const pacote = escreverPacote(livro, versao, itens);

      const problemas = problemasDosItens(livro, itens);
      if (problemas.length > 0) {
        const escritos = problemas.map(({ item, texto }) => `\n  ${item ?? "Pacote"}: ${texto}`);
        throw new ErroDeConversao(`O Pacote não serve:${escritos.join("")}`);
      }
      const recusa = await lerNaBiblioteca(livro.sistema, pacote, itens, portas.pacotesDoAplicativo);
      if (recusa) throw new ErroDeConversao(`O Pacote não serve: ${recusa}`);

      for (const destino of [caminho, caminhoParaImportar(livro)]) {
        if (arquivos.ler(destino) !== pacote) arquivos.gravar(destino, pacote);
      }
      const porFazer = todos.filter((lote) => !prontos.includes(lote)).map(({ nome }) => nome);
      return { caminho, versao, itens: itens.length, mudou, porFazer };
    },

    /** Confere o livro inteiro e grava o relatório na pasta dele. */
    async relatorio(id: string, { sorteio = 1 }: OpcoesDoRelatorio = {}): Promise<Relatorio> {
      const livro = livroDe(id);
      const falta = faltaDoSistema(livro);
      if (falta) throw new ErroDeConversao(`${livro.titulo} não pode ter um relatório: ${falta}.`);
      const lotes = lotesDe(id);
      const conferidos = lotes.lista.map((lote) => conferir(id, lotes, lote));
      const relatorio = await montarRelatorio({
        livro,
        lotes,
        convertidos: livros
          .filter(({ id: outro, sistema }) => sistema === livro.sistema && arquivos.ler(`${outro}/lotes.json`) !== null)
          .map((outro) => ({ livro: outro, itens: itensConvertidos(outro.id) })),
        pacotesDoAplicativo: portas.pacotesDoAplicativo,
        problemas: conferidos.flatMap(({ problemas }) => problemas),
        suspeitas: conferidos.flatMap(({ suspeitas }) => suspeitas),
        sorteio,
      });
      arquivos.gravar(relatorio.caminho, escreverRelatorio(relatorio, { livro, lotes }, aceitasDe(id)));
      return relatorio;
    },
  };
}
