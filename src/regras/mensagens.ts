import { ErroDeArmazenamento, type Pasta } from "./portas";

/** Explica ao Mestre por que uma leitura ou gravação falhou e o que ele pode fazer. */
export function explicarFalha(erro: unknown, pasta: Pasta): string {
  const lugar = pasta.tipo === "dados" ? "a pasta de dados do aplicativo" : `a pasta "${pasta.caminho}"`;
  const codigo = erro instanceof ErroDeArmazenamento ? erro.codigo : "outro";
  switch (codigo) {
    case "pasta-inexistente":
      return `${lugar} não foi encontrada. Ela pode ter sido movida, renomeada ou estar em um disco desconectado.`;
    case "pasta-nao-autorizada":
      return `o aplicativo não está autorizado a usar ${lugar}. Escolha-a de novo em "Abrir pasta".`;
    case "sem-permissao":
      return `o sistema não permitiu usar ${lugar}. Verifique as permissões e se outro programa está usando os arquivos.`;
    case "disco-cheio":
      return `o disco está cheio. Libere espaço no disco onde fica ${lugar}.`;
    case "texto-invalido":
      return `um arquivo em ${lugar} não contém texto legível.`;
    case "arquivo-ilegivel":
      return "o arquivo escolhido não pôde ser lido. Verifique se ele ainda existe e escolha-o de novo.";
    case "arquivo-grande":
      return "o arquivo escolhido é grande demais: um Pacote pode ter até 32 MB.";
    case "imagem-ilegivel":
      return "a imagem escolhida não pôde ser lida. Verifique se o arquivo ainda existe e escolha-o de novo.";
    case "imagem-invalida":
      return "o arquivo escolhido não é uma imagem PNG, JPEG, WebP ou GIF ou está danificado.";
    case "mapa-invalido":
      return "o arquivo não é uma imagem PNG ou JPEG ou está danificado.";
    case "original-ausente":
      return "falta o arquivo original. Se ele foi movido ou apagado, coloque-o de volta na pasta da Campanha.";
    case "memoria-insuficiente":
      return "não há memória livre suficiente para uma imagem deste tamanho. Feche outros programas ou use uma imagem menor.";
    case "exportado-invalido":
      return "o arquivo escolhido está danificado ou não é uma Campanha exportada.";
    case "outro": {
      const detalhe = erro instanceof Error && erro.message ? ` (${erro.message})` : "";
      return `houve um erro inesperado ao acessar ${lugar}${detalhe}.`;
    }
  }
}
