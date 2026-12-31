import {
  arquivosOpcionais,
  interpretarArquivos,
  lerArquivos,
  semItens,
  type ArquivosLidos,
  type ConteudoDaCampanha,
  type Textos,
} from "./arquivos-da-campanha";
import {
  ARQUIVO_DA_CAMPANHA,
  ofereceEvolucao,
  serializarCampanha,
  type Campanha,
  type Evolucao,
} from "./campanha";
import { semCombate } from "./combate";
import type { Combates } from "./combates";
import {
  restauracaoDeCopia,
  substituicao,
  type Copias,
  type EstadoLido,
  type Operacao,
} from "./copias-de-seguranca";
import type { Encontros } from "./encontros";
import type { Gravador } from "./gravador";
import type { InventarioDoGrupo } from "./inventario-do-grupo";
import type { Mapas } from "./mapas";
import { explicarFalha } from "./mensagens";
import type { Notas } from "./notas";
import type { Personagens } from "./personagens";
import { ehTextoInvalido, pastaDeCampanha, type Pasta, type Portas } from "./portas";
import { falha, nenhumaCampanhaAberta, sucesso, type Falha, type Resultado } from "./resultado";
import { acharDefinicao } from "./sistemas";

export interface NovaCampanha {
  readonly nome: string;
  /** Identificador de um dos `consultas.sistemas()`. */
  readonly sistema: string;
  /** Uma das `consultas.evolucoesDoSistema()`. */
  readonly evolucao: Evolucao;
  readonly pasta: string;
}

/** O Sistema não muda depois da criação: as Fichas dependem dele. */
export interface MudancaDeCampanha {
  readonly nome?: string;
  readonly evolucao?: Evolucao;
}

/** O que o Mestre precisa saber de como a Campanha foi aberta e não coube em uma ação dele. */
export interface AvisoDaAbertura {
  readonly tipo: "problema" | "informacao";
  readonly mensagem: string;
}

export type Substituida =
  /** `guardadosEm` é a subpasta dos arquivos de antes, se eles não abriam. */
  | { readonly ok: true; readonly guardadosEm: string | null }
  /** Com `pelaMetade`, abrir a Campanha de novo termina a troca. */
  | (Falha & { readonly pelaMetade?: true });

/** Cria, abre, altera e fecha a Campanha. Há no máximo uma aberta por vez. */
export class CampanhaAberta {
  readonly #portas: Portas;
  readonly #gravador: Gravador;
  readonly #notas: Notas;
  readonly #personagens: Personagens;
  readonly #mapas: Mapas;
  readonly #encontros: Encontros;
  readonly #combates: Combates;
  readonly #inventarioDoGrupo: InventarioDoGrupo;
  readonly #copias: Copias;
  readonly #aoMudar: () => void;
  readonly #deUmaVez: (mudar: () => void) => void;
  #atual: Campanha | null = null;
  #abertura = 0;
  #avisoDaAbertura: AvisoDaAbertura | null = null;

  constructor(
    portas: Portas,
    gravador: Gravador,
    copias: Copias,
    itens: {
      readonly notas: Notas;
      readonly personagens: Personagens;
      readonly mapas: Mapas;
      readonly encontros: Encontros;
      readonly combates: Combates;
      readonly inventarioDoGrupo: InventarioDoGrupo;
    },
    aoMudar: () => void,
    /** Faz várias mudanças e só avisa depois da última. */
    deUmaVez: (mudar: () => void) => void,
  ) {
    this.#portas = portas;
    this.#gravador = gravador;
    this.#copias = copias;
    this.#notas = itens.notas;
    this.#personagens = itens.personagens;
    this.#mapas = itens.mapas;
    this.#encontros = itens.encontros;
    this.#combates = itens.combates;
    this.#inventarioDoGrupo = itens.inventarioDoGrupo;
    this.#aoMudar = aoMudar;
    this.#deUmaVez = deUmaVez;
  }

