import {
  ARQUIVO_DA_CAMPANHA,
  ehEvolucao,
  interpretarCampanha,
  serializarCampanha,
  type Campanha,
  type Evolucao,
} from "./campanha";
import {
  interpretarItens,
  nadaGuardado,
  type Formato,
  type Item,
  type ItensGuardados,
} from "./colecao";
import type { Lido } from "./formato";
import type { Gravador } from "./gravador";
import { formatoDosMapas, type Mapa } from "./mapa";
import type { Mapas } from "./mapas";
import { explicarFalha } from "./mensagens";
import { formatoDasNotas, type Nota } from "./nota";
import type { Notas } from "./notas";
import { formatoDosPersonagens, type Personagem } from "./personagem";
import type { Personagens } from "./personagens";
import { ehTextoInvalido, pastaDeCampanha, type Pasta, type Portas } from "./portas";
import { falha, nenhumaCampanhaAberta, sucesso, type Falha, type Resultado } from "./resultado";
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

/** O que é lido dos arquivos da Campanha ao abri-la. */
interface Itens {
  readonly notas: ItensGuardados<Nota>;
  readonly personagens: ItensGuardados<Personagem>;
  readonly mapas: ItensGuardados<Mapa>;
}

const semItens: Itens = { notas: nadaGuardado, personagens: nadaGuardado, mapas: nadaGuardado };

/** Cria, abre, altera e fecha a Campanha. Há no máximo uma aberta por vez. */
export class CampanhaAberta {
  readonly #portas: Portas;
  readonly #gravador: Gravador;
  readonly #notas: Notas;
  readonly #personagens: Personagens;
  readonly #mapas: Mapas;
  readonly #aoMudar: () => void;
  #atual: Campanha | null = null;

  constructor(
    portas: Portas,
    gravador: Gravador,
    itens: { readonly notas: Notas; readonly personagens: Personagens; readonly mapas: Mapas },
    aoMudar: () => void,
  ) {
    this.#portas = portas;
    this.#gravador = gravador;
    this.#notas = itens.notas;
    this.#personagens = itens.personagens;
    this.#mapas = itens.mapas;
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
      if (await this.#existe(pasta, ARQUIVO_DA_CAMPANHA)) {
        return falha(
          "campanha-ja-existe",
          `A pasta "${nova.pasta}" já tem uma Campanha, que não foi alterada. Abra-a ou escolha outra pasta.`,
        );
      }
      // Sobrou de uma Campanha sem o arquivo principal: o primeiro item novo o substituiria.
      for (const { arquivo } of [formatoDasNotas, formatoDosPersonagens, formatoDosMapas]) {
        if (!(await this.#existe(pasta, arquivo))) continue;
        return falha(
          "campanha-ja-existe",
          `A pasta "${nova.pasta}" tem dados de outra Campanha (${arquivo}), que não foram alterados. Escolha outra pasta.`,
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
    this.#trocar(campanha, semItens);
    return sucesso;
  }

  async abrir(caminho: string): Promise<Resultado> {
    if (this.#atual?.pasta === caminho) return sucesso;

    const campanha = await this.#ler(caminho, ARQUIVO_DA_CAMPANHA, (texto) =>
      interpretarCampanha(texto, caminho),
    );
    if (!campanha.ok) return campanha;
    if (campanha.conteudo === null) {
      return falha(
        "campanha-nao-encontrada",
        `A pasta "${caminho}" não tem uma Campanha (falta o arquivo ${ARQUIVO_DA_CAMPANHA}). Verifique se é a pasta certa.`,
      );
    }

    const notas = await this.#lerItens(caminho, formatoDasNotas);
    if (!notas.ok) return notas;
    const personagens = await this.#lerItens(caminho, formatoDosPersonagens);
    if (!personagens.ok) return personagens;
    const mapas = await this.#lerItens(caminho, formatoDosMapas);
    if (!mapas.ok) return mapas;

    const pendencias = await this.#salvarAtual();
    if (!pendencias.ok) return pendencias;
    this.#trocar(campanha.conteudo, {
      notas: notas.conteudo,
      personagens: personagens.conteudo,
      mapas: mapas.conteudo,
    });
    return sucesso;
  }

  /** Vale na hora; a gravação segue em segundo plano. */
  alterar(mudanca: MudancaDeCampanha): Resultado {
    if (!this.#atual) return nenhumaCampanhaAberta;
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
    this.#trocar(null, semItens);
    return sucesso;
  }

  async #salvarAtual(): Promise<Resultado> {
    if (!this.#atual) return sucesso;
    return this.#gravador.concluir(pastaDeCampanha(this.#atual.pasta));
  }

  /** Sem o arquivo, a Campanha ainda não tem itens desse tipo. */
  async #lerItens<T extends Item>(
    caminho: string,
    formato: Formato<T>,
  ): Promise<{ ok: true; conteudo: ItensGuardados<T> } | Falha> {
    const lido = await this.#ler(caminho, formato.arquivo, (texto) =>
      interpretarItens(formato, texto),
    );
    return lido.ok ? { ok: true, conteudo: lido.conteudo ?? nadaGuardado } : lido;
  }

  /** Lê um arquivo da Campanha; `conteudo` é `null` se ele não existir. */
  async #ler<T>(
    caminho: string,
    arquivo: string,
    interpretar: (texto: string) => Lido<T>,
  ): Promise<{ ok: true; conteudo: T | null } | Falha> {
    const pasta = pastaDeCampanha(caminho);
    let texto: string | null;
    try {
      texto = await this.#portas.armazenamento.lerTexto(pasta, arquivo);
    } catch (erro) {
      if (ehTextoInvalido(erro)) return arquivoDanificado(caminho, arquivo);
      return naoFoiPossivel("falha-de-leitura", "abrir", erro, pasta);
    }
    if (texto === null) return { ok: true, conteudo: null };

    const lido = interpretar(texto);
    if (lido.situacao === "danificado") return arquivoDanificado(caminho, arquivo);
    if (lido.situacao === "versao-mais-nova") {
      return falha(
        "versao-mais-nova",
        `A Campanha em "${caminho}" foi salva por uma versão mais nova do aplicativo. Atualize o aplicativo para abri-la.`,
      );
    }
    return { ok: true, conteudo: lido.conteudo };
  }

  #trocar(campanha: Campanha | null, itens: Itens): void {
    const pasta = campanha && pastaDeCampanha(campanha.pasta);
    this.#atual = campanha;
    this.#notas.trocarCampanha(pasta, itens.notas);
    this.#personagens.trocarCampanha(pasta, itens.personagens);
    this.#mapas.trocarCampanha(pasta, itens.mapas);
    this.#aoMudar();
  }

  /** Um arquivo ilegível também conta: pode estar danificado, e é preciso preservá-lo. */
  async #existe(pasta: Pasta, arquivo: string): Promise<boolean> {
    try {
      return (await this.#portas.armazenamento.lerTexto(pasta, arquivo)) !== null;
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
): Falha {
  return falha(codigo, `Não foi possível ${acao} a Campanha: ${explicarFalha(erro, pasta)}`);
}

function arquivoDanificado(caminho: string, arquivo: string): Falha {
  return falha(
    "arquivo-danificado",
    `O arquivo ${arquivo} em "${caminho}" está danificado, por isso a Campanha não foi aberta. O arquivo não foi alterado.`,
  );
}
