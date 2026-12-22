import {
  arquivosDeItens,
  interpretarArquivos,
  lerArquivos,
  semItens,
  type ArquivosLidos,
  type ConteudoDaCampanha,
  type Itens,
} from "./arquivos-da-campanha";
import {
  ARQUIVO_DA_CAMPANHA,
  ehEvolucao,
  serializarCampanha,
  type Campanha,
  type Evolucao,
} from "./campanha";
import type { Copias } from "./copias-de-seguranca";
import type { Encontros } from "./encontros";
import type { Gravador } from "./gravador";
import type { Mapas } from "./mapas";
import { explicarFalha } from "./mensagens";
import type { Notas } from "./notas";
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

/** O que o Mestre precisa saber das cópias de segurança e não coube em uma ação dele. */
export interface AvisoDasCopias {
  readonly tipo: "problema" | "informacao";
  readonly mensagem: string;
}

/** Cria, abre, altera e fecha a Campanha. Há no máximo uma aberta por vez. */
export class CampanhaAberta {
  readonly #portas: Portas;
  readonly #gravador: Gravador;
  readonly #notas: Notas;
  readonly #personagens: Personagens;
  readonly #mapas: Mapas;
  readonly #encontros: Encontros;
  readonly #copias: Copias;
  readonly #aoMudar: () => void;
  #atual: Campanha | null = null;
  #abertura = 0;
  #avisoDasCopias: AvisoDasCopias | null = null;

  constructor(
    portas: Portas,
    gravador: Gravador,
    copias: Copias,
    itens: {
      readonly notas: Notas;
      readonly personagens: Personagens;
      readonly mapas: Mapas;
      readonly encontros: Encontros;
    },
    aoMudar: () => void,
  ) {
    this.#portas = portas;
    this.#gravador = gravador;
    this.#copias = copias;
    this.#notas = itens.notas;
    this.#personagens = itens.personagens;
    this.#mapas = itens.mapas;
    this.#encontros = itens.encontros;
    this.#aoMudar = aoMudar;
  }

  get atual(): Campanha | null {
    return this.#atual;
  }

  /** Muda a cada vez que uma Campanha é aberta, restaurada ou fechada. */
  get abertura(): number {
    return this.#abertura;
  }

