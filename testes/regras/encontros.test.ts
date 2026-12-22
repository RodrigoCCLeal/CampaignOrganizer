import { beforeEach, describe, expect, test } from "vitest";
import type { ModuloDeRegras, ResultadoDaCriacao } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, paragrafo, type Objeto } from "./apoio-da-biblioteca";

const PASTA = "D:\\Mesas\\Barovia";

const inimigo = (chave: string, nome: string, nd: number, xp: number): Objeto =>
  item("inimigo", chave, nome, {
    tamanho: "medio",
    tipoDeCriatura: "humanoide",
    tendencia: "neutro",
    ca: { valor: 12 },
    pv: { media: 10 },
    deslocamento: [{ modo: "caminhada", metros: 9 }],
    atributos: { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 },
    nd,
    xp,
  });

const monstros = pacote("monstros", "Livro dos Monstros", "2014-09-30", [
  inimigo("goblin", "Goblin", 0.25, 50),
  inimigo("hobgoblin", "Hobgoblin", 0.5, 100),
  inimigo("bugbear", "Bugbear", 1, 200),
  inimigo("dire-wolf", "Lobo Atroz", 1, 200),
  inimigo("ogre", "Ogro", 2, 450),
  inimigo("manticore", "Mantícora", 3, 700),
  item("talento", "grappler", "Agarrador", {}),
]);

const GOBLIN = "inimigo:goblin";
const HOBGOBLIN = "inimigo:hobgoblin";
const BUGBEAR = "inimigo:bugbear";
const OGRO = "inimigo:ogre";

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

async function abrir(pacotes: readonly object[] = [monstros]): Promise<void> {
  regras = montarApp(disco, undefined, pacotes.map((dados) => JSON.stringify(dados)));
  expect(await regras.acoes.iniciar()).toEqual({ ok: true });
}

/** Salva e reabre a Campanha em outro uso do app, talvez em um computador com outros Pacotes. */
async function reabrir(pacotes?: readonly object[]): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  await abrir(pacotes);
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
}

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

const criarEncontro = (nome = "Emboscada") => idDe(regras.acoes.criarEncontro({ nome }));

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  await abrir();
  await regras.acoes.criarCampanha({
    nome: "Barovia",
    sistema: "dnd5e-2014",
    evolucao: "xp",
    pasta: PASTA,
  });
});

describe("nome e anotações", () => {
  test("um Encontro tem nome e anotações, que continuam depois de reabrir", async () => {
    const id = idDe(regras.acoes.criarEncontro({ nome: " Emboscada " }));
    const anotacoes = [paragrafo("Atacam à noite.")] as never;
    expect(regras.acoes.alterarEncontro(id, { nome: "Emboscada na estrada", anotacoes })).toEqual({
      ok: true,
    });
    await reabrir();
    expect(regras.consultas.encontros()).toMatchObject([
      { id, nome: "Emboscada na estrada", anotacoes },
    ]);
    expect(regras.consultas.encontro(id)).toMatchObject({ nome: "Emboscada na estrada" });
  });

  test("a lista vem em ordem alfabética", () => {
    for (const nome of ["Sala 10", "Ábaco", "Sala 2"]) criarEncontro(nome);
    expect(regras.consultas.encontros().map(({ nome }) => nome)).toEqual([
      "Ábaco",
      "Sala 2",
      "Sala 10",
    ]);
  });

  test("sem nome, nada muda", () => {
    const recusa = { ok: false, erro: { codigo: "dados-invalidos" } };
    expect(regras.acoes.criarEncontro({ nome: "  " })).toMatchObject(recusa);
    const id = criarEncontro();
    expect(regras.acoes.alterarEncontro(id, { nome: " " })).toMatchObject(recusa);
    expect(regras.consultas.encontro(id)?.nome).toBe("Emboscada");
  });

  test("mudar um que não existe mais falha", () => {
    expect(regras.acoes.alterarEncontro("outro", { nome: "X" })).toMatchObject({
      ok: false,
      erro: { codigo: "item-nao-encontrado" },
    });
  });

  test("uma Campanha de antes dos Encontros abre sem nenhum", async () => {
    await reabrir();
    expect(disco.conteudo(PASTA, "encontros.json")).toBeUndefined();
    expect(regras.consultas.encontros()).toEqual([]);
  });
});