  get atual(): Campanha | null {
    return this.#atual;
  }

  /** Muda a cada vez que uma Campanha é aberta, restaurada ou fechada. */
  get abertura(): number {
    return this.#abertura;
  }

  /** Vale até a próxima abertura, restauração ou fechamento. */
  get avisoDaAbertura(): AvisoDaAbertura | null {
    return this.#avisoDaAbertura;
  }

  async criar(nova: NovaCampanha): Promise<Resultado> {
    const nome = nova.nome.trim();
    const sistema = acharDefinicao(nova.sistema)?.sistema;
    if (!nome) return nomeObrigatorio;
    if (!sistema) return falha("dados-invalidos", "Escolha o Sistema da Campanha.");
    if (!ofereceEvolucao(sistema, nova.evolucao)) return evolucaoObrigatoria;
    if (!nova.pasta) return falha("dados-invalidos", "Escolha a pasta da Campanha.");

    const pasta = pastaDeCampanha(nova.pasta);
    const livre = await this.conferirPastaLivre(nova.pasta);
    if (!livre.ok) return livre;

    const pendencias = await this.salvar();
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
    this.#trocar({ campanha, ...nadaNela });
    return sucesso;
  }

  /** Se a pasta não tem nada de outra Campanha, nem inteira nem em parte. */
  async conferirPastaLivre(caminho: string): Promise<Resultado> {
    const pasta = pastaDeCampanha(caminho);
    try {
      if (await this.#existe(pasta, ARQUIVO_DA_CAMPANHA)) {
        return falha(
          "campanha-ja-existe",
          `A pasta "${caminho}" já tem uma Campanha, que não foi alterada. Abra-a ou escolha outra pasta.`,
        );
      }
      // Sobrou de uma Campanha sem o arquivo principal: o primeiro item novo o substituiria.
      for (const arquivo of arquivosOpcionais) {
        if (!(await this.#existe(pasta, arquivo))) continue;
        return falha(
          "campanha-ja-existe",
          `A pasta "${caminho}" tem dados de outra Campanha (${arquivo}), que não foram alterados. Escolha outra pasta.`,
        );
      }
      if (await this.#copias.existem(pasta)) {
        return falha(
          "campanha-ja-existe",
          `A pasta "${caminho}" tem cópias de segurança de outra Campanha, que não foram alteradas. Para recuperar aquela Campanha, use "Abrir pasta"; se não for isso, escolha outra pasta.`,
        );
      }
    } catch (erro) {
      return falha(
        "falha-de-leitura",
        `Não foi possível conferir se a pasta está livre: ${explicarFalha(erro, pasta)}`,
      );
    }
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

    const pendencias = await this.salvar();
    if (!pendencias.ok) return pendencias;
    // Antes de qualquer mudança desta sessão, e com os textos do disco, não os migrados.
    const copia = await this.#copias.guardarSeMudou(caminho, lida.lidos.textos);
    this.#trocar(lida.conteudo);
    if (retomada.situacao === "desfeita") this.#avisar("problema", retomada.falha.erro.mensagem);
    else if (!copia.ok) this.#avisar("problema", copia.erro.mensagem);
    else if (retomada.situacao === "concluida") {
      this.#avisar(
        "informacao",
        "A restauração de uma cópia de segurança, ou a substituição da Campanha por uma importada, tinha sido interrompida e foi concluída agora.",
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
    const pendencias = await this.salvar();
    if (!pendencias.ok) {
      const { codigo, mensagem } = pendencias.erro;
      return falha(codigo, `A cópia de segurança não foi restaurada. ${mensagem}`);
    }

    const fim = await this.#porNoLugar(caminho, escolhida, restauracaoDeCopia);
    if (!fim.ok) return fim;
    this.#avisar(
      "informacao",
      fim.guardadosEm === null
        ? "A cópia de segurança foi restaurada. O estado de antes está entre as cópias: para voltar a ele, restaure-o."
        : `A cópia de segurança foi restaurada. Os arquivos de antes, que não abriam, foram guardados na pasta da Campanha, em "${fim.guardadosEm}".`,
    );
    return sucesso;
  }

  /**
   * Troca a Campanha da pasta por outro estado dela, que fica aberto. O de antes vai para as
   * cópias de segurança. Antes, `salvar` precisa ter dado certo.
   */
  async substituir(caminho: string, textos: Textos): Promise<Substituida> {
    const interpretados = interpretarArquivos({ textos, ilegiveis: [] }, caminho);
    if (interpretados.situacao !== "valido") {
      return falha("arquivo-danificado", "A Campanha não foi substituída: a nova não abre.");
    }
    const estado = { feitaEm: this.#portas.relogio.agora().toISOString(), arquivos: textos };
    return this.#porNoLugar(caminho, { estado, conteudo: interpretados.conteudo }, substituicao);
  }

  async #porNoLugar(
    caminho: string,
    { estado, conteudo }: Pick<EstadoLido, "estado" | "conteudo">,
    operacao: Operacao,
  ): Promise<Substituida> {
    const pasta = pastaDeCampanha(caminho);
    // O que o Mestre ainda mudar pertence ao estado que está saindo.
    this.#gravador.segurar(pasta);
    try {
      const fim = await this.#copias.restaurar(caminho, estado, operacao);
      if (fim.situacao === "intacta") return fim.falha;
      this.#gravador.descartar(pasta);
      if (fim.situacao === "pela-metade") {
        if (this.#atual?.pasta === caminho) {
          this.#trocar(null);
          this.#avisar("problema", fim.falha.erro.mensagem);
        }
        return { ...fim.falha, pelaMetade: true };
      }
      this.#trocar(conteudo);
      return { ok: true, guardadosEm: fim.guardadosEm };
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
    if (!ofereceEvolucao(this.#atual.sistema, evolucao)) return evolucaoObrigatoria;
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
    const pendencias = await this.salvar();
    if (!pendencias.ok) {
      if (!descartarNaoSalvo || !this.#atual) return pendencias;
      this.#gravador.descartar(pastaDeCampanha(this.#atual.pasta));
    }
    this.#trocar(null);
    return sucesso;
  }

  /** Acrescenta ao que já houver para dizer. */
  informar(mensagem: string): void {
    const antes = this.#avisoDaAbertura;
    this.#avisar(antes?.tipo ?? "informacao", antes ? `${mensagem} ${antes.mensagem}` : mensagem);
  }

  /** Só termina quando tudo o que mudou na Campanha aberta, se houver uma, está em disco. */
  async salvar(): Promise<Resultado> {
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

  #avisar(tipo: AvisoDaAbertura["tipo"], mensagem: string): void {
    this.#avisoDaAbertura = { tipo, mensagem };
    this.#aoMudar();
  }

  #trocar(conteudo: ConteudoDaCampanha | null): void {
    const { campanha, itens, combate, inventarioDoGrupo } = conteudo ?? { campanha: null, ...nadaNela };
    const pasta = campanha && pastaDeCampanha(campanha.pasta);
    // No meio, o Sistema já seria o da nova, e uma parte dos itens, da anterior.
    this.#deUmaVez(() => {
      this.#atual = campanha;
      this.#abertura += 1;
      this.#avisoDaAbertura = null;
      this.#notas.trocarCampanha(pasta, itens.notas);
      this.#personagens.trocarCampanha(pasta, itens.personagens);
      this.#mapas.trocarCampanha(pasta, itens.mapas);
      this.#encontros.trocarCampanha(pasta, itens.encontros);
      this.#combates.trocarCampanha(pasta, combate);
      this.#inventarioDoGrupo.trocarCampanha(pasta, inventarioDoGrupo);
    });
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

const nadaNela = { itens: semItens, combate: semCombate, inventarioDoGrupo: null };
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
