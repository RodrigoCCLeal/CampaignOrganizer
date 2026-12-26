import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type {
  AjustesDoXp,
  Evolucao,
  ModuloDeRegras,
  NovoCombate,
  Rascunho,
  ResultadoDaCriacao,
  XpDoCombate,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";

const PASTA = "D:\\Mesas\\Barovia";
const feito = { ok: true };
const recusa = (parte: string) => ({ ok: false, erro: { mensagem: expect.stringContaining(parte) } });

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

async function abrir(pacotes: readonly object[] = [srd]): Promise<void> {
  regras = montarApp(disco, undefined, pacotes.map((conteudo) => JSON.stringify(conteudo)));
  expect(await regras.acoes.iniciar()).toEqual(feito);
}

async function reabrir(pacotes?: readonly object[]): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual(feito);
  await abrir(pacotes);
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
}

async function criarCampanha(evolucao: Evolucao): Promise<void> {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  await abrir();
  expect(
    await regras.acoes.criarCampanha({ nome: "Barovia", sistema: "dnd5e-2014", evolucao, pasta: PASTA }),
  ).toEqual(feito);
}

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

/** Guerreiro do 1º nível, com 20 PV fixados. */
function criarPc(nome: string): string {
  const id = idDe(regras.acoes.criarPersonagem({ tipo: "pc", nome }));
  const ficha = { classe: "classe:fighter", nivel: 1, fixados: { pv: 20 } } as const;
  expect(regras.acoes.alterarFichaCompleta(id, ficha)).toEqual(feito);
  return id;
}

const criarNpc = (nome: string, inimigo: string) =>
  idDe(
    regras.acoes.criarPersonagem({
      tipo: "npc",
      nome,
      ficha: { tipo: "simples", inimigo: `inimigo:${inimigo}` },
    }),
  );

/** Os Inimigos são de chaves do SRD: "goblin" (50 XP), "specter" (200) e "ogre" (450). */
function iniciar({ inimigos = {}, ...novo }: Partial<Omit<NovoCombate, "inimigos">> & { inimigos?: Record<string, number> }) {
  expect(
    regras.acoes.iniciarCombate({
      encontro: null,
      pcs: [],
      npcs: [],
      ...novo,
      inimigos: Object.entries(inimigos).map(([chave, quantidade]) => ({
        inimigo: `inimigo:${chave}`,
        quantidade,
      })),
    }),
  ).toEqual(feito);
}

function idNoCombate(nome: string): string {
  const achado = regras.consultas.combate()?.participantes.find((quem) => quem.nome === nome);
  if (!achado) throw new Error(`${nome} não está no Combate.`);
  return achado.id;
}

/** Mais do que os PV de qualquer um deles. */
function derrotar(...nomes: string[]): void {
  const alvos = nomes.map((nome) => ({ participante: idNoCombate(nome), valor: 300 }));
  expect(regras.acoes.aplicarNoCombate({ tipo: "dano", alvos })).toEqual(feito);
}

function sugestao(ajustes?: AjustesDoXp): XpDoCombate {
  const sugerido = regras.consultas.xpDoCombate(ajustes);
  if (!sugerido) throw new Error("Não há sugestão de XP.");
  return sugerido;
}

const xpDe = (id: string) => regras.consultas.xp(id)?.xp;

