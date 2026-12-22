import { beforeEach, describe, expect, test } from "vitest";
import type { Mapa, ModuloDeRegras } from "../../src/regras";
import { abrirApp, ArmazenamentoEmMemoria, pedacosDe } from "./apoio";

const PASTA = "D:\\Mesas\\Barovia";
const OUTRA_PASTA = "D:\\Mesas\\Phlan";
const ORIGEM = "C:\\Mapas do Mestre\\Vale de Barovia.PNG";

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  disco.criarPasta(OUTRA_PASTA);
  disco.colocarImagemNoComputador(ORIGEM, "bytes do vale", { largura: 8000, altura: 6000 });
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

async function criar(nome: string, imagem = ORIGEM): Promise<string> {
  const criacao = await regras.acoes.criarMapa({ nome, imagem });
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

/** Salva, reabre a Campanha em outro uso do app e devolve os Mapas dela. */
async function reabertos(): Promise<readonly Mapa[]> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  const outroUso = await abrirApp(disco);
  expect(await outroUso.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
  return outroUso.consultas.mapas();
}

describe("criar, renomear e reabrir", () => {
  test("a imagem é copiada para a Campanha, e o Mapa guarda a referência e as dimensões", async () => {
    const vale = await criar(" Vale de Barovia ");
    const castelo = await criar("Castelo Ravenloft");

    const mapa = regras.consultas.mapa(vale)!;
    expect(mapa).toEqual({
      id: vale,
      nome: "Vale de Barovia",
      imagem: expect.stringMatching(/^imagens\/[a-z0-9-]+\.png$/),
      largura: 8000,
      altura: 6000,
      marcadores: [],
    });
    expect(disco.conteudo(PASTA, mapa.imagem)).toBe("bytes do vale");
    expect(regras.consultas.mapas().map(({ id }) => id)).toEqual([castelo, vale]);
    expect(await reabertos()).toEqual(regras.consultas.mapas());
  });

  test("sem nome, vale o do arquivo escolhido", async () => {
    expect(regras.consultas.mapa(await criar("  "))?.nome).toBe("Vale de Barovia");
  });

  test("renomear vale na hora e no disco; um nome vazio é recusado", async () => {
    const id = await criar("Vale");
    expect(regras.acoes.alterarMapa(id, { nome: " Barovia " })).toEqual({ ok: true });
    expect(regras.acoes.alterarMapa(id, { nome: " " })).toMatchObject({
      ok: false,
      erro: { codigo: "dados-invalidos", mensagem: expect.stringContaining("nome") },
    });
    expect(await reabertos()).toMatchObject([{ id, nome: "Barovia", largura: 8000 }]);
  });

  test("renomear um Mapa que não existe é recusado", () => {
    expect(regras.acoes.alterarMapa("nenhum", { nome: "X" })).toMatchObject({
      ok: false,
      erro: { codigo: "item-nao-encontrado" },
    });
    expect(regras.consultas.mapa("nenhum")).toBeNull();
  });

  test("sem Campanha aberta não há Mapas nem como criar", async () => {
    await criar("Vale");
    await regras.acoes.fecharCampanha();
    expect(regras.consultas.mapas()).toEqual([]);
    expect(await regras.acoes.criarMapa({ nome: "X", imagem: ORIGEM })).toMatchObject({
      ok: false,
      erro: { codigo: "nenhuma-campanha-aberta" },
    });
  });

  test("cada Campanha tem os próprios Mapas", async () => {
    await criar("Vale");
    await criarCampanha(OUTRA_PASTA);
    expect(regras.consultas.mapas()).toEqual([]);
    await regras.acoes.abrirCampanha(PASTA);
    expect(regras.consultas.mapas()).toMatchObject([{ nome: "Vale" }]);
  });
});

describe("imagens recusadas", () => {
  beforeEach(() => disco.segurarPreparacoes());

  async function recusa(imagem: string): Promise<string> {
    const criacao = await regras.acoes.criarMapa({ nome: "Vale", imagem });
    expect(criacao).toMatchObject({ ok: false, erro: { codigo: "dados-invalidos" } });
    expect(regras.consultas.mapas()).toEqual([]);
    expect(disco.arquivos(PASTA)).toEqual(["campanha.json"]);
    expect(disco.preparacoes).toEqual([]);
    return criacao.ok ? "" : criacao.erro.mensagem;
  }

  test.each([
    { largura: 16001, altura: 900 },
    { largura: 900, altura: 16001 },
  ])("acima de 16000 px de lado, dizendo o tamanho e o limite: $largura x $altura", async (tamanho) => {
    disco.colocarImagemNoComputador("C:\\enorme.png", "bytes", tamanho);
    const mensagem = await recusa("C:\\enorme.png");
    expect(mensagem).toContain(`${tamanho.largura} × ${tamanho.altura}`);
    expect(mensagem).toContain("16000");
  });

  test("com 16000 px de lado ainda é aceita", async () => {
    disco.colocarImagemNoComputador("C:\\limite.jpg", "bytes", { largura: 16000, altura: 16000 });
    expect(regras.consultas.mapa(await criar("Mundo", "C:\\limite.jpg"))?.altura).toBe(16000);
  });

  test("de outros formatos, mesmo que o nome diga PNG", async () => {
    disco.colocarImagemNoComputador("C:\\vale.webp", "bytes");
    disco.colocarImagemNoComputador("C:\\disfarce.png", "bytes de um WebP");
    expect(await recusa("C:\\vale.webp")).toContain("PNG ou JPEG");
    expect(await recusa("C:\\disfarce.png")).toContain("PNG ou JPEG");
  });

  test("as extensões oferecidas para Mapas são só as de PNG e JPEG", () => {
    expect(regras.consultas.extensoesDeMapa()).toEqual(["png", "jpg", "jpeg"]);
  });

  test("que sumiram ou não puderam ser copiadas não criam o Mapa", async () => {
    const falhou = { ok: false, erro: { codigo: "falha-de-leitura" } };
    expect(await regras.acoes.criarMapa({ nome: "Vale", imagem: "C:\\nada.png" })).toMatchObject(falhou);
    disco.falharAoGravar(PASTA, "disco-cheio");
    expect(await regras.acoes.criarMapa({ nome: "Vale", imagem: ORIGEM })).toMatchObject({
      ok: false,
      erro: { codigo: "falha-de-gravacao", mensagem: expect.stringContaining("cheio") },
    });
    expect(regras.consultas.mapas()).toEqual([]);
  });
});

test("um Mapa aparece nas sugestões do @ e pode ser citado", async () => {
  const mapa = await criar("Vale de Barovia");
  const item = { tipo: "mapa", id: mapa, nome: "Vale de Barovia" };
  expect(regras.consultas.sugestoesDeLink("vale")).toEqual([item]);
  expect(regras.consultas.item(mapa)).toEqual(item);

  regras.acoes.criarNota({
    titulo: "Viagem",
    texto: [{ tipo: "paragrafo", trechos: [{ link: mapa }] }],
  });
  expect(regras.consultas.citacoes(mapa)).toMatchObject([{ tipo: "nota", nome: "Viagem" }]);
});

describe("abrir com problemas nos Mapas", () => {
  const mapa = { id: "a", nome: "Vale", imagem: "imagens/x.png", largura: 100, altura: 50 };
  const arquivo = (mapas: unknown, versaoDoFormato = 1) =>
    JSON.stringify({ versaoDoFormato, mapas });

  async function abrirOutroUso() {
    await regras.acoes.salvarPendencias();
    const outroUso = await abrirApp(disco);
    return { outroUso, resultado: await outroUso.acoes.abrirCampanha(PASTA) };
  }

  test("uma Campanha de antes dos Mapas abre sem nenhum", async () => {
    const { outroUso, resultado } = await abrirOutroUso();
    expect(resultado).toEqual({ ok: true });
    expect(outroUso.consultas.mapas()).toEqual([]);
  });

  test.each([
    ["sem a lista", arquivo(undefined)],
    ["com um Mapa sem nome", arquivo([{ ...mapa, nome: " " }])],
    ["com um Mapa sem imagem", arquivo([{ ...mapa, imagem: null }])],
    ["com um Mapa sem dimensões", arquivo([{ ...mapa, largura: undefined }])],
    ["com dimensões impossíveis", arquivo([{ ...mapa, altura: 0 }])],
  ])("um arquivo %s é dado como danificado e continua como estava", async (_caso, conteudo) => {
    disco.colocar(PASTA, "mapas.json", conteudo);
    expect((await abrirOutroUso()).resultado).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado", mensagem: expect.stringContaining("mapas.json") },
    });
    expect(disco.conteudo(PASTA, "mapas.json")).toBe(conteudo);
  });

  test("criar em uma pasta com Mapas de outra Campanha é recusado, e eles ficam como estavam", async () => {
    disco.colocar(OUTRA_PASTA, "mapas.json", arquivo([mapa]));
    expect(await criarCampanha(OUTRA_PASTA)).toMatchObject({
      ok: false,
      erro: { codigo: "campanha-ja-existe", mensagem: expect.stringContaining("mapas.json") },
    });
    expect(disco.conteudo(OUTRA_PASTA, "mapas.json")).toBe(arquivo([mapa]));
  });
});

