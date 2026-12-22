import { beforeEach, describe, expect, test } from "vitest";
import {
  Enquadramento,
  vistaAjustada,
  type FiltroDeMarcadores,
  type ModuloDeRegras,
  type TextoFormatado,
  type TipoDeMarcador,
} from "../../src/regras";
import { abrirApp, ArmazenamentoEmMemoria } from "./apoio";

const PASTA = "D:\\Mesas\\Barovia";
const ORIGEM = "C:\\Mapas do Mestre\\Vale.png";
const AQUI = { x: 0.25, y: 0.75 };

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;
let vale: string;

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  disco.colocarImagemNoComputador(ORIGEM, "bytes do vale", { largura: 8000, altura: 6000 });
  regras = await abrirApp(disco);
  await regras.acoes.criarCampanha({
    nome: "Barovia",
    sistema: "dnd5e-2014",
    evolucao: "marco",
    pasta: PASTA,
  });
  vale = await criarMapa("Vale");
});

async function criarMapa(nome: string): Promise<string> {
  const criacao = await regras.acoes.criarMapa({ nome, imagem: ORIGEM });
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

function criar(mapa = vale, posicao = AQUI): string {
  const criacao = regras.acoes.criarMarcador(mapa, posicao);
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

async function reabrir(): Promise<ModuloDeRegras> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  const outroUso = await abrirApp(disco);
  expect(await outroUso.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
  return outroUso;
}

describe("criar", () => {
  test("um Marcador nasce no ponto escolhido, pronto para editar, e continua lá ao reabrir", async () => {
    const id = criar();
    const marcador = {
      id,
      posicao: { x: 0.25, y: 0.75 },
      titulo: "Novo Marcador",
      icone: "ponto",
      cor: "vermelho",
      tipo: "local",
      anotacoes: [],
      links: [],
    };
    expect(regras.consultas.mapa(vale)?.marcadores).toEqual([marcador]);
    expect((await reabrir()).consultas.mapa(vale)?.marcadores).toEqual([marcador]);
  });

  test("nas bordas da imagem é aceito; fora dela, recusado", () => {
    criar(vale, { x: 0, y: 1 });
    for (const fora of [{ x: -0.01, y: 0.5 }, { x: 0.5, y: 1.01 }, { x: NaN, y: 0.5 }]) {
      expect(regras.acoes.criarMarcador(vale, fora)).toMatchObject({
        ok: false,
        erro: { codigo: "dados-invalidos", mensagem: expect.stringContaining("dentro da imagem") },
      });
    }
    expect(regras.consultas.mapa(vale)?.marcadores).toHaveLength(1);
  });

  test("em um Mapa que não existe ou sem Campanha aberta é recusado", async () => {
    expect(regras.acoes.criarMarcador("nenhum", AQUI)).toMatchObject({
      ok: false,
      erro: { codigo: "item-nao-encontrado" },
    });
    await regras.acoes.fecharCampanha();
    expect(regras.acoes.criarMarcador(vale, AQUI)).toMatchObject({
      ok: false,
      erro: { codigo: "nenhuma-campanha-aberta" },
    });
  });
});

describe("consultar um Marcador", () => {
  test("diz também em que Mapa ele está", async () => {
    const castelo = await criarMapa("Castelo");
    const noVale = criar();
    const noCastelo = criar(castelo);
    expect(regras.consultas.marcador(noVale)).toMatchObject({
      mapa: { id: vale, nome: "Vale" },
      marcador: { id: noVale },
    });
    expect(regras.consultas.marcador(noCastelo)?.mapa.id).toBe(castelo);
    expect(regras.consultas.marcador("nenhum")).toBeNull();
  });
});

describe("filtrar por Tipo de marcador", () => {
  const titulos = (filtro?: FiltroDeMarcadores, mapa = vale) =>
    regras.consultas.marcadores(mapa, filtro).map(({ titulo }) => titulo);

  function criarDoTipo(titulo: string, tipo: TipoDeMarcador, mapa = vale): string {
    const id = criar(mapa);
    expect(regras.acoes.alterarMarcador(id, { titulo, tipo })).toEqual({ ok: true });
    return id;
  }

  test("um Tipo mostra só os Marcadores dele, na ordem em que foram criados", () => {
    criarDoTipo("Taverna", "local");
    criarDoTipo("Lobos", "perigo");
    criarDoTipo("Igreja", "local");
    expect(titulos({ tipos: ["local"] })).toEqual(["Taverna", "Igreja"]);
    expect(titulos({ tipos: ["tesouro"] })).toEqual([]);
  });

  test("vários Tipos mostram os Marcadores de qualquer um deles", () => {
    criarDoTipo("Taverna", "local");
    criarDoTipo("Lobos", "perigo");
    criarDoTipo("Ismark", "npc");
    criarDoTipo("Ponte", "perigo");
    expect(titulos({ tipos: ["npc", "perigo"] })).toEqual(["Lobos", "Ismark", "Ponte"]);
  });

  test("sem filtro ou sem nenhum Tipo escolhido, aparecem todos", () => {
    criarDoTipo("Taverna", "local");
    criarDoTipo("Lobos", "perigo");
    expect(titulos()).toEqual(["Taverna", "Lobos"]);
    expect(titulos({ tipos: [] })).toEqual(["Taverna", "Lobos"]);
  });

  test("o Marcador aberto aparece mesmo que o Tipo dele esteja escondido", () => {
    criarDoTipo("Taverna", "local");
    const aberto = criarDoTipo("Lobos", "perigo");
    criarDoTipo("Ponte", "perigo");
    criarDoTipo("Igreja", "local");
    expect(titulos({ tipos: ["local"], aberto })).toEqual(["Taverna", "Lobos", "Igreja"]);
    expect(titulos({ tipos: ["perigo"], aberto })).toEqual(["Lobos", "Ponte"]);
    expect(titulos({ tipos: ["local"], aberto: null })).toEqual(["Taverna", "Igreja"]);
  });

  test("filtrar não altera os Marcadores, nem na memória nem no disco", async () => {
    criarDoTipo("Taverna", "local");
    const escondido = criarDoTipo("Lobos", "perigo");
    await regras.acoes.salvarPendencias();
    const mapa = regras.consultas.mapa(vale);
    const noDisco = disco.conteudo(PASTA, "mapas.json");

    expect(titulos({ tipos: ["local"] })).toEqual(["Taverna"]);
    expect(regras.consultas.mapa(vale)).toBe(mapa);
    expect(regras.consultas.marcador(escondido)?.marcador.titulo).toBe("Lobos");
    expect((await reabrir()).consultas.marcadores(vale)).toHaveLength(2);
    expect(disco.conteudo(PASTA, "mapas.json")).toBe(noDisco);
  });

  test("vale só para o Mapa pedido; um que não existe não tem Marcadores", async () => {
    const castelo = await criarMapa("Castelo");
    criarDoTipo("Taverna", "local");
    criarDoTipo("Cripta", "local", castelo);
    expect(titulos({ tipos: ["local"] }, castelo)).toEqual(["Cripta"]);
    expect(titulos({ tipos: ["local"] }, "nenhum")).toEqual([]);
  });
});

describe("editar, mover e excluir", () => {
  test("cada dado muda sem alterar os outros, os outros Marcadores nem o Mapa, e fica no disco", async () => {
    const outro = criar(vale, { x: 0.5, y: 0.5 });
    const id = criar();
    const anotacoes: TextoFormatado = [
      { tipo: "titulo", trechos: [{ texto: "Taverna" }] },
      { tipo: "lista", trechos: [{ texto: "Vinho", negrito: true }] },
    ];
    for (const mudanca of [
      { titulo: " Sangue na Videira " },
      { icone: "casa" },
      { cor: "azul" },
      { tipo: "missao" },
      { anotacoes },
      { posicao: { x: 0.1, y: 0.2 } },
    ] as const) {
      expect(regras.acoes.alterarMarcador(id, mudanca)).toEqual({ ok: true });
    }
    expect(regras.acoes.alterarMapa(vale, { nome: "Vale de Barovia" })).toEqual({ ok: true });

    const { consultas } = await reabrir();
    expect(consultas.mapa(vale)).toMatchObject({ nome: "Vale de Barovia", largura: 8000 });
    expect(consultas.mapa(vale)?.marcadores).toMatchObject([
      { id: outro, titulo: "Novo Marcador", posicao: { x: 0.5, y: 0.5 } },
      {
        id,
        titulo: "Sangue na Videira",
        icone: "casa",
        cor: "azul",
        tipo: "missao",
        anotacoes,
        posicao: { x: 0.1, y: 0.2 },
      },
    ]);
  });

  test("editar não tira o Marcador do lugar, e as anotações são o próprio texto recebido", () => {
    const id = criar();
    const anotacoes: TextoFormatado = [{ tipo: "paragrafo", trechos: [] }];
    regras.acoes.alterarMarcador(id, { titulo: "Ponte", anotacoes });
    const { marcador } = regras.consultas.marcador(id)!;
    expect(marcador.posicao).toEqual(AQUI);
    expect(marcador.anotacoes).toBe(anotacoes);
  });

  test("título vazio e posição fora da imagem são recusados, e nada muda", () => {
    const id = criar();
    const antes = regras.consultas.marcador(id);
    expect(regras.acoes.alterarMarcador(id, { titulo: "  " })).toMatchObject({
      ok: false,
      erro: { codigo: "dados-invalidos", mensagem: expect.stringContaining("título") },
    });
    expect(regras.acoes.alterarMarcador(id, { posicao: { x: 1.2, y: 0 } })).toMatchObject({
      ok: false,
      erro: { codigo: "dados-invalidos", mensagem: expect.stringContaining("dentro da imagem") },
    });
    expect(regras.consultas.marcador(id)).toEqual(antes);
  });

  test("excluir tira só aquele Marcador, também do disco", async () => {
    const fica = criar();
    const sai = criar();
    expect(regras.acoes.excluirMarcador(sai)).toEqual({ ok: true });
    expect(regras.consultas.marcador(sai)).toBeNull();
    expect((await reabrir()).consultas.mapa(vale)?.marcadores).toMatchObject([{ id: fica }]);
  });

  test("um Marcador que não existe não pode ser alterado nem excluído", () => {
    const falhou = { ok: false, erro: { codigo: "item-nao-encontrado" } };
    expect(regras.acoes.alterarMarcador("nenhum", { titulo: "X" })).toMatchObject(falhou);
    expect(regras.acoes.excluirMarcador("nenhum")).toMatchObject(falhou);
  });
});

describe("citações nas anotações", () => {
  function citando(...ids: string[]): TextoFormatado {
    return [{ tipo: "paragrafo", trechos: ids.map((link) => ({ link })) }];
  }

  function criarNota(titulo: string, texto: TextoFormatado = []): string {
    const criacao = regras.acoes.criarNota({ titulo, texto });
    if (!criacao.ok) throw new Error(criacao.erro.mensagem);
    return criacao.id;
  }

  test("o item citado mostra cada Marcador e o Mapa dele, por ordem do que aparece", async () => {
    const vinho = criarNota("Vinho");
    criarNota("Colheita", citando(vinho));
    const taverna = criar();
    const adega = criar();
    criar();
    regras.acoes.alterarMarcador(taverna, { titulo: "Taverna", anotacoes: citando(vinho, vinho) });
    regras.acoes.alterarMarcador(adega, { titulo: "Adega", anotacoes: citando(vinho) });

    const esperadas = [
      { tipo: "mapa", id: vale, nome: "Vale", marcador: { id: adega, titulo: "Adega" } },
      { tipo: "nota", id: expect.any(String), nome: "Colheita" },
      { tipo: "mapa", id: vale, nome: "Vale", marcador: { id: taverna, titulo: "Taverna" } },
    ];
    expect(regras.consultas.citacoes(vinho)).toEqual(esperadas);
    expect((await reabrir()).consultas.citacoes(vinho)).toEqual(esperadas);

    regras.acoes.excluirMarcador(taverna);
    expect(regras.consultas.citacoes(vinho)).toEqual(esperadas.slice(0, 2));
  });

  test("um Mapa citado por um Marcador de outro Mapa mostra a citação; por um dele mesmo, não", async () => {
    const castelo = await criarMapa("Castelo");
    const entrada = criar();
    regras.acoes.alterarMarcador(entrada, { titulo: "Entrada", anotacoes: citando(castelo, vale) });
    expect(regras.consultas.citacoes(castelo)).toMatchObject([
      { id: vale, marcador: { titulo: "Entrada" } },
    ]);
    expect(regras.consultas.citacoes(vale)).toEqual([]);
  });

  test("um Marcador não é um item: não aparece nas sugestões do @", () => {
    const id = criar();
    expect(regras.consultas.sugestoesDeLink("Novo Marcador")).toEqual([]);
    expect(regras.consultas.item(id)).toBeNull();
  });
});

describe("links do Marcador", () => {
  function criarNota(titulo: string): string {
    const criacao = regras.acoes.criarNota({ titulo });
    if (!criacao.ok) throw new Error(criacao.erro.mensagem);
    return criacao.id;
  }

  const linksDe = (id: string, { consultas }: Pick<ModuloDeRegras, "consultas"> = regras) => consultas.marcador(id)?.marcador.links;

  test("aceita vários, de qualquer tipo, na ordem em que foram ligados, e ficam no disco", async () => {
    const castelo = await criarMapa("Castelo");
    const vinho = criarNota("Vinho");
    const ireena = regras.acoes.criarPersonagem({ tipo: "npc", nome: "Ireena" });
    if (!ireena.ok) throw new Error(ireena.erro.mensagem);
    const id = criar();
    for (const item of [vinho, ireena.id, castelo]) {
      expect(regras.acoes.ligarMarcador(id, item)).toEqual({ ok: true });
    }
    expect(linksDe(id)).toEqual([vinho, ireena.id, castelo]);
    expect(linksDe(id, await reabrir())).toEqual([vinho, ireena.id, castelo]);
  });

  test("ligar o mesmo item de novo não muda nada", () => {
    const vinho = criarNota("Vinho");
    const id = criar();
    regras.acoes.ligarMarcador(id, vinho);
    expect(regras.acoes.ligarMarcador(id, vinho)).toEqual({ ok: true });
    expect(linksDe(id)).toEqual([vinho]);
  });

  test("ligar ao Mapa em que ele mesmo está, ou a um item que não existe, é recusado", () => {
    const id = criar();
    expect(regras.acoes.ligarMarcador(id, vale)).toMatchObject({
      ok: false,
      erro: { codigo: "dados-invalidos", mensagem: expect.stringContaining("já está neste Mapa") },
    });
    const falhou = { ok: false, erro: { codigo: "item-nao-encontrado" } };
    expect(regras.acoes.ligarMarcador(id, "nenhum")).toMatchObject(falhou);
    expect(regras.acoes.ligarMarcador("nenhum", vale)).toMatchObject(falhou);
    expect(linksDe(id)).toEqual([]);
  });

  test("desligar tira só aquele link, mesmo o de um item que não existe", async () => {
    const vinho = criarNota("Vinho");
    const uvas = criarNota("Uvas");
    const id = criar();
    regras.acoes.ligarMarcador(id, vinho);
    regras.acoes.ligarMarcador(id, uvas);
    expect(regras.acoes.desligarMarcador(id, vinho)).toEqual({ ok: true });
    expect(linksDe(id)).toEqual([uvas]);

    await regras.acoes.salvarPendencias();
    disco.remover(PASTA, "notas.json");
    const { consultas, acoes } = await reabrir();
    expect(linksDe(id, { consultas })).toEqual([uvas]);
    expect(consultas.item(uvas)).toBeNull();
    expect(acoes.desligarMarcador(id, uvas)).toEqual({ ok: true });
    expect(linksDe(id, { consultas })).toEqual([]);
    expect(acoes.desligarMarcador("nenhum", uvas)).toMatchObject({
      ok: false,
      erro: { codigo: "item-nao-encontrado" },
    });
  });

  test("editar o Marcador não mexe nos links", () => {
    const vinho = criarNota("Vinho");
    const id = criar();
    regras.acoes.ligarMarcador(id, vinho);
    regras.acoes.alterarMarcador(id, { titulo: "Adega", posicao: { x: 0, y: 0 } });
    expect(linksDe(id)).toEqual([vinho]);
  });

  test("contam como citação, uma só vez, mesmo que as anotações também citem o item", async () => {
    const vinho = criarNota("Vinho");
    const taverna = criar();
    regras.acoes.ligarMarcador(taverna, vinho);
    const citacao = {
      tipo: "mapa",
      id: vale,
      nome: "Vale",
      marcador: { id: taverna, titulo: "Novo Marcador" },
    };
    expect(regras.consultas.citacoes(vinho)).toEqual([citacao]);

    const anotacoes: TextoFormatado = [{ tipo: "paragrafo", trechos: [{ link: vinho }] }];
    regras.acoes.alterarMarcador(taverna, { anotacoes });
    expect(regras.consultas.citacoes(vinho)).toEqual([citacao]);
    expect((await reabrir()).consultas.citacoes(vinho)).toEqual([citacao]);

    // São dois links: tirar um deixa o outro.
    regras.acoes.desligarMarcador(taverna, vinho);
    expect(regras.consultas.citacoes(vinho)).toEqual([citacao]);
    regras.acoes.alterarMarcador(taverna, { anotacoes: [] });
    expect(regras.consultas.citacoes(vinho)).toEqual([]);
  });

  test("as sugestões não trazem o que já está ligado nem o próprio Mapa, e os outros ocupam o lugar", async () => {
    const castelo = await criarMapa("Vale do Castelo");
    const notas = Array.from({ length: 10 }, (_, indice) => criarNota(`Vale ${indice}`));
    const id = criar();
    for (const nota of notas.slice(0, 5)) regras.acoes.ligarMarcador(id, nota);
    const sugeridos = regras.consultas.sugestoesParaMarcador(id, "vale").map((item) => item.id);
    expect(sugeridos).toEqual([...notas.slice(5), castelo]);
    expect(regras.consultas.sugestoesParaMarcador("nenhum", "vale")).toEqual([]);
  });
});

describe("abrir o que está no disco", () => {
  const mapa = { id: "m", nome: "Vale", imagem: "imagens/x.png", largura: 100, altura: 50 };
  const marcador = {
    id: "a",
    posicao: { x: 0, y: 1 },
    titulo: "Ponte",
    icone: "ponto",
    cor: "azul",
    tipo: "perigo",
    anotacoes: [],
    links: ["n"],
  };

  async function abrirCom(versaoDoFormato: number, ...mapas: unknown[]) {
    await regras.acoes.salvarPendencias();
    disco.colocar(PASTA, "mapas.json", JSON.stringify({ versaoDoFormato, mapas }));
    const outroUso = await abrirApp(disco);
    return { ...outroUso, resultado: await outroUso.acoes.abrirCampanha(PASTA) };
  }

  test("Mapas de antes dos Marcadores abrem sem nenhum e aceitam o primeiro", async () => {
    const { resultado, consultas, acoes } = await abrirCom(1, mapa);
    expect(resultado).toEqual({ ok: true });
    expect(consultas.mapas()).toEqual([{ ...mapa, marcadores: [] }]);
    expect(acoes.criarMarcador("m", AQUI)).toMatchObject({ ok: true });
    await acoes.salvarPendencias();
    expect(JSON.parse(disco.conteudo(PASTA, "mapas.json")!)).toMatchObject({
      versaoDoFormato: 5,
      mapas: [{ marcadores: [{ posicao: AQUI }] }],
    });
  });

  test("Marcadores de antes dos links abrem sem nenhum, com o resto igual", async () => {
    const { links: _, ...antigo } = marcador;
    const { resultado, consultas } = await abrirCom(2, { ...mapa, marcadores: [antigo] });
    expect(resultado).toEqual({ ok: true });
    expect(consultas.marcador("a")?.marcador).toEqual({ ...antigo, links: [] });
  });

  test.each([undefined, null, [null], ["x"]])(
    "um arquivo da versão anterior com Marcadores inválidos (%j) é dado como danificado",
    async (marcadores) => {
      const { resultado } = await abrirCom(2, { ...mapa, marcadores });
      expect(resultado).toMatchObject({ ok: false, erro: { codigo: "arquivo-danificado" } });
    },
  );

  test("um Marcador válido abre como foi gravado", async () => {
    const { consultas } = await abrirCom(3, { ...mapa, marcadores: [marcador] });
    expect(consultas.marcador("a")?.marcador).toEqual(marcador);
  });

  test.each([
    ["sem a lista de Marcadores", undefined],
    ["com um Marcador sem identificador", [{ ...marcador, id: "" }]],
    ["com dois Marcadores de mesmo identificador", [marcador, marcador]],
    ["com um Marcador sem título", [{ ...marcador, titulo: " " }]],
    ["com um Marcador fora da imagem", [{ ...marcador, posicao: { x: 2, y: 0 } }]],
    ["com um Marcador sem posição", [{ ...marcador, posicao: null }]],
    ["com um ícone desconhecido", [{ ...marcador, icone: "dragão" }]],
    ["com uma cor desconhecida", [{ ...marcador, cor: "#fff" }]],
    ["com um Tipo de marcador desconhecido", [{ ...marcador, tipo: "camada" }]],
    ["com anotações sem formatação", [{ ...marcador, anotacoes: "texto" }]],
    ["sem a lista de links", [{ ...marcador, links: undefined }]],
    ["com um link que não é um identificador", [{ ...marcador, links: [""] }]],
    ["com um link repetido", [{ ...marcador, links: ["n", "n"] }]],
  ])("um arquivo %s é dado como danificado", async (_caso, marcadores) => {
    const { resultado } = await abrirCom(3, { ...mapa, marcadores });
    expect(resultado).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado", mensagem: expect.stringContaining("mapas.json") },
    });
  });
});

