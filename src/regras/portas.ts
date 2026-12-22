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

/** Em pixels. */
export interface Tamanho {
  readonly largura: number;
  readonly altura: number;
}

/** A imagem original de um Mapa, na pasta da Campanha, e as dimensões que ela tem. */
export interface ImagemDeMapa extends Tamanho {
  readonly imagem: string;
}

/** Um trabalho demorado em andamento. */
export interface Preparacao {
  readonly fim: Promise<void>;
  /** Interrompe assim que der, sem deixar nada incompleto valendo. `fim` falha ou não chega. */
  cancelar(): void;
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
   * Apaga um JSON que está direto na pasta de uma Campanha; se ele não existir, não
   * faz nada. Recusa o arquivo principal.
   */
  apagarArquivo(pasta: Pasta, arquivo: string): Promise<void>;
  /** Os nomes dos arquivos que estão direto na pasta de dados. */
  listarDados(): Promise<readonly string[]>;
  /**
   * O texto de um Pacote que o Mestre escolheu. `origem` é o caminho devolvido pelo diálogo
   * do sistema. Falha com `arquivo-grande` antes de ler o que passa do limite.
   */
  lerPacote(origem: string): Promise<string>;
  /** Os nomes do que há na subpasta `copias` da Campanha; vazio se ela não existir. */
  listarCopias(pasta: Pasta): Promise<readonly string[]>;
  /** Como `lerTexto`, para um arquivo de `copias`. */
  lerCopia(pasta: Pasta, nome: string): Promise<string | null>;
  /** Como `gravarTexto`, para um arquivo de `copias`, criando a subpasta se faltar. */
  gravarCopia(pasta: Pasta, nome: string, conteudo: string): Promise<void>;
  /** Se ele não existir, não faz nada. */
  apagarCopia(pasta: Pasta, nome: string): Promise<void>;
  /**
   * Copia, byte a byte, JSON da pasta da Campanha para `copias/<destino>`, que só
   * passa a existir com todos. Falha se já existir.
   */
  guardarArquivos(pasta: Pasta, arquivos: readonly string[], destino: string): Promise<void>;
  /**
   * Copia uma imagem de fora, com a mesma segurança de `gravarTexto`. `origem` é o
   * caminho devolvido pelo diálogo do sistema; `arquivo`, o destino na pasta. Falha
   * se o conteúdo não for uma imagem.
   */
  copiarImagem(origem: string, pasta: Pasta, arquivo: string): Promise<void>;
  /**
   * Mede, sem decodificar, a imagem escolhida no diálogo do sistema. Falha com
   * `mapa-invalido` se ela não for PNG nem JPEG.
   */
  medirImagemDeMapa(origem: string): Promise<Tamanho>;
  /**
   * Apaga uma imagem de `imagens/`; se ela já não existir, não faz nada. Recusa
   * qualquer outro arquivo.
   */
  apagarImagem(pasta: Pasta, imagem: string): Promise<void>;
  /**
   * Apaga os pedaços de uma imagem de Mapa, se houver. Se uma preparação dela,
   * já cancelada, ainda estiver parando, espera.
   */
  apagarPedacos(pasta: Pasta, imagem: string): Promise<void>;
  /**
   * Garante que os pedaços do Mapa (`enquadramento.ts`) estão completos em disco,
   * refazendo-os a partir do original se faltar algum. Com `refazer`, não confia
   * nos que existem. Só chama `aoAndar`, com valores de 0 a 1, se precisar gerar.
   */
  prepararMapa(
    pasta: Pasta,
    imagem: ImagemDeMapa,
    refazer: boolean,
    aoAndar: (fracao: number) => void,
  ): Preparacao;
}

export type CodigoDeErroDeArmazenamento =
  | "pasta-inexistente"
  | "pasta-nao-autorizada"
  | "sem-permissao"
  | "disco-cheio"
  | "texto-invalido"
  /** O arquivo escolhido não pôde ser aberto. */
  | "arquivo-ilegivel"
  | "arquivo-grande"
  /** A imagem de origem não pôde ser aberta. */
  | "imagem-ilegivel"
  | "imagem-invalida"
  /** A imagem de um Mapa não é PNG nem JPEG ou está danificada. */
  | "mapa-invalido"
  /** O original de um Mapa sumiu da pasta da Campanha. */
  | "original-ausente"
  | "memoria-insuficiente"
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
  /** O texto dos Pacotes que acompanham o aplicativo. */
  readonly pacotesDoAplicativo: readonly string[];
}
