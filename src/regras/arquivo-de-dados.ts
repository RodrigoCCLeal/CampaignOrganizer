import { interpretar, serializar } from "./formato";
import type { Gravador } from "./gravador";
import { explicarFalha } from "./mensagens";
import { ehTextoInvalido, type Armazenamento, type Pasta } from "./portas";
import { falha, sucesso, type Resultado } from "./resultado";

const DADOS: Pasta = { tipo: "dados" };

export interface TipoDeArquivoDeDados<T> {
  /** Sem a extensão: "recentes". */
  readonly nome: string;
  readonly versao: number;
  /** Como o arquivo é chamado nas mensagens, com artigo: "a lista de Campanhas recentes". */
  readonly descricao: string;
  /** Devolve `null` se os dados não servirem. */
  readonly ler: (dados: Readonly<Record<string, unknown>>) => T | null;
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
  #podeGravar = true;

  constructor(armazenamento: Armazenamento, gravador: Gravador, tipo: TipoDeArquivoDeDados<T>) {
    this.#armazenamento = armazenamento;
    this.#gravador = gravador;
    this.#tipo = tipo;
  }

  /** Só chama `aoLer` se houver um conteúdo válido. */
  async carregar(aoLer: (conteudo: T) => void): Promise<Resultado> {
    const { nome, versao, descricao, ler, avisos } = this.#tipo;
    const danificado = falha("arquivo-danificado", avisos.danificado);
    let texto: string | null;
    try {
      texto = await this.#armazenamento.lerTexto(DADOS, `${nome}.json`);
    } catch (erro) {
      if (ehTextoInvalido(erro)) return danificado;
      this.#podeGravar = false;
      return falha(
        "falha-de-leitura",
        `Não foi possível ler ${descricao}: ${explicarFalha(erro, DADOS)} ${avisos.ilegivel}`,
      );
    }
    if (texto === null) return sucesso;

    const lido = interpretar(texto, versao);
    if (lido.situacao === "versao-mais-nova") {
      this.#podeGravar = false;
      return falha("versao-mais-nova", avisos.versaoMaisNova);
    }
    const conteudo = lido.situacao === "valido" ? ler(lido.conteudo) : null;
    if (conteudo === null) {
      this.#agendar(`${nome}-danificado.json`, texto);
      return danificado;
    }
    aoLer(conteudo);
    return sucesso;
  }

  gravar(conteudo: T): void {
    if (!this.#podeGravar) return;
    this.#agendar(`${this.#tipo.nome}.json`, serializar(this.#tipo.versao, conteudo));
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
