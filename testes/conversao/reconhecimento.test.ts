import { expect, test } from "vitest";
import type { LinhaReconhecida, PaginaReconhecida } from "../../ferramentas/conversao";
import { abrir, ArquivosEmMemoria } from "./apoio";

/** Uma linha de 20 pontos de altura, a partir do canto de cima. */
const linha = (x0: number, y0: number, x1: number, texto: string): LinhaReconhecida => ({
  x0,
  y0,
  x1,
  y1: y0 + 20,
  texto,
});

const pagina = (pdf: number, ...linhas: LinhaReconhecida[]): PaginaReconhecida => ({
  pdf,
  largura: 1000,
  altura: 1400,
  linhas,
});

/** O texto da página 1 impressa, a segunda do PDF. */
function lida(...linhas: LinhaReconhecida[]): string {
  const conversao = abrir(new ArquivosEmMemoria());
  conversao.guardarReconhecido("manual", [pagina(1), pagina(2, ...linhas)]);
  return conversao.textoDaPagina("manual", 1);
}

test("o texto lido por OCR em duas colunas entra na ordem de leitura", () => {
  expect(
    lida(
      linha(520, 200, 900, "terceira"),
      linha(100, 240, 480, "segunda"),
      linha(100, 200, 480, "primeira"),
      linha(520, 240, 900, "quarta"),
    ),
  ).toBe("primeira\nsegunda\nterceira\nquarta");
});

test("um título de lado a lado separa o que está acima do que está abaixo dele", () => {
  expect(
    lida(
      linha(100, 200, 480, "acima, à esquerda"),
      linha(520, 200, 900, "acima, à direita"),
      linha(100, 300, 900, "Título da página inteira"),
      linha(100, 400, 480, "abaixo, à esquerda"),
      linha(520, 400, 900, "abaixo, à direita"),
    ).split("\n"),
  ).toEqual([
    "acima, à esquerda",
    "acima, à direita",
    "Título da página inteira",
    "abaixo, à esquerda",
    "abaixo, à direita",
  ]);
});

test("as células da mesma fileira de uma tabela ficam na mesma linha", () => {
  expect(
    lida(
      // O OCR lê cada coluna da tabela de uma vez, e nunca na mesma altura exata.
      linha(100, 200, 160, "Nível"),
      linha(100, 240, 130, "1º"),
      linha(250, 196, 330, "Magias"),
      linha(250, 243, 400, "luz, sombra"),
    ),
  ).toBe("Nível | Magias\n1º | luz, sombra");
});

test("o número na margem é o da página, e não texto dela", () => {
  const conversao = abrir(new ArquivosEmMemoria());
  conversao.guardarReconhecido("manual", [
    pagina(1),
    pagina(2, linha(100, 200, 480, "texto"), linha(100, 1360, 130, "1")),
    // No meio da página, um número sozinho é de uma tabela.
    pagina(3, linha(100, 700, 130, "2")),
  ]);
  expect(conversao.textoDaPagina("manual", 1)).toBe("texto");
  expect(conversao.textoDaPagina("manual", 2)).toBe("2");
  expect(conversao.conferirPaginas("manual")).toEqual({ conferem: 1, semNumero: 2, divergem: [] });
});