describe("a sugestão de XP", () => {
  beforeEach(() => criarCampanha("xp"));

  test("divide por igual, entre os PCs que participaram, o XP de quem chegou a 0 PV", () => {
    const [aria, bram] = [criarPc("Aria"), criarPc("Bram")];
    criarPc("Ausente");
    iniciar({ pcs: [aria, bram], inimigos: { goblin: 2, ogre: 1 } });
    derrotar("Goblin 1", "Ogro");

    const { total, pcs, sobra, valores, adversarios } = sugestao();
    // 50 do Goblin e 450 do Ogro; o outro Goblin está de pé.
    expect(total).toBe(500);
    expect(pcs.map(({ nome, valor }) => [nome, valor])).toEqual([
      ["Aria", 250],
      ["Bram", 250],
    ]);
    expect(sobra).toBe(0);
    expect(valores).toEqual({ [aria]: 250, [bram]: 250 });
    expect(adversarios).toMatchObject([
      { nome: "Goblin 1", detalhe: "ND 1/4, 50 XP", derrotado: true, conta: true },
      { nome: "Goblin 2", detalhe: "ND 1/4, 50 XP", derrotado: false, conta: false },
      { nome: "Ogro", detalhe: "ND 2, 450 XP", derrotado: true, conta: true },
    ]);
  });

  test("o Mestre diz quem conta e quem recebe, e a divisão se refaz", () => {
    const [aria, bram] = [criarPc("Aria"), criarPc("Bram")];
    iniciar({ pcs: [aria, bram], inimigos: { goblin: 2, ogre: 1 } });
    derrotar("Goblin 1", "Ogro");
    // O Goblin 2 fugiu e vale; o Ogro, não; e Bram saiu cedo.
    const marcados = { [idNoCombate("Goblin 2")]: true, [idNoCombate("Ogro")]: false, [bram]: false };
    const { total, adversarios, pcs, valores } = sugestao({ marcados });
    expect(total).toBe(100);
    expect(adversarios.map(({ conta }) => conta)).toEqual([true, true, false]);
    expect(pcs).toMatchObject([
      { nome: "Aria", recebe: true, valor: 100 },
      { nome: "Bram", recebe: false, valor: 0 },
    ]);
    expect(valores).toEqual({ [aria]: 100 });
  });

  test("a sobra do arredondamento é dita, e o valor de cada um pode ser outro", () => {
    const [aria, bram, caio] = [criarPc("Aria"), criarPc("Bram"), criarPc("Caio")];
    iniciar({ pcs: [aria, bram, caio], inimigos: { specter: 1 } });
    derrotar("Espectro");
    expect(sugestao()).toMatchObject({ total: 200, cada: 66, sobra: 2 });

    const { valores, sobra, pcs, cada } = sugestao({ valores: { [aria]: 70, [bram]: 0 } });
    expect(cada).toBe(66);
    expect(pcs.map(({ valor }) => valor)).toEqual([70, 0, 66]);
    // Quem fica com 0 não entra no que será dado.
    expect(valores).toEqual({ [aria]: 70, [caio]: 66 });
    expect(sobra).toBe(64);
    // O Mestre pode dar mais do que o Combate vale.
    expect(sugestao({ valores: { [aria]: 100 } }).sobra).toBe(-32);
  });

  test("mostra o XP de cada um antes e depois, quem passa a poder subir e o valor que não serve", () => {
    const [aria, bram] = [criarPc("Aria"), criarPc("Bram")];
    expect(regras.acoes.definirXp(aria, 80)).toEqual(feito);
    iniciar({ pcs: [aria, bram], inimigos: { ogre: 1 } });
    derrotar("Ogro");
    expect(sugestao().pcs).toMatchObject([
      { antes: 80, depois: 305, aviso: "O XP já dá para o 2º nível.", recusa: null },
      { antes: 0, depois: 225, aviso: null, recusa: null },
    ]);
    expect(sugestao({ marcados: { [aria]: false } }).pcs[0]).toMatchObject({ antes: 80, depois: 80 });
    for (const valor of [-5, 1.5, NaN, 10_000_000]) {
      expect(sugestao({ valores: { [bram]: valor } }).pcs).toMatchObject([
        { depois: 305, recusa: null },
        { antes: 0, depois: 0, aviso: null, recusa: expect.stringContaining("XP") },
      ]);
    }
  });

  test("um NPC adversário vale o XP da Ficha simples, e o aliado conta na divisão, sem dar nem guardar XP", () => {
    const aria = criarPc("Aria");
    const npcs = [
      { npc: criarNpc("Strahd", "mage"), aliado: false },
      { npc: criarNpc("Ismark", "ogre"), aliado: true },
      { npc: idDe(regras.acoes.criarPersonagem({ tipo: "npc", nome: "Rahadin" })), aliado: false },
    ];
    const [, { npc: ismark }] = npcs as [unknown, { npc: string }];
    iniciar({ pcs: [aria], npcs });
    derrotar("Strahd", "Ismark");

    expect(sugestao()).toMatchObject({
      adversarios: [{ nome: "Strahd", detalhe: "ND 6, 2.300 XP", derrotado: true, conta: true }],
      total: 2300,
      cada: 1150,
      pcs: [{ nome: "Aria", valor: 1150 }],
      aliados: [{ id: ismark, nome: "Ismark", conta: true }],
      sobra: 0,
      valores: { [aria]: 1150 },
      foraDaConta: [{ nome: "Rahadin", motivo: expect.stringContaining("Ficha completa") }],
    });
    // Se a ajuda dele não pesou na luta.
    expect(sugestao({ marcados: { [ismark]: false } })).toMatchObject({
      cada: 2300,
      aliados: [{ conta: false }],
      sobra: 0,
    });
  });

  test("quem foi excluído fica fora, e quem passou de PC a NPC conta como aliado, não como adversário", () => {
    const [aria, bram, caio] = [criarPc("Aria"), criarPc("Bram"), criarPc("Caio")];
    const [strahd, ismark] = [criarNpc("Strahd", "mage"), criarNpc("Ismark", "ogre")];
    iniciar({
      pcs: [aria, bram, caio],
      npcs: [
        { npc: strahd, aliado: false },
        { npc: ismark, aliado: true },
      ],
      inimigos: { ogre: 1 },
    });
    derrotar("Ogro", "Strahd");
    for (const id of [bram, strahd, ismark]) expect(regras.acoes.excluir(id)).toEqual(feito);
    expect(regras.acoes.alterarPersonagem(caio, { tipo: "npc" })).toEqual(feito);

    const { adversarios, pcs, aliados, foraDaConta, valores } = sugestao();
    expect(adversarios.map(({ nome }) => nome)).toEqual(["Ogro"]);
    expect(pcs.map(({ nome }) => nome)).toEqual(["Aria"]);
    expect(aliados.map(({ nome }) => nome)).toEqual(["Caio"]);
    expect(foraDaConta).toMatchObject(
      ["Bram", "Strahd", "Ismark"].map((nome) => ({ nome, motivo: expect.stringMatching(/exclu/i) })),
    );
    expect(regras.acoes.encerrarCombate(valores)).toEqual(feito);
    expect(xpDe(aria)).toBe(225);
  });

  test("com a Biblioteca sem o Inimigo, ele fica fora da conta, e o Mestre ainda pode dar o XP", async () => {
    const aria = criarPc("Aria");
    iniciar({ pcs: [aria], inimigos: { ogre: 1 } });
    derrotar("Ogro");
    await reabrir([]);
    expect(sugestao()).toMatchObject({
      adversarios: [],
      foraDaConta: [{ nome: "Ogro", motivo: expect.stringContaining("Biblioteca") }],
      avisos: ["Nenhum adversário deste Combate tem XP para somar."],
      valores: {},
    });
    const { sobra, valores } = sugestao({ valores: { [aria]: 450 } });
    expect(sobra).toBe(-450);
    expect(regras.acoes.encerrarCombate(valores)).toEqual(feito);
    expect(xpDe(aria)).toBe(450);
  });

  test("sem adversário, sem PC ou sem ninguém derrotado, diz o que falta, e dá para encerrar", () => {
    const aria = criarPc("Aria");
    const nadaASomar = "Nenhum adversário deste Combate tem XP para somar.";
    const semDerrotado =
      "Nenhum adversário está marcado. Já vêm marcados os que estão com 0 PV: marque também os que fugiram ou se renderam, se valerem XP.";
    const semPc = "Não há um PC neste Combate para receber XP.";
    const casos: [Parameters<typeof iniciar>[0], string[]][] = [
      [{ pcs: [aria] }, [nadaASomar]],
      [{ pcs: [aria], inimigos: { ogre: 1 } }, [semDerrotado]],
      [{ inimigos: { ogre: 1 } }, [semDerrotado, semPc]],
    ];
    for (const [novo, avisos] of casos) {
      iniciar(novo);
      expect(sugestao()).toMatchObject({ total: 0, cada: 0, sobra: 0, avisos, valores: {} });
      expect(regras.acoes.encerrarCombate(sugestao().valores)).toEqual(feito);
      expect(regras.consultas.combate()).toBeNull();
    }
    expect(xpDe(aria)).toBeNull();

    iniciar({ inimigos: { ogre: 1 } });
    derrotar("Ogro");
    expect(sugestao()).toMatchObject({ total: 450, cada: 0, sobra: 450, avisos: [semPc], valores: {} });
  });

  test("com menos de 1 de XP para cada um, diz isso", () => {
    const pcs = ["Aria", "Bram"].map(criarPc);
    const npc = criarNpc("Strahd", "goblin");
    const rascunho = regras.consultas.rascunhoDaFicha(npc)!;
    const dados = { ...(rascunho.dados as Rascunho), xp: 1 };
    expect(regras.acoes.alterarFichaSimples(npc, { ...rascunho, dados })).toEqual(feito);
    iniciar({ pcs, npcs: [{ npc, aliado: false }] });
    derrotar("Strahd");
    expect(sugestao()).toMatchObject({
      total: 1,
      cada: 0,
      sobra: 1,
      avisos: ["Não dá nem 1 de XP para cada um."],
      valores: {},
    });
    const marcados = Object.fromEntries(pcs.map((pc) => [pc, false]));
    expect(sugestao({ marcados }).avisos).toEqual(["Nenhum PC está marcado para receber XP."]);
  });
});

