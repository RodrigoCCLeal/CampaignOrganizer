import { ARQUIVO_DA_EXPORTACAO, imagensDosItens, serializarExportacao } from "./arquivo-exportado";
import {
  citadosNa,
  interpretarArquivos,
  lerArquivos,
  type ConteudoDaCampanha,
  type Textos,
} from "./arquivos-da-campanha";
import type { Biblioteca } from "./biblioteca";
import type { Bibliotecas } from "./bibliotecas";
import type { Campanha } from "./campanha";
import { ordemAlfabetica } from "./colecao";
import type { ItemProprio } from "./conteudo-proprio";
import type { Gravador } from "./gravador";
import { ehImagemSegura, ehNomeReservado } from "./imagens";
import type { PacoteDoItem } from "./itens-citados";
import { textosEm } from "./json";
import { explicarFalha } from "./mensagens";
import { pastaDeCampanha, type Pasta, type Portas } from "./portas";
import { falha, nenhumaCampanhaAberta, type ResultadoComMensagem } from "./resultado";

/** Junta em um `.zip` a Campanha aberta e o que ela precisa para abrir em outro computador. */
export class Exportador {
  readonly #portas: Portas;
  readonly #gravador: Gravador;
  readonly #bibliotecas: Bibliotecas;

  constructor(portas: Portas, gravador: Gravador, bibliotecas: Bibliotecas) {
    this.#portas = portas;
    this.#gravador = gravador;
    this.#bibliotecas = bibliotecas;
  }

  /** A Campanha não pode ser trocada enquanto isso: use pela fila de ações. */
  async exportar(campanha: Campanha | null, destino: string): Promise<ResultadoComMensagem> {
    if (!campanha) return nenhumaCampanhaAberta;
    if (!destino.toLowerCase().endsWith(".zip")) {
      return falha("dados-invalidos", "O nome do arquivo exportado precisa terminar em .zip.");
    }
    const pasta = pastaDeCampanha(campanha.pasta);
    const salvas = await this.#gravador.concluir(pasta);
    if (!salvas.ok) {
      const { codigo, mensagem } = salvas.erro;
      return falha(codigo, `A Campanha não foi exportada. ${mensagem}`);
    }

    const lidos = await this.#ler(pasta);
    if (!lidos.ok) return lidos;
    const interpretados = interpretarArquivos(lidos, campanha.pasta);
    if (interpretados.situacao !== "valido") {
      return falha(
        "arquivo-danificado",
        `A Campanha não foi exportada: os arquivos dela em "${campanha.pasta}" foram alterados por outro programa e não abrem mais.`,
      );
    }
    const { conteudo } = interpretados;
    const textos: Textos = {
      [ARQUIVO_DA_EXPORTACAO]: serializarExportacao({
        exportadaEm: this.#portas.relogio.agora().toISOString(),
        ...necessarios(this.#bibliotecas.de(campanha.sistema.id), conteudo),
      }),
      ...lidos.textos,
    };
    // As outras foram escritas por fora, e quem importa as recusaria.
    const imagens = imagensDosItens(conteudo.itens);
    const levaveis = imagens.filter(ehImagemSegura);
    try {
      const { armazenamento } = this.#portas;
      const ausentes = await armazenamento.exportar(pasta, destino, textos, levaveis);
      return {
        ok: true,
        mensagem: `A Campanha foi exportada para "${destino}".${avisoDasImagens(ausentes.length + imagens.length - levaveis.length)}`,
      };
    } catch (erro) {
      return falha(
        "falha-de-gravacao",
        `A Campanha não foi exportada: ${explicarFalha(erro, pastaDeCampanha(pastaDo(destino)))}`,
      );
    }
  }

  /** Os textos de um mesmo momento: o que o Mestre mudar agora espera para ser gravado. */
  async #ler(pasta: Pasta) {
    this.#gravador.segurar(pasta);
    try {
      return { ok: true, ...(await lerArquivos(this.#portas.armazenamento, pasta)) } as const;
    } catch (erro) {
      return falha("falha-de-leitura", `A Campanha não foi exportada: ${explicarFalha(erro, pasta)}`);
    } finally {
      this.#gravador.soltar();
    }
  }
}

/**
 * O que o Combate, o Inventário do grupo e os itens, também os da Lixeira, citam da Biblioteca em
 * qualquer campo. O que um item de Conteúdo próprio cita também é necessário.
 */
function necessarios(
  biblioteca: Biblioteca,
  conteudo: ConteudoDaCampanha,
): {
  readonly pacotes: readonly PacoteDoItem[];
  readonly conteudoProprio: readonly ItemProprio[];
} {
  const pacotes = new Map<string, PacoteDoItem>();
  // Os que não estão neste computador só aparecem aqui.
  for (const { pacote } of citadosNa(conteudo)) if (pacote) pacotes.set(pacote.id, pacote);
  const proprios = new Set<ItemProprio>();
  const usar = (id: string): void => {
    const pacote = biblioteca.citar(id)?.pacote;
    if (pacote) pacotes.set(pacote.id, pacote);
    const proprio = biblioteca.proprio(id);
    if (!proprio || proprios.has(proprio)) return;
    proprios.add(proprio);
    biblioteca.citadosPor(proprio).forEach(usar);
  };
  const { itens, combate, inventarioDoGrupo } = conteudo;
  for (const texto of textosEm([itens, combate, inventarioDoGrupo])) usar(texto);
  return {
    pacotes: [...pacotes.values()]
      .map(({ id, nome }) => ({ id, nome }))
      .sort((a, b) => ordemAlfabetica.compare(a.nome, b.nome)),
    conteudoProprio: [...proprios],
  };
}

/** Como sugerir ao Mestre o nome do arquivo de uma Campanha. */
export function nomeParaExportar(nome: string): string {
  const permitido = nome
    // Os caracteres que o Windows não aceita em nomes de arquivo.
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, 100)
    .replace(/^[ .]+|[ .]+$/g, "");
  if (!permitido) return "Campanha.zip";
  return `${ehNomeReservado(permitido) ? `Campanha ${permitido}` : permitido}.zip`;
}

function avisoDasImagens(quantas: number): string {
  if (quantas === 0) return "";
  return quantas === 1
    ? " 1 imagem usada nela não estava na pasta da Campanha, ou não abre, e ficou de fora."
    : ` ${quantas} imagens usadas nela não estavam na pasta da Campanha, ou não abrem, e ficaram de fora.`;
}

/** A pasta de um caminho devolvido pelo diálogo do sistema. */
function pastaDo(caminho: string): string {
  return caminho.replace(/[^\\/]*$/, "").replace(/(?<![:\\/])[\\/]$/, "") || caminho;
}
