import {
  ARQUIVO_DA_CAMPANHA,
  ehEvolucao,
  interpretarCampanha,
  serializarCampanha,
  type Campanha,
  type Evolucao,
} from "./campanha";
import type { Gravador } from "./gravador";
import { explicarFalha } from "./mensagens";
import { ehTextoInvalido, pastaDeCampanha, type Pasta, type Portas } from "./portas";
import { falha, sucesso, type Resultado } from "./resultado";
import { acharSistema } from "./sistemas";

export interface NovaCampanha {
  readonly nome: string;
  /** Identificador de um dos `consultas.sistemas()`. */
  readonly sistema: string;
  readonly evolucao: Evolucao;
  readonly pasta: string;
}

/** O Sistema não muda depois da criação: as Fichas dependem dele. */
export interface MudancaDeCampanha {
  readonly nome?: string;
  readonly evolucao?: Evolucao;
}

/** Cria, abre, altera e fecha a Campanha. Há no máximo uma aberta por vez. */
export class CampanhaAberta {
  readonly #portas: Portas;
  readonly #gravador: Gravador;
  readonly #aoMudar: () => void;
  #atual: Campanha | null = null;

  constructor(portas: Portas, gravador: Gravador, aoMudar: () => void) {
    this.#portas = portas;
    this.#gravador = gravador;
    this.#aoMudar = aoMudar;
  }

  get atual(): Campanha | null {
    return this.#atual;
  }

  async criar(nova: NovaCampanha): Promise<Resultado> {
    const nome = nova.nome.trim();
    const sistema = acharSistema(nova.sistema);
    if (!nome) return nomeObrigatorio;
    if (!sistema) return falha("dados-invalidos", "Escolha o Sistema da Campanha.");
    if (!ehEvolucao(nova.evolucao)) return evolucaoObrigatoria;
    if (!nova.pasta) return falha("dados-invalidos", "Escolha a pasta da Campanha.");

    const pasta = pastaDeCampanha(nova.pasta);
    try {
      if (await this.#temCampanha(pasta)) {
        return falha(
          "campanha-ja-existe",
          `A pasta "${nova.pasta}" já tem uma Campanha, que não foi alterada. Abra-a ou escolha outra pasta.`,
        );
      }
    } catch (erro) {
      return naoFoiPossivel("falha-de-leitura", "criar", erro, pasta);
    }

    const pendencias = await this.#salvarAtual();
    if (!pendencias.ok) return pendencias;

    const { evolucao } = nova;
    const id = this.#portas.ids.novo();
    const campanha: Campanha = { id, nome, sistema, evolucao, pasta: nova.pasta };
    try {
      await this.#portas.armazenamento.gravarTexto(
        pasta,
        ARQUIVO_DA_CAMPANHA,
        serializarCampanha(campanha),
      );
    } catch (erro) {
      return naoFoiPossivel("falha-de-gravacao", "criar", erro, pasta);
    }
    this.#trocar(campanha);
    return sucesso;
  }

  async abrir(caminho: string): Promise<Resultado> {
    if (this.#atual?.pasta === caminho) return sucesso;

    const pasta = pastaDeCampanha(caminho);
    let texto: string | null;
    try {
      texto = await this.#portas.armazenamento.lerTexto(pasta, ARQUIVO_DA_CAMPANHA);
    } catch (erro) {
      if (ehTextoInvalido(erro)) return campanhaDanificada(caminho);
      return naoFoiPossivel("falha-de-leitura", "abrir", erro, pasta);
    }
    if (texto === null) {
      return falha(
        "campanha-nao-encontrada",
        `A pasta "${caminho}" não tem uma Campanha (falta o arquivo ${ARQUIVO_DA_CAMPANHA}). Verifique se é a pasta certa.`,
      );
    }

    const lida = interpretarCampanha(texto, caminho);
    if (lida.situacao === "danificado") return campanhaDanificada(caminho);
    if (lida.situacao === "versao-mais-nova") {
      return falha(
        "versao-mais-nova",
        `A Campanha em "${caminho}" foi salva por uma versão mais nova do aplicativo. Atualize o aplicativo para abri-la.`,
      );
    }

    const pendencias = await this.#salvarAtual();
    if (!pendencias.ok) return pendencias;
    this.#trocar(lida.campanha);
    return sucesso;
  }

  /** Vale na hora; a gravação segue em segundo plano. */
  alterar(mudanca: MudancaDeCampanha): Resultado {
    if (!this.#atual) return falha("nenhuma-campanha-aberta", "Nenhuma Campanha está aberta.");
    const nome = (mudanca.nome ?? this.#atual.nome).trim();
    const evolucao = mudanca.evolucao ?? this.#atual.evolucao;
    if (!nome) return nomeObrigatorio;
    if (!ehEvolucao(evolucao)) return evolucaoObrigatoria;
    if (nome === this.#atual.nome && evolucao === this.#atual.evolucao) return sucesso;

    this.#atual = { ...this.#atual, nome, evolucao };
    this.#gravador.agendar({
      pasta: pastaDeCampanha(this.#atual.pasta),
      arquivo: ARQUIVO_DA_CAMPANHA,
      conteudo: serializarCampanha(this.#atual),
      descricao: "a Campanha",
    });
    return sucesso;
  }

  async fechar({ descartarNaoSalvo = false } = {}): Promise<Resultado> {
    const pendencias = await this.#salvarAtual();
    if (!pendencias.ok) {
      if (!descartarNaoSalvo || !this.#atual) return pendencias;
      this.#gravador.descartar(pastaDeCampanha(this.#atual.pasta));
    }
    this.#trocar(null);
    return sucesso;
  }

  async #salvarAtual(): Promise<Resultado> {
    if (!this.#atual) return sucesso;
    return this.#gravador.concluir(pastaDeCampanha(this.#atual.pasta));
  }

  #trocar(campanha: Campanha | null): void {
    this.#atual = campanha;
    this.#aoMudar();
  }

  /** Um arquivo ilegível também conta: pode ser uma Campanha danificada, a preservar. */
  async #temCampanha(pasta: Pasta): Promise<boolean> {
    try {
      return (await this.#portas.armazenamento.lerTexto(pasta, ARQUIVO_DA_CAMPANHA)) !== null;
    } catch (erro) {
      if (ehTextoInvalido(erro)) return true;
      throw erro;
    }
  }
}

const nomeObrigatorio = falha("dados-invalidos", "Dê um nome à Campanha.");
const evolucaoObrigatoria = falha("dados-invalidos", "Escolha se a evolução é por XP ou por marco.");

function naoFoiPossivel(
  codigo: "falha-de-leitura" | "falha-de-gravacao",
  acao: "criar" | "abrir",
  erro: unknown,
  pasta: Pasta,
): Resultado {
  return falha(codigo, `Não foi possível ${acao} a Campanha: ${explicarFalha(erro, pasta)}`);
}

function campanhaDanificada(caminho: string): Resultado {
  return falha(
    "arquivo-danificado",
    `O arquivo ${ARQUIVO_DA_CAMPANHA} em "${caminho}" está danificado, por isso a Campanha não foi aberta. O arquivo não foi alterado.`,
  );
}
