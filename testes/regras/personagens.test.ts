import { beforeEach, describe, expect, test } from "vitest";
import {
  textoSimples,
  type FiltroDePersonagens,
  type ModuloDeRegras,
  type NovoPersonagem,
  type Personagem,
} from "../../src/regras";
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

function criar(novo: NovoPersonagem): string {
  const criacao = regras.acoes.criarPersonagem(novo);
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

/** Salva, reabre a Campanha em outro uso do app e devolve os Personagens dela. */
async function reabertos(): Promise<readonly Personagem[]> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  const outroUso = await abrirApp(disco);
  expect(await outroUso.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
  return outroUso.consultas.personagens();
}

describe("criar, editar e reabrir", () => {
  test("PC e NPC criados são os mesmos ao reabrir a Campanha", async () => {
    const anotacoes = textoSimples("Irmã de Ismark.\n\n  Strahd a persegue. ");
    const ireena = criar({ tipo: "npc", nome: " Ireena Kolyana ", anotacoes });
    const ezmo = criar({ tipo: "pc", nome: "Ezmo" });

    const iguais = {
      tipoDeFicha: "completa",
      fichaSimples: null,
      fichaCompleta: null,
      ajusteDePrecos: 0,
      xp: null,
      imagem: null,
    };
    const zerado = { itens: [], moedas: { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 } };
    const semControle = { itens: [], moedas: null };
    const esperados = [
      { id: ezmo, tipo: "pc", nome: "Ezmo", anotacoes: [], inventario: zerado, ...iguais },
      { id: ireena, tipo: "npc", nome: "Ireena Kolyana", anotacoes, inventario: semControle, ...iguais },
    ];
    expect(regras.consultas.personagens()).toEqual(esperados);
    expect(regras.consultas.personagem(ireena)).toEqual(esperados[1]);
    expect(await reabertos()).toEqual(esperados);
  });

  test("editar muda só o que foi pedido, na hora e no disco", async () => {
    const id = criar({ tipo: "npc", nome: "Ismark", anotacoes: textoSimples("Filho do burgomestre") });
    const outro = criar({ tipo: "npc", nome: "Arabelle" });
    expect(regras.acoes.alterarPersonagem(id, { nome: "Ismark, o Menor" })).toEqual({ ok: true });
    expect(regras.acoes.alterarPersonagem(id, { tipo: "pc" })).toEqual({ ok: true });

    const editado = { tipo: "pc", nome: "Ismark, o Menor", anotacoes: textoSimples("Filho do burgomestre") };
    expect(regras.consultas.personagem(id)).toMatchObject(editado);
    expect(await reabertos()).toMatchObject([
      { id: outro, tipo: "npc", nome: "Arabelle" },
      { id, ...editado },
    ]);

    regras.acoes.alterarPersonagem(id, { anotacoes: [] });
    expect(regras.consultas.personagem(id)).toMatchObject({ ...editado, anotacoes: [] });
  });

  test("um nome vazio é recusado e o anterior permanece", () => {
    const recusa = {
      ok: false,
      erro: { codigo: "dados-invalidos", mensagem: expect.stringContaining("nome") },
    };
    expect(regras.acoes.criarPersonagem({ tipo: "pc", nome: "  " })).toMatchObject(recusa);
    expect(regras.consultas.personagens()).toEqual([]);

    const id = criar({ tipo: "pc", nome: "Ezmo" });
    expect(regras.acoes.alterarPersonagem(id, { nome: "" })).toMatchObject(recusa);
    expect(regras.consultas.personagem(id)?.nome).toBe("Ezmo");
  });

  test("um Personagem que não é PC nem NPC é recusado", () => {
    const recusa = {
      ok: false,
      erro: { codigo: "dados-invalidos", mensagem: expect.stringContaining("PC ou NPC") },
    };
    const tipo = "inimigo" as "npc";
    expect(regras.acoes.criarPersonagem({ tipo, nome: "Goblin" })).toMatchObject(recusa);
    expect(regras.consultas.personagens()).toEqual([]);

    const id = criar({ tipo: "npc", nome: "Grak" });
    expect(regras.acoes.alterarPersonagem(id, { tipo })).toMatchObject(recusa);
    expect(regras.consultas.personagem(id)?.tipo).toBe("npc");
  });

  test("alterar um Personagem que não existe é recusado", () => {
    expect(regras.acoes.alterarPersonagem("nenhum", { nome: "X" })).toMatchObject({
      ok: false,
      erro: { codigo: "item-nao-encontrado" },
    });
    expect(regras.consultas.personagem("nenhum")).toBeNull();
  });

  test("sem Campanha aberta não há Personagens nem como criar", async () => {
    criar({ tipo: "pc", nome: "Ezmo" });
    await regras.acoes.fecharCampanha();
    expect(regras.consultas.personagens()).toEqual([]);
    expect(regras.acoes.criarPersonagem({ tipo: "pc", nome: "X" })).toMatchObject({
      ok: false,
      erro: { codigo: "nenhuma-campanha-aberta" },
    });
  });

  test("cada Campanha tem os próprios Personagens", async () => {
    criar({ tipo: "pc", nome: "Ezmo" });
    await criarCampanha(OUTRA_PASTA);
    expect(regras.consultas.personagens()).toEqual([]);

    await regras.acoes.abrirCampanha(PASTA);
    expect(regras.consultas.personagens()).toMatchObject([{ nome: "Ezmo" }]);
  });
});

describe("filtros da lista", () => {
  beforeEach(() => {
    criar({ tipo: "npc", nome: "Capitão Ângelo" });
    criar({ tipo: "npc", nome: "Ismark" });
    criar({ tipo: "pc", nome: "Angela Maré" });
    criar({ tipo: "pc", nome: "Ezmo" });
  });

  const nomes = (filtro?: FiltroDePersonagens) =>
    regras.consultas.personagens(filtro).map(({ nome }) => nome);

  test("por PC ou NPC", () => {
    expect(nomes({ tipo: "pc" })).toEqual(["Angela Maré", "Ezmo"]);
    expect(nomes({ tipo: "npc" })).toEqual(["Capitão Ângelo", "Ismark"]);
  });

  test("por parte do nome, sem diferenciar maiúsculas, acentos nem espaços nas pontas", () => {
    expect(nomes({ nome: " ANGEL " })).toEqual(["Angela Maré", "Capitão Ângelo"]);
    expect(nomes({ nome: "capitao" })).toEqual(["Capitão Ângelo"]);
    expect(nomes({ nome: "maré" })).toEqual(["Angela Maré"]);
    expect(nomes({ nome: "Strahd" })).toEqual([]);
  });

  test("por tipo e nome ao mesmo tempo", () => {
    expect(nomes({ tipo: "npc", nome: "angel" })).toEqual(["Capitão Ângelo"]);
  });

  test("sem filtro ou com o nome vazio, aparecem todos", () => {
    const todos = ["Angela Maré", "Capitão Ângelo", "Ezmo", "Ismark"];
    expect(nomes()).toEqual(todos);
    expect(nomes({ nome: "  " })).toEqual(todos);
  });
});

describe("imagem", () => {
  const ORIGEM = "C:\\Fotos do Mestre\\Ireena.PNG";
  let id: string;

  beforeEach(() => {
    disco.colocarImagemNoComputador(ORIGEM, "bytes de Ireena");
    id = criar({ tipo: "npc", nome: "Ireena" });
  });

  const imagemDe = (qual: string) => regras.consultas.personagem(qual)?.imagem ?? null;

  test("a escolhida é copiada para a pasta da Campanha, e o Personagem guarda a referência", async () => {
    expect(await regras.acoes.escolherImagemDoPersonagem(id, ORIGEM)).toEqual({ ok: true });

    const imagem = imagemDe(id);
    expect(imagem).toMatch(/^imagens\/[a-z0-9-]+\.png$/);
    expect(disco.conteudo(PASTA, imagem!)).toBe("bytes de Ireena");
    expect(await reabertos()).toMatchObject([{ id, imagem }]);
  });

  test("pode ser retirada", async () => {
    await regras.acoes.escolherImagemDoPersonagem(id, ORIGEM);
    expect(regras.acoes.alterarPersonagem(id, { imagem: null })).toEqual({ ok: true });
    expect(await reabertos()).toMatchObject([{ id, imagem: null }]);
  });

  test("o que o Mestre escreve durante a cópia não se perde", async () => {
    await regras.acoes.salvarPendencias();
    disco.segurarGravacoes();
    const copia = regras.acoes.escolherImagemDoPersonagem(id, ORIGEM);
    await expect.poll(() => disco.seguradas).toBe(1);
    regras.acoes.alterarPersonagem(id, { anotacoes: textoSimples("Escrito durante a cópia") });
    disco.soltarGravacoes();

    expect(await copia).toEqual({ ok: true });
    expect(await reabertos()).toMatchObject([
      { anotacoes: textoSimples("Escrito durante a cópia"), imagem: expect.stringMatching(/^imagens\//) },
    ]);
  });

  test("não há imagem a escolher para um Personagem que não existe", async () => {
    expect(await regras.acoes.escolherImagemDoPersonagem("nenhum", ORIGEM)).toMatchObject({
      ok: false,
      erro: { codigo: "item-nao-encontrado" },
    });
  });
});

describe("duplicar", () => {
  const ORIGEM = "C:\\Fotos\\guarda.png";
  const OUTRA = "C:\\Fotos\\capitao.png";
  let original: string;

  beforeEach(async () => {
    disco.colocarImagemNoComputador(ORIGEM, "bytes do guarda");
    disco.colocarImagemNoComputador(OUTRA, "bytes do capitão");
    original = criar({ tipo: "npc", nome: "Guarda", anotacoes: textoSimples("Vigia o portão") });
    await regras.acoes.escolherImagemDoPersonagem(original, ORIGEM);
  });

  function duplicar(): string {
    const criacao = regras.acoes.duplicarPersonagem(original);
    if (!criacao.ok) throw new Error(criacao.erro.mensagem);
    return criacao.id;
  }

  const ver = (id: string) => regras.consultas.personagem(id);

  test("cria outro Personagem com os mesmos dados e um nome que o distingue", async () => {
    const copia = duplicar();
    expect(copia).not.toBe(original);
    expect(ver(copia)).toEqual({ ...ver(original), id: copia, nome: "Guarda (cópia)" });
    expect(await reabertos()).toMatchObject([{ id: original }, { id: copia }]);
  });

  test("duplicar de novo, ou duplicar a cópia, dá sempre um nome ainda livre", () => {
    const copia = duplicar();
    duplicar();
    regras.acoes.duplicarPersonagem(copia);
    expect(regras.consultas.personagens().map(({ nome }) => nome)).toEqual([
      "Guarda",
      "Guarda (cópia 2)",
      "Guarda (cópia 3)",
      "Guarda (cópia)",
    ]);
  });

  test("mudar a cópia não muda o original", async () => {
    const antes = ver(original);
    const copia = duplicar();
    const mudanca = { tipo: "pc", nome: "Capitão", anotacoes: textoSimples("Comanda") } as const;
    regras.acoes.alterarPersonagem(copia, mudanca);
    await regras.acoes.escolherImagemDoPersonagem(copia, OUTRA);

    expect(ver(original)).toEqual(antes);
    expect(ver(copia)).toMatchObject(mudanca);
    expect(disco.conteudo(PASTA, ver(original)!.imagem!)).toBe("bytes do guarda");
    expect(disco.conteudo(PASTA, ver(copia)!.imagem!)).toBe("bytes do capitão");
    expect(await reabertos()).toEqual([ver(copia), ver(original)]);
  });

  test("mudar o original não muda a cópia, nem retirar a imagem dele", async () => {
    const copia = duplicar();
    const antes = ver(copia);
    regras.acoes.alterarPersonagem(original, { nome: "Guarda ferido", imagem: null });

    expect(ver(copia)).toEqual(antes);
    expect(disco.conteudo(PASTA, ver(copia)!.imagem!)).toBe("bytes do guarda");
    expect(await reabertos()).toContainEqual(antes);
  });

  test("um Personagem que não existe não é duplicado", () => {
    expect(regras.acoes.duplicarPersonagem("nenhum")).toMatchObject({
      ok: false,
      erro: { codigo: "item-nao-encontrado" },
    });
    expect(regras.consultas.personagens()).toHaveLength(1);
  });
});

describe("abrir com problemas nos Personagens", () => {
  const personagem = { id: "a", tipo: "npc", nome: "Ismark", anotacoes: "", imagem: null };
  const arquivo = (personagens: unknown, versaoDoFormato = 1) =>
    JSON.stringify({ versaoDoFormato, personagens });

  async function abrirOutroUso() {
    await regras.acoes.salvarPendencias();
    const outroUso = await abrirApp(disco);
    return { outroUso, resultado: await outroUso.acoes.abrirCampanha(PASTA) };
  }

  test("uma Campanha de antes dos Personagens abre sem nenhum", async () => {
    const { outroUso, resultado } = await abrirOutroUso();
    expect(disco.conteudo(PASTA, "personagens.json")).toBeUndefined();
    expect(resultado).toEqual({ ok: true });
    expect(outroUso.consultas.personagens()).toEqual([]);
  });

  test.each([
    ["cortado no meio", '{ "versaoDoFormato": 1, "personagens": ['],
    ["sem a lista", arquivo(undefined)],
    ["com um Personagem que não é PC nem NPC", arquivo([{ ...personagem, tipo: "inimigo" }])],
    ["com um Personagem sem nome", arquivo([{ ...personagem, nome: undefined }])],
    ["com um nome vazio", arquivo([{ ...personagem, nome: " " }])],
    ["com identificador repetido", arquivo([personagem, personagem])],
  ])("um arquivo %s é dado como danificado e continua como estava", async (_caso, conteudo) => {
    disco.colocar(PASTA, "personagens.json", conteudo);
    const { outroUso, resultado } = await abrirOutroUso();
    expect(resultado).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado", mensagem: expect.stringContaining("personagens.json") },
    });
    expect(outroUso.consultas.campanhaAberta()).toBeNull();
    expect(disco.conteudo(PASTA, "personagens.json")).toBe(conteudo);
  });

  test("Personagens de uma versão mais nova do aplicativo não são abertos", async () => {
    disco.colocar(PASTA, "personagens.json", arquivo([personagem], 999));
    expect((await abrirOutroUso()).resultado).toMatchObject({
      ok: false,
      erro: { codigo: "versao-mais-nova" },
    });
  });

  test("criar em uma pasta com Personagens de outra Campanha é recusado, e eles ficam como estavam", async () => {
    disco.colocar(OUTRA_PASTA, "personagens.json", arquivo([personagem]));
    expect(await criarCampanha(OUTRA_PASTA)).toMatchObject({
      ok: false,
      erro: {
        codigo: "campanha-ja-existe",
        mensagem: expect.stringContaining("personagens.json"),
      },
    });
    expect(regras.consultas.campanhaAberta()?.pasta).toBe(PASTA);
    expect(disco.conteudo(OUTRA_PASTA, "personagens.json")).toBe(arquivo([personagem]));
  });
});
