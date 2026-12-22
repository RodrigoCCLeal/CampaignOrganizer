import { beforeEach, describe, expect, test } from "vitest";
import type { ModuloDeRegras } from "../../src/regras";
import { abrirApp, ArmazenamentoEmMemoria } from "./apoio";

const PASTA = "D:\\Mesas\\Barovia";
const OUTRA_PASTA = "D:\\Mesas\\Phlan";

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  disco.criarPasta(OUTRA_PASTA);
  regras = await abrirApp(disco);
  await regras.acoes.criarCampanha({
    nome: "Barovia",
    sistema: "dnd5e-2014",
    evolucao: "marco",
    pasta: PASTA,
  });
  await regras.acoes.salvarPendencias();
});

/** Abre a pasta em outro uso do app: mostra o que está de fato salvo. */
async function campanhaSalva(pasta = PASTA) {
  const outroUso = await abrirApp(disco);
  await outroUso.acoes.abrirCampanha(pasta);
  return outroUso.consultas.campanhaAberta();
}

function nomesGravados(): unknown[] {
  return disco.gravacoes
    .filter(({ caminho }) => caminho === "campanha.json")
    .map(({ conteudo }) => JSON.parse(conteudo).nome);
}

describe("gravação automática", () => {
  test("mudar nome e evolução aparece na hora e fica salvo sem pedir", async () => {
    expect(regras.acoes.alterarCampanha({ nome: "  Strahd ", evolucao: "xp" })).toEqual({ ok: true });
    expect(regras.consultas.campanhaAberta()).toMatchObject({ nome: "Strahd", evolucao: "xp" });
    expect(regras.consultas.gravacao()).toEqual({ situacao: "gravando" });

    await expect.poll(() => regras.consultas.gravacao()).toEqual({ situacao: "salva" });
    expect(await campanhaSalva()).toMatchObject({ nome: "Strahd", evolucao: "xp" });
  });

  test("um nome vazio é recusado e o anterior permanece", async () => {
    expect(regras.acoes.alterarCampanha({ nome: " " })).toMatchObject({
      ok: false,
      erro: { codigo: "dados-invalidos" },
    });
    expect(regras.consultas.campanhaAberta()?.nome).toBe("Barovia");
  });

  test("sem Campanha aberta não há o que alterar", async () => {
    const semCampanha = await abrirApp(disco);
    expect(semCampanha.acoes.alterarCampanha({ nome: "X" })).toMatchObject({
      ok: false,
      erro: { codigo: "nenhuma-campanha-aberta" },
    });
  });

  test("mudanças rápidas em um disco lento são gravadas em ordem, terminando na última", async () => {
    disco.segurarGravacoes();
    for (const nome of ["A", "AB", "ABC", "ABCD"]) regras.acoes.alterarCampanha({ nome });
    disco.soltarGravacoes();
    await regras.acoes.salvarPendencias();

    // A primeira já estava a caminho do disco; as do meio foram superadas pela última.
    expect(nomesGravados()).toEqual(["Barovia", "A", "ABCD"]);
    expect((await campanhaSalva())?.nome).toBe("ABCD");
  });

  test("a tela é avisada de cada mudança até deixar de observar", async () => {
    const situacoes: string[] = [];
    const parar = regras.observar(() => situacoes.push(regras.consultas.gravacao().situacao));
    regras.acoes.alterarCampanha({ nome: "X" });
    await regras.acoes.salvarPendencias();
    expect(situacoes[0]).toBe("gravando");
    expect(situacoes.at(-1)).toBe("salva");

    parar();
    const total = situacoes.length;
    regras.acoes.alterarCampanha({ nome: "Y" });
    await regras.acoes.salvarPendencias();
    expect(situacoes).toHaveLength(total);
  });
});