describe("cópias de segurança", () => {
  test("restaurar uma de antes dos Encontros os retira, e uma com eles os traz de volta", async () => {
    await reabrir();
    criarEncontro();
    await reabrir();
    const listar = async () => {
      const lidas = await regras.acoes.listarCopias(PASTA);
      if (!lidas.ok) throw new Error(lidas.erro.mensagem);
      return lidas.copias;
    };
    const [com, sem] = await listar();
    expect([com, sem]).toMatchObject([{ encontros: 1 }, { encontros: 0 }]);

    expect(await regras.acoes.restaurarCopia(PASTA, sem!.id)).toEqual({ ok: true });
    expect(regras.consultas.encontros()).toEqual([]);
    expect(disco.conteudo(PASTA, "encontros.json")).toBeUndefined();

    const comEle = (await listar()).find((copia) => copia.problema === null && copia.encontros === 1);
    expect(await regras.acoes.restaurarCopia(PASTA, comEle!.id)).toEqual({ ok: true });
    expect(regras.consultas.encontros()).toMatchObject([{ nome: "Emboscada" }]);
  });
});

const criarNpc = (nome: string, inimigoDeOrigem?: string) =>
  idDe(
    regras.acoes.criarPersonagem({
      tipo: "npc",
      nome,
      ficha: inimigoDeOrigem
        ? { tipo: "simples", inimigo: inimigoDeOrigem }
        : { tipo: "completa" },
    }),
  );

/** Um PC de cada nível; `null` é o de nível ainda não preenchido. */
const criarPcs = (...niveis: (number | null)[]) =>
  niveis.map((nivel, indice) => {
    const id = idDe(regras.acoes.criarPersonagem({ tipo: "pc", nome: `PC ${indice + 1}` }));
    if (nivel) expect(regras.acoes.alterarFichaCompleta(id, { nivel })).toEqual({ ok: true });
    return id;
  });

/** Cada Inimigo com a sua quantidade. */
function montar(quantos: Readonly<Record<string, number>>, nome?: string): string {
  const id = criarEncontro(nome);
  for (const [qual, quantidade] of Object.entries(quantos)) {
    expect(regras.acoes.acrescentarAoEncontro(id, qual)).toEqual({ ok: true });
    expect(regras.acoes.alterarNoEncontro(id, qual, { quantidade })).toEqual({ ok: true });
  }
  return id;
}

function descrever(id: string) {
  const descrito = regras.consultas.encontroDescrito(id);
  if (!descrito) throw new Error("Este Encontro não existe.");
  return descrito;
}

