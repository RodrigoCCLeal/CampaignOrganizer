import { beforeEach, describe, expect, test } from "vitest";
import { abrirApp, ArmazenamentoEmMemoria, montarApp } from "./apoio";

let disco: ArmazenamentoEmMemoria;

beforeEach(() => {
  disco = new ArmazenamentoEmMemoria();
});

describe("tema", () => {
  test("no primeiro uso é escuro, sem aviso", async () => {
    const regras = montarApp(disco);
    expect(await regras.acoes.iniciar()).toEqual({ ok: true });
    expect(regras.consultas.tema()).toBe("escuro");
  });

  test("a escolha vale na hora, avisa a tela e é lembrada ao reabrir o app", async () => {
    const regras = await abrirApp(disco);
    const vistos: string[] = [];
    regras.observar(() => vistos.push(regras.consultas.tema()));

    regras.acoes.escolherTema("claro");
    expect(regras.consultas.tema()).toBe("claro");
    expect(vistos).toContain("claro");
    await regras.acoes.salvarPendencias();

    const reaberto = await abrirApp(disco);
    expect(reaberto.consultas.tema()).toBe("claro");
    reaberto.acoes.escolherTema("escuro");
    await reaberto.acoes.salvarPendencias();
    expect((await abrirApp(disco)).consultas.tema()).toBe("escuro");
  });

  test("fica na pasta de dados, com a versão do formato", async () => {
    const regras = await abrirApp(disco);
    regras.acoes.escolherTema("claro");
    await regras.acoes.salvarPendencias();
    expect(JSON.parse(disco.conteudo("dados", "preferencias.json") ?? "")).toEqual({
      versaoDoFormato: 1,
      tema: "claro",
    });
  });
});

describe("preferências com problemas", () => {
  test.each([
    ["cortadas no meio", "{ cortado"],
    ["sem o tema", '{ "versaoDoFormato": 1 }'],
    ["com um tema desconhecido", '{ "versaoDoFormato": 1, "tema": "roxo" }'],
  ])("danificadas (%s): avisa, abre no escuro e volta a lembrar", async (_caso, conteudo) => {
    disco.colocar("dados", "preferencias.json", conteudo);
    const regras = montarApp(disco);
    expect(await regras.acoes.iniciar()).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado", mensagem: expect.stringContaining("preferências") },
    });
    expect(regras.consultas.tema()).toBe("escuro");

    regras.acoes.escolherTema("claro");
    await regras.acoes.salvarPendencias();
    expect(disco.conteudo("dados", "preferencias-danificado.json")).toBe(conteudo);
    expect((await abrirApp(disco)).consultas.tema()).toBe("claro");
  });

  test.each([
    ["ilegíveis no momento", () => disco.falharAoLer("dados", "sem-permissao"), "falha-de-leitura"],
    [
      "de uma versão mais nova",
      () => disco.colocar("dados", "preferencias.json", '{ "versaoDoFormato": 999 }'),
      "versao-mais-nova",
    ],
  ])("%s: avisa, abre no escuro e não as substitui", async (_caso, preparar, codigo) => {
    disco.colocar("dados", "preferencias.json", '{ "versaoDoFormato": 1, "tema": "claro" }');
    preparar();
    const antes = disco.conteudo("dados", "preferencias.json");

    const regras = montarApp(disco);
    expect(await regras.acoes.iniciar()).toMatchObject({ ok: false, erro: { codigo } });
    expect(regras.consultas.tema()).toBe("escuro");
    regras.acoes.escolherTema("claro");
    await regras.acoes.salvarPendencias();
    expect(regras.consultas.tema()).toBe("claro");
    expect(disco.conteudo("dados", "preferencias.json")).toBe(antes);
  });

  test("não impedem ler as Campanhas recentes, e os dois avisos aparecem", async () => {
    disco.criarPasta("A");
    const primeiroUso = await abrirApp(disco);
    await primeiroUso.acoes.criarCampanha({
      nome: "Mesa A",
      sistema: "dnd5e-2014",
      evolucao: "xp",
      pasta: "A",
    });
    await primeiroUso.acoes.salvarPendencias();
    disco.colocar("dados", "preferencias.json", "{ cortado");
    expect((await abrirApp(disco)).consultas.campanhasRecentes()).toHaveLength(1);

    disco.colocar("dados", "recentes.json", "{ cortado");
    const resultado = await montarApp(disco).acoes.iniciar();
    expect(resultado).toMatchObject({
      ok: false,
      erro: { mensagem: expect.stringMatching(/recentes.*preferências/s) },
    });
  });
});
