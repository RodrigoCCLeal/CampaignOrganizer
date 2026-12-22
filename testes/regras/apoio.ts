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
  readonly #trancados = new Set<string>();
  #segurando: (() => void)[] | null = null;
  #segurandoPreparacoes = false;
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

  /** Toda gravação na pasta falha até `normalizarGravacao`. */
  falharAoGravar(pasta: string, codigo: CodigoDeErroDeArmazenamento): void {
    this.#falhas.set(`gravar ${pasta}`, codigo);
  }

  /** Só a gravação deste arquivo falha, como se outro programa o estivesse usando. */
  trancar(arquivo: string): void {
    this.#trancados.add(arquivo);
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
    return this.#acessar("ler", pasta).get(arquivo) ?? null;
  }

  async gravarTexto(pasta: Pasta, arquivo: string, conteudo: string): Promise<void> {
    await this.#esperarSoltar();
    if (this.#trancados.has(arquivo)) throw new ErroDeArmazenamento("sem-permissao");
    this.#acessar("gravar", pasta).set(arquivo, conteudo);
    this.gravacoes.push({ caminho: arquivo, conteudo });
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
): ModuloDeRegras {
  return criarModuloDeRegras({
    armazenamento,
    relogio: { agora: () => new Date(agora) },
    ids: { novo: () => `id-${proximoId++}` },
  });
}