describe("quem está no Encontro", () => {
  test("Inimigos com quantidade e NPCs, na ordem em que entraram, também depois de reabrir", async () => {
    const grak = criarNpc("Grak", GOBLIN);
    const id = montar({ [HOBGOBLIN]: 3, [BUGBEAR]: 1 });
    expect(regras.acoes.acrescentarAoEncontro(id, grak)).toEqual({ ok: true });
    await reabrir();
    const { inimigos, npcs } = descrever(id);
    expect(inimigos).toMatchObject([
      { id: HOBGOBLIN, nome: "Hobgoblin", quantidade: 3, detalhe: "ND 1/2, 100 XP cada", xp: 300 },
      { id: BUGBEAR, nome: "Bugbear", quantidade: 1, detalhe: "ND 1, 200 XP", xp: 200 },
    ]);
    expect(npcs).toMatchObject([{ id: grak, nome: "Grak", detalhe: "ND 1/4, 50 XP", xp: 50 }]);
  });

  test("acrescentar de novo não muda nada, e retirar tira", () => {
    const id = montar({ [HOBGOBLIN]: 3 });
    expect(regras.acoes.acrescentarAoEncontro(id, HOBGOBLIN)).toEqual({ ok: true });
    expect(descrever(id).inimigos).toMatchObject([{ quantidade: 3 }]);
    expect(regras.acoes.retirarDoEncontro(id, HOBGOBLIN)).toEqual({ ok: true });
    expect(descrever(id).inimigos).toEqual([]);
  });

  test.each([0, -1, 1.5, 101, NaN])("a quantidade %s é recusada, e a anterior fica", (quantidade) => {
    const id = montar({ [GOBLIN]: 2 });
    expect(regras.acoes.alterarNoEncontro(id, GOBLIN, { quantidade })).toMatchObject({
      ok: false,
      erro: { codigo: "dados-invalidos", mensagem: "A quantidade deve ser um número inteiro de 1 a 100." },
    });
    expect(descrever(id).inimigos).toMatchObject([{ quantidade: 2 }]);
  });

  test("só entram Inimigos e NPCs que existem", () => {
    const [pc] = criarPcs(1);
    const id = criarEncontro();
    for (const outro of [pc!, "talento:grappler", id]) {
      expect(regras.acoes.acrescentarAoEncontro(id, outro)).toMatchObject({
        ok: false,
        erro: { codigo: "dados-invalidos" },
      });
    }
    for (const ausente of ["inimigo:lich", "id-que-nao-existe"]) {
      expect(regras.acoes.acrescentarAoEncontro(id, ausente)).toMatchObject({
        ok: false,
        erro: { codigo: "item-nao-encontrado" },
      });
    }
    expect(descrever(id)).toMatchObject({ inimigos: [], npcs: [] });
  });

  test("não se muda quem não está nele, e um NPC é um só", () => {
    const grak = criarNpc("Grak", GOBLIN);
    const id = criarEncontro();
    expect(regras.acoes.alterarNoEncontro(id, GOBLIN, { quantidade: 2 })).toMatchObject({
      ok: false,
      erro: { codigo: "item-nao-encontrado" },
    });
    regras.acoes.acrescentarAoEncontro(id, grak);
    expect(regras.acoes.alterarNoEncontro(id, grak, { quantidade: 2 })).toMatchObject({
      ok: false,
      erro: { codigo: "dados-invalidos" },
    });
  });

  test("as sugestões são só de Inimigos e NPCs que ainda não estão nele", () => {
    criarPcs(1);
    const grak = criarNpc("Grak", GOBLIN);
    criarNpc("Gorro");
    regras.acoes.criarNota({ titulo: "Gruta" });
    const id = montar({ [GOBLIN]: 1 });
    const nomes = (busca: string) =>
      regras.consultas.sugestoesParaEncontro(id, busca).map(({ nome }) => nome);
    expect(nomes("")).toEqual(["Gorro", "Grak", "Bugbear", "Hobgoblin", "Lobo Atroz", "Mantícora", "Ogro"]);
    expect(nomes("g")).toEqual(["Gorro", "Grak", "Bugbear", "Hobgoblin", "Ogro"]);
    regras.acoes.acrescentarAoEncontro(id, grak);
    expect(nomes("gra")).toEqual([]);
    expect(regras.consultas.sugestoesParaEncontro("outro", "")).toEqual([]);
  });

  test.each([
    ["quantidade zero", { inimigos: [{ inimigo: GOBLIN, quantidade: 0, contaNoMultiplicador: true }] }],
    ["um talento entre os Inimigos", { inimigos: [{ inimigo: "talento:grappler", quantidade: 1, contaNoMultiplicador: true }] }],
    ["o mesmo Inimigo duas vezes", { inimigos: Array(2).fill({ inimigo: GOBLIN, quantidade: 1, contaNoMultiplicador: true }) }],
    ["um NPC sem lado", { npcs: [{ npc: "p1", contaNoMultiplicador: true }] }],
    ["PCs fora que não são uma lista", { pcsDeFora: "p1" }],
  ])("um arquivo com %s está danificado", async (_, mudanca) => {
    const id = criarEncontro();
    await regras.acoes.fecharCampanha();
    const dados = JSON.parse(disco.conteudo(PASTA, "encontros.json")!);
    expect(dados.encontros[0]).toEqual({
      id,
      nome: "Emboscada",
      anotacoes: [],
      inimigos: [],
      npcs: [],
      pcsDeFora: [],
      imagem: null,
    });
    Object.assign(dados.encontros[0], mudanca);
    disco.colocar(PASTA, "encontros.json", JSON.stringify(dados));
    expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado", mensagem: expect.stringContaining("encontros.json") },
    });
  });
});

const dificuldadeDe = (id: string) => descrever(id).dificuldade;

/** O XP somado, o multiplicador, o XP ajustado e a dificuldade. */
function conta(id: string) {
  const { xp, multiplicador, xpAjustado, rotulo } = dificuldadeDe(id);
  return [xp, multiplicador, xpAjustado, rotulo];
}

describe("os exemplos do Guia do Mestre", () => {
  beforeEach(() => void criarPcs(3, 3, 3, 2));

  test("os limites do grupo são a soma dos de cada PC", () => {
    expect(dificuldadeDe(criarEncontro()).limites).toEqual([
      { nivel: "facil", rotulo: "Fácil", xp: 275 },
      { nivel: "media", rotulo: "Média", xp: 550 },
      { nivel: "dificil", rotulo: "Difícil", xp: 825 },
      { nivel: "mortal", rotulo: "Mortal", xp: 1400 },
    ]);
  });

  test("um bugbear e três hobgoblins: 500 XP, vezes 2, difícil", () => {
    expect(conta(montar({ [BUGBEAR]: 1, [HOBGOBLIN]: 3 }))).toEqual([500, 2, 1000, "Difícil"]);
  });

  test("um Inimigo de ND 3: 700 XP, média", () => {
    expect(conta(montar({ "inimigo:manticore": 1 }))).toEqual([700, 1, 700, "Média"]);
  });

  test("um par de lobos atrozes: 400 XP, vezes 1,5, média", () => {
    expect(conta(montar({ "inimigo:dire-wolf": 2 }))).toEqual([400, 1.5, 600, "Média"]);
  });
});