describe("preparar a imagem para a tela", () => {
  const preparo = (id: string) => regras.consultas.preparoDoMapa(id);
  const emDisco = (id: string) => {
    const mapa = regras.consultas.mapa(id);
    return mapa !== null && disco.conteudo(PASTA, pedacosDe(mapa.imagem)) !== undefined;
  };

  test("começa sozinha ao criar o Mapa e informa o andamento até ficar pronta", async () => {
    disco.segurarPreparacoes();
    const id = await criar("Vale");
    expect(preparo(id)).toEqual({ situacao: "preparando", andamento: null });

    let avisos = 0;
    regras.observar(() => avisos++);
    disco.preparacoes[0]!.andar(0.4);
    expect(preparo(id)).toEqual({ situacao: "preparando", andamento: 0.4 });
    expect(avisos).toBe(1);

    disco.preparacoes[0]!.concluir();
    await expect.poll(() => preparo(id)).toEqual({ situacao: "pronto" });
    expect(emDisco(id)).toBe(true);
  });

  test("não segura salvar, fechar nem abrir Campanhas, e é cancelada ao sair da Campanha", async () => {
    disco.segurarPreparacoes();
    await criar("Vale");
    expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
    expect(disco.preparacoes[0]!.cancelada).toBe(false);
    expect(await regras.acoes.fecharCampanha()).toEqual({ ok: true });
    expect(disco.preparacoes[0]!.cancelada).toBe(true);

    await regras.acoes.abrirCampanha(PASTA);
    await criar("Castelo");
    expect(await criarCampanha(OUTRA_PASTA)).toEqual({ ok: true });
    expect(disco.preparacoes[1]!.cancelada).toBe(true);
  });

  test("ao reabrir a Campanha, a interrompida é retomada, e o fim da antiga não vale para a nova", async () => {
    disco.segurarPreparacoes();
    const id = await criar("Vale");
    await regras.acoes.fecharCampanha();
    expect(preparo(id)).toEqual({ situacao: "pendente" });
    await regras.acoes.abrirCampanha(PASTA);
    expect(preparo(id)).toEqual({ situacao: "pendente" });

    expect(regras.acoes.prepararMapa(id)).toEqual({ ok: true });
    const [antiga, nova] = disco.preparacoes;
    antiga!.andar(0.9);
    antiga!.concluir();
    await Promise.resolve();
    await regras.acoes.salvarPendencias();
    expect(preparo(id)).toEqual({ situacao: "preparando", andamento: null });
    nova!.concluir();
    await expect.poll(() => preparo(id)).toEqual({ situacao: "pronto" });
  });

  test("pedir de novo durante a preparação não começa outra", async () => {
    disco.segurarPreparacoes();
    const id = await criar("Vale");
    expect(regras.acoes.prepararMapa(id)).toEqual({ ok: true });
    expect(disco.preparacoes).toHaveLength(1);
  });

  test("os pedaços que sumiram são refeitos ao pedir de novo", async () => {
    const id = await criar("Vale");
    await expect.poll(() => preparo(id)).toEqual({ situacao: "pronto" });
    disco.remover(PASTA, pedacosDe(regras.consultas.mapa(id)!.imagem));
    regras.acoes.prepararMapa(id);
    await expect.poll(() => preparo(id)).toEqual({ situacao: "pronto" });
    expect(emDisco(id)).toBe(true);
  });

  test("pedaços presentes, mas ilegíveis, só são refeitos quando se pede para refazer", async () => {
    const id = await criar("Vale");
    await expect.poll(() => preparo(id)).toEqual({ situacao: "pronto" });
    const pedacos = pedacosDe(regras.consultas.mapa(id)!.imagem);
    const bons = disco.conteudo(PASTA, pedacos);
    disco.colocar(PASTA, pedacos, "ilegíveis");

    regras.acoes.prepararMapa(id);
    await expect.poll(() => preparo(id)).toEqual({ situacao: "pronto" });
    expect(disco.conteudo(PASTA, pedacos)).toBe("ilegíveis");
    regras.acoes.prepararMapa(id, { refazer: true });
    await expect.poll(() => preparo(id)).toEqual({ situacao: "pronto" });
    expect(disco.conteudo(PASTA, pedacos)).toBe(bons);
  });

  test("uma falha é explicada, o Mapa continua, e dá para tentar de novo", async () => {
    const id = await criar("Vale");
    await regras.acoes.salvarPendencias();
    disco.falharAoGravar(PASTA, "disco-cheio");
    regras.acoes.prepararMapa(id);
    await expect.poll(() => preparo(id)).toMatchObject({
      situacao: "falhou",
      erro: { codigo: "falha-de-gravacao", mensagem: expect.stringContaining("cheio") },
    });
    expect(regras.consultas.mapa(id)?.nome).toBe("Vale");

    disco.normalizarGravacao(PASTA);
    regras.acoes.prepararMapa(id);
    await expect.poll(() => preparo(id)).toEqual({ situacao: "pronto" });
  });

  test("sem o original, a falha diz qual arquivo falta", async () => {
    const id = await criar("Vale");
    const { imagem } = regras.consultas.mapa(id)!;
    disco.remover(PASTA, imagem);
    regras.acoes.prepararMapa(id);
    await expect.poll(() => preparo(id)).toMatchObject({
      situacao: "falhou",
      erro: { codigo: "falha-de-leitura", mensagem: expect.stringContaining(imagem) },
    });
  });

  test("não há o que preparar para um Mapa que não existe", () => {
    expect(regras.acoes.prepararMapa("nenhum")).toMatchObject({
      ok: false,
      erro: { codigo: "item-nao-encontrado" },
    });
    expect(preparo("nenhum")).toEqual({ situacao: "pendente" });
  });
});
