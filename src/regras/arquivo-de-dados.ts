import { interpretar, serializar } from "./formato";
import type { Gravador } from "./gravador";
import { explicarFalha } from "./mensagens";
import { ehTextoInvalido, type Armazenamento, type Pasta } from "./portas";
import { falha, sucesso, type Falha, type Resultado } from "./resultado";

const DADOS: Pasta = { tipo: "dados" };

export interface TipoDeArquivoDeDados<T> {
  /** Sem a extensão: "recentes". */
  readonly nome: string;
  readonly versao: number;
  /** Como o arquivo é chamado nas mensagens, com artigo: "a lista de Campanhas recentes". */
  readonly descricao: string;
  /** Devolve `null` se os dados não servirem. */
  readonly ler: (dados: Readonly<Record<string, unknown>>) => T | null;
  /**
   * Para o que o Mestre não teria como refazer: um arquivo danificado só é substituído
   * por `vazio` depois de guardado com um nome novo e, se isso não for possível, nada é
   * gravado (veja `impedimento`). Ausente, fica guardado só o do último dano.
   */
  readonly insubstituivel?: { readonly vazio: T; readonly novoId: () => string };
  readonly avisos: {
    readonly danificado: string;
    readonly versaoMaisNova: string;
    /** O que muda para o Mestre, dito depois da causa. */
    readonly ilegivel: string;
  };
}

/**
 * Um JSON da pasta de dados do aplicativo. Um arquivo danificado é guardado à
 * parte antes de ser substituído; um que não pôde ser lido nunca é substituído.
 */
export class ArquivoDeDados<T extends object> {
  readonly #armazenamento: Armazenamento;
  readonly #gravador: Gravador;
  readonly #tipo: TipoDeArquivoDeDados<T>;
  #impedimento: Falha | null = null;

  constructor(armazenamento: Armazenamento, gravador: Gravador, tipo: TipoDeArquivoDeDados<T>) {
    this.#armazenamento = armazenamento;
    this.#gravador = gravador;
    this.#tipo = tipo;
  }

  /** Por que `gravar` não faz nada; `null` se ele grava. */
  get impedimento(): Falha | null {
    return this.#impedimento;
  }

  /** Só chama `aoLer` se houver um conteúdo válido. */
  async carregar(aoLer: (conteudo: T) => void): Promise<Resultado> {
    const { nome, versao, descricao, ler, avisos } = this.#tipo;
    const danificado = falha("arquivo-danificado", avisos.danificado);
    let texto: string | null;
    try {
      texto = await this.#armazenamento.lerTexto(DADOS, `${nome}.json`);
    } catch (erro) {
      if (ehTextoInvalido(erro)) {
        return this.#tipo.insubstituivel ? this.#impedir(danificado, erro) : danificado;
      }
      return (this.#impedimento = falha(
        "falha-de-leitura",
        `Não foi possível ler ${descricao}: ${explicarFalha(erro, DADOS)} ${avisos.ilegivel}`,
      ));
    }
    if (texto === null) return sucesso;

    const lido = interpretar(texto, versao);
    if (lido.situacao === "versao-mais-nova") {
      return (this.#impedimento = falha("versao-mais-nova", avisos.versaoMaisNova));
    }
    const conteudo = lido.situacao === "valido" ? ler(lido.conteudo) : null;
    if (conteudo === null) {
      if (this.#tipo.insubstituivel) return this.#guardarDanificado(texto, danificado);
      this.#agendar(`${nome}-danificado.json`, texto);
      return danificado;
    }
    aoLer(conteudo);
    return sucesso;
  }

  gravar(conteudo: T): void {
    if (this.#impedimento) return;
    this.#agendar(`${this.#tipo.nome}.json`, serializar(this.#tipo.versao, conteudo));
  }

  async #guardarDanificado(texto: string, danificado: Falha): Promise<Resultado> {
    const { vazio, novoId } = this.#tipo.insubstituivel!;
    const guardado = `${this.#tipo.nome}-danificado-${novoId()}.json`;
    try {
      await this.#armazenamento.gravarTexto(DADOS, guardado, texto);
    } catch (erro) {
      return this.#impedir(danificado, erro);
    }
    this.gravar(vazio);
    return falha(
      danificado.erro.codigo,
      `${danificado.erro.mensagem} Ele foi guardado como "${guardado}", na pasta de dados do aplicativo.`,
    );
  }

  /** Não há como guardar o arquivo à parte, e ele não pode se perder. */
  #impedir({ erro: { codigo, mensagem } }: Falha, motivo: unknown): Falha {
    return (this.#impedimento = falha(
      codigo,
      `${mensagem} Ele não pôde ser guardado à parte: ${explicarFalha(motivo, DADOS)} Para não o perder, ele não será alterado. Resolva o problema ou tire "${this.#tipo.nome}.json" da pasta de dados e abra o aplicativo de novo.`,
    ));
  }

  #agendar(arquivo: string, conteudo: string): void {
    this.#gravador.agendar({
      pasta: DADOS,
      arquivo,
      conteudo,
      descricao: this.#tipo.descricao,
    });
  }
}