/** Das Basic Rules oficiais de 2014. */
const LIMITES = [
  [25, 50, 75, 100],
  [50, 100, 150, 200],
  [75, 150, 225, 400],
  [125, 250, 375, 500],
  [250, 500, 750, 1100],
  [300, 600, 900, 1400],
  [350, 750, 1100, 1700],
  [450, 900, 1400, 2100],
  [550, 1100, 1600, 2400],
  [600, 1200, 1900, 2800],
  [800, 1600, 2400, 3600],
  [1000, 2000, 3000, 4500],
  [1100, 2200, 3400, 5100],
  [1250, 2500, 3800, 5700],
  [1400, 2800, 4300, 6400],
  [1600, 3200, 4800, 7200],
  [2000, 3900, 5900, 8800],
  [2100, 4200, 6300, 9500],
  [2400, 4900, 7300, 10900],
  [2800, 5700, 8500, 12700],
];

describe("dificuldade", () => {
  test("cada nível tem os limites publicados", () => {
    const [pc] = criarPcs(1);
    const id = criarEncontro();
    const lidos = LIMITES.map((_, indice) => {
      regras.acoes.alterarFichaCompleta(pc!, { nivel: indice + 1 });
      return dificuldadeDe(id).limites.map(({ xp }) => xp);
    });
    expect(lidos).toEqual(LIMITES);
  });

  test.each([
    // Inimigos, e o multiplicador com 2, 3, 5 e 6 PCs.
    [1, 1.5, 1, 1, 0.5],
    [2, 2, 1.5, 1.5, 1],
    [3, 2.5, 2, 2, 1.5],
    [6, 2.5, 2, 2, 1.5],
    [7, 3, 2.5, 2.5, 2],
    [10, 3, 2.5, 2.5, 2],
    [11, 4, 3, 3, 2.5],
    [14, 4, 3, 3, 2.5],
    [15, 5, 4, 4, 3],
    [100, 5, 4, 4, 3],
  ])("com %i Inimigos, o multiplicador depende do tamanho do grupo", (quantidade, ...esperados) => {
    const id = montar({ [GOBLIN]: quantidade });
    const lidos = [2, 1, 2, 1].map((novos) => {
      criarPcs(...Array<number>(novos).fill(1));
      return dificuldadeDe(id).multiplicador;
    });
    expect(lidos).toEqual(esperados);
  });

  test("igualar um limite já dá aquela dificuldade, e um XP a menos, não", () => {
    criarPcs(1, 1, 1, 1);
    const npc = criarNpc("Alvo", GOBLIN);
    const id = criarEncontro();
    regras.acoes.acrescentarAoEncontro(id, npc);
    const com = (xp: number) => {
      const rascunho = regras.consultas.rascunhoDaFicha(npc)!;
      const dados = rascunho.dados as Objeto;
      const mudanca = { ...rascunho, dados: { ...dados, xp } } as typeof rascunho;
      expect(regras.acoes.alterarFichaSimples(npc, mudanca)).toEqual({ ok: true });
      return dificuldadeDe(id).nivel;
    };
    expect([99, 100, 199, 200, 299, 300, 399, 400].map(com)).toEqual([
      "abaixo-de-facil",
      "facil",
      "facil",
      "media",
      "media",
      "dificil",
      "dificil",
      "mortal",
    ]);
  });

  test("quem não conta no multiplicador ainda soma o XP", () => {
    criarPcs(3, 3, 3, 3);
    const id = montar({ [OGRO]: 1, [GOBLIN]: 6 });
    expect(conta(id)).toEqual([750, 2.5, 1875, "Mortal"]);
    expect(regras.acoes.alterarNoEncontro(id, GOBLIN, { contaNoMultiplicador: false })).toEqual({
      ok: true,
    });
    expect(conta(id)).toEqual([750, 1, 750, "Média"]);
    regras.acoes.alterarNoEncontro(id, OGRO, { contaNoMultiplicador: false });
    expect(conta(id)).toEqual([750, 1, 750, "Média"]);
    expect(dificuldadeDe(id).explicacao).toBe(
      "Nenhum adversário conta no multiplicador: vale o de um só.",
    );
    regras.acoes.escolherPcDoEncontro(id, descrever(id).pcs[0]!.id, false);
    regras.acoes.escolherPcDoEncontro(id, descrever(id).pcs[1]!.id, false);
    expect(dificuldadeDe(id).explicacao).toContain("Com menos de 3 PCs");
  });

  test("um Inimigo de ND bem menor que a média dos outros é apontado, e o Mestre decide", async () => {
    criarPcs(3, 3, 3, 3);
    const apontados = (id: string) =>
      descrever(id).inimigos.map(({ sugestao }) => sugestao !== null);
    const id = montar({ [OGRO]: 1, [GOBLIN]: 6 });
    expect(apontados(id)).toEqual([false, true]);
    expect(descrever(id).inimigos[1]?.sugestao).toContain("ND");
    regras.acoes.alterarNoEncontro(id, GOBLIN, { contaNoMultiplicador: false });
    await reabrir();
    expect(descrever(id).inimigos.map(({ contaNoMultiplicador }) => contaNoMultiplicador)).toEqual([
      true,
      false,
    ]);
    expect(apontados(id)).toEqual([false, false]);
    // Metade da média ainda é próximo; sozinho, não há com quem comparar.
    expect(apontados(montar({ [BUGBEAR]: 1, [HOBGOBLIN]: 3 }))).toEqual([false, false]);
    expect(apontados(montar({ [GOBLIN]: 6 }))).toEqual([false]);
  });

  test("a conta é explicada, também quando o tamanho do grupo muda o multiplicador", () => {
    criarPcs(3, 3);
    const id = montar({ [BUGBEAR]: 1, [HOBGOBLIN]: 3 });
    const { conta, explicacao } = dificuldadeDe(id);
    expect(conta).toBe("500 XP × 2,5 = 1.250 XP ajustado");
    expect(explicacao).toBe(
      "4 adversários contam no multiplicador. Com menos de 3 PCs na conta, vale o multiplicador seguinte da tabela.",
    );
    criarPcs(3);
    expect(dificuldadeDe(id).explicacao).toBe("4 adversários contam no multiplicador.");
    criarPcs(3, 3, 3);
    expect(dificuldadeDe(id).explicacao).toContain("Com 6 PCs ou mais na conta");
    expect(dificuldadeDe(montar({ [GOBLIN]: 1 })).explicacao).toContain("1 adversário conta ");
  });

  test("quem não tem XP e ainda aumenta o multiplicador é apontado", () => {
    criarPcs(3, 3, 3);
    const id = montar({ [BUGBEAR]: 1 });
    const comum = idDe(
      regras.acoes.criarPersonagem({ tipo: "npc", nome: "Plebeu", ficha: { tipo: "simples" } }),
    );
    regras.acoes.acrescentarAoEncontro(id, comum);
    expect(conta(id)).toEqual([200, 1.5, 300, "Fácil"]);
    expect(descrever(id).npcs[0]?.sugestao).toBe(
      "Não soma XP, mas aumenta o multiplicador. Só deve contar nele se pesar na luta.",
    );
    regras.acoes.alterarNoEncontro(id, comum, { contaNoMultiplicador: false });
    expect(descrever(id).npcs[0]?.sugestao).toBeNull();
  });

  test("sem Inimigos ou sem PCs não há dificuldade, e a falta é explicada", () => {
    const id = criarEncontro();
    expect(dificuldadeDe(id)).toMatchObject({ nivel: null, xp: 0 });
    expect(dificuldadeDe(id).falta).toContain("PC");
    criarPcs(1, 1, 1);
    expect(dificuldadeDe(id).falta).toContain("Inimigo");
    regras.acoes.acrescentarAoEncontro(id, GOBLIN);
    expect(dificuldadeDe(id)).toMatchObject({ falta: null, nivel: "abaixo-de-facil", rotulo: "Abaixo de fácil" });
  });
});