describe("falha de gravação", () => {
  beforeEach(async () => {
    disco.falharAoGravar(PASTA, "disco-cheio");
    regras.acoes.alterarCampanha({ nome: "Não coube" });
    await expect.poll(() => regras.consultas.gravacao().situacao).toBe("falhou");
  });

  test("avisa, mantém o que estava em disco e não perde a mudança da tela", async () => {
    expect(regras.consultas.gravacao()).toMatchObject({
      situacao: "falhou",
      erro: { codigo: "falha-de-gravacao", mensagem: expect.stringContaining("cheio") },
    });
    expect(regras.consultas.campanhaAberta()?.nome).toBe("Não coube");
    expect((await campanhaSalva())?.nome).toBe("Barovia");
  });

  test("tentar de novo salva a mudança quando o problema acaba", async () => {
    expect(await regras.acoes.salvarPendencias()).toMatchObject({
      ok: false,
      erro: { codigo: "falha-de-gravacao" },
    });

    disco.normalizarGravacao(PASTA);
    expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
    expect(regras.consultas.gravacao()).toEqual({ situacao: "salva" });
    expect((await campanhaSalva())?.nome).toBe("Não coube");
  });

  test("uma nova mudança também tenta gravar de novo", async () => {
    disco.normalizarGravacao(PASTA);
    regras.acoes.alterarCampanha({ evolucao: "xp" });
    await expect.poll(() => regras.consultas.gravacao().situacao).toBe("salva");
    expect(await campanhaSalva()).toMatchObject({ nome: "Não coube", evolucao: "xp" });
  });

  test("não deixa fechar nem trocar de Campanha sem salvar", async () => {
    expect(await regras.acoes.fecharCampanha()).toMatchObject({
      ok: false,
      erro: { codigo: "falha-de-gravacao" },
    });
    const nova = { nome: "Phlan", sistema: "dnd5e-2014", evolucao: "xp", pasta: OUTRA_PASTA } as const;
    expect(await regras.acoes.criarCampanha(nova)).toMatchObject({ ok: false });
    expect(disco.conteudo(OUTRA_PASTA, "campanha.json")).toBeUndefined();
    expect(regras.consultas.campanhaAberta()?.nome).toBe("Não coube");
  });

  test("o Mestre pode fechar descartando o que não foi salvo", async () => {
    expect(await regras.acoes.fecharCampanha({ descartarNaoSalvo: true })).toEqual({ ok: true });
    expect(regras.consultas.campanhaAberta()).toBeNull();
    expect(regras.consultas.gravacao()).toEqual({ situacao: "salva" });

    disco.normalizarGravacao(PASTA);
    await regras.acoes.abrirCampanha(PASTA);
    expect(regras.consultas.campanhaAberta()?.nome).toBe("Barovia");
  });
});

describe("fechar e trocar", () => {
  test("fechar espera a gravação em andamento", async () => {
    regras.acoes.alterarCampanha({ nome: "Última hora" });
    expect(await regras.acoes.fecharCampanha()).toEqual({ ok: true });
    expect(regras.consultas.campanhaAberta()).toBeNull();
    expect((await campanhaSalva())?.nome).toBe("Última hora");
  });

  test("se abrir outra pasta falhar, a Campanha aberta continua aberta", async () => {
    await regras.acoes.abrirCampanha(OUTRA_PASTA);
    expect(regras.consultas.campanhaAberta()?.nome).toBe("Barovia");
  });

  test("abrir de novo a Campanha já aberta não desfaz mudanças recentes", async () => {
    regras.acoes.alterarCampanha({ nome: "Recente" });
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
    expect(regras.consultas.campanhaAberta()?.nome).toBe("Recente");
  });

  test("dois pedidos de criação simultâneos na mesma pasta criam uma só Campanha", async () => {
    const nova = { nome: "Phlan", sistema: "dnd5e-2014", evolucao: "xp", pasta: OUTRA_PASTA } as const;
    const resultados = await Promise.all([
      regras.acoes.criarCampanha(nova),
      regras.acoes.criarCampanha({ ...nova, nome: "Repetida" }),
    ]);
    expect(resultados.map(({ ok }) => ok)).toEqual([true, false]);
    expect((await campanhaSalva(OUTRA_PASTA))?.nome).toBe("Phlan");
  });
});

describe("mensagem de cada falha de gravação", () => {
  test.each([
    ["pasta-inexistente", "não foi encontrada"],
    ["pasta-nao-autorizada", "Abrir pasta"],
    ["sem-permissao", "permissões"],
    ["disco-cheio", "Libere espaço"],
    ["outro", "erro inesperado"],
  ] as const)("%s", async (codigo, trecho) => {
    disco.falharAoGravar(PASTA, codigo);
    regras.acoes.alterarCampanha({ nome: "X" });
    const resultado = await regras.acoes.salvarPendencias();
    const mensagem = resultado.ok ? "" : resultado.erro.mensagem;
    expect(mensagem).toContain(trecho);
    expect(mensagem).toContain(PASTA);
    expect(mensagem).toContain("O que já estava salvo no disco foi mantido");
    expect(mensagem).not.toMatch(/\ba a\b/);
  });
});
