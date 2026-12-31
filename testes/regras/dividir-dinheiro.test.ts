import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import {
  INVENTARIO_DO_GRUPO,
  type InventarioDescrito,
  type ModuloDeRegras,
  type Moedas,
  type NovoPersonagem,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";

const PASTA = "D:\\Mesas\\Barovia";
const GRUPO = INVENTARIO_DO_GRUPO;

const feito = { ok: true };

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  regras = montarApp(disco, undefined, [JSON.stringify(srd)]);
  expect(await regras.acoes.iniciar()).toEqual(feito);
  const campanha = { nome: "Barovia", sistema: "dnd5e-2014", evolucao: "marco", pasta: PASTA } as const;
  expect(await regras.acoes.criarCampanha(campanha)).toEqual(feito);
});

function criar(nome: string, novo: Partial<NovoPersonagem> = {}): string {
  const criacao = regras.acoes.criarPersonagem({ tipo: "pc", nome, ...novo });
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}
const porMoedas = (id: string, moedas: Partial<Moedas>) =>
  expect(regras.acoes.alterarMoedas(id, moedas)).toEqual(feito);

const inventario = (id: string): InventarioDescrito =>
  id === GRUPO ? regras.consultas.inventarioDoGrupo() : regras.consultas.ficha(id)!.inventario;
/** Só as que ele tem. */
function moedas(id: string): Partial<Moedas> {
  return Object.fromEntries(
    inventario(id)
      .moedas.filter(({ quantidade }) => quantidade > 0)
      .map(({ moeda, quantidade }) => [moeda, quantidade]),
  );
}

const dividir = (...pcs: string[]) => regras.acoes.dividirDinheiro(pcs);

test("cada moeda é dividida por igual, sem trocar uma por outra, e a sobra fica com o grupo", () => {
  const pcs = ["Ana", "Bram", "Carla", "Davi"].map((nome) => criar(nome));
  porMoedas(GRUPO, { po: 10, pp: 7 });
  porMoedas(pcs[0]!, { po: 5, pc: 1 });
  expect(dividir(...pcs)).toEqual(feito);
  expect(pcs.map(moedas)).toEqual([
    { po: 7, pp: 1, pc: 1 },
    { po: 2, pp: 1 },
    { po: 2, pp: 1 },
    { po: 2, pp: 1 },
  ]);
  expect(moedas(GRUPO)).toEqual({ po: 2, pp: 3 });
});

test("só os marcados recebem, e um só recebe tudo", () => {
  const [ana, bram] = [criar("Ana"), criar("Bram")];
  porMoedas(GRUPO, { pl: 1, po: 9, pe: 2, pp: 3, pc: 4 });
  expect(dividir(bram)).toEqual(feito);
  expect([ana, bram, GRUPO].map(moedas)).toEqual([{}, { pl: 1, po: 9, pe: 2, pp: 3, pc: 4 }, {}]);
});

test("os itens do grupo e dos PCs ficam como estão", () => {
  const ana = criar("Ana");
  for (const id of [ana, GRUPO]) {
    expect(regras.acoes.acrescentarAoInventario(id, { nome: "Corda" })).toMatchObject(feito);
  }
  expect(regras.acoes.alterarNoInventario(ana, inventario(ana).itens[0]!.id, { equipado: true })).toEqual(feito);
  const antes = [ana, GRUPO].map((id) => inventario(id).itens);
  porMoedas(GRUPO, { po: 1 });
  expect(dividir(ana)).toEqual(feito);
  expect([ana, GRUPO].map((id) => inventario(id).itens)).toEqual(antes);
});

test("a conta é exata também com o máximo de moedas", () => {
  const pcs = ["Ana", "Bram", "Carla"].map((nome) => criar(nome));
  // 2^53 - 1 = 3 × 3.002.399.751.580.330 + 1.
  porMoedas(GRUPO, { pc: 9_007_199_254_740_991 });
  expect(dividir(...pcs)).toEqual(feito);
  expect([...pcs, GRUPO].map(moedas)).toEqual([
    { pc: 3_002_399_751_580_330 },
    { pc: 3_002_399_751_580_330 },
    { pc: 3_002_399_751_580_330 },
    { pc: 1 },
  ]);
});

