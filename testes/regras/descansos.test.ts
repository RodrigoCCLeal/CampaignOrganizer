import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type { ModuloDeRegras, MudancaDaFichaCompleta, PedidoDeDescanso, Resultado } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { pacote } from "./apoio-da-biblioteca";
import { comInventarioNaFicha, fichaCompletaDe } from "./apoio-da-ficha";
import { bruxo, clerigo } from "./conjuradores";

const PASTA = "D:\\Mesas\\Barovia";

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;
/** O que os dados do app darão. */
let dados: number[];

async function abrir(): Promise<void> {
  const pacotes = [srd, pacote("teste", "Pacote de Teste", "2014-08-19", [clerigo, bruxo])];
  dados = [];
  regras = montarApp(disco, undefined, pacotes.map((pacote) => JSON.stringify(pacote)), dados);
  expect(await regras.acoes.iniciar()).toEqual({ ok: true });
}

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  await abrir();
  const campanha = { nome: "Barovia", sistema: "dnd5e-2014", evolucao: "marco", pasta: PASTA } as const;
  expect(await regras.acoes.criarCampanha(campanha)).toEqual({ ok: true });
});

const mensagem = (resultado: { ok: true } | Extract<Resultado, { ok: false }>) =>
  resultado.ok ? "" : resultado.erro.mensagem;
const ficha = (id: string) => fichaCompletaDe(regras, id);
const estado = (id: string) => regras.consultas.ficha(id)!.estado;
const arquivo = () => JSON.parse(disco.conteudo(PASTA, "personagens.json")!);

/** Com Constituição 14, um Guerreiro de 5º nível tem 12 + 4 × 8 = 44 PV. */
function criar(classe = "fighter", nivel: number | null = 5, mudanca: MudancaDaFichaCompleta = {}, nome = "Ireena"): string {
  const criacao = regras.acoes.criarPersonagem({ tipo: "pc", nome });
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  const atributos = { for: 13, des: 10, con: 14, int: 12, sab: 16, car: 14, ...mudanca.atributos };
  const escolhas = { classe: `classe:${classe}`, nivel, ...mudanca, atributos };
  expect(regras.acoes.alterarFichaCompleta(criacao.id, escolhas)).toEqual({ ok: true });
  return criacao.id;
}