  /** Vale até a próxima abertura, restauração ou fechamento. */
  get avisoDasCopias(): AvisoDasCopias | null {
    return this.#avisoDasCopias;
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
      for (const arquivo of arquivosDeItens) {
        if (!(await this.#existe(pasta, arquivo))) continue;
        return falha(
          "campanha-ja-existe",
          `A pasta "${nova.pasta}" tem dados de outra Campanha (${arquivo}), que não foram alterados. Escolha outra pasta.`,
        );
      }
      if (await this.#copias.existem(pasta)) {
        return falha(
          "campanha-ja-existe",
          `A pasta "${nova.pasta}" tem cópias de segurança de outra Campanha, que não foram alteradas. Para recuperar aquela Campanha, use "Abrir pasta"; para criar uma nova, escolha outra pasta.`,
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

    const retomada = await this.#copias.retomar(caminho);
    if (retomada.situacao === "falhou" || retomada.situacao === "registro-danificado") {
      return retomada.falha;
    }
    const lida = await this.#ler(caminho);
    if (!lida.ok) return lida;

    const pendencias = await this.#salvarAtual();
    if (!pendencias.ok) return pendencias;
    // Antes de qualquer mudança desta sessão, e com os textos do disco, não os migrados.
    const copia = await this.#copias.guardarSeMudou(caminho, lida.lidos.textos);
    this.#trocar(lida.conteudo.campanha, lida.conteudo.itens);
    if (retomada.situacao === "desfeita") this.#avisar("problema", retomada.falha.erro.mensagem);
    else if (!copia.ok) this.#avisar("problema", copia.erro.mensagem);
    else if (retomada.situacao === "concluida") {
      this.#avisar(
        "informacao",
        "A restauração de uma cópia de segurança tinha sido interrompida e foi concluída agora.",
      );
    }
    return sucesso;
  }

  /**
   * Serve à Campanha aberta e também a uma que não abre. Dando certo, ela fica aberta
   * no estado da cópia.
   */
  async restaurarCopia(caminho: string, id: string): Promise<Resultado> {
    const escolhida = await this.#copias.escolher(caminho, id);
    if (!escolhida.ok) return escolhida;
    const pendencias = await this.#salvarAtual();
    if (!pendencias.ok) {
      const { codigo, mensagem } = pendencias.erro;
      return falha(codigo, `A cópia de segurança não foi restaurada. ${mensagem}`);
    }

    const pasta = pastaDeCampanha(caminho);
    // O que o Mestre ainda mudar pertence ao estado que está saindo.
    this.#gravador.segurar(pasta);
    try {
      const fim = await this.#copias.restaurar(caminho, escolhida.estado);
      if (fim.situacao === "intacta") return fim.falha;
      this.#gravador.descartar(pasta);
      if (fim.situacao === "pela-metade") {
        if (this.#atual?.pasta === caminho) {
          this.#trocar(null, semItens);
          this.#avisar("problema", fim.falha.erro.mensagem);
        }
        return fim.falha;
      }
      const { campanha, itens } = escolhida.conteudo;
      this.#trocar(campanha, itens);
      this.#avisar(
        "informacao",
        fim.guardadosEm === null
          ? "A cópia de segurança foi restaurada. O estado de antes está entre as cópias: para voltar a ele, restaure-o."
          : `A cópia de segurança foi restaurada. Os arquivos de antes, que não abriam, foram guardados na pasta da Campanha, em "${fim.guardadosEm}".`,
      );
      return sucesso;
    } finally {
      this.#gravador.soltar();
    }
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

  async #ler(
    caminho: string,
  ): Promise<
    | { readonly ok: true; readonly lidos: ArquivosLidos; readonly conteudo: ConteudoDaCampanha }
    | Falha
  > {
    const pasta = pastaDeCampanha(caminho);
    let lidos: ArquivosLidos;
    try {
      lidos = await lerArquivos(this.#portas.armazenamento, pasta);
    } catch (erro) {
      return naoFoiPossivel("falha-de-leitura", "abrir", erro, pasta);
    }
    const interpretados = interpretarArquivos(lidos, caminho);
    switch (interpretados.situacao) {
      case "valido":
        return { ok: true, lidos, conteudo: interpretados.conteudo };
      case "sem-campanha":
        return falha(
          "campanha-nao-encontrada",
          `A pasta "${caminho}" não tem uma Campanha (falta o arquivo ${ARQUIVO_DA_CAMPANHA}). Verifique se é a pasta certa.`,
        );
      case "versao-mais-nova":
        return falha(
          "versao-mais-nova",
          `A Campanha em "${caminho}" foi salva por uma versão mais nova do aplicativo. Atualize o aplicativo para abri-la.`,
        );
      case "danificado":
        return falha(
          "arquivo-danificado",
          `O arquivo ${interpretados.arquivo} em "${caminho}" está danificado, por isso a Campanha não foi aberta. O arquivo não foi alterado.`,
        );
    }
  }

  #avisar(tipo: AvisoDasCopias["tipo"], mensagem: string): void {
    this.#avisoDasCopias = { tipo, mensagem };
    this.#aoMudar();
  }

  #trocar(campanha: Campanha | null, itens: Itens): void {
    const pasta = campanha && pastaDeCampanha(campanha.pasta);
    this.#atual = campanha;
    this.#abertura += 1;
    this.#avisoDasCopias = null;
    this.#notas.trocarCampanha(pasta, itens.notas);
    this.#personagens.trocarCampanha(pasta, itens.personagens);
    this.#mapas.trocarCampanha(pasta, itens.mapas);
    this.#encontros.trocarCampanha(pasta, itens.encontros);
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