describe("é recusada, sem mudar nada", () => {
  let ana: string;
  let bram: string;
  beforeEach(() => {
    [ana, bram] = [criar("Ana"), criar("Bram")];
    porMoedas(GRUPO, { po: 10 });
    porMoedas(ana, { pp: 2 });
  });

  function naoDivide(pcs: readonly string[], mensagem: string): void {
    const antes = [regras.consultas.personagens(), inventario(GRUPO)];
    expect(dividir(...pcs)).toMatchObject({
      ok: false,
      erro: { mensagem: expect.stringContaining(mensagem) },
    });
    expect([regras.consultas.personagens(), inventario(GRUPO)]).toEqual(antes);
    expect(regras.consultas.transferenciaADesfazer()).toBeNull();
  }

  test("sem nenhum PC marcado", () => naoDivide([], "Marque ao menos um PC."));

  test("com um PC repetido", () => naoDivide([ana, bram, ana], "mais de uma vez"));

  test("com um NPC, controle ele o dinheiro ou não, ou com o próprio grupo", () => {
    const npc = criar("Ismark", { tipo: "npc" });
    naoDivide([ana, npc], "Só os PCs");
    porMoedas(npc, { po: 1 });
    naoDivide([ana, npc], "Só os PCs");
    naoDivide([ana, GRUPO], "Só os PCs");
  });

  test("com um PC excluído", () => {
    expect(regras.acoes.excluir(bram)).toEqual(feito);
    naoDivide([ana, bram], "não existe mais");
  });

  test("se nenhuma moeda dá ao menos uma para cada, ou se não há dinheiro", () => {
    porMoedas(GRUPO, { po: 1, pp: 1 });
    // Juntas, valeriam 55 pc para cada um; mas uma não vira a outra.
    naoDivide([ana, bram], "não dá ao menos uma moeda para cada um");
    porMoedas(GRUPO, { po: 0, pp: 0 });
    naoDivide([ana], "não dá ao menos uma moeda para cada um");
  });

  test("se um deles ficaria com moedas demais para contar", () => {
    porMoedas(bram, { po: 9_007_199_254_740_987 });
    // Mais 5 passaria do máximo em 1.
    naoDivide([ana, bram], "não pode guardar tantas peças de ouro");
    porMoedas(GRUPO, { po: 9 });
    expect(dividir(ana, bram)).toEqual(feito);
    expect([ana, bram, GRUPO].map(moedas)).toEqual([
      { po: 4, pp: 2 },
      { po: 9_007_199_254_740_991 },
      { po: 1 },
    ]);
  });

  test("sem nenhuma Campanha aberta", async () => {
    await regras.acoes.fecharCampanha();
    expect(dividir(ana)).toMatchObject({ ok: false, erro: { codigo: "nenhuma-campanha-aberta" } });
  });
});

describe("a prévia, sem mudar nada", () => {
  const previa = (...pcs: string[]) => regras.consultas.previaDaDivisao(pcs);

  test("diz quanto cada um recebe e quanto fica com o grupo", () => {
    const pcs = ["Ana", "Bram", "Carla", "Davi"].map((nome) => criar(nome));
    porMoedas(GRUPO, { po: 10, pp: 7, pc: 3 });
    expect(previa(...pcs)).toEqual({ ok: true, cada: "2 po e 1 pp", sobra: "2 po, 3 pp e 3 pc" });
    expect(previa(...pcs.slice(0, 2))).toEqual({ ok: true, cada: "5 po, 3 pp e 1 pc", sobra: "1 pp e 1 pc" });
    expect(previa(pcs[0]!)).toEqual({ ok: true, cada: "10 po, 7 pp e 3 pc", sobra: null });
    expect(moedas(GRUPO)).toEqual({ po: 10, pp: 7, pc: 3 });
    expect(pcs.map(moedas)).toEqual([{}, {}, {}, {}]);
    expect(regras.consultas.transferenciaADesfazer()).toBeNull();
  });

  test("diz por que não dá, com o mesmo motivo da ação", () => {
    const [ana, bram] = [criar("Ana"), criar("Bram")];
    porMoedas(GRUPO, { po: 1 });
    for (const pcs of [[], [ana, bram], [ana, ana], [GRUPO]]) {
      const recusa = previa(...pcs);
      expect(recusa.ok).toBe(false);
      expect(dividir(...pcs)).toEqual(recusa);
    }
  });
});

