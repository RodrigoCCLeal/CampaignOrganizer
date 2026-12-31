import { beforeEach, describe, expect, test } from "vitest";
import type { Evolucao, NovaCampanha } from "../../src/regras";
import { abrirApp, ArmazenamentoEmMemoria } from "./apoio";

const PASTA = "D:\\Mesas\\Barovia";

const barovia: NovaCampanha = {
  nome: "Maldição de Strahd",
  sistema: "dnd5e-2014",
  evolucao: "marco",
  pasta: PASTA,
};

let disco: ArmazenamentoEmMemoria;

beforeEach(() => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
});

describe("criar e reabrir", () => {
  test("uma Campanha criada é a mesma ao reabrir o app pela pasta", async () => {
    const primeiroUso = await abrirApp(disco);
    expect(await primeiroUso.acoes.criarCampanha(barovia)).toEqual({ ok: true });
    const criada = primeiroUso.consultas.campanhaAberta();
    expect(criada).toMatchObject({
      nome: "Maldição de Strahd",
      sistema: { id: "dnd5e-2014", nome: "D&D 5e (2014)" },
      evolucao: "marco",
      pasta: PASTA,
    });

    const segundoUso = await abrirApp(disco);
    expect(segundoUso.consultas.campanhaAberta()).toBeNull();
    expect(await segundoUso.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
    expect(segundoUso.consultas.campanhaAberta()).toEqual(criada);
  });
});

describe("escolhas da Campanha", () => {
  test("o único Sistema oferecido é o D&D 5e (2014)", async () => {
    const regras = await abrirApp(disco);
    expect(regras.consultas.sistemas()).toEqual([{ id: "dnd5e-2014", nome: "D&D 5e (2014)" }]);
  });

  test("as formas de evolução oferecidas são as do Sistema", async () => {
    const regras = await abrirApp(disco);
    expect(regras.consultas.evolucoesDoSistema("dnd5e-2014")).toEqual([
      { valor: "xp", rotulo: "Por XP" },
      { valor: "marco", rotulo: "Por marco" },
    ]);
    expect(regras.consultas.evolucoesDoSistema("dnd-2024")).toEqual([]);
  });

  test.each([
    ["sem nome", { nome: "   " }, "nome"],
    ["com um Sistema desconhecido", { sistema: "dnd-2024" }, "Sistema"],
    ["sem pasta", { pasta: "" }, "pasta"],
  ])("não cria %s e diz o que falta", async (_caso, mudanca, citado) => {
    const regras = await abrirApp(disco);
    const resultado = await regras.acoes.criarCampanha({ ...barovia, ...mudanca });

    expect(resultado).toMatchObject({
      ok: false,
      erro: { codigo: "dados-invalidos", mensagem: expect.stringContaining(citado) },
    });
    expect(regras.consultas.campanhaAberta()).toBeNull();
    expect(disco.conteudo(PASTA, "campanha.json")).toBeUndefined();
  });

  test("o arquivo gravado traz a versão do formato e não guarda a pasta", async () => {
    const regras = await abrirApp(disco);
    await regras.acoes.criarCampanha(barovia);

    const gravado = disco.conteudo(PASTA, "campanha.json") ?? "";
    expect(JSON.parse(gravado)).toMatchObject({ versaoDoFormato: 1, nome: "Maldição de Strahd" });
    expect(gravado).not.toContain("Mesas");
  });

  test("uma forma de evolução que o Sistema não oferece é recusada ao criar e ao alterar", async () => {
    const regras = await abrirApp(disco);
    const evolucao = "melhoria" as Evolucao;
    const recusa = {
      ok: false,
      erro: { codigo: "dados-invalidos", mensagem: expect.stringContaining("evolução") },
    };
    expect(await regras.acoes.criarCampanha({ ...barovia, evolucao })).toMatchObject(recusa);
    expect(regras.consultas.campanhaAberta()).toBeNull();

    await regras.acoes.criarCampanha(barovia);
    expect(regras.acoes.alterarCampanha({ evolucao })).toMatchObject(recusa);
    expect(regras.consultas.campanhaAberta()?.evolucao).toBe("marco");
  });
});

describe("o que já está em disco é preservado", () => {
  test.each([
    ["uma Campanha", null],
    ["uma Campanha danificada", "{ isto não é JSON"],
  ])("criar em uma pasta que já tem %s é recusado", async (_caso, conteudo) => {
    const regras = await abrirApp(disco);
    await regras.acoes.criarCampanha(barovia);
    if (conteudo) disco.colocar(PASTA, "campanha.json", conteudo);
    const antes = disco.conteudo(PASTA, "campanha.json");

    const outroUso = await abrirApp(disco);
    const resultado = await outroUso.acoes.criarCampanha({ ...barovia, nome: "Outra" });

    expect(resultado).toMatchObject({ ok: false, erro: { codigo: "campanha-ja-existe" } });
    expect(outroUso.consultas.campanhaAberta()).toBeNull();
    expect(disco.conteudo(PASTA, "campanha.json")).toBe(antes);
  });

  test("criar em uma pasta com texto ilegível no lugar da Campanha é recusado", async () => {
    disco.falharAoLer(PASTA, "texto-invalido");
    const regras = await abrirApp(disco);
    expect(await regras.acoes.criarCampanha(barovia)).toMatchObject({
      ok: false,
      erro: { codigo: "campanha-ja-existe" },
    });
  });

  test("se a gravação falha ao criar, nada fica aberto e dá para tentar de novo", async () => {
    const regras = await abrirApp(disco);
    disco.falharAoGravar(PASTA, "disco-cheio");
    expect(await regras.acoes.criarCampanha(barovia)).toMatchObject({
      ok: false,
      erro: { codigo: "falha-de-gravacao", mensagem: expect.stringContaining("cheio") },
    });
    expect(regras.consultas.campanhaAberta()).toBeNull();

    disco.normalizarGravacao(PASTA);
    expect(await regras.acoes.criarCampanha(barovia)).toEqual({ ok: true });
  });
});

describe("abrir com problemas", () => {
  const valido = {
    versaoDoFormato: 1,
    id: "a",
    nome: "Barovia",
    sistema: "dnd5e-2014",
    evolucao: "xp",
  };

  test("uma pasta que não existe é informada pelo caminho", async () => {
    const regras = await abrirApp(disco);
    expect(await regras.acoes.abrirCampanha("E:\\Sumiu")).toMatchObject({
      ok: false,
      erro: { codigo: "falha-de-leitura", mensagem: expect.stringContaining("E:\\Sumiu") },
    });
  });

  test("uma pasta sem Campanha é informada", async () => {
    const regras = await abrirApp(disco);
    expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({
      ok: false,
      erro: { codigo: "campanha-nao-encontrada", mensagem: expect.stringContaining(PASTA) },
    });
  });

  test.each([
    ["cortado no meio", '{ "versaoDoFormato": 1, "nome": "Bar'],
    ["vazio", ""],
    ["que não é um objeto", "[]"],
    ["sem versão do formato", JSON.stringify({ ...valido, versaoDoFormato: undefined })],
    ["sem nome", JSON.stringify({ ...valido, nome: undefined })],
    ["sem identificador", JSON.stringify({ ...valido, id: "" })],
    ["com Sistema desconhecido", JSON.stringify({ ...valido, sistema: "?" })],
    ["com evolução desconhecida", JSON.stringify({ ...valido, evolucao: "?" })],
  ])("um arquivo %s é dado como danificado e continua como estava", async (_caso, conteudo) => {
    disco.colocar(PASTA, "campanha.json", conteudo);
    const regras = await abrirApp(disco);

    expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado", mensagem: expect.stringContaining("campanha.json") },
    });
    expect(regras.consultas.campanhaAberta()).toBeNull();
    expect(disco.conteudo(PASTA, "campanha.json")).toBe(conteudo);
  });

  test("um arquivo que não é texto é dado como danificado", async () => {
    disco.falharAoLer(PASTA, "texto-invalido");
    const regras = await abrirApp(disco);
    expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado" },
    });
  });

  test("um arquivo de uma versão mais nova do aplicativo não é aberto", async () => {
    disco.colocar(PASTA, "campanha.json", JSON.stringify({ ...valido, versaoDoFormato: 999 }));
    const regras = await abrirApp(disco);
    expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({
      ok: false,
      erro: { codigo: "versao-mais-nova" },
    });
  });
});
