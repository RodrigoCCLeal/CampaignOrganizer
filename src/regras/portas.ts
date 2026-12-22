/**
 * O que o módulo de regras recebe de fora. A camada nativa implementa estas
 * portas no aplicativo; os testes usam versões previsíveis, em memória.
 */

/** Onde um arquivo está: na pasta de dados do aplicativo ou na de uma Campanha. */
export type Pasta =
  | { readonly tipo: "dados" }
  | { readonly tipo: "campanha"; readonly caminho: string };

export function pastaDeCampanha(caminho: string): Pasta {
  return { tipo: "campanha", caminho };
}

/**
 * Arquivos são indicados pelo caminho relativo à pasta, sempre com `/` e só com
 * nomes válidos em Windows e Ubuntu. As falhas são `ErroDeArmazenamento`.
 */
export interface Armazenamento {
  /** Devolve `null` se o arquivo não existir. Se a pasta não existir, falha. */
  lerTexto(pasta: Pasta, arquivo: string): Promise<string | null>;
  /**
   * Grava em arquivo temporário e depois substitui o original: se falhar, o
   * original continua como estava. Nunca recria uma pasta de Campanha que sumiu.
   */
  gravarTexto(pasta: Pasta, arquivo: string, conteudo: string): Promise<void>;
  /**
   * Copia uma imagem de fora, com a mesma segurança de `gravarTexto`. `origem` é o
   * caminho devolvido pelo diálogo do sistema; `arquivo`, o destino na pasta. Falha
   * se o conteúdo não for uma imagem.
   */
  copiarImagem(origem: string, pasta: Pasta, arquivo: string): Promise<void>;
}

export type CodigoDeErroDeArmazenamento =
  | "pasta-inexistente"
  | "pasta-nao-autorizada"
  | "sem-permissao"
  | "disco-cheio"
  | "texto-invalido"
  /** A imagem de origem não pôde ser aberta. */
  | "imagem-ilegivel"
  | "imagem-invalida"
  | "outro";

export class ErroDeArmazenamento extends Error {
  readonly codigo: CodigoDeErroDeArmazenamento;

  /** `detalhe` é a mensagem técnica, mostrada só quando não há explicação melhor. */
  constructor(codigo: CodigoDeErroDeArmazenamento, detalhe = "") {
    super(detalhe);
    this.name = "ErroDeArmazenamento";
    this.codigo = codigo;
  }
}

/** O arquivo existe, mas não contém texto: está danificado. */
export function ehTextoInvalido(erro: unknown): boolean {
  return erro instanceof ErroDeArmazenamento && erro.codigo === "texto-invalido";
}

export interface Relogio {
  agora(): Date;
}

export interface GeradorDeIds {
  /**
   * Um identificador novo, que nunca se repete. Também nomeia arquivos: só
   * minúsculas sem acento, números e hífen.
   */
  novo(): string;
}

export interface Portas {
  readonly armazenamento: Armazenamento;
  readonly relogio: Relogio;
  readonly ids: GeradorDeIds;
}
