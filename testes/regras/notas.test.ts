import { beforeEach, describe, expect, test } from "vitest";
import { textoSimples, type ModuloDeRegras, type Nota, type NovaNota } from "../../src/regras";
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
  await criarCampanha(PASTA);
});

function criarCampanha(pasta: string) {
  return regras.acoes.criarCampanha({
    nome: "Barovia",
    sistema: "dnd5e-2014",
    evolucao: "marco",
    pasta,
  });
}

function criarNota(nova: NovaNota): string {
  const criacao = regras.acoes.criarNota(nova);
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

/** Salva, reabre a Campanha em outro uso do app e devolve as Notas dela. */
async function notasReabertas(): Promise<readonly Nota[]> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  const outroUso = await abrirApp(disco);
  expect(await outroUso.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
  return outroUso.consultas.notas();
}

describe("criar, editar e reabrir", () => {
  test("uma Nota criada é a mesma ao reabrir a Campanha", async () => {
    const texto = textoSimples("Fica a oeste.\n\n  Ismark pede ajuda. ");
    const id = criarNota({ titulo: " Vila de Barovia ", texto, etiquetas: ["local"] });

    const esperada = { id, titulo: "Vila de Barovia", texto, etiquetas: ["local"], imagem: null };
    expect(regras.consultas.nota(id)).toEqual(esperada);
    expect(await notasReabertas()).toEqual([esperada]);
  });

  test("editar muda só o que foi pedido, na hora e no disco", async () => {
    const id = criarNota({ titulo: "Vallaki", etiquetas: ["local"] });
    const outra = criarNota({ titulo: "Krezk" });
    expect(regras.acoes.alterarNota(id, { texto: textoSimples("Festival") })).toEqual({ ok: true });
    expect(regras.acoes.alterarNota(id, { titulo: "Vila de Vallaki" })).toEqual({ ok: true });

    const editada = { titulo: "Vila de Vallaki", texto: textoSimples("Festival"), etiquetas: ["local"] };
    expect(regras.consultas.nota(id)).toMatchObject(editada);
    expect(await notasReabertas()).toMatchObject([{ id: outra, titulo: "Krezk" }, { id, ...editada }]);
  });

  test("a lista segue a ordem alfabética do português", () => {
    for (const titulo of ["Sessão 10", "Zarovich", "Água", "sessão 2", "Barovia"]) criarNota({ titulo });
    expect(regras.consultas.notas().map(({ titulo }) => titulo)).toEqual([
      "Água",
      "Barovia",
      "sessão 2",
      "Sessão 10",
      "Zarovich",
    ]);
  });

  test("um título vazio é recusado e o anterior permanece", () => {
    const recusa = {
      ok: false,
      erro: { codigo: "dados-invalidos", mensagem: expect.stringContaining("título") },
    };
    expect(regras.acoes.criarNota({ titulo: "  " })).toMatchObject(recusa);
    expect(regras.consultas.notas()).toEqual([]);

    const id = criarNota({ titulo: "Krezk" });
    expect(regras.acoes.alterarNota(id, { titulo: "" })).toMatchObject(recusa);
    expect(regras.consultas.nota(id)?.titulo).toBe("Krezk");
  });

  test("alterar uma Nota que não existe é recusado", () => {
    expect(regras.acoes.alterarNota("nenhuma", { titulo: "X" })).toMatchObject({
      ok: false,
      erro: { codigo: "item-nao-encontrado" },
    });
    expect(regras.consultas.nota("nenhuma")).toBeNull();
  });

  test("sem Campanha aberta não há Notas nem como criar", async () => {
    criarNota({ titulo: "Krezk" });
    await regras.acoes.fecharCampanha();
    expect(regras.consultas.notas()).toEqual([]);
    expect(regras.acoes.criarNota({ titulo: "X" })).toMatchObject({
      ok: false,
      erro: { codigo: "nenhuma-campanha-aberta" },
    });
  });

  test("cada Campanha tem as próprias Notas", async () => {
    criarNota({ titulo: "Krezk" });
    await criarCampanha(OUTRA_PASTA);
    expect(regras.consultas.notas()).toEqual([]);

    await regras.acoes.abrirCampanha(PASTA);
    expect(regras.consultas.notas()).toMatchObject([{ titulo: "Krezk" }]);
  });
});

describe("etiquetas", () => {
  function titulosCom(etiqueta: string): string[] {
    return regras.consultas.notas({ etiqueta }).map(({ titulo }) => titulo);
  }

  test("a lista filtra por etiqueta, sem diferenciar maiúsculas", () => {
    criarNota({ titulo: "Resgatar Gertruda", etiquetas: ["Missão", "castelo"] });
    criarNota({ titulo: "Escoltar Ireena", etiquetas: ["missão"] });
    criarNota({ titulo: "Vallaki", etiquetas: ["local"] });
    criarNota({ titulo: "Sem etiqueta" });

    expect(titulosCom("missão")).toEqual(["Escoltar Ireena", "Resgatar Gertruda"]);
    expect(titulosCom("castelo")).toEqual(["Resgatar Gertruda"]);
    expect(titulosCom("facção")).toEqual([]);
    expect(regras.consultas.notas()).toHaveLength(4);
  });

  test("as etiquetas em uso aparecem uma vez só, em ordem alfabética, e somem com a última Nota", () => {
    const vallaki = criarNota({ titulo: "Vallaki", etiquetas: ["local", "Água"] });
    criarNota({ titulo: "Krezk", etiquetas: ["Local", "facção"] });
    const emUso = () => regras.consultas.etiquetasDasNotas().map((etiqueta) => etiqueta.toLowerCase());
    expect(emUso()).toEqual(["água", "facção", "local"]);

    regras.acoes.alterarNota(vallaki, { etiquetas: [] });
    expect(emUso()).toEqual(["facção", "local"]);
  });

  test("vazias e repetidas são ignoradas, e espaços sobrando são retirados", () => {
    const id = criarNota({ titulo: "Krezk", etiquetas: [" local ", "", "Local", "vila   murada"] });
    expect(regras.consultas.nota(id)?.etiquetas).toEqual(["local", "vila murada"]);

    regras.acoes.alterarNota(id, { etiquetas: ["  ", "facção", "FACÇÃO"] });
    expect(regras.consultas.nota(id)?.etiquetas).toEqual(["facção"]);
  });
});

describe("imagem", () => {
  const ORIGEM = "C:\\Fotos do Mestre\\Castelo: à noite?.v2\\Ravenloft.PNG";
  let id: string;

  beforeEach(() => {
    disco.colocarImagemNoComputador(ORIGEM, "bytes do castelo");
    id = criarNota({ titulo: "Castelo Ravenloft" });
  });

  const imagemDaNota = () => regras.consultas.nota(id)?.imagem ?? null;

  test("a escolhida é copiada para a pasta da Campanha, e a Nota guarda a referência relativa", async () => {
    expect(await regras.acoes.escolherImagemDaNota(id, ORIGEM)).toEqual({ ok: true });

    const imagem = imagemDaNota();
    // Só minúsculas, números e hífen: vale em Windows e Ubuntu, e não depende do nome original.
    expect(imagem).toMatch(/^imagens\/[a-z0-9-]+\.png$/);
    expect(disco.conteudo(PASTA, imagem!)).toBe("bytes do castelo");
    expect(await notasReabertas()).toMatchObject([{ id, imagem }]);
    expect(disco.conteudo(PASTA, "notas.json")).not.toContain("Fotos do Mestre");
  });

  test("escolher outra usa um arquivo novo, sem mexer no de outra Nota", async () => {
    const outra = criarNota({ titulo: "Outra" });
    await regras.acoes.escolherImagemDaNota(outra, ORIGEM);
    await regras.acoes.escolherImagemDaNota(id, ORIGEM);
    const primeira = imagemDaNota();
    await regras.acoes.escolherImagemDaNota(id, ORIGEM);

    const usadas = [primeira, imagemDaNota(), regras.consultas.nota(outra)?.imagem];
    expect(new Set(usadas).size).toBe(3);
  });

  test("a imagem pode ser retirada da Nota", async () => {
    await regras.acoes.escolherImagemDaNota(id, ORIGEM);
    expect(regras.acoes.alterarNota(id, { imagem: null })).toEqual({ ok: true });
    expect(await notasReabertas()).toMatchObject([{ id, imagem: null }]);
  });

  test.each(["C:\\Fotos\\mapa.svg", "C:\\Fotos\\livro.pdf", "/fotos.png/sem-extensao", ""])(
    "um arquivo que não é imagem aceita é recusado: %s",
    async (origem) => {
      disco.colocarImagemNoComputador(origem, "x");
      expect(await regras.acoes.escolherImagemDaNota(id, origem)).toMatchObject({
        ok: false,
        erro: { codigo: "dados-invalidos", mensagem: expect.stringContaining("PNG") },
      });
      expect(imagemDaNota()).toBeNull();
    },
  );

  test("se a cópia falha, a Nota continua com a imagem que tinha", async () => {
    await regras.acoes.escolherImagemDaNota(id, ORIGEM);
    const antes = imagemDaNota();

    expect(await regras.acoes.escolherImagemDaNota(id, "C:\\sumiu.png")).toMatchObject({
      ok: false,
      erro: { codigo: "falha-de-gravacao", mensagem: expect.stringContaining("escolhida") },
    });
    disco.falharAoGravar(PASTA, "disco-cheio");
    expect(await regras.acoes.escolherImagemDaNota(id, ORIGEM)).toMatchObject({
      ok: false,
      erro: { codigo: "falha-de-gravacao", mensagem: expect.stringContaining("cheio") },
    });
    expect(imagemDaNota()).toBe(antes);
  });

  test("o que o Mestre escreve durante a cópia não se perde", async () => {
    await regras.acoes.salvarPendencias();
    disco.segurarGravacoes();
    const copia = regras.acoes.escolherImagemDaNota(id, ORIGEM);
    await expect.poll(() => disco.seguradas).toBe(1);
    regras.acoes.alterarNota(id, { texto: textoSimples("Escrito durante a cópia") });
    disco.soltarGravacoes();

    expect(await copia).toEqual({ ok: true });
    expect(await notasReabertas()).toMatchObject([
      { texto: textoSimples("Escrito durante a cópia"), imagem: expect.stringMatching(/^imagens\//) },
    ]);
  });

  test("uma imagem que sumiu da pasta não impede abrir a Campanha nem a Nota", async () => {
    await regras.acoes.escolherImagemDaNota(id, ORIGEM);
    const imagem = imagemDaNota();
    await regras.acoes.salvarPendencias();
    disco.remover(PASTA, imagem!);

    expect(await notasReabertas()).toMatchObject([{ titulo: "Castelo Ravenloft", imagem }]);
  });

  test("não há imagem a escolher para uma Nota que não existe", async () => {
    expect(await regras.acoes.escolherImagemDaNota("nenhuma", ORIGEM)).toMatchObject({
      ok: false,
      erro: { codigo: "item-nao-encontrado" },
    });
  });
});

describe("abrir com problemas nas Notas", () => {
  const nota = { id: "a", titulo: "Krezk", texto: "", etiquetas: [], imagem: null };
  const arquivo = (notas: unknown, versaoDoFormato = 1) => JSON.stringify({ versaoDoFormato, notas });

  async function abrirOutroUso() {
    await regras.acoes.salvarPendencias();
    const outroUso = await abrirApp(disco);
    return { outroUso, resultado: await outroUso.acoes.abrirCampanha(PASTA) };
  }

  test("uma Campanha de antes das Notas abre sem nenhuma", async () => {
    const { outroUso, resultado } = await abrirOutroUso();
    expect(disco.conteudo(PASTA, "notas.json")).toBeUndefined();
    expect(resultado).toEqual({ ok: true });
    expect(outroUso.consultas.notas()).toEqual([]);
  });

  test.each([
    ["cortado no meio", '{ "versaoDoFormato": 1, "notas": ['],
    ["sem a lista", arquivo(undefined)],
    ["com uma Nota incompleta", arquivo([{ ...nota, titulo: undefined }])],
    ["com um título vazio", arquivo([{ ...nota, titulo: " " }])],
    ["com etiquetas que não são texto", arquivo([{ ...nota, etiquetas: [1] }])],
    ["com identificador repetido", arquivo([nota, nota])],
  ])("um arquivo %s é dado como danificado e continua como estava", async (_caso, conteudo) => {
    disco.colocar(PASTA, "notas.json", conteudo);
    const { outroUso, resultado } = await abrirOutroUso();
    expect(resultado).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado", mensagem: expect.stringContaining("notas.json") },
    });
    expect(outroUso.consultas.campanhaAberta()).toBeNull();
    expect(disco.conteudo(PASTA, "notas.json")).toBe(conteudo);
  });

  test("Notas de uma versão mais nova do aplicativo não são abertas", async () => {
    disco.colocar(PASTA, "notas.json", arquivo([nota], 999));
    expect((await abrirOutroUso()).resultado).toMatchObject({
      ok: false,
      erro: { codigo: "versao-mais-nova" },
    });
  });

  test("criar em uma pasta com Notas de outra Campanha é recusado, e elas ficam como estavam", async () => {
    disco.colocar(OUTRA_PASTA, "notas.json", arquivo([nota]));
    expect(await criarCampanha(OUTRA_PASTA)).toMatchObject({
      ok: false,
      erro: { codigo: "campanha-ja-existe", mensagem: expect.stringContaining("notas.json") },
    });
    expect(regras.consultas.campanhaAberta()?.pasta).toBe(PASTA);
    expect(disco.conteudo(OUTRA_PASTA, "notas.json")).toBe(arquivo([nota]));
  });
});
