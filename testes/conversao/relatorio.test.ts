import { beforeEach, describe, expect, test } from "vitest";
import { item, pacote } from "../regras/apoio-da-biblioteca";
import { abrir, ArquivosEmMemoria, esperada, magia, paginaDeMagia, paginas } from "./apoio";

let arquivos: ArquivosEmMemoria;
const nomes = ["Luz", "Brilho", "Faísca", "Clarão"];
const chaves = ["light", "glow", "spark", "flash"];

beforeEach(() => {
  arquivos = new ArquivosEmMemoria();
  const conversao = abrir(arquivos);
  conversao.guardarTexto("manual", paginas("capa", paginaDeMagia(...nomes)));
  arquivos.escrever("manual/esperados.json", chaves.map((chave, i) => esperada(chave, nomes[i]!, 1)));
  conversao.dividir("manual", { itens: 2 });
});

const doLote = (lote: string, ...itens: unknown[]) => arquivos.escrever(`manual/lotes/${lote}.json`, itens);

test("diz o que falta na lista de esperados e o que está fora dela", async () => {
  doLote("magias-01", magia("light", "Luz"), magia("bonus", "Brilho"));
  const relatorio = await abrir(arquivos).relatorio("manual");
  expect(relatorio.faltando).toEqual(["magia:flash", "magia:glow", "magia:spark"]);
  expect(relatorio.foraDaLista).toEqual(["magia:bonus"]);
  expect(relatorio.contagem).toEqual([{ tipo: "magia", convertidos: 1, esperados: 4 }]);
});

test("aponta o item repetido no livro, pela chave ou só pelo nome", async () => {
  doLote("magias-01", magia("light", "Luz"), magia("glow", "Brilho"));
  doLote("magias-02", magia("light", "Luz"), magia("spark", "Brilho"));
  expect((await abrir(arquivos).relatorio("manual")).repetidos).toEqual([
    "magia:light está 2 vezes: em magias-01 e magias-02",
    "“Brilho” é o nome de magia:glow e magia:spark",
  ]);
});

test("do item que está em mais de um livro, diz qual versão vale no app", async () => {
  doLote("magias-01", magia("light", "Luz"), magia("glow", "Brilho"));
  abrir(arquivos).guardarTexto("suplemento", [{ pdf: 1, impresso: 1, linhas: ["LIGHT"] }]);
  arquivos.escrever("suplemento/esperados.json", [esperada("light", "Luz", 1)]);
  abrir(arquivos).dividir("suplemento");
  arquivos.escrever("suplemento/lotes/magias-01.json", [magia("light", "Luz")]);
  // Publicado depois dos dois, mas o que vem no app vale sempre menos.
  const app = pacote("app", "Recorte", "2023-01-27", [
    { ...magia("glow", "Brilho"), texto: [{ tipo: "paragrafo", trechos: [{ texto: "Brilha." }] }] },
  ]);
  const { emOutrosLivros } = await abrir(arquivos, [JSON.stringify(app)]).relatorio("manual");
  expect(emOutrosLivros).toEqual([
    { item: "magia:light", livros: ["Manual de Teste", "Test Supplement"], vale: "Test Supplement" },
    { item: "magia:glow", livros: ["Manual de Teste", "Recorte"], vale: "Manual de Teste" },
  ]);
});

test("lista as citações de itens que nenhum livro nem o app têm, com quem as faz", async () => {
  doLote(
    "magias-01",
    magia("light", "Luz", {}, { classes: ["wizard", "bard"] }),
    magia("glow", "Brilho", {}, { classes: ["wizard"] }),
  );
  const app = pacote("app", "Recorte", "2023-01-27", [
    item("classe", "bard", "Bardo", { dadoDeVida: 8, caracteristicas: [] }),
  ]);
  const { citacoesSemItem } = await abrir(arquivos, [JSON.stringify(app)]).relatorio("manual");
  expect(citacoesSemItem).toEqual([{ citado: "classe:wizard", por: ["magia:light", "magia:glow"] }]);
});

test("traz os problemas e as suspeitas de todos os lotes", async () => {
  doLote("magias-01", magia("light", "Luz", {}, { nivel: 11 }));
  doLote("magias-02", magia("spark", "Faísca", { texto: "Uma luz grande." }));
  const { problemas, suspeitas } = await abrir(arquivos).relatorio("manual");
  expect(problemas).toMatchObject([{ item: "magia:light" }]);
  expect(suspeitas).toMatchObject([{ item: "magia:spark", tipo: "texto-diferente" }]);
});

describe("a amostra", () => {
  const muitas = Array.from({ length: 80 }, (_, indice) => `spell-${indice}`);
  beforeEach(() => {
    arquivos = new ArquivosEmMemoria();
    abrir(arquivos).guardarTexto("manual", paginas("capa", paginaDeMagia("Luz")));
    arquivos.escrever("manual/esperados.json", muitas.map((chave) => esperada(chave, "Luz", 1)));
    abrir(arquivos).dividir("manual", { itens: 100 });
    doLote("magias-01", ...muitas.map((chave) => magia(chave, "Luz")));
  });
  const sortear = async (sorteio?: number) =>
    (await abrir(arquivos).relatorio("manual", sorteio === undefined ? {} : { sorteio })).amostra;

  test("tem 10% dos itens, com a página impressa e a do PDF", async () => {
    const amostra = await sortear();
    expect(amostra).toHaveLength(8);
    expect(amostra[0]).toMatchObject({ nome: "Luz", pagina: 1, pdf: 2 });
  });

  test("é a mesma em outra sessão, e muda com outro sorteio", async () => {
    const primeira = await sortear();
    expect(await sortear()).toEqual(primeira);
    expect(await sortear(2)).not.toEqual(primeira);
  });

  test("de um livro com poucos itens, tem ao menos 5", async () => {
    doLote("magias-01", ...muitas.slice(0, 20).map((chave) => magia(chave, "Luz")));
    expect(await sortear()).toHaveLength(5);
    doLote("magias-01", ...muitas.slice(0, 3).map((chave) => magia(chave, "Luz")));
    expect(await sortear()).toHaveLength(3);
  });
});

test("fica escrito em um arquivo da pasta do livro", async () => {
  doLote("magias-01", magia("light", "Luz"), magia("glow", "Brilho", { texto: "Uma luz grande." }));
  arquivos.escrever("manual/correcoes.json", [
    { pagina: 1, trecho: "não está lá", correto: "x", motivo: "Teste." },
  ]);
  const { caminho } = await abrir(arquivos).relatorio("manual");
  expect(caminho).toBe("manual/relatorio.md");
  const escrito = arquivos.ler(caminho)!;
  for (const trecho of [
    "# Relatório: Manual de Teste",
    "magias-01: 2 de 2",
    "## Faltando (2)",
    "magia:spark",
    "## Suspeitas (1)",
    "Uma luz grande.",
    "o trecho não está na página",
    "## Amostra para conferir com o livro",
    "página 1 (PDF 2)",
  ]) {
    expect(escrito).toContain(trecho);
  }
});