describe("os PCs que participam", () => {
  test("todos participam até o Mestre dizer que não, e a dificuldade acompanha", async () => {
    const [a, b, c] = criarPcs(1, 1, 1);
    const id = montar({ [GOBLIN]: 4 });
    expect(descrever(id).pcs).toMatchObject([
      { id: a, nome: "PC 1", nivel: 1, participa: true },
      { id: b, participa: true },
      { id: c, participa: true },
    ]);
    expect(conta(id)).toEqual([200, 2, 400, "Mortal"]);
    regras.acoes.criarPersonagem({ tipo: "pc", nome: "PC 4" });
    regras.acoes.alterarFichaCompleta(descrever(id).pcs[3]!.id, { nivel: 5 });
    expect(conta(id)).toEqual([200, 2, 400, "Fácil"]);

    expect(regras.acoes.escolherPcDoEncontro(id, a!, false)).toEqual({ ok: true });
    expect(regras.acoes.escolherPcDoEncontro(id, b!, false)).toEqual({ ok: true });
    await reabrir();
    expect(descrever(id).pcs.map(({ participa }) => participa)).toEqual([false, false, true, true]);
    expect(conta(id)).toEqual([200, 2.5, 500, "Fácil"]);
    expect(dificuldadeDe(id).limites.map(({ xp }) => xp)).toEqual([275, 550, 825, 1200]);
    // A escolha é só deste Encontro.
    expect(dificuldadeDe(montar({ [GOBLIN]: 4 }, "Outro")).multiplicador).toBe(2);

    regras.acoes.escolherPcDoEncontro(id, a!, true);
    expect(dificuldadeDe(id).multiplicador).toBe(2);
  });

  test("um PC sem nível fica fora da conta e é apontado", () => {
    const [, , , semNivel] = criarPcs(3, 3, 3, null);
    const id = montar({ [GOBLIN]: 1 });
    expect(descrever(id).pcs[3]).toMatchObject({ id: semNivel, nivel: null, participa: true });
    expect(dificuldadeDe(id).limites[0]?.xp).toBe(225);
    expect(descrever(id).foraDaConta).toEqual([
      { id: semNivel, nome: "PC 4", motivo: "Ainda não tem nível na Ficha." },
    ]);
    // Quem não participa não faz falta.
    regras.acoes.escolherPcDoEncontro(id, semNivel!, false);
    expect(descrever(id).foraDaConta).toEqual([]);
  });

  test("só um PC da Campanha pode ser escolhido", () => {
    const npc = criarNpc("Grak", GOBLIN);
    const id = criarEncontro();
    for (const outro of [npc, "outro"]) {
      expect(regras.acoes.escolherPcDoEncontro(id, outro, false)).toMatchObject({
        ok: false,
        erro: { codigo: "item-nao-encontrado" },
      });
    }
  });
});

