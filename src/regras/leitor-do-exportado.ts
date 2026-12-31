import {
  ARQUIVO_DA_EXPORTACAO,
  conferirExportacao,
  imagensDosItens,
  interpretarExportacao,
  type Exportacao,
} from "./arquivo-exportado";
import {
  arquivosDaCampanha,
  interpretarArquivos,
  type ConteudoDaCampanha,
  type Interpretados,
  type Textos,
} from "./arquivos-da-campanha";
import { ARQUIVO_DA_CAMPANHA } from "./campanha";
import { ehImagemSegura, ehNomeReservado, nomeSemExtensao } from "./imagens";
import { temNiveisDemais } from "./json";
import { explicarFalha } from "./mensagens";
import {
  ErroDeArmazenamento,
  pastaDeCampanha,
  type Armazenamento,
  type EntradaDoExportado,
} from "./portas";
import { falha, sucesso, type Falha, type Resultado } from "./resultado";
import { acharDefinicao } from "./sistemas";

/** O que veio em um arquivo exportado, já conferido. Nada foi extraído. */
export interface Exportado {
  readonly exportacao: Exportacao;
  /** Os JSON da Campanha, como estão no arquivo. */
  readonly textos: Textos;
  readonly conteudo: ConteudoDaCampanha;
  /** As que vieram. */
  readonly imagens: readonly string[];
  /** Quantas a Campanha usa e não vieram. */
  readonly imagensAusentes: number;
}

const MB = 1024 * 1024;
const MAXIMO_DE_ENTRADAS = 20_000;
/** De cada JSON, que é lido inteiro na memória. A camada nativa tem o mesmo limite. */
const MAXIMO_DO_TEXTO = 64 * MB;
/** De tudo, já descomprimido. */
const MAXIMO_DO_TOTAL = 20_000 * MB;
/** Muito mais do que imagens e JSON alcançam. O que é pequeno pode passar. */
const MAXIMO_DE_COMPRESSAO = 200;
const PASTA_DAS_IMAGENS = "imagens/";

/**
 * Lê e confere tudo menos o conteúdo das imagens, que é conferido ao extrair. O arquivo pode ter
 * sido feito ou mexido por qualquer programa: o que não for exatamente o esperado é recusado.
 */
export async function lerExportado(
  armazenamento: Armazenamento,
  origem: string,
): Promise<{ readonly ok: true; readonly exportado: Exportado } | Falha> {
  try {
    const entradas = await armazenamento.listarExportado(origem);
    const seguras = conferirSeguranca(entradas);
    if (!seguras.ok) return seguras;
    const nomes = entradas.map(({ nome }) => nome).filter((nome) => nome !== PASTA_DAS_IMAGENS);
    if (!nomes.includes(ARQUIVO_DA_EXPORTACAO)) return naoEhExportado;

    const manifesto = await armazenamento.lerExportado(origem, ARQUIVO_DA_EXPORTACAO);
    // Antes de estranhar o resto: uma versão mais nova pode ter outros arquivos.
    const lida = ehFundoDemais(manifesto) ? danificado : interpretarExportacao(manifesto);
    if (lida.situacao !== "valido") return recusarArquivo(lida.situacao, ARQUIVO_DA_EXPORTACAO);
    const esperadas = conferirNomes(nomes);
    if (!esperadas.ok) return esperadas;

    const textos: Record<string, string> = {};
    for (const nome of arquivosDaCampanha.filter((nome) => nomes.includes(nome))) {
      const texto = await armazenamento.lerExportado(origem, nome);
      if (ehFundoDemais(texto)) return recusarArquivo("danificado", nome);
      textos[nome] = texto;
    }
    const interpretados = interpretar(textos);
    if (interpretados.situacao === "sem-campanha") {
      return recusar(`falta nele o arquivo ${ARQUIVO_DA_CAMPANHA}`);
    }
    if (interpretados.situacao !== "valido") {
      return recusarArquivo(interpretados.situacao, interpretados.arquivo);
    }

    const { conteudo } = interpretados;
    // A Campanha de um Sistema desconhecido já foi recusada.
    const { biblioteca } = acharDefinicao(conteudo.campanha.sistema.id)!;
    const exportacao = conferirExportacao(lida.exportacao, biblioteca);
    if (!exportacao) return recusarArquivo("danificado", ARQUIVO_DA_EXPORTACAO);
    const usadas = new Set(imagensDosItens(conteudo.itens).map((imagem) => imagem.toLowerCase()));
    const imagens = nomes.filter((nome) => nome.startsWith(PASTA_DAS_IMAGENS));
    const sobrando = imagens.find((imagem) => !usadas.has(imagem.toLowerCase()));
    if (sobrando !== undefined) return inesperado(sobrando);
    return {
      ok: true,
      exportado: {
        exportacao,
        textos,
        conteudo,
        imagens,
        imagensAusentes: usadas.size - imagens.length,
      },
    };
  } catch (erro) {
    if (!(erro instanceof ErroDeArmazenamento)) throw erro;
    if (erro.codigo === "exportado-invalido") return naoEhExportado;
    if (erro.codigo === "texto-invalido") return recusar("há nele um arquivo danificado");
    return falha(
      "falha-de-leitura",
      `O arquivo não foi importado: ${explicarFalha(erro, pastaDeCampanha(origem))}`,
    );
  }
}