describe("desfazer a divisão", () => {
  let ana: string;
  let bram: string;
  let carla: string;
  beforeEach(() => {
    [ana, bram, carla] = [criar("Ana"), criar("Bram"), criar("Carla")];
    porMoedas(GRUPO, { po: 5 });
    porMoedas(ana, { po: 1, pc: 8 });
  });

  const desfazer = () => regras.acoes.desfazerTransferencia();
  const aDesfazer = () => regras.consultas.transferenciaADesfazer();
  const passar = (de: string, para: string, po: number) =>
    expect(regras.acoes.transferir({ de, para, moedas: { po } })).toEqual(feito);

  function naoDesfaz(mensagem: string): void {
    const antes = [regras.consultas.personagens(), inventario(GRUPO)];
    expect(aDesfazer()).toBeNull();
    expect(desfazer()).toMatchObject({ ok: false, erro: { mensagem: expect.stringContaining(mensagem) } });
    expect([regras.consultas.personagens(), inventario(GRUPO)]).toEqual(antes);
  }

  test("devolve todos ao que eram, uma vez só", () => {
    expect(dividir(ana, bram)).toEqual(feito);
    expect([ana, bram, GRUPO].map(moedas)).toEqual([{ po: 3, pc: 8 }, { po: 2 }, { po: 1 }]);
    expect(aDesfazer()).toEqual({ de: GRUPO, entre: [ana, bram] });
    expect(desfazer()).toEqual(feito);
    expect([ana, bram, GRUPO].map(moedas)).toEqual([{ po: 1, pc: 8 }, {}, { po: 5 }]);
    naoDesfaz("Não há Transferência a desfazer.");
  });

  test("não dá depois de mudar o Inventário do grupo ou o de qualquer dos que receberam", () => {
    for (const id of [GRUPO, ana, bram]) {
      porMoedas(GRUPO, { po: 5 });
      expect(dividir(ana, bram)).toEqual(feito);
      porMoedas(id, { pl: 1 });
      naoDesfaz("mudou depois");
      porMoedas(id, { pl: 0 });
    }
  });

  test("dá depois de mudar o de um PC que não foi marcado", () => {
    expect(dividir(ana, bram)).toEqual(feito);
    porMoedas(carla, { po: 50 });
    expect(desfazer()).toEqual(feito);
    expect([ana, bram, carla, GRUPO].map(moedas)).toEqual([{ po: 1, pc: 8 }, {}, { po: 50 }, { po: 5 }]);
  });

  test("não dá enquanto um dos que receberam está excluído", () => {
    expect(dividir(ana, bram)).toEqual(feito);
    expect(regras.acoes.excluir(bram)).toEqual(feito);
    naoDesfaz("foi excluído");
    expect(regras.acoes.restaurar(bram)).toEqual(feito);
    expect(desfazer()).toEqual(feito);
    expect(moedas(GRUPO)).toEqual({ po: 5 });
  });

  test("uma Transferência depois dela toma o lugar dela, e o contrário também", () => {
    expect(dividir(ana, bram)).toEqual(feito);
    passar(ana, carla, 1);
    expect(aDesfazer()).toEqual({ de: ana, para: carla });
    expect(desfazer()).toEqual(feito);
    naoDesfaz("Não há Transferência a desfazer.");

    porMoedas(GRUPO, { po: 4 });
    passar(ana, carla, 1);
    expect(dividir(bram, carla)).toEqual(feito);
    expect(aDesfazer()).toEqual({ de: GRUPO, entre: [bram, carla] });
    expect(desfazer()).toEqual(feito);
    expect([ana, bram, carla, GRUPO].map(moedas)).toEqual([
      { po: 2, pc: 8 },
      { po: 2 },
      { po: 1 },
      { po: 4 },
    ]);
  });

  test("uma compra ou uma venda depois dela toma o lugar dela", () => {
    const lojista = criar("Bildrath", { tipo: "npc" });
    const emPo = { quantidade: 1, moeda: "po" } as const;
    const linhaDe = (id: string) => inventario(id).itens[0]!.id;
    for (const id of [lojista, ana]) {
      expect(regras.acoes.acrescentarAoInventario(id, { nome: "Corda" })).toMatchObject(feito);
    }
    const oferta = { aVenda: true, preco: emPo };
    expect(regras.acoes.alterarNoInventario(lojista, linhaDe(lojista), oferta)).toEqual(feito);

    expect(dividir(ana, bram)).toEqual(feito);
    const compra = { de: lojista, para: bram, linhas: { [linhaDe(lojista)]: 1 } };
    expect(regras.acoes.comprar(compra)).toEqual(feito);
    expect(aDesfazer()).toEqual({ de: lojista, para: bram });

    porMoedas(GRUPO, { po: 5 });
    expect(dividir(ana, bram)).toEqual(feito);
    const venda = { de: ana, para: lojista, linhas: { [linhaDe(ana)]: 1 }, valorFinal: emPo };
    expect(regras.acoes.vender(venda)).toEqual(feito);
    expect(aDesfazer()).toEqual({ de: ana, para: lojista });
  });

  test("uma divisão recusada não tira a possibilidade de desfazer a anterior", () => {
    expect(dividir(ana, bram)).toEqual(feito);
    expect(dividir(ana, bram)).toMatchObject({ ok: false });
    expect(aDesfazer()).toEqual({ de: GRUPO, entre: [ana, bram] });
  });
});