describe("o que fica fora da conta", () => {
  const motivos = (id: string) =>
    descrever(id).foraDaConta.map(({ nome, motivo }) => [nome, motivo]);

  beforeEach(() => void criarPcs(3, 3, 3, 2));

  test("um NPC com Ficha simples entra; um com a completa, que não tem XP, é apontado", () => {
    const grak = criarNpc("Grak", GOBLIN);
    const id = montar({ [HOBGOBLIN]: 3 });
    regras.acoes.acrescentarAoEncontro(id, grak);
    expect(conta(id)).toEqual([350, 2, 700, "Média"]);
    expect(motivos(id)).toEqual([]);

    expect(regras.acoes.escolherFicha(grak, { tipo: "completa" })).toEqual({ ok: true });
    expect(conta(id)).toEqual([300, 2, 600, "Média"]);
    expect(motivos(id)).toEqual([
      ["Grak", "Usa a Ficha completa, que não tem nível de desafio nem XP."],
    ]);
    expect(descrever(id).npcs).toMatchObject([{ xp: null, detalhe: "" }]);
  });

  test("um NPC aliado não é adversário", () => {
    const grak = criarNpc("Grak", GOBLIN);
    const id = montar({ [HOBGOBLIN]: 2 });
    regras.acoes.acrescentarAoEncontro(id, grak);
    expect(regras.acoes.alterarNoEncontro(id, grak, { aliado: true })).toEqual({ ok: true });
    expect(conta(id)).toEqual([200, 1.5, 300, "Fácil"]);
    expect(motivos(id)).toEqual([["Grak", "É aliado dos PCs: a dificuldade só conta adversários."]]);
    expect(regras.acoes.alterarNoEncontro(id, HOBGOBLIN, { aliado: true })).toMatchObject({
      ok: false,
      erro: { codigo: "dados-invalidos" },
    });
  });

  test("um NPC que virou PC passa a contar entre os PCs", () => {
    const grak = criarNpc("Grak", GOBLIN);
    const id = montar({ [HOBGOBLIN]: 2 });
    regras.acoes.acrescentarAoEncontro(id, grak);
    regras.acoes.alterarPersonagem(grak, { tipo: "pc" });
    regras.acoes.alterarFichaCompleta(grak, { nivel: 1 });
    expect(descrever(id).pcs.map(({ nome }) => nome)).toContain("Grak");
    expect(conta(id)).toEqual([200, 1.5, 300, "Fácil"]);
    expect(dificuldadeDe(id).limites[0]?.xp).toBe(300);
    expect(motivos(id)).toEqual([["Grak", "Agora é um PC e já aparece entre eles."]]);
  });

  test("um NPC na Lixeira é apontado e volta à conta ao ser restaurado", async () => {
    const grak = criarNpc("Grak", GOBLIN);
    const id = montar({ [HOBGOBLIN]: 3 });
    regras.acoes.acrescentarAoEncontro(id, grak);
    regras.acoes.excluir(grak);
    await reabrir();
    expect(conta(id)).toEqual([300, 2, 600, "Média"]);
    expect(motivos(id)).toEqual([["item excluído", regras.consultas.avisoDoLink(grak)?.mensagem]]);
    regras.acoes.restaurar(grak);
    expect(dificuldadeDe(id).xp).toBe(350);
    regras.acoes.excluir(grak);
    await regras.acoes.apagarDeVez(grak);
    expect(motivos(id)).toHaveLength(1);
    expect(regras.acoes.retirarDoEncontro(id, grak)).toEqual({ ok: true });
    expect(motivos(id)).toEqual([]);
  });

  test("um Inimigo ausente da Biblioteca diz qual Pacote falta e volta com ele", async () => {
    const id = montar({ [BUGBEAR]: 1, [HOBGOBLIN]: 3 });
    const semHobgoblin = {
      ...monstros,
      itens: monstros.itens.filter(({ chave }) => chave !== "hobgoblin"),
    };
    await reabrir([semHobgoblin]);
    expect(conta(id)).toEqual([200, 1, 200, "Abaixo de fácil"]);
    expect(descrever(id).inimigos[1]).toMatchObject({ quantidade: 3, xp: null });
    expect(motivos(id)).toEqual([
      [
        "Hobgoblin (ausente: Pacote “Livro dos Monstros”)",
        regras.consultas.avisoDoLink(HOBGOBLIN)?.mensagem,
      ],
    ]);
    expect(regras.acoes.alterarNoEncontro(id, HOBGOBLIN, { quantidade: 4 })).toEqual({ ok: true });
    await reabrir([monstros]);
    expect(conta(id)).toEqual([600, 2, 1200, "Difícil"]);
  });

  test("só com quem não entra na conta, a dificuldade não é calculada", () => {
    const id = criarEncontro();
    regras.acoes.acrescentarAoEncontro(id, criarNpc("Strahd"));
    expect(dificuldadeDe(id)).toMatchObject({ nivel: null, xp: 0, xpAjustado: 0 });
    expect(dificuldadeDe(id).falta).not.toBeNull();
  });
});

