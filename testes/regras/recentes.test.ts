import { beforeEach, describe, expect, test } from "vitest";
import type { ModuloDeRegras } from "../../src/regras";
import { abrirApp, ArmazenamentoEmMemoria, montarApp } from "./apoio";

let disco: ArmazenamentoEmMemoria;

beforeEach(() => {
  disco = new ArmazenamentoEmMemoria();
  for (const pasta of ["A", "B", "C"]) disco.criarPasta(pasta);
});

async function criar(regras: ModuloDeRegras, pasta: string): Promise<void> {
  await regras.acoes.criarCampanha({
    nome: `Mesa ${pasta}`,
    sistema: "dnd5e-2014",
    evolucao: "xp",
    pasta,
  });
  await regras.acoes.salvarPendencias();
}

const pastas = (regras: ModuloDeRegras) =>
  regras.consultas.campanhasRecentes().map(({ pasta }) => pasta);

describe("Campanhas recentes", () => {
  test("no primeiro uso a lista está vazia", async () => {
    const regras = montarApp(disco);
    expect(await regras.acoes.iniciar()).toEqual({ ok: true });
    expect(regras.consultas.campanhasRecentes()).toEqual([]);
  });

  test("ao reabrir o app, a última aberta vem primeiro, sem repetição", async () => {
    const primeiroUso = await abrirApp(disco, "2026-01-10T20:00:00.000Z");
    await criar(primeiroUso, "A");
    await criar(primeiroUso, "B");

    const segundoUso = await abrirApp(disco, "2026-01-17T20:00:00.000Z");
    expect(pastas(segundoUso)).toEqual(["B", "A"]);
    await segundoUso.acoes.abrirCampanha("A");
    await segundoUso.acoes.salvarPendencias();

    const terceiroUso = await abrirApp(disco);
    expect(terceiroUso.consultas.campanhasRecentes()).toEqual([
      { pasta: "A", nome: "Mesa A", abertaEm: "2026-01-17T20:00:00.000Z" },
      { pasta: "B", nome: "Mesa B", abertaEm: "2026-01-10T20:00:00.000Z" },
    ]);
  });

  test("a lista acompanha a mudança de nome da Campanha", async () => {
    const regras = await abrirApp(disco);
    await criar(regras, "A");
    regras.acoes.alterarCampanha({ nome: "Outro nome" });
    await regras.acoes.salvarPendencias();
    expect((await abrirApp(disco)).consultas.campanhasRecentes()[0]?.nome).toBe("Outro nome");
  });

  test("uma Campanha que não pôde ser criada ou aberta não entra na lista", async () => {
    const regras = await abrirApp(disco);
    await criar(regras, "Pasta que não existe");
    await regras.acoes.abrirCampanha("B");
    expect(pastas(regras)).toEqual([]);
  });

  test("a lista guarda as 10 mais recentes", async () => {
    const regras = await abrirApp(disco);
    for (let i = 1; i <= 11; i++) {
      disco.criarPasta(`P${i}`);
      await criar(regras, `P${i}`);
    }
    expect(pastas(regras)).toHaveLength(10);
    expect(pastas(regras)[0]).toBe("P11");
    expect(pastas(regras)).not.toContain("P1");
  });

  test("a lista fica na pasta de dados, com a versão do formato, e não na Campanha", async () => {
    await criar(await abrirApp(disco), "A");
    expect(JSON.parse(disco.conteudo("dados", "recentes.json") ?? "")).toMatchObject({
      versaoDoFormato: 1,
    });
    expect(disco.conteudo("A", "recentes.json")).toBeUndefined();
  });
});

describe("lista de recentes com problemas", () => {
  test.each([
    ["cortada no meio", "{ cortado"],
    ["sem a lista", '{ "versaoDoFormato": 1 }'],
    ["com um item sem pasta", '{ "versaoDoFormato": 1, "campanhas": [{ "nome": "X" }] }'],
  ])("danificada (%s): avisa, guarda uma cópia e o app continua útil", async (_caso, conteudo) => {
    disco.colocar("dados", "recentes.json", conteudo);
    const regras = montarApp(disco);
    expect(await regras.acoes.iniciar()).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado", mensagem: expect.stringContaining("Abrir pasta") },
    });

    await criar(regras, "A");
    expect(disco.conteudo("dados", "recentes-danificado.json")).toBe(conteudo);
    expect(pastas(await abrirApp(disco))).toEqual(["A"]);
  });

  test.each([
    ["ilegível no momento", () => disco.falharAoLer("dados", "sem-permissao")],
    [
      "de uma versão mais nova",
      () => disco.colocar("dados", "recentes.json", '{ "versaoDoFormato": 999 }'),
    ],
  ])("%s: avisa e não a substitui", async (_caso, preparar) => {
    await criar(await abrirApp(disco), "A");
    preparar();
    const antes = disco.conteudo("dados", "recentes.json");

    const regras = montarApp(disco);
    expect(await regras.acoes.iniciar()).toMatchObject({ ok: false });
    await criar(regras, "B");
    expect(regras.consultas.campanhaAberta()?.nome).toBe("Mesa B");
    expect(pastas(regras)).toEqual(["B"]);
    expect(disco.conteudo("dados", "recentes.json")).toBe(antes);
  });

  test("falha ao gravar a lista é avisada, mas não impede fechar a Campanha", async () => {
    const regras = await abrirApp(disco);
    disco.falharAoGravar("dados", "sem-permissao");
    await criar(regras, "A");
    expect(regras.consultas.gravacao()).toMatchObject({
      situacao: "falhou",
      erro: { mensagem: expect.stringContaining("recentes") },
    });
    expect(await regras.acoes.fecharCampanha()).toEqual({ ok: true });
  });
});
