import { describe, expect, test } from "vitest";
import { Enquadramento, vistaAjustada, type PosicaoNoMapa, type Vista } from "../../src/regras";

const MAPA = { imagem: "imagens/abc.png", largura: 8000, altura: 4000 };
const TELA = { largura: 1000, altura: 800 };

const enquadrar = (vista: Vista = vistaAjustada, tela = TELA, mapa = MAPA) =>
  new Enquadramento(mapa, tela, vista);

function esperarPonto(ponto: { x: number; y: number }, x: number, y: number): void {
  expect(ponto.x).toBeCloseTo(x, 6);
  expect(ponto.y).toBeCloseTo(y, 6);
}

describe("ajustar à tela", () => {
  test("o Mapa inteiro aparece, no meio, encostado no lado mais apertado", () => {
    const quadro = enquadrar();
    expect(quadro.escala).toBe(0.125);
    esperarPonto(quadro.pontoDe({ x: 0, y: 0 }), 0, 150);
    esperarPonto(quadro.pontoDe({ x: 1, y: 1 }), 1000, 650);
  });

  test("acompanha a mudança de tamanho da tela", () => {
    expect(enquadrar(vistaAjustada, { largura: 600, altura: 800 }).escala).toBe(0.075);
    expect(enquadrar(vistaAjustada, { largura: 2000, altura: 200 }).escala).toBe(0.05);
  });

  test("um Mapa pequeno é ampliado até caber", () => {
    const pequeno = { imagem: "imagens/p.png", largura: 100, altura: 100 };
    expect(enquadrar(vistaAjustada, TELA, pequeno).escala).toBe(8);
  });
});

describe("zoom", () => {
  test("o ponto sob o cursor continua sob o cursor, ao aproximar e ao afastar", () => {
    const cursor = { x: 730, y: 420 };
    const antes = enquadrar();
    const alvo = antes.posicaoEm(cursor);
    esperarPonto(alvo, 0.73, 0.54);

    const perto = enquadrar(antes.ampliar(4, cursor));
    expect(perto.escala).toBe(0.5);
    esperarPonto(perto.pontoDe(alvo), 730, 420);
    const longe = enquadrar(perto.ampliar(0.5, cursor));
    expect(longe.escala).toBe(0.25);
    esperarPonto(longe.pontoDe(alvo), 730, 420);
  });

  test("sem um ponto, vale o meio da tela", () => {
    esperarPonto(enquadrar(enquadrar().ampliar(3)).pontoDe({ x: 0.5, y: 0.5 }), 500, 400);
  });

  test("vai do ajuste à tela até 8 vezes o tamanho original", () => {
    expect(enquadrar(enquadrar().ampliar(1000)).escala).toBe(8);
    const perto = enquadrar(enquadrar().ampliar(2, { x: 10, y: 160 }));
    expect(perto.ampliar(0.01, { x: 10, y: 160 })).toEqual(vistaAjustada);
  });

  test("informa quando não dá para aproximar ou afastar mais", () => {
    expect(enquadrar()).toMatchObject({ podeAfastar: false, podeAproximar: true });
    expect(enquadrar(enquadrar().ampliar(2))).toMatchObject({ podeAfastar: true, podeAproximar: true });
    expect(enquadrar(enquadrar().ampliar(1000))).toMatchObject({ podeAfastar: true, podeAproximar: false });
  });
});

describe("arraste", () => {
  test("leva o ponto agarrado para onde o cursor foi, sem mudar o zoom", () => {
    const antes = enquadrar(enquadrar().ampliar(4));
    const agarrado = antes.posicaoEm({ x: 300, y: 300 });
    const depois = enquadrar(antes.levar(agarrado, { x: 450, y: 220 }));
    expect(depois.escala).toBe(antes.escala);
    esperarPonto(depois.pontoDe(agarrado), 450, 220);
  });

  test("o Mapa não some da tela: a borda para no meio dela", () => {
    const antes = enquadrar(enquadrar().ampliar(4));
    const depois = enquadrar(antes.levar({ x: 0, y: 0 }, { x: 90000, y: 90000 }));
    esperarPonto(depois.pontoDe({ x: 0, y: 0 }), 500, 400);
  });
});

