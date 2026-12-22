import { nomeSemExtensao } from "./imagens";
import type { ImagemDeMapa, Tamanho } from "./portas";

/** Um lugar na imagem do Mapa, relativo às dimensões dela: vai de 0 a 1 em cada eixo. */
export interface Posicao {
  readonly x: number;
  readonly y: number;
}

/** Um lugar na área em que o Mapa aparece, em pixels de CSS, a partir do canto superior esquerdo. */
export interface Ponto {
  readonly x: number;
  readonly y: number;
}

/** O que lembrar para mostrar o Mapa do mesmo jeito, em qualquer tamanho de tela. */
export interface Vista {
  /** O que fica no meio da tela. */
  readonly centro: Posicao;
  /** Pixels de CSS por pixel da imagem, ou `null` para seguir o ajuste à tela. */
  readonly zoom: number | null;
}

export const vistaAjustada: Vista = { centro: { x: 0.5, y: 0.5 }, zoom: null };

/** Um pedaço da imagem e onde desenhá-lo, em pixels da tela (não de CSS). */
export interface Pedaco {
  /** Referência relativa à pasta da Campanha. */
  readonly arquivo: string;
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly altura: number;
}

const ZOOM_MAXIMO = 8;

/** O mesmo que em `src-tauri/src/pedacos.rs`, que gera os arquivos. */
const LADO_DO_PEDACO = 1024;

/**
 * Como um Mapa aparece em uma área da tela. É o único lugar que converte entre
 * pontos da tela e posições na imagem. Não muda: cada ação devolve a nova vista.
 */
export class Enquadramento {
  /** Pixels de CSS por pixel da imagem. */
  readonly escala: number;
  readonly podeAproximar: boolean;
  readonly podeAfastar: boolean;
  readonly #mapa: ImagemDeMapa;
  readonly #tela: Tamanho;
  readonly #centro: Posicao;
  readonly #ajuste: number;