const citando = (link: string) => [{ tipo: "paragrafo", trechos: [{ link }] }] as const;

describe("links", () => {
  test("um Encontro pode ser citado em um texto e ligado a um Marcador", async () => {
    disco.colocarImagemNoComputador("C:\\Vale.png", "vale", { largura: 800, altura: 600 });
    const id = criarEncontro();
    expect(regras.consultas.sugestoesDeLink("embos")).toEqual([
      { tipo: "encontro", id, nome: "Emboscada" },
    ]);
    const nota = idDe(regras.acoes.criarNota({ titulo: "Sessão 1", texto: citando(id) }));
    const mapa = idDe(await regras.acoes.criarMapa({ nome: "Vale", imagem: "C:\\Vale.png" }));
    const marcador = idDe(regras.acoes.criarMarcador(mapa, { x: 0.5, y: 0.5 }));
    expect(regras.acoes.ligarMarcador(marcador, id)).toEqual({ ok: true });
    await reabrir();
    expect(regras.consultas.citacoes(id)).toMatchObject([
      { id: mapa, marcador: { id: marcador } },
      { id: nota },
    ]);
    regras.acoes.alterarEncontro(id, { nome: "Cilada" });
    expect(regras.consultas.nomeDoLink(id)).toBe("Cilada");
  });

  test("ele cita quem está nele e quem está nas anotações, mas não os PCs de fora", async () => {
    const [pc] = criarPcs(1);
    const grak = criarNpc("Grak", GOBLIN);
    const nota = idDe(regras.acoes.criarNota({ titulo: "Estrada" }));
    const id = montar({ [GOBLIN]: 2 });
    regras.acoes.acrescentarAoEncontro(id, grak);
    regras.acoes.escolherPcDoEncontro(id, pc!, false);
    regras.acoes.alterarEncontro(id, { anotacoes: citando(nota) });
    for (const citado of [GOBLIN, grak, nota]) {
      expect(regras.consultas.citacoes(citado)).toEqual([
        { tipo: "encontro", id, nome: "Emboscada" },
      ]);
    }
    expect(regras.consultas.citacoes(pc!)).toEqual([]);
    await regras.acoes.salvarPendencias();
    expect(JSON.parse(disco.conteudo(PASTA, "encontros.json")!).citados).toEqual([
      { id: GOBLIN, nome: "Goblin", pacote: { id: "monstros", nome: "Livro dos Monstros" } },
    ]);
  });
});