describe("encerrar dando XP", () => {
  beforeEach(() => criarCampanha("xp"));

  test("nada muda até confirmar; depois, cada um recebe o seu e o Combate acaba", async () => {
    const [aria, bram] = [criarPc("Aria"), criarPc("Bram")];
    iniciar({ pcs: [aria, bram], inimigos: { ogre: 1 } });
    derrotar("Ogro");
    const { valores } = sugestao();
    expect([aria, bram].map(xpDe)).toEqual([null, null]);
    expect(regras.consultas.combate()).not.toBeNull();

    expect(regras.acoes.encerrarCombate(valores)).toEqual(feito);
    expect([aria, bram].map(xpDe)).toEqual([225, 225]);
    expect(regras.consultas.combate()).toBeNull();
    expect(regras.consultas.xpDoCombate()).toBeNull();
    await reabrir();
    expect([aria, bram].map(xpDe)).toEqual([225, 225]);
    expect(regras.consultas.combate()).toBeNull();
  });

  test("se o XP for recusado, o Combate continua e ninguém recebe", () => {
    const [aria, bram] = [criarPc("Aria"), criarPc("Bram")];
    iniciar({ pcs: [aria, bram], inimigos: { ogre: 1 } });
    const recusados: [Record<string, number>, string][] = [
      [{ [aria]: 10, [bram]: 10_000_000 }, "Bram"],
      [{ [aria]: 10, [bram]: 1.5 }, "Bram"],
      [{ [aria]: 10, outro: 5 }, "não existe mais"],
      // Aqui se dá XP: retirar é na Ficha.
      [{ [aria]: 10, [bram]: -5 }, "a partir de 0"],
    ];
    expect(regras.acoes.definirXp(bram, 100)).toEqual(feito);
    for (const [valores, mensagem] of recusados) {
      expect(regras.acoes.encerrarCombate(valores)).toMatchObject(recusa(mensagem));
      expect(regras.consultas.combate()).not.toBeNull();
      expect([aria, bram].map(xpDe)).toEqual([null, 100]);
    }
  });

  /** O que outro uso do app encontra no disco agora, sem o que ainda não foi gravado. */
  async function noDisco(pc: string) {
    await abrir();
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
    return { emCombate: regras.consultas.combate() !== null, xp: xpDe(pc) };
  }

  test.each([0, 1, 2])(
    "com o app encerrado à força na gravação %i, o XP nunca fica dado com o Combate por encerrar",
    async (gravacao) => {
      const aria = criarPc("Aria");
      iniciar({ pcs: [aria], inimigos: { ogre: 1 } });
      derrotar("Ogro");
      const { valores } = sugestao();
      await regras.acoes.salvarPendencias();
      disco.falharNaMudanca(gravacao, "sempre");
      // Já a caminho do disco quando o Combate acaba.
      regras.acoes.alterarPersonagem(aria, { nome: "Ária" });
      expect(regras.acoes.encerrarCombate(valores)).toEqual(feito);
      await regras.acoes.salvarPendencias();
      disco.normalizarMudancas();
      expect(await noDisco(aria)).toEqual(
        [
          { emCombate: true, xp: null },
          { emCombate: true, xp: null },
          { emCombate: false, xp: null },
        ][gravacao],
      );
    },
  );

  test("se o fim do Combate não puder ser gravado, o XP também espera, até dar certo", async () => {
    const aria = criarPc("Aria");
    iniciar({ pcs: [aria], inimigos: { ogre: 1 } });
    derrotar("Ogro");
    await regras.acoes.salvarPendencias();
    disco.trancar("combate.json");
    expect(regras.acoes.encerrarCombate(sugestao().valores)).toEqual(feito);
    // Uma mudança na Ficha feita depois não fura a fila.
    regras.acoes.alterarPersonagem(aria, { nome: "Ária" });
    expect(await regras.acoes.salvarPendencias()).toMatchObject(recusa("o Combate"));
    const emUso = regras;
    expect(await noDisco(aria)).toEqual({ emCombate: true, xp: null });

    disco.destrancar("combate.json");
    expect(await emUso.acoes.salvarPendencias()).toEqual(feito);
    expect(await noDisco(aria)).toEqual({ emCombate: false, xp: 450 });
  });

  test("dá para encerrar sem XP", async () => {
    const aria = criarPc("Aria");
    iniciar({ pcs: [aria], inimigos: { ogre: 1 } });
    derrotar("Ogro");
    expect(regras.acoes.encerrarCombate()).toEqual(feito);
    await reabrir();
    expect(regras.consultas.combate()).toBeNull();
    expect(xpDe(aria)).toBeNull();
  });
});

