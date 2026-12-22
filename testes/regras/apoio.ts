import {
  criarModuloDeRegras,
  ErroDeArmazenamento,
  type Armazenamento,
  type CodigoDeErroDeArmazenamento,
  type ModuloDeRegras,
  type ImagemDeMapa,
  type Pasta,
  type Preparacao,
  type Tamanho,
} from "../../src/regras";

export interface PreparacaoSegurada {
  readonly imagem: string;
  readonly andar: (fracao: number) => void;
  concluir: () => void;
  cancelada: boolean;
}

/** Faz as vezes dos pedaços no disco em memória. */
export function pedacosDe(imagem: string): string {
  return `pedaços de ${imagem}`;
}

/** Disco em memória. Sobrevive ao módulo de regras, como o disco sobrevive ao app. */
export class ArmazenamentoEmMemoria implements Armazenamento {
  readonly #pastas = new Map<string, Map<string, string>>([["dados", new Map()]]);
  readonly #falhas = new Map<string, CodigoDeErroDeArmazenamento>();
  readonly #imagensDoComputador = new Map<string, { conteudo: string; tamanho: Tamanho | null }>();
  readonly #pacotesDoComputador = new Map<string, string>();
  readonly #falhasDosPacotes = new Map<string, CodigoDeErroDeArmazenamento>();
  readonly #trancados = new Set<string>();
  readonly #estragados = new Set<string>();
  readonly #inacessiveis = new Set<string>();
  #segurando: (() => void)[] | null = null;
  #segurandoPreparacoes = false;
  #mudancasAteFalhar: { faltam: number; repeticao: "uma vez" | "sempre" } | null = null;
  /** As preparações de Mapa ainda sem fim, na ordem. */
  readonly preparacoes: PreparacaoSegurada[] = [];
  /** Conteúdo de cada gravação concluída, na ordem. */
  readonly gravacoes: { caminho: string; conteudo: string }[] = [];

  criarPasta(caminho: string): void {
    this.#pastas.set(caminho, new Map());
  }

  removerPasta(caminho: string): void {
    this.#pastas.delete(caminho);
  }

  /** O que está "em disco", para conferir ou preparar um arquivo sem passar pelo app. */
  conteudo(pasta: string, arquivo: string): string | undefined {
    return this.#pastas.get(pasta)?.get(arquivo);
  }

