import { explicarFalha } from "./mensagens";
import type { Pasta, Portas } from "./portas";
import { falha, type Falha } from "./resultado";

/** As extensões aceitas, sem ponto. O conteúdo é conferido pela camada nativa ao copiar. */
export const extensoesDeImagem: readonly string[] = ["png", "jpg", "jpeg", "webp", "gif"];

/** As de Mapas: só os formatos que a camada nativa sabe dividir em pedaços. */
export const extensoesDeMapa: readonly string[] = ["png", "jpg", "jpeg"];

export type ImagemCopiada = { readonly ok: true; readonly imagem: string } | Falha;

/**
 * Copia para a pasta da Campanha uma imagem que o Mestre escolheu e devolve a
 * referência a guardar no item. O arquivo recebe um identificador no lugar do
 * nome original: vale em Windows e Ubuntu e nunca substitui outro.
 */
export async function copiarParaCampanha(
  { armazenamento, ids }: Portas,
  origem: string,
  pasta: Pasta,
): Promise<ImagemCopiada> {
  const extensao = extensaoDe(origem);
  if (!extensoesDeImagem.includes(extensao)) {
    return falha("dados-invalidos", "Escolha uma imagem PNG, JPEG, WebP ou GIF.");
  }
  const imagem = `imagens/${ids.novo()}.${extensao}`;
  try {
    await armazenamento.copiarImagem(origem, pasta, imagem);
  } catch (erro) {
    return falha(
      "falha-de-gravacao",
      `Não foi possível copiar a imagem: ${explicarFalha(erro, pasta)}`,
    );
  }
  return { ok: true, imagem };
}

/**
 * Se a referência tem a forma das que `copiarParaCampanha` cria. O JSON pode ter
 * sido editado por fora: só uma assim pode levar a apagar um arquivo.
 */
export function ehImagemCopiada(imagem: string): boolean {
  const nome = /^imagens\/[A-Za-z0-9_-]+\.([A-Za-z]+)$/.exec(imagem);
  return nome !== null && extensoesDeImagem.includes(nome[1]!.toLowerCase());
}

/** O Windows não aceita um arquivo com um destes nomes, seja qual for a extensão. */
export function ehNomeReservado(arquivo: string): boolean {
  return /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])\s*(\.|$)/i.test(arquivo);
}

/** Se um arquivo que veio de fora pode ser gravado com esta referência. */
export function ehImagemSegura(imagem: string): boolean {
  return ehImagemCopiada(imagem) && !ehNomeReservado(imagem.slice("imagens/".length));
}

/** No Windows, maiúsculas e minúsculas indicam o mesmo arquivo. */
export function mesmaImagem(uma: string, outra: string): boolean {
  return uma.toLowerCase() === outra.toLowerCase();
}

export function extensaoDe(caminho: string): string {
  const nome = nomeDoArquivo(caminho);
  return nome.includes(".") ? nome.slice(nome.lastIndexOf(".") + 1).toLowerCase() : "";
}

export function nomeSemExtensao(caminho: string): string {
  return nomeDoArquivo(caminho).replace(/\.[^.]*$/, "");
}

function nomeDoArquivo(caminho: string): string {
  return caminho.split(/[\\/]/).at(-1) ?? "";
}