/** O que não pode ser nem aberto: caminhos para fora da pasta e "bombas" de descompressão. */
function conferirSeguranca(entradas: readonly EntradaDoExportado[]): Resultado {
  if (entradas.length > MAXIMO_DE_ENTRADAS) return recusar("há arquivos demais nele");
  const proibido = entradas.find(({ nome }) => !ehCaminhoPermitido(nome));
  if (proibido) return recusar(`há nele um caminho que não é permitido (${escrever(proibido.nome)})`);
  const estranha = entradas.find(
    ({ nome, tipo }) => tipo === "outro" || (tipo === "pasta") !== (nome === PASTA_DAS_IMAGENS),
  );
  if (estranha) return inesperado(estranha.nome);

  const total = { tamanho: 0, comprimido: 0 };
  for (const { nome, tamanho, comprimido } of entradas) {
    total.tamanho += tamanho;
    total.comprimido += comprimido;
    if (!nome.startsWith(PASTA_DAS_IMAGENS) && tamanho > MAXIMO_DO_TEXTO) return grandeDemais;
  }
  if (total.tamanho > MAXIMO_DO_TOTAL) return grandeDemais;
  const exagerado = [...entradas, total].some(
    ({ tamanho, comprimido }) => tamanho > MB && tamanho > comprimido * MAXIMO_DE_COMPRESSAO,
  );
  return exagerado ? recusar("ele está comprimido demais para ser uma Campanha") : sucesso;
}

/** Relativo, com `/`, sem subir de pasta e com nomes que valem em Windows e Ubuntu. */
function ehCaminhoPermitido(nome: string): boolean {
  if (/[\u0000-\u001f\u007f\\:*?"<>|]/.test(nome) || nome.startsWith("/")) return false;
  return !nome.split("/").some((parte) => parte === ".." || ehNomeReservado(parte));
}

function conferirNomes(nomes: readonly string[]): Resultado {
  const conhecidos = [ARQUIVO_DA_EXPORTACAO, ...arquivosDaCampanha];
  const estranho = nomes.find((nome) => !conhecidos.includes(nome) && !ehImagemSegura(nome));
  if (estranho !== undefined) return inesperado(estranho);
  // No Windows, os que só diferem nas maiúsculas seriam o mesmo arquivo, e os pedaços de um
  // Mapa ficam em uma pasta com o nome da imagem sem a extensão.
  const vistos = new Set<string>();
  const repetido = nomes.find((nome) => {
    const antes = vistos.size;
    const comparavel = nome.startsWith(PASTA_DAS_IMAGENS) ? nomeSemExtensao(nome) : `/${nome}`;
    return vistos.add(comparavel.toLowerCase()).size === antes;
  });
  return repetido === undefined
    ? sucesso
    : recusar(`um nome aparece nele mais de uma vez (${escrever(repetido)})`);
}

/** Um campo de um tipo que nem se imagina pode fazer uma conferência falhar: é um arquivo ruim. */
function interpretar(textos: Textos): Interpretados {
  try {
    return interpretarArquivos({ textos, ilegiveis: [] }, "");
  } catch {
    return { situacao: "danificado", arquivo: ARQUIVO_DA_CAMPANHA };
  }
}

function ehFundoDemais(texto: string): boolean {
  try {
    return temNiveisDemais(JSON.parse(texto));
  } catch {
    // Não é JSON, e quem o interpretar vai dizer.
    return false;
  }
}

const danificado = { situacao: "danificado" } as const;

function recusar(motivo: string): Falha {
  return falha("arquivo-danificado", `O arquivo não foi importado: ${motivo}.`);
}

function recusarArquivo(situacao: "danificado" | "versao-mais-nova", arquivo: string): Falha {
  return situacao === "danificado"
    ? recusar(`${arquivo}, que está dentro dele, está danificado`)
    : falha(
        "versao-mais-nova",
        "O arquivo não foi importado: ele foi exportado por uma versão mais nova do aplicativo. Atualize o aplicativo para importá-lo.",
      );
}

function inesperado(nome: string): Falha {
  return recusar(
    `há nele algo que não faz parte de uma Campanha (${escrever(nome)}). Ele pode ter sido alterado por outro programa`,
  );
}

/** Um nome que veio de fora pode ter qualquer tamanho e qualquer caractere. */
function escrever(nome: string): string {
  const visivel = nome.replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "�");
  return `"${visivel.length > 100 ? `${visivel.slice(0, 100)}…` : visivel}"`;
}

const grandeDemais = recusar("ele é grande demais");
const naoEhExportado = recusar(
  "ele está danificado ou não é uma Campanha exportada por este aplicativo",
);