describe("uma queda entre as gravações dos dois arquivos", () => {
  let ana: string;
  let bram: string;
  const antes = [{}, { po: 1 }, { po: 5 }];
  const depois = [{ po: 2 }, { po: 3 }, { po: 1 }];
  /** Os PCs já com o dinheiro e o grupo ainda com ele: aparece nos dois lados, e nunca some. */
  const noMeio = [{ po: 2 }, { po: 3 }, { po: 5 }];

  beforeEach(async () => {
    [ana, bram] = [criar("Ana"), criar("Bram")];
    porMoedas(bram, { po: 1 });
    porMoedas(GRUPO, { po: 5 });
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
  });

  const desfazer = () => regras.acoes.desfazerTransferencia();

  /** O que há em disco se o app cair na mudança de número `queda`. */
  async function cair(queda: number, ...acoes: (() => unknown)[]) {
    disco.falharNaMudanca(queda, "sempre");
    for (const agir of acoes) expect(agir()).toEqual(feito);
    const salvou = await regras.acoes.salvarPendencias();
    expect(salvou.ok).toBe(!disco.normalizarMudancas());
    regras = montarApp(disco, undefined, [JSON.stringify(srd)]);
    expect(await regras.acoes.iniciar()).toEqual(feito);
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
    return [ana, bram, GRUPO].map(moedas);
  }

  test.each([
    [0, antes],
    [1, noMeio],
    [2, depois],
  ])("ao dividir, na gravação %i", async (queda, esperado) => {
    expect(await cair(queda, () => dividir(ana, bram))).toEqual(esperado);
  });

  test.each([
    [0, depois],
    [1, noMeio],
    [2, antes],
  ])("ao desfazer, na gravação %i", async (queda, esperado) => {
    expect(dividir(ana, bram)).toEqual(feito);
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
    expect(await cair(queda, desfazer)).toEqual(esperado);
  });

  test.each([
    [0, antes],
    // Bram e o grupo com a moeda que passou. Os PCs, que mudam duas vezes, são gravados uma só.
    [1, [{}, { po: 1 }, { po: 6 }]],
    [2, [{ po: 3 }, { po: 3 }, { po: 6 }]],
    [3, [{ po: 3 }, { po: 3 }, {}]],
  ])("ao passar dinheiro para o grupo e logo o dividir, na gravação %i", async (queda, esperado) => {
    const passar = () => regras.acoes.transferir({ de: bram, para: GRUPO, moedas: { po: 1 } });
    expect(await cair(queda, passar, () => dividir(ana, bram))).toEqual(esperado);
  });

  test.each([
    [0, antes],
    // Os PCs já receberam; o grupo volta ao que era antes de eles devolverem.
    [1, noMeio],
    [2, noMeio],
    [3, antes],
  ])("ao dividir e desfazer antes de o disco responder, na gravação %i", async (queda, esperado) => {
    expect(await cair(queda, () => dividir(ana, bram), desfazer)).toEqual(esperado);
  });
});
