import { beforeEach, describe, expect, test } from "vitest";
import { abrir, ArquivosEmMemoria, esperada, magia, paginaDeMagia, paginas } from "./apoio";

let arquivos: ArquivosEmMemoria;

beforeEach(() => {
  arquivos = new ArquivosEmMemoria();
  const conversao = abrir(arquivos);
  conversao.guardarTexto("manual", paginas("capa", paginaDeMagia("Luz")));
  arquivos.escrever("manual/esperados.json", [esperada("light", "Luz", 1)]);
  conversao.dividir("manual");
  arquivos.escrever("manual/lotes/magias-01.json", [magia("light", "Luz")]);

  const doSuplemento = "SPARK\nThe target makes a saving throw or takes fire damage. See light.";
  conversao.guardarTexto("suplemento", [{ pdf: 1, impresso: 1, linhas: doSuplemento.split("\n") }]);
  arquivos.escrever("suplemento/esperados.json", [esperada("spark", "Faísca", 1), esperada("light", "Luz", 1)]);
  conversao.dividir("suplemento");
  arquivos.escrever("glossario.json", [
    { ingles: "saving throw", portugues: "teste de resistência", categoria: "regra", pagina: 1, evitar: ["salvaguarda"] },
    { ingles: "hit points", portugues: "pontos de vida", categoria: "regra" },
    { ingles: "Spark", portugues: "Faísca", categoria: "nome", tipo: "magia" },
  ]);
});

function divergencias(livro: string, ...itens: unknown[]): string[] {
  arquivos.escrever(`${livro}/lotes/magias-01.json`, itens);
  return abrir(arquivos)
    .conferirLote(livro, "magias-01")
    .suspeitas.filter(({ tipo }) => tipo === "traducao-divergente")
    .map(({ item, texto }) => `${item}: ${texto}`);
}

describe("tradução divergente", () => {
  test("a que segue o glossário passa", () => {
    const texto = "O alvo faz um teste de resistência.";
    expect(divergencias("suplemento", magia("spark", "Faísca", { texto }))).toEqual([]);
  });

  test("o nome de um item, pelo glossário e pelo mesmo item do livro de referência", () => {
    expect(divergencias("suplemento", magia("spark", "Centelha"), magia("light", "Claridade"))).toEqual([
      "magia:spark: nome: “Centelha”; no glossário, “Spark” é “Faísca”",
      "magia:light: nome: “Claridade”; em Manual de Teste, “Light” é “Luz”",
    ]);
  });

  test("um termo que o glossário manda evitar", () => {
    expect(divergencias("suplemento", magia("spark", "Faísca", { texto: "O alvo faz uma salvaguarda." }))).toEqual([
      "magia:spark: texto: “salvaguarda”; o glossário usa “teste de resistência” para “saving throw”",
    ]);
  });

  test("o que ficou em inglês", () => {
    expect(
      divergencias("suplemento", magia("spark", "Faísca", { texto: "O alvo perde Hit Points and cai." })),
    ).toEqual(["magia:spark: texto: ficou em inglês: “Hit Points”, “and”"]);
  });

  test("um termo inglês que também é uma palavra portuguesa não é apontado", () => {
    arquivos.escrever("glossario.json", [{ ingles: "Arcana", portugues: "Arcanismo", categoria: "perícia" }]);
    expect(divergencias("suplemento", magia("spark", "Faísca", { texto: "Uma força arcana." }))).toEqual([]);
  });

  test("o próprio livro de referência não é comparado com o que o glossário evita: o texto é o dele", () => {
    abrir(arquivos).guardarTexto("manual", paginas("capa", `${paginaDeMagia("Luz")}\nFaça uma salvaguarda.`));
    expect(divergencias("manual", magia("light", "Luz", { texto: "Faça uma salvaguarda." }))).toEqual([]);
  });
});