  arquivos(pasta: string): readonly string[] {
    return [...(this.#pastas.get(pasta)?.keys() ?? [])];
  }

  colocar(pasta: string, arquivo: string, conteudo: string): void {
    this.#pastas.get(pasta)?.set(arquivo, conteudo);
  }

  remover(pasta: string, arquivo: string): void {
    this.#pastas.get(pasta)?.delete(arquivo);
  }

  /** Uma imagem fora da Campanha, que o Mestre pode escolher. Só PNG e JPEG têm tamanho. */
  colocarImagemNoComputador(
    caminho: string,
    conteudo: string,
    tamanho: Tamanho | null = null,
  ): void {
    this.#imagensDoComputador.set(caminho, { conteudo, tamanho });
  }

  /** Um arquivo fora do aplicativo, que o Mestre pode escolher para importar. */
  colocarPacoteNoComputador(caminho: string, conteudo: string): void {
    this.#pacotesDoComputador.set(caminho, conteudo);
  }

  /** Ler o arquivo escolhido falha assim. */
  estragarPacoteNoComputador(caminho: string, codigo: CodigoDeErroDeArmazenamento): void {
    this.#falhasDosPacotes.set(caminho, codigo);
  }

  /** Toda gravação na pasta falha até `normalizarGravacao`. */
  falharAoGravar(pasta: string, codigo: CodigoDeErroDeArmazenamento): void {
    this.#falhas.set(`gravar ${pasta}`, codigo);
  }

  /** Só gravar ou apagar este arquivo falha, como se outro programa o estivesse usando. */
  trancar(arquivo: string): void {
    this.#trancados.add(arquivo);
  }

  destrancar(arquivo: string): void {
    this.#trancados.delete(arquivo);
  }

  /** Este arquivo existe, mas o sistema não deixa ler, até `liberarLeitura`. */
  impedirLeitura(arquivo: string): void {
    this.#inacessiveis.add(arquivo);
  }

  liberarLeitura(arquivo: string): void {
    this.#inacessiveis.delete(arquivo);
  }

  /** O arquivo passa a não ser texto, como depois de um defeito no disco. */
  estragar(arquivo: string): void {
    this.#estragados.add(arquivo);
  }

  normalizarGravacao(pasta: string): void {
    this.#falhas.delete(`gravar ${pasta}`);
  }

  falharAoLer(pasta: string, codigo: CodigoDeErroDeArmazenamento): void {
    this.#falhas.set(`ler ${pasta}`, codigo);
  }

  /** Só apagar falha, como com um arquivo aberto em outro programa. */
  falharAoApagar(pasta: string, codigo: CodigoDeErroDeArmazenamento): void {
    this.#falhas.set(`apagar ${pasta}`, codigo);
  }

  /**
   * A mudança em disco de número `posicao`, a partir de 0, falha. Com "sempre", todas
   * as seguintes também: é o que o disco vê quando o app é encerrado naquele ponto.
   */
  falharNaMudanca(posicao: number, repeticao: "uma vez" | "sempre"): void {
    this.#mudancasAteFalhar = { faltam: posicao, repeticao };
  }

  /** Volta ao normal e diz se a falha pedida chegou a acontecer. */
  normalizarMudancas(): boolean {
    const aconteceu = (this.#mudancasAteFalhar?.faltam ?? -1) < 0;
    this.#mudancasAteFalhar = null;
    return aconteceu;
  }

  /** Chamada logo antes de cada mudança em disco. */
  antesDeMudar: () => void = () => undefined;

  #contarMudanca(): void {
    this.antesDeMudar();
    const falha = this.#mudancasAteFalhar;
    if (!falha) return;
    falha.faltam -= 1;
    if (falha.faltam === -1 || (falha.faltam < 0 && falha.repeticao === "sempre")) {
      throw new ErroDeArmazenamento("disco-cheio");
    }
  }

  normalizarApagar(pasta: string): void {
    this.#falhas.delete(`apagar ${pasta}`);
  }

  /** Disco lento: gravações e cópias só andam quando `soltarGravacoes` for chamado. */
  segurarGravacoes(): void {
    this.#segurando = [];
  }

  /** Quantas esperam por `soltarGravacoes`. */
  get seguradas(): number {
    return this.#segurando?.length ?? 0;
  }

  soltarGravacoes(): void {
    const seguradas = this.#segurando ?? [];
    this.#segurando = null;
    for (const soltar of seguradas) soltar();
  }

  async lerTexto(pasta: Pasta, arquivo: string): Promise<string | null> {
    const conteudo = this.#acessar("ler", pasta).get(arquivo) ?? null;
    if (this.#inacessiveis.has(arquivo)) throw new ErroDeArmazenamento("sem-permissao");
    if (this.#estragados.has(arquivo)) throw new ErroDeArmazenamento("texto-invalido");
    return conteudo;
  }

  async gravarTexto(pasta: Pasta, arquivo: string, conteudo: string): Promise<void> {
    await this.#esperarSoltar();
    if (this.#trancados.has(arquivo)) throw new ErroDeArmazenamento("sem-permissao");
    this.#contarMudanca();
    this.#acessar("gravar", pasta).set(arquivo, conteudo);
    this.#estragados.delete(arquivo);
    this.gravacoes.push({ caminho: arquivo, conteudo });
  }

  async apagarArquivo(pasta: Pasta, arquivo: string): Promise<void> {
    if (this.#trancados.has(arquivo)) throw new ErroDeArmazenamento("sem-permissao");
    this.#contarMudanca();
    this.#acessar("apagar", pasta).delete(arquivo);
  }

  async listarDados(): Promise<readonly string[]> {
    return [...this.#acessar("ler", { tipo: "dados" }).keys()];
  }

  async lerPacote(origem: string): Promise<string> {
    const falha = this.#falhasDosPacotes.get(origem);
    if (falha) throw new ErroDeArmazenamento(falha);
    const conteudo = this.#pacotesDoComputador.get(origem);
    if (conteudo === undefined) throw new ErroDeArmazenamento("arquivo-ilegivel");
    return conteudo;
  }

  async listarCopias(pasta: Pasta): Promise<readonly string[]> {
    const nomes = [...this.#acessar("ler", pasta).keys()]
      .filter((arquivo) => arquivo.startsWith("copias/"))
      .map((arquivo) => arquivo.split("/")[1]!);
    return [...new Set(nomes)];
  }

  lerCopia(pasta: Pasta, nome: string): Promise<string | null> {
    return this.lerTexto(pasta, `copias/${nome}`);
  }

  gravarCopia(pasta: Pasta, nome: string, conteudo: string): Promise<void> {
    return this.gravarTexto(pasta, `copias/${nome}`, conteudo);
  }

  apagarCopia(pasta: Pasta, nome: string): Promise<void> {
    return this.apagarArquivo(pasta, `copias/${nome}`);
  }

  async guardarArquivos(
    pasta: Pasta,
    arquivos: readonly string[],
    destino: string,
  ): Promise<void> {
    this.#contarMudanca();
    const emDisco = this.#acessar("gravar", pasta);
    for (const arquivo of arquivos) {
      emDisco.set(`copias/${destino}/${arquivo}`, emDisco.get(arquivo)!);
    }
  }

  async copiarImagem(origem: string, pasta: Pasta, arquivo: string): Promise<void> {
    await this.#esperarSoltar();
    this.#acessar("gravar", pasta).set(arquivo, this.#escolhida(origem).conteudo);
  }

  async medirImagemDeMapa(origem: string): Promise<Tamanho> {
    const { tamanho } = this.#escolhida(origem);
    if (!tamanho) throw new ErroDeArmazenamento("mapa-invalido");
    return tamanho;
  }

  #escolhida(origem: string) {
    const imagem = this.#imagensDoComputador.get(origem);
    if (!imagem) throw new ErroDeArmazenamento("imagem-ilegivel");
    return imagem;
  }

  /** As próximas preparações só andam e terminam quando o teste mandar, por `preparacoes`. */
  segurarPreparacoes(): void {
    this.#segurandoPreparacoes = true;
  }

  prepararMapa(
    pasta: Pasta,
    { imagem }: ImagemDeMapa,
    refazer: boolean,
    aoAndar: (fracao: number) => void,
  ): Preparacao {
    const gravar = () => {
      const arquivos = this.#acessar("gravar", pasta);
      if (!arquivos.has(imagem)) throw new ErroDeArmazenamento("original-ausente");
      const prontos = arquivos.has(pedacosDe(imagem)) && !refazer;
      if (!prontos) arquivos.set(pedacosDe(imagem), "pedaços");
    };
    if (!this.#segurandoPreparacoes) {
      return { fim: Promise.resolve().then(gravar), cancelar: () => undefined };
    }
    const segurada: PreparacaoSegurada = {
      imagem,
      andar: aoAndar,
      concluir: () => undefined,
      cancelada: false,
    };
    this.preparacoes.push(segurada);
    const fim = new Promise<void>((concluir) => (segurada.concluir = concluir)).then(gravar);
    return { fim, cancelar: () => (segurada.cancelada = true) };
  }

  async apagarImagem(pasta: Pasta, imagem: string): Promise<void> {
    this.#acessar("apagar", pasta).delete(imagem);
  }

  async apagarPedacos(pasta: Pasta, imagem: string): Promise<void> {
    this.#acessar("apagar", pasta).delete(pedacosDe(imagem));
  }

  async #esperarSoltar(): Promise<void> {
    const fila = this.#segurando;
    if (fila) await new Promise<void>((soltar) => fila.push(soltar));
  }

  #acessar(operacao: "ler" | "gravar" | "apagar", pasta: Pasta): Map<string, string> {
    const nome = pasta.tipo === "dados" ? "dados" : pasta.caminho;
    const arquivos = this.#pastas.get(nome);
    if (!arquivos) throw new ErroDeArmazenamento("pasta-inexistente");
    const falha = this.#falhas.get(`${operacao} ${nome}`);
    if (falha) throw new ErroDeArmazenamento(falha);
    return arquivos;
  }
}

/** Abre o app sobre um disco. Chamar de novo com o mesmo disco equivale a reabrir o app. */
export async function abrirApp(
  armazenamento: ArmazenamentoEmMemoria,
  agora = "2026-01-10T20:00:00.000Z",
): Promise<ModuloDeRegras> {
  const regras = montarApp(armazenamento, agora);
  await regras.acoes.iniciar();
  return regras;
}

let proximoId = 1;

/** O app ainda sem `iniciar`, para os testes que conferem o resultado dessa ação. */
export function montarApp(
  armazenamento: ArmazenamentoEmMemoria,
  agora = "2026-01-10T20:00:00.000Z",
  pacotes: readonly string[] = [],
): ModuloDeRegras {
  return criarModuloDeRegras({
    armazenamento,
    relogio: { agora: () => new Date(agora) },
    ids: { novo: () => `id-${proximoId++}` },
    pacotesDoAplicativo: pacotes,
  });
}
