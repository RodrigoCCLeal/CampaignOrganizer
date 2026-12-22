import type { Enquadramento, Pedaco, Tamanho } from "../regras";

/** Pedaços decodificados que ficam na memória, com cerca de 4 MB cada. */
const MAXIMO_NA_MEMORIA = 40;
const MAXIMO_DE_PEDIDOS = 6;

/**
 * Desenha em um canvas do tamanho da tela só os pedaços do Mapa que aparecem.
 * Enquanto um pedaço nítido não chega, o lugar dele mostra os menos detalhados.
 */
export class PintorDoMapa {
  readonly #canvas: HTMLCanvasElement;
  readonly #contexto: CanvasRenderingContext2D;
  readonly #enderecoDe: (arquivo: string) => string;
  readonly #aoFaltar: () => void;
  /** Do usado há mais tempo ao mais recente. */
  readonly #naMemoria = new Map<string, ImageBitmap>();
  readonly #pedidos = new Set<string>();
  readonly #ausentes = new Set<string>();
  readonly #cancelamento = new AbortController();
  #cena: { readonly quadro: Enquadramento; readonly tela: Tamanho } | null = null;
  #animacao = 0;

  /** `aoFaltar` avisa que um pedaço não pôde ser lido. */
  constructor(
    canvas: HTMLCanvasElement,
    enderecoDe: (arquivo: string) => string,
    aoFaltar: () => void,
  ) {
    const contexto = canvas.getContext("2d");
    if (!contexto) throw new Error("O canvas não está disponível.");
    this.#canvas = canvas;
    this.#contexto = contexto;
    this.#enderecoDe = enderecoDe;
    this.#aoFaltar = aoFaltar;
  }

  /** Desenha no próximo quadro. Chamar várias vezes no mesmo quadro desenha só a última. */
  mostrar(quadro: Enquadramento, tela: Tamanho): void {
    this.#cena = { quadro, tela };
    this.#agendar();
  }

  destruir(): void {
    cancelAnimationFrame(this.#animacao);
    this.#cancelamento.abort();
    for (const imagem of this.#naMemoria.values()) imagem.close();
    this.#naMemoria.clear();
  }

  #agendar(): void {
    if (this.#cancelamento.signal.aborted) return;
    this.#animacao ||= requestAnimationFrame(() => {
      this.#animacao = 0;
      this.#desenhar();
    });
  }

  #desenhar(): void {
    if (!this.#cena) return;
    const { quadro, tela } = this.#cena;
    const densidade = window.devicePixelRatio;
    this.#dimensionar(Math.round(tela.largura * densidade), Math.round(tela.altura * densidade));

    const niveis = quadro.pedacos(densidade);
    const nitidos = niveis.at(-1) ?? [];
    const completo = nitidos.every(({ arquivo }) => this.#naMemoria.has(arquivo));
    for (const pedaco of completo ? nitidos : niveis.flat()) this.#desenharPedaco(pedaco);

    // O menor nível fica sempre na memória: é o fundo de tudo.
    const necessarios = [...(niveis[0] ?? []), ...nitidos].map(({ arquivo }) => arquivo);
    this.#descartarAntigos(new Set(necessarios));
    for (const arquivo of necessarios) this.#pedir(arquivo);
  }

  #dimensionar(largura: number, altura: number): void {
    if (this.#canvas.width !== largura || this.#canvas.height !== altura) {
      // Também apaga o que estava desenhado.
      this.#canvas.width = largura;
      this.#canvas.height = altura;
    } else {
      this.#contexto.clearRect(0, 0, largura, altura);
    }
  }

  #desenharPedaco({ arquivo, x, y, largura, altura }: Pedaco): void {
    const imagem = this.#naMemoria.get(arquivo);
    if (!imagem) return;
    this.#contexto.drawImage(imagem, x, y, largura, altura);
    this.#naMemoria.delete(arquivo);
    this.#naMemoria.set(arquivo, imagem);
  }

  #descartarAntigos(necessarios: ReadonlySet<string>): void {
    for (const [arquivo, imagem] of this.#naMemoria) {
      if (this.#naMemoria.size <= MAXIMO_NA_MEMORIA) return;
      if (necessarios.has(arquivo)) continue;
      imagem.close();
      this.#naMemoria.delete(arquivo);
    }
  }

  /** O que passar do máximo de pedidos é pedido no próximo desenho, se ainda aparecer. */
  #pedir(arquivo: string): void {
    if (this.#pedidos.size >= MAXIMO_DE_PEDIDOS) return;
    if (this.#naMemoria.has(arquivo) || this.#pedidos.has(arquivo)) return;
    if (this.#ausentes.has(arquivo)) return;
    this.#pedidos.add(arquivo);
    void this.#carregar(arquivo).finally(() => {
      this.#pedidos.delete(arquivo);
      this.#agendar();
    });
  }

  async #carregar(arquivo: string): Promise<void> {
    const { signal } = this.#cancelamento;
    try {
      const resposta = await fetch(this.#enderecoDe(arquivo), { signal });
      if (!resposta.ok) throw new Error(`Resposta ${resposta.status} para ${arquivo}`);
      const imagem = await createImageBitmap(await resposta.blob());
      if (signal.aborted) imagem.close();
      else this.#naMemoria.set(arquivo, imagem);
    } catch {
      if (signal.aborted) return;
      this.#ausentes.add(arquivo);
      this.#aoFaltar();
    }
  }
}
