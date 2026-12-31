import { beforeEach, describe, expect, test } from "vitest";
import { livros, reunioes, sistemasDosLivros } from "../../ferramentas/conversao";
import { itensCitadosNosDados } from "../../src/regras";
import { abrir, ArquivosEmMemoria, esperada, magia, paginaDeMagia, paginas } from "./apoio";

let arquivos: ArquivosEmMemoria;

/** Põe em um lote a magia “light”, com o nome que este livro lhe dá. */
function preparar(livro: string, nome: string, texto = paginaDeMagia(nome)): void {
  const conversao = abrir(arquivos);
  const lidas = paginas("capa", texto);
  conversao.guardarTexto(livro, livro === "basico-futuro" ? [{ ...lidas[1]!, pdf: 1 }] : lidas);
  arquivos.escrever(`${livro}/esperados.json`, [esperada("light", nome, 1)]);
  conversao.dividir(livro);
  arquivos.escrever(`${livro}/lotes/magias-01.json`, [magia("light", nome)]);
}

beforeEach(() => {
  arquivos = new ArquivosEmMemoria();
});

test("o Pacote traz o Sistema do livro, ou o da reunião", async () => {
  preparar("manual", "Luz");
  preparar("parte-um", "Luz");
  abrir(arquivos).guardarTexto("parte-dois", paginas("capa"));
  for (const [parte, pacote] of [["manual", "manual"], ["parte-um", "obra"]] as const) {
    expect(abrir(arquivos).concluir(parte, "magias-01")).toMatchObject({ concluido: true });
    await abrir(arquivos).juntar(pacote);
    expect(arquivos.json(`${pacote}/pacote.json`)).toMatchObject({ sistema: "dnd5e-2014" });
  }
});

describe("um Sistema que o aplicativo ainda não tem", () => {
  beforeEach(() => preparar("antigo-futuro", "Luz"));

  test("tem os livros extraídos, divididos e preparados como os outros", () => {
    const conversao = abrir(arquivos);
    expect(conversao.conferirPaginas("antigo-futuro")).toMatchObject({ conferem: 1, divergem: [] });
    expect(conversao.proximo("antigo-futuro")).toMatchObject({ id: "magias-01", faltando: [] });
    expect(conversao.textoDoLote("antigo-futuro", "magias-01")).toContain("Uma luz pequena");
  });

  test("não tem os itens conferidos, e o lote não fica pronto", () => {
    const conferencia = abrir(arquivos).concluir("antigo-futuro", "magias-01");
    expect(conferencia.concluido).toBe(false);
    expect(conferencia.problemas).toEqual([
      { item: null, texto: expect.stringContaining("o aplicativo ainda não tem o Sistema “Sistema Futuro”") },
    ]);
  });

  test("mostra a correção que não se aplica ao texto", () => {
    arquivos.escrever("antigo-futuro/correcoes.json", [
      { pagina: 1, trecho: "três luzes", correto: "duas luzes", motivo: "Teste." },
    ]);
    expect(abrir(arquivos).conferirLote("antigo-futuro", "magias-01").problemas).toContainEqual({
      item: null,
      texto: expect.stringContaining("a correção de “três luzes”, na página 1, não foi aplicada"),
    });
  });

  test("não tem Pacote nem relatório, e nada é gravado", async () => {
    const antes = arquivos.caminhos;
    const motivo = "Futuro Antigo não pode virar um Pacote: o aplicativo ainda não tem o Sistema “Sistema Futuro”";
    await expect(abrir(arquivos).juntar("antigo-futuro")).rejects.toThrow(motivo);
    await expect(abrir(arquivos).relatorio("antigo-futuro")).rejects.toThrow("ainda não tem o Sistema");
    expect(arquivos.caminhos).toEqual(antes);
  });

  test("não entra no relatório de um livro de outro Sistema", async () => {
    preparar("manual", "Luz");
    expect((await abrir(arquivos).relatorio("manual")).emOutrosLivros).toEqual([]);
  });
});

describe("cada Sistema tem o seu glossário", () => {
  const resistencia = (portugues: string) => [{ ingles: "saving throw", portugues, categoria: "regra" }];
  beforeEach(() => {
    arquivos.escrever("glossario.json", resistencia("teste de resistência"));
    arquivos.escrever("glossario-futuro.json", resistencia("salvamento"));
    preparar("suplemento", "Luz", "Make a saving throw.");
    preparar("basico-futuro", "Clarão", "Make a saving throw. See light.");
  });
  const termos = (livro: string) =>
    abrir(arquivos)
      .termosDoLote(livro, "magias-01")
      .map(({ portugues }) => portugues);

  test("com os termos dele, e sem os nomes dos itens dos livros de outro", () => {
    preparar("antigo-futuro", "Brilho");
    preparar("manual", "Luz");
    expect(termos("suplemento")).toEqual(["teste de resistência"]);
    // O de referência vem antes do mais antigo.
    expect(termos("basico-futuro")).toEqual(["salvamento"]);
    expect(abrir(arquivos).termosDoLote("antigo-futuro", "magias-01")).toEqual([]);
  });

  test("e o erro diz em qual está", () => {
    arquivos.escrever("glossario-futuro.json", [...resistencia("salvamento"), ...resistencia("salvaguarda")]);
    expect(() => termos("basico-futuro")).toThrow("glossario-futuro.json: “saving throw” tem duas traduções");
    expect(termos("suplemento")).toEqual(["teste de resistência"]);
  });
});

test("os itens que os dados citam dependem do Sistema", () => {
  expect(itensCitadosNosDados("dnd5e-2014", { classes: ["wizard"] })).toEqual(["classe:wizard"]);
  expect(itensCitadosNosDados("futuro", { classes: ["wizard"] })).toEqual([]);
});

test("cada livro cadastrado é de um Sistema cadastrado, e uma reunião é toda de um só", () => {
  const ids = sistemasDosLivros.map(({ id }) => id);
  const sistemaDe = (id: string) => livros.find((livro) => livro.id === id)?.sistema;
  expect(livros.filter(({ sistema }) => !ids.includes(sistema))).toEqual([]);
  for (const { id, livroDeReferencia } of sistemasDosLivros) expect(sistemaDe(livroDeReferencia)).toBe(id);
  for (const { sistema, partes } of reunioes) expect(new Set(partes.map(sistemaDe))).toEqual(new Set([sistema]));
  expect(new Set(livros.map(({ id }) => id)).size).toBe(livros.length);
  expect(new Set(sistemasDosLivros.map(({ glossario }) => glossario)).size).toBe(ids.length);
});