test("ao mudar o tamanho da tela, o que está no meio continua no meio, com o mesmo zoom", () => {
  const antes = enquadrar(enquadrar().ampliar(6, { x: 200, y: 300 }));
  const meio: PosicaoNoMapa = antes.posicaoEm({ x: 500, y: 400 });
  const depois = enquadrar(antes.ampliar(1), { largura: 680, altura: 500 });
  expect(depois.escala).toBe(antes.escala);
  esperarPonto(depois.pontoDe(meio), 340, 250);
});

describe("pedaços a desenhar", () => {
  const nomes = (quadro: Enquadramento, densidade = 1) =>
    quadro.pedacos(densidade).map((nivel) => nivel.map(({ arquivo }) => arquivo));

  test("ajustado, basta o menor nível, em um pedaço só", () => {
    const [nivel, ...outros] = enquadrar().pedacos(1);
    expect(outros).toEqual([]);
    expect(nivel).toEqual([
      { arquivo: "pedacos/abc/3-0-0.jpg", x: 0, y: 150, largura: 1000, altura: 500 },
    ]);
  });

  test("de perto, vêm os níveis do menor ao que tem a resolução necessária, só com o que aparece", () => {
    // Em escala 1, com o canto superior esquerdo do Mapa no canto da tela.
    const quadro = enquadrar({ centro: { x: 500 / 8000, y: 400 / 4000 }, zoom: 1 });
    expect(nomes(quadro)).toEqual([
      ["pedacos/abc/3-0-0.jpg"],
      ["pedacos/abc/2-0-0.jpg"],
      ["pedacos/abc/1-0-0.jpg"],
      ["pedacos/abc/0-0-0.jpg"],
    ]);
  });

  test("em uma tela mais densa, o nível tem mais resolução, e as medidas são pixels dela", () => {
    const niveis = enquadrar().pedacos(2);
    expect(niveis).toHaveLength(2);
    expect(niveis[0]).toEqual([
      { arquivo: "pedacos/abc/3-0-0.jpg", x: 0, y: 300, largura: 2000, altura: 1000 },
    ]);
    // 2000 × 1000 px em pedaços de 1024.
    expect(niveis[1]).toEqual([
      { arquivo: "pedacos/abc/2-0-0.jpg", x: 0, y: 300, largura: 1024, altura: 1000 },
      { arquivo: "pedacos/abc/2-1-0.jpg", x: 1024, y: 300, largura: 976, altura: 1000 },
    ]);
  });

  test("pedaços vizinhos se encostam em pixels inteiros, sem emenda", () => {
    const quadro = enquadrar({ centro: { x: 0.4137, y: 0.5519 }, zoom: 0.3371 });
    const pedacos = quadro.pedacos(1.25).at(-1)!;
    for (const { arquivo, x, largura } of pedacos) {
      expect(Number.isInteger(x) && Number.isInteger(largura)).toBe(true);
      const [, coluna, linha] = /(\d+)-(\d+)\.jpg$/.exec(arquivo)!.map(Number);
      const vizinho = pedacos.find((p) => p.arquivo.endsWith(`-${coluna! + 1}-${linha}.jpg`));
      if (vizinho) expect(vizinho.x).toBe(x + largura);
    }
    expect(pedacos.length).toBeGreaterThan(1);
  });

  test("medidas ímpares são arredondadas para cima a cada nível", () => {
    const impar = { imagem: "imagens/i.jpg", largura: 2049, altura: 1025 };
    const quadro = enquadrar(vistaAjustada, { largura: 4098, altura: 2050 }, impar);
    // 2049 × 1025, 1025 × 513 e 513 × 257.
    expect(nomes(quadro).map((nivel) => nivel.length)).toEqual([1, 2, 6]);
    expect(quadro.pedacos(1).at(-1)!.at(-1)).toMatchObject({ x: 4096, y: 2048, largura: 2, altura: 2 });
  });
});