  constructor(mapa: ImagemDeMapa, tela: Tamanho, { centro, zoom }: Vista) {
    this.#mapa = mapa;
    this.#tela = tela;
    this.#centro = centro;
    this.#ajuste = Math.min(tela.largura / mapa.largura, tela.altura / mapa.altura);
    const maximo = Math.max(ZOOM_MAXIMO, this.#ajuste);
    this.escala = zoom === null ? this.#ajuste : limitar(zoom, this.#ajuste, maximo);
    this.podeAproximar = this.escala < maximo;
    this.podeAfastar = this.escala > this.#ajuste;
  }

  /** Fora da imagem, passa de 0 a 1. */
  posicaoEm({ x, y }: Ponto): Posicao {
    return {
      x: this.#centro.x + (x - this.#tela.largura / 2) / (this.#mapa.largura * this.escala),
      y: this.#centro.y + (y - this.#tela.altura / 2) / (this.#mapa.altura * this.escala),
    };
  }

  pontoDe({ x, y }: Posicao): Ponto {
    return {
      x: this.#tela.largura / 2 + (x - this.#centro.x) * this.#mapa.largura * this.escala,
      y: this.#tela.altura / 2 + (y - this.#centro.y) * this.#mapa.altura * this.escala,
    };
  }

  /** Como `pontoDe`, mas a partir do canto da imagem: só muda com o zoom, não com o arraste. */
  deslocamentoDe({ x, y }: Posicao): Ponto {
    return { x: x * this.#mapa.largura * this.escala, y: y * this.#mapa.altura * this.escala };
  }

  /** Multiplica o zoom sem tirar do lugar o que está no ponto; sem ele, no meio da tela. */
  ampliar(fator: number, ponto: Ponto = this.#meio): Vista {
    const zoom = this.escala * fator;
    if (zoom <= this.#ajuste) return vistaAjustada;
    const novo = new Enquadramento(this.#mapa, this.#tela, { centro: this.#centro, zoom });
    return novo.levar(this.posicaoEm(ponto), ponto);
  }

  /** Arrasta o Mapa até a posição ficar no ponto. O meio da tela nunca sai da imagem. */
  levar(posicao: Posicao, ponto: Ponto): Vista {
    const { x, y } = this.posicaoEm(ponto);
    return {
      centro: {
        x: limitar(this.#centro.x + posicao.x - x, 0, 1),
        y: limitar(this.#centro.y + posicao.y - y, 0, 1),
      },
      zoom: this.escala,
    };
  }

  /** Anda com a tela sobre a imagem, em pixels de CSS. */
  andar({ x, y }: Ponto): Vista {
    const meio = this.#meio;
    return this.levar(this.posicaoEm({ x: meio.x + x, y: meio.y + y }), meio);
  }

  /**
   * Move o Mapa o mínimo para a posição aparecer, a `folga` pixels da borda;
   * `null` se ela já aparece.
   */
  trazer(posicao: Posicao, folga: number): Vista | null {
    const { x, y } = this.pontoDe(posicao);
    const { largura, altura } = this.#tela;
    // Meio pixel de tolerância: na borda da imagem ajustada, a conta não é exata.
    const aparece = x >= -0.5 && x <= largura + 0.5 && y >= -0.5 && y <= altura + 0.5;
    if (aparece) return null;
    return this.levar(posicao, {
      x: limitar(x, folga, largura - folga),
      y: limitar(y, folga, altura - folga),
    });
  }

  /**
   * Os pedaços que aparecem, por nível, do menos ao mais detalhado. O último é o
   * que a tela precisa; os outros servem de fundo enquanto ele não carrega.
   * `densidade` é quantos pixels a tela tem por pixel de CSS.
   */
  pedacos(densidade: number): readonly (readonly Pedaco[])[] {
    const { largura, altura } = this.#mapa;
    const ultimo = Math.max(0, Math.ceil(Math.log2(Math.max(largura, altura) / LADO_DO_PEDACO)));
    // A folga evita um nível a mais quando a escala é exata, mas a conta não.
    const necessario = Math.floor(Math.log2(1 / (this.escala * densidade)) + 1e-9);
    const niveis: Pedaco[][] = [];
    for (let nivel = ultimo; nivel >= limitar(necessario, 0, ultimo); nivel--) {
      niveis.push(this.#pedacosDoNivel(nivel, densidade));
    }
    return niveis;
  }

  #pedacosDoNivel(nivel: number, densidade: number): Pedaco[] {
    const { imagem, largura, altura } = this.#mapa;
    const pasta = `pedacos/${nomeSemExtensao(imagem)}`;
    const passo = LADO_DO_PEDACO * 2 ** nivel;
    const inicio = this.pontoDe({ x: 0, y: 0 });
    const escala = this.escala * densidade;
    const colunas = faixa(inicio.x * densidade, this.#tela.largura * densidade, largura, passo, escala);
    const linhas = faixa(inicio.y * densidade, this.#tela.altura * densidade, altura, passo, escala);
    return linhas.flatMap(({ indice: linha, de: y, ate: base }) =>
      colunas.map(({ indice: coluna, de: x, ate: direita }) => ({
        arquivo: `${pasta}/${nivel}-${coluna}-${linha}.jpg`,
        x,
        y,
        largura: direita - x,
        altura: base - y,
      })),
    );
  }

  get #meio(): Ponto {
    return { x: this.#tela.largura / 2, y: this.#tela.altura / 2 };
  }
}

/** Em um eixo, os pedaços que aparecem e as bordas deles, arredondadas para não haver emenda. */
function faixa(inicio: number, tela: number, imagem: number, passo: number, escala: number) {
  const primeiro = Math.max(0, Math.floor(-inicio / escala / passo));
  const pedacos: { indice: number; de: number; ate: number }[] = [];
  for (let indice = primeiro; indice * passo < imagem; indice++) {
    const de = Math.round(inicio + indice * passo * escala);
    if (de >= tela) break;
    const ate = Math.round(inicio + Math.min(imagem, (indice + 1) * passo) * escala);
    if (ate > 0 && ate > de) pedacos.push({ indice, de, ate });
  }
  return pedacos;
}

function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.min(Math.max(valor, minimo), maximo);
}