test("em uma Campanha por marco, não há sugestão, e o XP é recusado sem encerrar o Combate", async () => {
  await criarCampanha("marco");
  const aria = criarPc("Aria");
  iniciar({ pcs: [aria], inimigos: { ogre: 1 } });
  derrotar("Ogro");
  expect(regras.consultas.xpDoCombate()).toBeNull();
  expect(regras.acoes.encerrarCombate({ [aria]: 450 })).toMatchObject(recusa("marco"));
  expect(regras.consultas.combate()).not.toBeNull();
  expect(regras.acoes.encerrarCombate()).toEqual(feito);
  expect(regras.consultas.combate()).toBeNull();
  // Nada foi guardado para quando ela passar a usar XP.
  expect(regras.acoes.alterarCampanha({ evolucao: "xp" })).toEqual(feito);
  expect(xpDe(aria)).toBeNull();
});

test.each(["xp", "marco"] as const)(
  "por %s, PV, recursos e condições ficam nas Fichas de PCs e NPCs, e os exemplares somem do arquivo",
  async (evolucao) => {
    await criarCampanha(evolucao);
    const aria = criarPc("Aria");
    const ficha = { classe: "classe:fighter", nivel: 1, fixados: { pv: 20 } } as const;
    const ismark = idDe(regras.acoes.criarPersonagem({ tipo: "npc", nome: "Ismark" }));
    expect(regras.acoes.alterarFichaCompleta(ismark, ficha)).toEqual(feito);
    const strahd = criarNpc("Strahd", "mage");
    iniciar({
      pcs: [aria],
      npcs: [
        { npc: ismark, aliado: true },
        { npc: strahd, aliado: false },
      ],
      inimigos: { goblin: 2 },
    });
    const alvos = [aria, ismark, strahd, idNoCombate("Goblin 1")].map((participante) => ({ participante, valor: 5 }));
    expect(regras.acoes.aplicarNoCombate({ tipo: "dano", alvos })).toEqual(feito);
    for (const id of [aria, ismark]) {
      const gastos = { "recurso:second-wind": 1 };
      expect(regras.acoes.alterarEstado(id, { gastos, condicoes: ["envenenado"] })).toEqual(feito);
    }
    expect(regras.acoes.alterarEstado(strahd, { condicoes: ["caido"], pvTemporarios: 3 })).toEqual(feito);
    const fichas = () => [aria, ismark, strahd].map((id) => regras.consultas.ficha(id));
    const antes = fichas();
    expect(antes).toMatchObject([
      { estado: { pvAtuais: 15, condicoes: ["envenenado"] } },
      { estado: { pvAtuais: 15, condicoes: ["envenenado"] } },
      { estado: { pvAtuais: 35, condicoes: ["caido"], pvTemporarios: 3 } },
    ]);
    expect(JSON.stringify(antes[0])).toContain('"gastos":1');

    expect(regras.acoes.encerrarCombate(evolucao === "xp" ? { [aria]: 10 } : undefined)).toEqual(feito);
    expect(fichas()).toEqual(antes);
    await reabrir();
    expect(fichas()).toEqual(antes);
    const { versaoDoFormato: _, ...guardado } = JSON.parse(disco.conteudo(PASTA, "combate.json")!);
    expect(guardado).toEqual({ combate: null, citados: [] });
    expect(disco.conteudo(PASTA, "personagens.json")).not.toContain("Goblin");
  },
);
