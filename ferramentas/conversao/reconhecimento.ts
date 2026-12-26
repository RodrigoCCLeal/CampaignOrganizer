import type { PaginaExtraida } from "./paginas";

/** Uma linha lida por OCR, com o retângulo dela na imagem. */
export interface LinhaReconhecida {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  readonly texto: string;
}

/** Uma página de um livro que é só imagem, como `reconhecer.ps1` a devolve. */
export interface PaginaReconhecida {
  /** A partir de 1. */
  readonly pdf: number;
  readonly largura: number;
  readonly altura: number;
  /** Em qualquer ordem. */
  readonly linhas: readonly LinhaReconhecida[];
}

/** O quanto da largura uma linha pode passar do meio da página sem ser de uma coluna só. */
const FOLGA_DO_MEIO = 0.02;
/** O quanto da altura da página, em cima e embaixo, pode ter o número dela, como em `extrair.py`. */
const MARGEM = 0.08;

/** Põe o que o OCR leu na forma em que `extrair.py` devolve uma página. */
export function lerReconhecida(pagina: PaginaReconhecida): PaginaExtraida {
  const { pdf, largura, altura, linhas } = pagina;
  const numero = linhas.find(
    ({ y0, y1, texto }) =>
      (y1 <= altura * MARGEM || y0 >= altura * (1 - MARGEM)) && /^\d{1,3}$/.test(texto.trim()),
  );
  return {
    pdf,
    impresso: numero ? Number(numero.texto) : null,
    linhas: emOrdemDeLeitura(
      linhas.filter((linha) => linha !== numero),
      largura,
    ),
  };
}

/** De cima para baixo; entre duas linhas da largura da página, uma coluna e depois a outra. */
function emOrdemDeLeitura(linhas: readonly LinhaReconhecida[], largura: number): readonly string[] {
  const meio = largura / 2;
  const folga = largura * FOLGA_DO_MEIO;
  const escritas: string[] = [];
  let esquerda: LinhaReconhecida[] = [];
  let direita: LinhaReconhecida[] = [];
  const fecharFaixa = () => {
    escritas.push(...escrever(esquerda), ...escrever(direita));
    esquerda = [];
    direita = [];
  };
  for (const linha of [...linhas].sort((a, b) => a.y0 - b.y0)) {
    if (linha.x0 < meio - folga && linha.x1 > meio + folga) {
      fecharFaixa();
      escritas.push(linha.texto);
    } else if ((linha.x0 + linha.x1) / 2 < meio) esquerda.push(linha);
    else direita.push(linha);
  }
  fecharFaixa();
  return escritas;
}

/** O que está na mesma altura vira uma linha só, com " | " entre as partes, como as células de uma tabela. */
function escrever(linhas: readonly LinhaReconhecida[]): readonly string[] {
  const meioDe = ({ y0, y1 }: LinhaReconhecida) => (y0 + y1) / 2;
  const fileiras: LinhaReconhecida[][] = [];
  for (const linha of [...linhas].sort((a, b) => meioDe(a) - meioDe(b))) {
    const primeira = fileiras.at(-1)?.[0];
    if (primeira && meioDe(linha) - meioDe(primeira) < (primeira.y1 - primeira.y0) / 2) {
      fileiras.at(-1)?.push(linha);
    } else fileiras.push([linha]);
  }
  return fileiras.map((partes) =>
    partes
      .sort((a, b) => a.x0 - b.x0)
      .map(({ texto }) => texto)
      .join(" | "),
  );
}