test("um livro de referência em inglês é comparado: o texto dos itens é uma tradução", () => {
  arquivos.escrever("suplemento/lotes/magias-01.json", [magia("spark", "Faísca", { texto: "O alvo cai and perde." })]);
  const { suspeitas } = abrir(arquivos, [], "suplemento").conferirLote("suplemento", "magias-01");
  expect(suspeitas.map(({ texto }) => texto)).toEqual(["texto: ficou em inglês: “and”"]);
});

describe("um livro em português traduzido com outros termos", () => {
  beforeEach(() => {
    const conversao = abrir(arquivos);
    conversao.guardarTexto("traduzido", paginas("capa", `${paginaDeMagia("Faísca")}\nO alvo faz uma salvaguarda e cai.`));
    arquivos.escrever("traduzido/esperados.json", [esperada("spark", "Faísca", 1)]);
    conversao.dividir("traduzido");
  });
  const suspeitas = (texto: string) => {
    arquivos.escrever("traduzido/lotes/magias-01.json", [magia("spark", "Faísca", { texto })]);
    return abrir(arquivos).conferirLote("traduzido", "magias-01").suspeitas.map(({ tipo }) => tipo);
  };

  test("o termo trocado pelo do glossário ainda é o texto do livro", () => {
    expect(suspeitas("O alvo faz um teste de resistência e cai.")).toEqual([]);
    expect(suspeitas("O alvo faz um teste de resistência e voa.")).toEqual(["texto-diferente"]);
  });

  test("o termo do livro é apontado", () => {
    expect(suspeitas("O alvo faz uma salvaguarda e cai.")).toEqual(["traducao-divergente"]);
  });

  test("a palavra que concorda com o termo também pode mudar", () => {
    abrir(arquivos).guardarTexto(
      "traduzido",
      paginas("capa", `${paginaDeMagia("Faísca")}\nO alvo repete essa mesma salvaguarda e cai.`),
    );
    expect(suspeitas("O alvo repete esse mesmo teste de resistência e cai.")).toEqual([]);
    expect(suspeitas("O alvo repete esse mesmo teste de resistência e voa.")).toEqual(["texto-diferente"]);
  });

  test("uma tradução que só um livro usa é evitada só nele: nos outros, a palavra tem outro sentido", () => {
    arquivos.escrever("glossario.json", [
      { ingles: "Ranger", portugues: "Patrulheiro", categoria: "classe", evitar: ["vigia"], livros: ["traduzido"] },
    ]);
    abrir(arquivos).guardarTexto("traduzido", paginas("capa", `${paginaDeMagia("Faísca")}\nO alvo é um vigia.`));
    expect(suspeitas("O alvo é um patrulheiro.")).toEqual([]);
    expect(suspeitas("O alvo é um vigia.")).toEqual(["traducao-divergente"]);
    expect(divergencias("suplemento", magia("spark", "Faísca", { texto: "O alvo é um vigia." }))).toEqual([]);
  });
});

test("os termos de um lote são os que aparecem nele, com os nomes das listas dos outros livros", () => {
  expect(abrir(arquivos).termosDoLote("suplemento", "magias-01")).toEqual([
    { ingles: "saving throw", portugues: "teste de resistência", evitar: ["salvaguarda"] },
    { ingles: "Spark", portugues: "Faísca", tipo: "magia" },
    { ingles: "Light", portugues: "Luz", tipo: "magia" },
  ]);
});

test("o mesmo termo com duas traduções no glossário é recusado", () => {
  arquivos.escrever("glossario.json", [
    { ingles: "Spark", portugues: "Faísca", categoria: "nome", tipo: "magia" },
    { ingles: "spark", portugues: "Centelha", categoria: "nome", tipo: "magia" },
  ]);
  expect(() => abrir(arquivos).termosDoLote("suplemento", "magias-01")).toThrow(
    "“spark” tem duas traduções: “Faísca” e “Centelha”",
  );
});