describe("o Marcador no Mapa em diferentes zooms e tamanhos de janela", () => {
  // Imagem de 8000 × 6000; o Marcador, em 25% da largura e 75% da altura, é o pixel (2000, 4500).
  const centro = { x: 0.5, y: 0.5 };
  test.each([
    ["ajustado à tela", { largura: 800, altura: 600 }, vistaAjustada, { x: 200, y: 450 }],
    ["ajustado a uma janela larga", { largura: 1200, altura: 600 }, vistaAjustada, { x: 400, y: 450 }],
    ["em 100%", { largura: 800, altura: 600 }, { centro, zoom: 1 }, { x: -1600, y: 1800 }],
    [
      "em 200%, com ele no meio",
      { largura: 800, altura: 600 },
      { centro: { x: 0.25, y: 0.75 }, zoom: 2 },
      { x: 400, y: 300 },
    ],
  ])("%s", (_caso, tela, vista, esperado) => {
    const { mapa, marcador } = regras.consultas.marcador(criar())!;
    const quadro = new Enquadramento(mapa, tela, vista);
    expect(quadro.pontoDe(marcador.posicao)).toEqual(esperado);
  });

  test("o deslocamento a partir do canto da imagem só muda com o zoom, não com o arraste", () => {
    const { mapa, marcador } = regras.consultas.marcador(criar())!;
    const tela = { largura: 800, altura: 600 };
    const quadro = new Enquadramento(mapa, tela, { centro, zoom: 0.5 });
    const arrastado = new Enquadramento(mapa, tela, quadro.levar(centro, { x: 37, y: 411 }));
    const ampliado = new Enquadramento(mapa, tela, { centro, zoom: 1 });
    expect(quadro.deslocamentoDe(marcador.posicao)).toEqual({ x: 1000, y: 2250 });
    expect(arrastado.deslocamentoDe(marcador.posicao)).toEqual({ x: 1000, y: 2250 });
    expect(ampliado.deslocamentoDe(marcador.posicao)).toEqual({ x: 2000, y: 4500 });
  });

  test("clicar em um ponto da tela cria o Marcador que aparece nele", () => {
    const { mapa } = regras.consultas.marcador(criar())!;
    const quadro = new Enquadramento(mapa, { largura: 800, altura: 600 }, { centro, zoom: 0.4 });
    const id = criar(vale, quadro.posicaoEm({ x: 80, y: 60 }));
    // O meio da tela é o pixel (4000, 3000); 320 px de tela à esquerda são 800 px da imagem.
    expect(regras.consultas.marcador(id)?.marcador.posicao).toEqual({ x: 0.4, y: 0.4 });
  });

  test("trazer para a tela move o mínimo, com folga e o mesmo zoom; se já aparece, nada muda", () => {
    const { mapa, marcador } = regras.consultas.marcador(criar())!;
    const tela = { largura: 800, altura: 600 };
    const longe = new Enquadramento(mapa, tela, { centro, zoom: 1 });
    const vista = longe.trazer(marcador.posicao, 20)!;
    expect(vista.zoom).toBe(1);
    // Estava em (-1600, 1800): entra pelo canto inferior esquerdo.
    const ponto = new Enquadramento(mapa, tela, vista).pontoDe(marcador.posicao);
    expect(ponto.x).toBeCloseTo(20);
    expect(ponto.y).toBeCloseTo(580);
    expect(new Enquadramento(mapa, tela, vista).trazer(marcador.posicao, 20)).toBeNull();
    for (const canto of [{ x: 0, y: 0 }, { x: 1, y: 1 }]) {
      expect(new Enquadramento(mapa, tela, vistaAjustada).trazer(canto, 20)).toBeNull();
    }
  });

  test("pelo teclado, a vista anda em pixels da tela e para na borda da imagem", () => {
    const { mapa } = regras.consultas.marcador(criar())!;
    const quadro = new Enquadramento(mapa, { largura: 800, altura: 600 }, { centro, zoom: 0.5 });
    // 40 px de tela a 50% são 80 dos 8000 px da imagem; 30 px, 60 dos 6000.
    const { centro: novo, zoom } = quadro.andar({ x: 40, y: -30 });
    expect(zoom).toBe(0.5);
    expect(novo.x).toBeCloseTo(0.51);
    expect(novo.y).toBeCloseTo(0.49);
    expect(quadro.andar({ x: 1e6, y: 0 }).centro.x).toBe(1);
  });
});