describe("resumo na barra lateral", () => {
  const textoDe = (id: string, titulo: string) => {
    const secao = regras.consultas.resumo(id)?.secoes?.find((outra) => outra.titulo === titulo);
    return secao && regras.consultas.textoPuro(secao.texto).split("\n");
  };

  test("diz a dificuldade, quem são os adversários e as anotações", () => {
    criarPcs(3, 3, 3, 2);
    const id = montar({ [BUGBEAR]: 1, [HOBGOBLIN]: 3 });
    const anotacoes = [paragrafo("Atacam à noite.")] as never;
    regras.acoes.alterarEncontro(id, { anotacoes });
    expect(regras.consultas.resumo(id)).toMatchObject({
      tipo: "encontro",
      nome: "Emboscada",
      dados: [
        { rotulo: "Dificuldade", valor: "Difícil" },
        { rotulo: "XP", valor: "500" },
        { rotulo: "XP ajustado", valor: "1.000 (×2)" },
        { rotulo: "PCs", valor: "PC 1, PC 2, PC 3, PC 4" },
      ],
      texto: anotacoes,
      tituloDoTexto: "Anotações",
      imagem: null,
    });
    expect(textoDe(id, "Adversários")).toEqual(["Bugbear", "3 × Hobgoblin"]);
    expect(textoDe(id, "Fora da conta")).toBeUndefined();
    // Cada um abre o próprio resumo.
    expect(regras.consultas.resumo(id)?.secoes?.[0]?.texto[1]?.trechos).toContainEqual({
      link: HOBGOBLIN,
    });
  });

  test("separa os aliados e diz quem ficou fora da conta", () => {
    criarPcs(null);
    const id = montar({ [GOBLIN]: 1 });
    const aliado = criarNpc("Ireena", GOBLIN);
    for (const npc of [aliado, criarNpc("Strahd")]) regras.acoes.acrescentarAoEncontro(id, npc);
    regras.acoes.alterarNoEncontro(id, aliado, { aliado: true });
    expect(regras.consultas.resumo(id)?.dados).toEqual([
      { rotulo: "Dificuldade", valor: "Falta um PC participante com nível na Ficha." },
      { rotulo: "XP", valor: "50" },
      { rotulo: "PCs", valor: "PC 1" },
    ]);
    expect(textoDe(id, "Adversários")).toEqual(["Goblin", "Strahd"]);
    expect(textoDe(id, "Aliados")).toEqual(["Ireena"]);
    expect(textoDe(id, "Fora da conta")).toEqual([
      "Strahd: Usa a Ficha completa, que não tem nível de desafio nem XP.",
      "PC 1: Ainda não tem nível na Ficha.",
    ]);
  });

  test("um NPC que virou PC aparece só entre os PCs", () => {
    const grak = criarNpc("Grak", GOBLIN);
    const id = montar({ [GOBLIN]: 1 });
    regras.acoes.acrescentarAoEncontro(id, grak);
    regras.acoes.alterarPersonagem(grak, { tipo: "pc" });
    expect(textoDe(id, "Adversários")).toEqual(["Goblin"]);
    expect(regras.consultas.resumo(id)?.dados).toContainEqual({ rotulo: "PCs", valor: "Grak" });
    regras.acoes.alterarNoEncontro(id, grak, { aliado: true });
    expect(textoDe(id, "Aliados")).toBeUndefined();
  });

  test("de um Encontro vazio, só o que falta", () => {
    const id = criarEncontro();
    expect(regras.consultas.resumo(id)).toMatchObject({
      dados: [{ rotulo: "Dificuldade" }],
      secoes: [],
    });
  });
});

describe("Lixeira", () => {
  test("excluir, restaurar e apagar de vez servem a um Encontro", async () => {
    const id = montar({ [GOBLIN]: 2 });
    const nota = idDe(regras.acoes.criarNota({ titulo: "Sessão 1", texto: citando(id) }));
    expect(regras.acoes.excluir(id)).toEqual({ ok: true });
    await reabrir();
    expect(regras.consultas.encontros()).toEqual([]);
    expect(regras.consultas.encontroDescrito(id)).toBeNull();
    expect(regras.consultas.lixeira()).toMatchObject([{ tipo: "encontro", id, nome: "Emboscada" }]);
    expect(regras.consultas.nomeDoLink(id)).toBe("item excluído");
    expect(regras.consultas.citacoes(GOBLIN)).toEqual([]);

    expect(regras.acoes.restaurar(id)).toEqual({ ok: true });
    expect(descrever(id).inimigos).toMatchObject([{ id: GOBLIN, quantidade: 2 }]);
    expect(regras.consultas.citacoes(id)).toMatchObject([{ id: nota }]);

    regras.acoes.excluir(id);
    expect(await regras.acoes.apagarDeVez(id)).toEqual({ ok: true, aviso: null });
    expect(JSON.parse(disco.conteudo(PASTA, "encontros.json")!)).toMatchObject({
      encontros: [],
      lixeira: [],
    });
  });
});