function criarSimples(): string {
  const criacao = regras.acoes.criarPersonagem({ tipo: "npc", nome: "Grak", ficha: { tipo: "simples" } });
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

describe("nível de exaustão", () => {
  test.each([["completa", () => criar()], ["simples", criarSimples]])("é anotado na Ficha %s", (_ficha, novo) => {
    const id = novo();
    expect(estado(id)).toMatchObject({ exaustao: 0, condicoes: [] });
    expect(regras.acoes.alterarEstado(id, { exaustao: 3 })).toEqual({ ok: true });
    expect(estado(id)).toMatchObject({ exaustao: 3, condicoes: ["exausto"] });
    regras.acoes.alterarEstado(id, { exaustao: 0 });
    expect(estado(id)).toMatchObject({ exaustao: 0, condicoes: [] });
  });

  test("marcar a condição dá o 1º nível, sem baixar um maior, e desmarcá-la o retira", () => {
    const id = criar();
    regras.acoes.alterarEstado(id, { condicoes: ["exausto", "cego"] });
    expect(estado(id)).toMatchObject({ exaustao: 1, condicoes: ["cego", "exausto"] });
    regras.acoes.alterarEstado(id, { exaustao: 4 });
    regras.acoes.alterarEstado(id, { condicoes: ["exausto", "surdo"] });
    expect(estado(id)).toMatchObject({ exaustao: 4, condicoes: ["surdo", "exausto"] });
    regras.acoes.alterarEstado(id, { condicoes: ["surdo"] });
    expect(estado(id)).toMatchObject({ exaustao: 0, condicoes: ["surdo"] });
  });

  test.each([-1, 7, 1.5, Number.NaN])("%s não serve, e nada muda", (exaustao) => {
    const id = criar();
    regras.acoes.alterarEstado(id, { exaustao: 2 });
    expect(mensagem(regras.acoes.alterarEstado(id, { exaustao }))).toContain("de 0 a 6");
    expect(estado(id)).toMatchObject({ exaustao: 2 });
  });

  test("aparece no resumo", () => {
    const id = criar();
    regras.acoes.alterarEstado(id, { condicoes: ["cego"], exaustao: 2 });
    const dados = regras.consultas.resumo(id)!.dados;
    expect(dados).toContainEqual({ rotulo: "Condições", valor: "cego, exausto (nível 2)" });
  });

  test("na versão 12, quem tinha a condição passa ao 1º nível, nas duas Fichas e na Lixeira", async () => {
    const [id, simples] = [criar(), criarSimples()];
    await regras.acoes.salvarPendencias();
    const antiga = comInventarioNaFicha(arquivo());
    antiga.versaoDoFormato = 12;
    for (const { fichaCompleta, fichaSimples } of antiga.personagens) {
      const { estado } = fichaCompleta ?? fichaSimples;
      delete estado.exaustao;
      estado.condicoes = ["exausto", "cego"];
    }
    const completa = antiga.personagens.find((personagem: { id: string }) => personagem.id === id);
    const semExaustao = JSON.parse(JSON.stringify(completa));
    semExaustao.fichaCompleta.estado.condicoes = ["cego"];
    antiga.personagens.push({ ...semExaustao, id: "s" });
    antiga.lixeira = [{ excluidoEm: "2026-01-02T10:00:00.000Z", item: { ...completa, id: "x" } }];
    disco.colocar(PASTA, "personagens.json", JSON.stringify(antiga));
    await abrir();
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
    regras.acoes.restaurar("x");
    for (const quem of [id, simples, "x"]) {
      expect(estado(quem)).toMatchObject({ exaustao: 1, condicoes: ["cego", "exausto"] });
    }
    expect(estado("s")).toMatchObject({ exaustao: 0, condicoes: ["cego"] });
    await regras.acoes.salvarPendencias();
    expect(arquivo().versaoDoFormato).toBe(17);
  });

  test.each([undefined, 7, "1"])("um arquivo com o nível %s é dado como danificado", async (exaustao) => {
    criar();
    await regras.acoes.salvarPendencias();
    const conteudo = arquivo();
    conteudo.personagens[0].fichaCompleta.estado.exaustao = exaustao;
    disco.colocar(PASTA, "personagens.json", JSON.stringify(conteudo));
    await abrir();
    const abertura = await regras.acoes.abrirCampanha(PASTA);
    expect(abertura).toMatchObject({ ok: false, erro: { codigo: "arquivo-danificado" } });
  });
});

/** Como "PV: 10 de 44 → 25 de 44". */
function previa(pedido: PedidoDeDescanso) {
  const resultado = regras.consultas.descanso(pedido);
  if (!resultado.ok) throw new Error(resultado.erro.mensagem);
  return Object.fromEntries(
    resultado.descansos.map(({ nome, mudancas }) => [
      nome,
      mudancas.map(({ nome, antes, depois }) => `${nome}: ${antes} → ${depois}`),
    ]),
  );
}
const descansoDe = (pedido: PedidoDeDescanso) => {
  const resultado = regras.consultas.descanso(pedido);
  if (!resultado.ok) throw new Error(resultado.erro.mensagem);
  return resultado.descansos[0]!;
};
const gastos = (id: string) => {
  const { espacos, recursos, dadosDeVida } = ficha(id).usos;
  const todos = [...espacos, ...recursos, ...(dadosDeVida ? [dadosDeVida] : [])];
  return Object.fromEntries(todos.map(({ chave, gastos }) => [chave, gastos]));
};

describe("dados de vida", () => {
  test("são um por nível, do tipo da classe, e o Mestre pode anotar os gastos", async () => {
    const id = criar("fighter", 5);
    expect(ficha(id).usos.dadosDeVida).toEqual({
      chave: "dados-de-vida",
      nome: "Dados de vida (d10)",
      faces: 10,
      total: 5,
      gastos: 0,
      disponiveis: 5,
      descanso: "longo",
      recupera: "metade no descanso longo",
    });
    expect(regras.acoes.alterarEstado(id, { gastos: { "dados-de-vida": 3 } })).toEqual({ ok: true });
    expect(mensagem(regras.acoes.alterarEstado(id, { gastos: { "dados-de-vida": 6 } }))).toContain("de 0 a 5");
    await regras.acoes.salvarPendencias();
    await abrir();
    await regras.acoes.abrirCampanha(PASTA);
    expect(ficha(id).usos.dadosDeVida).toMatchObject({ gastos: 3, disponiveis: 2 });
  });

  test("sem a classe não aparecem; sem o nível, o total ainda não é conhecido", () => {
    expect(ficha(criar("fighter", 5, { classe: null })).usos.dadosDeVida).toBeNull();
    expect(ficha(criar("fighter", null)).usos.dadosDeVida).toMatchObject({ total: null, disponiveis: null });
  });
});

describe("descanso curto", () => {
  const curto = (id: string, ...valores: number[]): PedidoDeDescanso => ({
    tipo: "curto",
    de: [id],
    dadosDeVida: { [id]: valores },
  });

  test("cada dado de vida digitado cura o que deu mais o modificador de Constituição", () => {
    const id = criar();
    regras.acoes.alterarEstado(id, { pvAtuais: 10 });
    const pedido = curto(id, 7, 4);
    expect(previa(pedido)).toEqual({
      Ireena: ["PV: 10 de 44 → 25 de 44", "Dados de vida (d10): 5 de 5 → 3 de 5"],
    });
    // A prévia não muda nada.
    expect(estado(id)).toMatchObject({ pvAtuais: 10 });
    expect(regras.acoes.descansar(pedido)).toEqual({ ok: true });
    expect(estado(id)).toMatchObject({ pvAtuais: 25 });
    expect(ficha(id).usos.dadosDeVida).toMatchObject({ gastos: 2, disponiveis: 3 });
  });

  test("o dado pode ser rolado no app, pela fórmula que vem na prévia", () => {
    const id = criar();
    regras.acoes.alterarEstado(id, { pvAtuais: 10 });
    const { formula, bonusEscrito } = descansoDe(curto(id)).dadosDeVida!;
    expect([formula, bonusEscrito]).toEqual(["1d10", "+2"]);
    dados.push(9);
    const rolada = regras.acoes.rolar({ formula });
    if (!rolada.ok) throw new Error(rolada.erro.mensagem);
    const pedido = curto(id, rolada.rolagem.total);
    expect(descansoDe(pedido).dadosDeVida).toMatchObject({ cura: 11, restam: 4 });
    regras.acoes.descansar(pedido);
    expect(estado(id)).toMatchObject({ pvAtuais: 21 });
  });

  test("a Constituição baixa não tira PV, e a cura não passa do máximo", () => {
    // Constituição 4 tira 3 de cada dado: 10 − 3 + 4 × 3 = 19 PV.
    const id = criar("fighter", 5, { atributos: { con: 4 } });
    regras.acoes.alterarEstado(id, { pvAtuais: 5 });
    expect(descansoDe(curto(id, 1, 8)).dadosDeVida).toMatchObject({ bonusEscrito: "−3", cura: 5 });
    regras.acoes.descansar(curto(id, 1, 8));
    expect(estado(id)).toMatchObject({ pvAtuais: 10 });
    regras.acoes.descansar(curto(id, 10, 10));
    expect(estado(id)).toMatchObject({ pvAtuais: 19, pvMaximos: 19 });
  });

  test("não aceita dados que ele não tem, nem um valor que o dado não dá, e nada muda", () => {
    const id = criar();
    regras.acoes.alterarEstado(id, { pvAtuais: 10, gastos: { "dados-de-vida": 4 } });
    const antes = ficha(id);
    const recusas: [PedidoDeDescanso, string][] = [
      [curto(id, 5, 5), "Ireena só tem 1 dado de vida"],
      [curto(id, 11), "de 1 a 10"],
      [curto(id, 0), "de 1 a 10"],
      [curto(id, 2.5), "de 1 a 10"],
      [{ ...curto(id, 5), tipo: "longo" }, "descanso curto"],
    ];
    for (const [pedido, trecho] of recusas) {
      expect(mensagem(regras.consultas.descanso(pedido))).toContain(trecho);
      expect(mensagem(regras.acoes.descansar(pedido))).toContain(trecho);
      expect(ficha(id)).toEqual(antes);
    }
  });

  test("volta só o que o Efeito diz que volta nele, também os espaços da Magia de Pacto", () => {
    const guerreiro = criar("fighter", 17, { raca: "raca:dragonborn" });
    const usados = { "recurso:breath-weapon": 1, "recurso:second-wind": 1, "recurso:action-surge": 2, "recurso:indomitable": 2 };
    regras.acoes.alterarEstado(guerreiro, { pvAtuais: 20, pvTemporarios: 3, exaustao: 2, gastos: usados });
    expect(previa(curto(guerreiro)).Ireena).toEqual([
      "Arma de Sopro: 0 de 1 → 1 de 1",
      "Retomar o Fôlego: 0 de 1 → 1 de 1",
      "Surto de Ação: 0 de 2 → 2 de 2",
    ]);
    regras.acoes.descansar(curto(guerreiro));
    expect(gastos(guerreiro)).toMatchObject({ "recurso:second-wind": 0, "recurso:indomitable": 2, "dados-de-vida": 0 });
    expect(estado(guerreiro)).toMatchObject({ pvAtuais: 20, pvTemporarios: 3, exaustao: 2 });

    const doPacto = criar("warlock", 5, {}, "Donavich");
    const doTemplo = criar("cleric", 3, {}, "Kasimir");
    regras.acoes.alterarEstado(doPacto, { gastos: { "espacos:3": 2 } });
    regras.acoes.alterarEstado(doTemplo, { gastos: { "espacos:1": 2 } });
    regras.acoes.descansar({ tipo: "curto", de: [doPacto, doTemplo] });
    expect(gastos(doPacto)).toMatchObject({ "espacos:3": 0 });
    expect(gastos(doTemplo)).toMatchObject({ "espacos:1": 2 });
  });

  test("sem a classe, o nível ou a Constituição, diz o que falta para gastar dados de vida", () => {
    const id = criar("fighter", null, { atributos: { con: null } });
    const { dadosDeVida, avisos } = descansoDe({ tipo: "curto", de: [id] });
    expect(dadosDeVida).toBeNull();
    expect(avisos).toEqual(["Para gastar dados de vida, falta: o nível, a Constituição."]);
    expect(mensagem(regras.acoes.descansar(curto(id, 5)))).toContain("falta: o nível, a Constituição");
    const semClasse = criar("fighter", 5, { classe: null });
    expect(descansoDe({ tipo: "curto", de: [semClasse] }).avisos[0]).toContain("falta: a classe.");
  });

  test("com 0 PV, ele ainda pode gastar dados de vida", () => {
    const id = criar();
    regras.acoes.alterarEstado(id, { pvAtuais: 0 });
    expect(regras.acoes.descansar(curto(id, 6))).toEqual({ ok: true });
    expect(estado(id)).toMatchObject({ pvAtuais: 8 });
  });
});

describe("descanso longo", () => {
  const longo = (...de: string[]): PedidoDeDescanso => ({ tipo: "longo", de });

  test("devolve PV, metade dos dados de vida, espaços e recursos, e reduz a exaustão", () => {
    const id = criar("cleric", 5, { raca: "raca:dragonborn" });
    const usados = { "espacos:1": 3, "espacos:3": 1, "recurso:breath-weapon": 1, "dados-de-vida": 4 };
    regras.acoes.alterarEstado(id, { pvAtuais: 9, pvTemporarios: 6, condicoes: ["cego"], exaustao: 3, gastos: usados });
    // Clérigo de 5º nível com Constituição 14: 10 + 4 × 7 = 38 PV.
    expect(previa(longo(id)).Ireena).toEqual([
      "PV: 9 de 38 → 38 de 38",
      "PV temporários: 6 → 0",
      "Exaustão: nível 3 → nível 2",
      "Dados de vida (d8): 1 de 5 → 3 de 5",
      "Espaços de 1º nível: 1 de 4 → 4 de 4",
      "Espaços de 3º nível: 1 de 2 → 2 de 2",
      "Arma de Sopro: 0 de 1 → 1 de 1",
    ]);
    expect(regras.acoes.descansar(longo(id))).toEqual({ ok: true });
    expect(estado(id)).toMatchObject({ pvAtuais: 38, pvTemporarios: 0, condicoes: ["cego", "exausto"], exaustao: 2 });
    expect(gastos(id)).toMatchObject({ "espacos:1": 0, "espacos:3": 0, "recurso:breath-weapon": 0, "dados-de-vida": 2 });
  });

  test.each([
    [1, 1, 0],
    [2, 2, 1],
    [5, 5, 3],
    [8, 3, 0],
  ])("no nível %i, com %i dados de vida gastos, continuam gastos %i", (nivel, usados, restam) => {
    const id = criar("fighter", nivel);
    regras.acoes.alterarEstado(id, { gastos: { "dados-de-vida": usados } });
    regras.acoes.descansar(longo(id));
    expect(gastos(id)).toMatchObject({ "dados-de-vida": restam });
  });

  test("quem saiu descansado não tem nada a recuperar, e acompanha o máximo do nível seguinte", () => {
    const id = criar();
    regras.acoes.alterarEstado(id, { pvAtuais: 3 });
    regras.acoes.descansar(longo(id));
    expect(previa(longo(id))).toEqual({ Ireena: [] });
    regras.acoes.alterarFichaCompleta(id, { nivel: 6 });
    expect(estado(id)).toMatchObject({ pvAtuais: 52, pvMaximos: 52 });
  });

  test("também volta o que ele gastou em um nível maior e agora não tem", () => {
    const id = criar("cleric", 5);
    regras.acoes.alterarEstado(id, { gastos: { "espacos:3": 2 } });
    regras.acoes.alterarFichaCompleta(id, { nivel: 1 });
    regras.acoes.descansar(longo(id));
    regras.acoes.alterarFichaCompleta(id, { nivel: 5 });
    expect(gastos(id)).toMatchObject({ "espacos:3": 0 });
  });

  test("com 0 PV ou no 6º nível de exaustão, ele não se beneficia", () => {
    const id = criar();
    const recusas = [
      [{ pvAtuais: 0, pvTemporarios: 4, gastos: { "recurso:second-wind": 1 } }, "0 PV"],
      [{ pvAtuais: 20, exaustao: 6 }, "6º nível de exaustão"],
    ] as const;
    for (const [mudanca, trecho] of recusas) {
      regras.acoes.alterarEstado(id, mudanca);
      const antes = ficha(id);
      expect(descansoDe(longo(id))).toMatchObject({ mudancas: [], impedimento: expect.stringContaining(trecho) });
      expect(mensagem(regras.acoes.descansar(longo(id)))).toContain(trecho);
      expect(ficha(id)).toEqual(antes);
    }
  });

  test("avisa quando a exaustão que sobra ainda corta os PV máximos, que a Ficha não calcula", () => {
    const id = criar();
    regras.acoes.alterarEstado(id, { exaustao: 5 });
    expect(descansoDe(longo(id)).avisos.join()).toContain("metade");
    regras.acoes.alterarEstado(id, { exaustao: 4 });
    expect(descansoDe(longo(id)).avisos).toEqual([]);
    expect(descansoDe({ tipo: "curto", de: [id] }).avisos.join()).toContain("metade");
  });

  test("sem os PV máximos nem o nível, volta o que se sabe e diz o que não", () => {
    const id = criar("fighter", null);
    regras.acoes.alterarEstado(id, { pvAtuais: 9, gastos: { "dados-de-vida": 2 } });
    expect(previa(longo(id)).Ireena).toEqual(["PV: 9 → todos"]);
    expect(descansoDe(longo(id)).avisos).toEqual(["Sem o nível, não dá para saber quantos dados de vida voltam."]);
    regras.acoes.descansar(longo(id));
    regras.acoes.alterarFichaCompleta(id, { nivel: 5 });
    expect(estado(id)).toMatchObject({ pvAtuais: 44, pvMaximos: 44 });
    expect(gastos(id)).toMatchObject({ "dados-de-vida": 2 });
  });
});

describe("descanso do grupo", () => {
  test("no curto, cada um gasta os seus dados de vida", () => {
    const [ireena, kasimir] = [criar(), criar("cleric", 3, {}, "Kasimir")];
    for (const id of [ireena, kasimir]) regras.acoes.alterarEstado(id, { pvAtuais: 5 });
    const pedido = { tipo: "curto", de: [ireena, kasimir], dadosDeVida: { [ireena]: [10], [kasimir]: [3, 4] } } as const;
    expect(previa(pedido)).toEqual({
      Ireena: ["PV: 5 de 44 → 17 de 44", "Dados de vida (d10): 5 de 5 → 4 de 5"],
      Kasimir: ["PV: 5 de 24 → 16 de 24", "Dados de vida (d8): 3 de 3 → 1 de 3"],
    });
    expect(regras.acoes.descansar(pedido)).toEqual({ ok: true });
    expect([ireena, kasimir].map((id) => estado(id).pvAtuais)).toEqual([17, 16]);
  });

  test("no longo, todos recuperam, menos quem não se beneficia, e quem não descansou fica como estava", async () => {
    const [ireena, kasimir, caido, fora] = ["Ireena", "Kasimir", "Ismark", "Ezmerelda"].map((nome) =>
      criar("cleric", 3, {}, nome),
    ) as [string, string, string, string];
    for (const id of [ireena, kasimir, fora]) regras.acoes.alterarEstado(id, { pvAtuais: 5, gastos: { "espacos:2": 1 } });
    regras.acoes.alterarEstado(caido, { pvAtuais: 0 });
    expect(regras.acoes.descansar({ tipo: "longo", de: [ireena, kasimir, caido] })).toEqual({ ok: true });
    await regras.acoes.salvarPendencias();
    await abrir();
    await regras.acoes.abrirCampanha(PASTA);
    expect([ireena, kasimir, caido, fora].map((id) => estado(id).pvAtuais)).toEqual([24, 24, 0, 5]);
    expect([ireena, kasimir, fora].map((id) => gastos(id)["espacos:2"])).toEqual([0, 0, 1]);
  });

  test("um erro em um deles não deixa nenhum descansar", () => {
    const [ireena, kasimir] = [criar(), criar("cleric", 3, {}, "Kasimir")];
    regras.acoes.alterarEstado(ireena, { pvAtuais: 5 });
    const comErro = { tipo: "curto", de: [ireena, kasimir], dadosDeVida: { [ireena]: [4], [kasimir]: [9] } } as const;
    expect(mensagem(regras.acoes.descansar(comErro))).toContain("Kasimir");
    expect(mensagem(regras.acoes.descansar({ tipo: "longo", de: [ireena, "x"] }))).toContain("não existe mais");
    expect(mensagem(regras.acoes.descansar({ tipo: "longo", de: [ireena, criarSimples()] }))).toContain(
      "não usa uma Ficha completa",
    );
    expect(mensagem(regras.acoes.descansar({ tipo: "longo", de: [] }))).toContain("Escolha quem descansa");
    expect(estado(ireena)).toMatchObject({ pvAtuais: 5 });
  });

  test("o mesmo Personagem repetido descansa uma vez só", () => {
    const id = criar("fighter", 5);
    regras.acoes.alterarEstado(id, { exaustao: 3 });
    regras.acoes.descansar({ tipo: "longo", de: [id, id] });
    expect(estado(id)).toMatchObject({ exaustao: 2 });
  });
});
