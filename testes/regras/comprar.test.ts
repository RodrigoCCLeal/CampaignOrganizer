import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import {
  INVENTARIO_DO_GRUPO,
  type Compra,
  type InventarioDescrito,
  type ModuloDeRegras,
  type Moedas,
  type MudancaNoInventario,
  type NovoPersonagem,
  type Quantia,
  type ResultadoDaCriacao,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";

const PASTA = "D:\\Mesas\\Barovia";
const GRUPO = INVENTARIO_DO_GRUPO;
/** Os preços do SRD: 1 po, 15 po e 5 pc. */
const FLECHAS = "equipamento:arrows";
const ESPADA = "equipamento:longsword";
const DARDO = "equipamento:dart";

const feito = { ok: true };

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

async function abrirApp(): Promise<void> {
  regras = montarApp(disco, undefined, [JSON.stringify(srd)]);
  expect(await regras.acoes.iniciar()).toEqual(feito);
}

async function reabrir(): Promise<void> {
  await abrirApp();
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
}

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  await abrirApp();
  const campanha = { nome: "Barovia", sistema: "dnd5e-2014", evolucao: "marco", pasta: PASTA } as const;
  expect(await regras.acoes.criarCampanha(campanha)).toEqual(feito);
});

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

const criar = (nome: string, novo: Partial<NovoPersonagem> = {}) =>
  idDe(regras.acoes.criarPersonagem({ tipo: "pc", nome, ...novo }));
/** Começa sem controlar o dinheiro; com moedas, passa a controlá-lo. */
function criarLojista(moedas?: Partial<Moedas>): string {
  const id = criar("Bildrath", { tipo: "npc", ficha: { tipo: "simples" } });
  if (moedas) pagarCom(id, moedas);
  return id;
}
function criarPc(moedas: Partial<Moedas>, nome = "Ana"): string {
  const id = criar(nome);
  pagarCom(id, moedas);
  return id;
}
const pagarCom = (id: string, moedas: Partial<Moedas>) =>
  expect(regras.acoes.alterarMoedas(id, moedas)).toEqual(feito);

/** Põe um item da Biblioteca ou, sem ":", só um nome, já com esta mudança, e devolve a linha dele. */
function por(id: string, qual: string, mudanca: MudancaNoInventario = {}): string {
  const novo = qual.includes(":") ? { item: qual } : { nome: qual };
  const linha = idDe(regras.acoes.acrescentarAoInventario(id, novo));
  expect(regras.acoes.alterarNoInventario(id, linha, mudanca)).toEqual(feito);
  return linha;
}
const vender = (id: string, qual: string, mudanca: MudancaNoInventario = {}) =>
  por(id, qual, { aVenda: true, ...mudanca });
const emPo = (quantidade: number): Quantia => ({ quantidade, moeda: "po" });
const emPp = (quantidade: number): Quantia => ({ quantidade, moeda: "pp" });
const emPc = (quantidade: number): Quantia => ({ quantidade, moeda: "pc" });

const inventario = (id: string): InventarioDescrito =>
  id === GRUPO ? regras.consultas.inventarioDoGrupo() : regras.consultas.ficha(id)!.inventario;
const itens = (id: string) => inventario(id).itens.map(({ nome, quantidade }) => [nome, quantidade]);
/** Só as que ele tem; `null` se o dinheiro não é controlado. */
const moedas = (id: string): Partial<Moedas> | null => {
  const { controlaDinheiro, moedas } = inventario(id);
  const ha = moedas.filter(({ quantidade }) => quantidade > 0);
  return controlaDinheiro ? Object.fromEntries(ha.map(({ moeda, quantidade }) => [moeda, quantidade])) : null;
};
const comprar = (compra: Compra) => regras.acoes.comprar(compra);
const previa = (compra: Compra) => regras.consultas.previaDaCompra(compra);

describe("comprar", () => {
  test("com 3 po, uma compra de 5 pp paga 1 po e recebe 5 pp, como a prévia diz", async () => {
    const [lojista, ana] = [criarLojista({ pp: 9 }), criarPc({ po: 3 })];
    const vela = vender(lojista, "Vela", { preco: emPp(5), quantidade: 4 });
    const compra = { de: lojista, para: ana, linhas: { [vela]: 1 } };
    expect(previa(compra)).toEqual({
      total: "5 pp",
      semPreco: [],
      tem: "3 po",
      valor: "5 pp",
      falta: null,
      paga: "1 po",
      troco: "5 pp",
      recusa: null,
    });
    expect(comprar(compra)).toEqual(feito);
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
    await reabrir();
    expect([itens(ana), moedas(ana)]).toEqual([[["Vela", 1]], { po: 2, pp: 5 }]);
    expect([itens(lojista), moedas(lojista)]).toEqual([[["Vela", 3]], { po: 1, pp: 4 }]);
  });

  test("vários itens de uma vez, com o preço definido, o da Biblioteca e o ajuste do Lojista", () => {
    const [lojista, ana] = [criarLojista(), criarPc({ po: 60 })];
    expect(regras.acoes.alterarPersonagem(lojista, { ajusteDePrecos: 20 })).toEqual(feito);
    const espadas = vender(lojista, ESPADA, { quantidade: 3 });
    const dardos = vender(lojista, DARDO, { quantidade: 50 });
    const vela = vender(lojista, "Vela", { preco: emPc(7), quantidade: 2 });
    por(ana, DARDO, { quantidade: 4 });
    // 2 × 18 po, 30 × 6 pc e 2 × 7 pc: 36 po, 1 po e 8 pp, 1 pp e 4 pc.
    const compra = { de: lojista, para: ana, linhas: { [espadas]: 2, [dardos]: 30, [vela]: 2 } };
    expect(previa(compra)).toMatchObject({
      total: "37 po, 9 pp e 4 pc",
      paga: "38 po",
      troco: "6 pc",
      recusa: null,
    });
    expect(comprar(compra)).toEqual(feito);
    expect([itens(ana), moedas(ana)]).toEqual([
      [
        ["Dardo", 34],
        ["Espada Longa", 2],
        ["Vela", 2],
      ],
      { po: 22, pc: 6 },
    ]);
    expect([itens(lojista), moedas(lojista)]).toEqual([
      [
        ["Espada Longa", 1],
        ["Dardo", 20],
      ],
      null,
    ]);
  });

  test("o que chega vem fora de venda, desequipado e sem o sem limite, que não diminui", () => {
    const [lojista, ana] = [criarLojista({}), criarPc({ po: 100 })];
    const flechas = vender(lojista, FLECHAS, { quantidade: 7, semLimite: true });
    const espada = vender(lojista, ESPADA, { equipado: true });
    expect(comprar({ de: lojista, para: ana, linhas: { [flechas]: 40, [espada]: 1 } })).toEqual(feito);
    expect(inventario(ana).itens).toMatchObject([
      { nome: "Flechas (20)", quantidade: 40, aVenda: false, semLimite: false },
      { nome: "Espada Longa", quantidade: 1, aVenda: false, equipado: false },
    ]);
    expect(inventario(lojista).itens).toMatchObject([{ id: flechas, quantidade: 7, semLimite: true }]);
    expect([moedas(ana), moedas(lojista)]).toEqual([{ po: 45 }, { po: 55 }]);
  });

  test("um PC também vende, e o grupo, um PC e um NPC de qualquer Ficha compram", () => {
    const vende = criarPc({}, "Bram");
    const flechas = vender(vende, FLECHAS, { quantidade: 9 });
    pagarCom(GRUPO, { po: 5 });
    const completo = criar("Ismark", { tipo: "npc" });
    pagarCom(completo, { po: 5 });
    const compradores = [GRUPO, criarPc({ po: 5 }), completo];
    for (const para of compradores) {
      expect(comprar({ de: vende, para, linhas: { [flechas]: 2 } })).toEqual(feito);
      expect([itens(para), moedas(para)]).toEqual([[["Flechas (20)", 2]], { po: 3 }]);
    }
    expect([itens(vende), moedas(vende)]).toEqual([[["Flechas (20)", 3]], { po: 6 }]);
  });
});

describe("o dinheiro não controlado", () => {
  test("de quem compra sempre basta e não é descontado; o de quem vende não é somado", () => {
    const [lojista, rico] = [criarLojista(), criar("Vargas", { tipo: "npc" })];
    const espadas = vender(lojista, ESPADA, { quantidade: 5 });
    const compra = { de: lojista, para: rico, linhas: { [espadas]: 1 } };
    expect(previa(compra)).toMatchObject({ tem: null, valor: "15 po", falta: null, paga: null, troco: null, recusa: null });
    expect(comprar(compra)).toEqual(feito);
    expect([moedas(rico), moedas(lojista)]).toEqual([null, null]);
    // Quem vende, se o controla, recebe o valor nas moedas usuais.
    pagarCom(lojista, { pl: 1 });
    expect(comprar({ ...compra, valorFinal: emPp(123) })).toEqual(feito);
    expect([moedas(rico), moedas(lojista)]).toEqual([null, { pl: 1, po: 12, pp: 3 }]);
  });
});

describe("o valor final", () => {
  let lojista: string;
  let ana: string;
  let espada: string;
  let amuleto: string;
  beforeEach(() => {
    [lojista, ana] = [criarLojista({}), criarPc({ po: 20 })];
    espada = vender(lojista, ESPADA, { quantidade: 2 });
    amuleto = vender(lojista, "Amuleto");
  });

  test.each<[Quantia, string, Partial<Moedas>, Partial<Moedas>]>([
    [emPo(12), "12 po", { po: 8 }, { po: 12 }],
    [emPo(18), "18 po", { po: 2 }, { po: 18 }],
    [emPo(2.5), "2 po e 5 pp", { po: 17, pp: 5 }, { po: 2, pp: 5 }],
    [emPo(0), "0 po", { po: 20 }, {}],
  ])("vale no lugar do total, para baixo, para cima e até zero: %j", (valorFinal, valor, dela, dele) => {
    const compra = { de: lojista, para: ana, linhas: { [espada]: 1 }, valorFinal };
    expect(previa(compra)).toMatchObject({ total: "15 po", valor, recusa: null });
    expect(comprar(compra)).toEqual(feito);
    expect([moedas(ana), moedas(lojista)]).toEqual([dela, dele]);
    expect(itens(ana)).toEqual([["Espada Longa", 1]]);
  });

  test("de graça não há moedas a entregar nem troco", () => {
    expect(previa({ de: lojista, para: ana, linhas: { [espada]: 1 }, valorFinal: emPo(0) })).toMatchObject({
      paga: null,
      troco: null,
    });
  });

  test("um preço que já é zero não pede nada", () => {
    const brinde = vender(lojista, "Brinde", { preco: emPo(0) });
    expect(previa({ de: lojista, para: ana, linhas: { [brinde]: 1 } })).toMatchObject({ total: "0 po", semPreco: [] });
    expect(comprar({ de: lojista, para: ana, linhas: { [brinde]: 1 } })).toEqual(feito);
    expect(moedas(ana)).toEqual({ po: 20 });
  });

  test("é preciso se um item não tem preço, e então zero também serve", () => {
    const compra = { de: lojista, para: ana, linhas: { [espada]: 1, [amuleto]: 1 } };
    const semPreco = { total: null, semPreco: ["Amuleto"], valor: null, paga: null };
    expect(previa(compra)).toMatchObject({ ...semPreco, recusa: "Falta o preço de “Amuleto”: diga o valor final." });
    naoCompra(compra, "Falta o preço de “Amuleto”");
    naoCompra({ ...compra, valorFinal: null }, "Falta o preço de “Amuleto”");
    expect(previa({ ...compra, valorFinal: emPo(16) })).toMatchObject({ total: null, valor: "16 po", recusa: null });
    expect(comprar({ ...compra, valorFinal: emPo(0) })).toEqual(feito);
    expect([moedas(ana), itens(ana).length]).toEqual([{ po: 20 }, 2]);
  });

  test("que não serve é recusado", () => {
    for (const valorFinal of [emPo(-1), emPo(Number.NaN), emPc(0.5), emPo(1.005), emPo(Infinity)]) {
      naoCompra({ de: lojista, para: ana, linhas: { [espada]: 1 }, valorFinal }, "O valor final deve ser");
    }
  });
});

/** A ação recusa com o que a prévia diz, e nada muda em ninguém. */
function naoCompra(compra: Compra, mensagem: string): void {
  const todos = () => [
    ...regras.consultas.personagens().map(({ id }) => regras.consultas.personagem(id)),
    inventario(GRUPO),
  ];
  const antes = todos();
  const { recusa: motivo } = previa(compra);
  expect(motivo).toContain(mensagem);
  expect(comprar(compra)).toMatchObject({ ok: false, erro: { mensagem: motivo } });
  expect(todos()).toEqual(antes);
}

describe("uma compra recusada não muda nada", () => {
  let lojista: string;
  let ana: string;
  let espada: string;
  beforeEach(() => {
    [lojista, ana] = [criarLojista({ po: 1 }), criarPc({ po: 14, pp: 9, pc: 9 })];
    espada = vender(lojista, ESPADA, { quantidade: 2 });
  });

  test("se faltar dinheiro, e diz quanto falta, também em disco", async () => {
    const compra = { de: lojista, para: ana, linhas: { [espada]: 1 } };
    // 15 po menos 14 po, 9 pp e 9 pc.
    expect(previa(compra)).toMatchObject({ total: "15 po", falta: "1 pc", paga: null, troco: null });
    naoCompra(compra, "Dinheiro insuficiente: falta o valor de 1 pc.");
    naoCompra({ ...compra, linhas: { [espada]: 2 } }, "falta o valor de 15 po e 1 pc.");
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
    await reabrir();
    expect([itens(ana), moedas(ana)]).toEqual([[], { po: 14, pp: 9, pc: 9 }]);
    expect([itens(lojista), moedas(lojista)]).toEqual([[["Espada Longa", 2]], { po: 1 }]);
    pagarCom(ana, { pc: 10 });
    expect(comprar(compra)).toEqual(feito);
    expect([moedas(ana), moedas(lojista)]).toEqual([{}, { po: 15, pp: 9, pc: 10 }]);
  });

  test("com um item que não está À venda, mesmo com outro que está, ou que não está mais lá", () => {
    const adaga = por(lojista, "equipamento:dagger");
    naoCompra({ de: lojista, para: ana, linhas: { [adaga]: 1 }, valorFinal: emPo(0) }, "“Adaga” não está À venda.");
    naoCompra({ de: lojista, para: ana, linhas: { [espada]: 1, [adaga]: 1 }, valorFinal: emPo(1) }, "À venda");
    naoCompra({ de: lojista, para: ana, linhas: { sumiu: 1 } }, "Este item não está mais no inventário.");
    const doGrupo = por(GRUPO, "Coroa");
    naoCompra({ de: GRUPO, para: ana, linhas: { [doGrupo]: 1 }, valorFinal: emPo(1) }, "À venda");
  });

  test("sem nada marcado, mesmo com um valor", () => {
    naoCompra({ de: lojista, para: ana, linhas: {}, valorFinal: emPo(1) }, "Marque o que comprar.");
  });

  test("de si mesmo", () => {
    naoCompra({ de: lojista, para: lojista, linhas: { [espada]: 1 } }, "Escolha outro Inventário");
  });

  test("com uma quantidade que não serve ou maior que a que há", () => {
    for (const quantidade of [0, -1, 1.5, Number.NaN, 3]) {
      const compra = { de: lojista, para: ana, linhas: { [espada]: quantidade }, valorFinal: emPo(1) };
      naoCompra(compra, "deve ser um número inteiro de 1 a 2.");
    }
  });

  test("se quem compra ficasse com mais que o limite de um item", () => {
    const flechas = vender(lojista, FLECHAS, { semLimite: true });
    por(ana, FLECHAS, { quantidade: 99_990 });
    const linhas = { [flechas]: 10 };
    naoCompra({ de: lojista, para: ana, linhas, valorFinal: emPo(1) }, "O destino já tem 99.990");
  });

  test("se um dos dois não existe mais", () => {
    const linhas = { [espada]: 1 };
    naoCompra({ de: "ninguém", para: ana, linhas }, "Este Personagem não existe mais.");
    naoCompra({ de: lojista, para: "ninguém", linhas }, "Este Personagem não existe mais.");
  });

  test("com números grandes demais para contar", () => {
    const enorme = vender(lojista, "Reino", { preco: emPc(Number.MAX_SAFE_INTEGER), quantidade: 99_999 });
    const compra = { de: lojista, para: ana, linhas: { [enorme]: 99_999 } };
    expect(previa(compra)).toMatchObject({ total: null, semPreco: [], valor: null });
    naoCompra(compra, "O total é grande demais: diga o valor final.");
    naoCompra({ ...compra, valorFinal: emPc(Number.MAX_SAFE_INTEGER) }, "O valor final deve ser");
    // O que o Mestre diz não depende do total.
    expect(previa({ ...compra, valorFinal: emPo(1) })).toMatchObject({ valor: "1 po", recusa: null });
    pagarCom(lojista, { po: Number.MAX_SAFE_INTEGER });
    naoCompra({ ...compra, valorFinal: emPo(1) }, "Quem vende não pode guardar tantas moedas.");
    // Nem de passagem: trocar 1 po para dar o troco não pode sumir com outra.
    pagarCom(ana, { po: 2, pp: 0, pc: 0 });
    naoCompra({ ...compra, valorFinal: emPp(15) }, "Quem vende não pode guardar tantas moedas.");
  });
});

describe("as moedas do pagamento", () => {
  const valores: Moedas = { pc: 1, pp: 10, pe: 50, po: 100, pl: 1000 };
  const emOrdem = Object.keys(valores) as (keyof Moedas)[];
  const todas = (algumas: Partial<Moedas>): Moedas => ({ pc: 0, pp: 0, pe: 0, po: 0, pl: 0, ...algumas });
  const valorDe = (moedas: Partial<Moedas>) =>
    emOrdem.reduce((soma, moeda) => soma + (moedas[moeda] ?? 0) * valores[moeda], 0);
  /** De um texto como "1 po e 5 pp". */
  const lerValor = (escrito: string | null) =>
    [...(escrito ?? "").matchAll(/([\d.]+) (p\w)/g)].reduce(
      (soma, [, quantas, moeda]) => soma + Number(quantas!.replaceAll(".", "")) * valores[moeda as keyof Moedas],
      0,
    );

  function cobrar(dela: Partial<Moedas>, dele: Partial<Moedas>, preco: number) {
    const [lojista, ana] = [criarLojista(todas(dele)), criarPc(todas(dela))];
    return { lojista, ana, compra: { de: lojista, para: ana, linhas: { [vender(lojista, "Vela")]: 1 }, valorFinal: emPc(preco) } };
  }

  test.each<[string, Partial<Moedas>, number, string, string | null, Partial<Moedas>]>([
    ["o valor exato, mesmo com uma moeda maior à mão", { po: 3, pp: 5 }, 50, "5 pp", null, { po: 3 }],
    ["o exato com as moedas que há, inclusive electro", { po: 1, pe: 1, pp: 3 }, 80, "1 pe e 3 pp", null, { po: 1 }],
    ["o mínimo a mais: 1 pe, e não 1 po", { po: 1, pe: 1 }, 30, "1 pe", "2 pp", { po: 1, pp: 2 }],
    ["o mínimo a mais com várias moedas", { po: 2, pp: 4 }, 215, "2 po e 2 pp", "5 pc", { pp: 2, pc: 5 }],
    ["platina, só se precisar, com o troco em po e pp", { pl: 2, pp: 1 }, 150, "1 pl", "8 po e 5 pp", { pl: 1, po: 8, pp: 6 }],
    ["cobre que não ajuda fica", { po: 1, pc: 7 }, 95, "1 po", "5 pc", { pc: 12 }],
    ["tudo o que tem", { po: 1, pp: 2, pc: 3 }, 123, "1 po, 2 pp e 3 pc", null, {}],
  ])("%s", (_, dela, preco, paga, troco, fica) => {
    const { ana, lojista, compra } = cobrar(dela, {}, preco);
    expect(previa(compra)).toMatchObject({ paga, troco });
    expect(comprar(compra)).toEqual(feito);
    expect(moedas(ana)).toEqual(fica);
    expect(valorDe(moedas(lojista)!)).toBe(preco);
  });

  test.each<[string, Partial<Moedas>, Partial<Moedas>]>([
    ["dá as que tem", { pp: 5, pe: 2 }, { po: 1, pe: 2 }],
    ["sem miúdas, troca a que recebeu", {}, { pp: 5 }],
    ["com parte delas, dá estas e troca só para o resto", { pp: 2, pl: 1 }, { pl: 1, pp: 7 }],
    ["com uma que vale o que falta, entrega esta", { pe: 1, pl: 1 }, { pl: 1, po: 1 }],
  ])("o troco de quem vende, que nunca impede a compra: %s", (_, dele, fica) => {
    // Paga 1 po por algo de 5 pp: o troco é 5 pp.
    const { ana, lojista, compra } = cobrar({ po: 1 }, dele, 50);
    expect(comprar(compra)).toEqual(feito);
    expect([moedas(ana), moedas(lojista)]).toEqual([{ pp: 5 }, fica]);
  });

  test("em muitos casos, o valor passa exato, com o mínimo a mais, sem moeda negativa, partida ou rara a mais", () => {
    // Sorteio que se repete sempre igual.
    let semente = 6;
    const ate = (maximo: number) => {
      semente = (semente * 48271) % 2147483647;
      return semente % (maximo + 1);
    };
    const bolsa = (): Moedas => ({ pc: ate(12), pp: ate(11), pe: ate(2), po: ate(4), pl: ate(1) });
    /** O menor valor que as moedas somam sem ficar abaixo do preço, tentando todas as combinações. */
    const menorBastante = (moedas: Moedas, preco: number) => {
      let somas = new Set([0]);
      for (const moeda of emOrdem) {
        const novas = new Set<number>();
        for (const soma of somas) for (let n = 0; n <= moedas[moeda]; n++) novas.add(soma + n * valores[moeda]);
        somas = novas;
      }
      return Math.min(...[...somas].filter((soma) => soma >= preco));
    };
    const { ana, lojista, compra } = cobrar({}, {}, 0);
    const vela = Object.keys(compra.linhas)[0]!;
    expect(regras.acoes.alterarNoInventario(lojista, vela, { semLimite: true })).toEqual(feito);
    const vistos = { exato: 0, troco: 0, falta: 0 };
    for (let vez = 0; vez < 1500; vez++) {
      const [dela, dele, preco] = [bolsa(), bolsa(), ate(1600)];
      pagarCom(ana, dela);
      pagarCom(lojista, dele);
      const tentativa = { ...compra, valorFinal: emPc(preco) };
      const dito = previa(tentativa);
      const caso = JSON.stringify({ dela, dele, preco });
      const ok = comprar(tentativa).ok;
      const [depoisDela, depoisDele] = [todas(moedas(ana)!), todas(moedas(lojista)!)];
      if (valorDe(dela) < preco) {
        expect([ok, lerValor(dito.falta)], caso).toEqual([false, preco - valorDe(dela)]);
        expect([depoisDela, depoisDele], caso).toEqual([dela, dele]);
        vistos.falta++;
        continue;
      }
      const entregue = menorBastante(dela, preco);
      expect([ok, dito.falta], caso).toEqual([true, null]);
      expect([lerValor(dito.paga), lerValor(dito.troco)], caso).toEqual([entregue, entregue - preco]);
      expect(valorDe(depoisDela), caso).toBe(valorDe(dela) - preco);
      expect(valorDe(depoisDele), caso).toBe(valorDe(dele) + preco);
      for (const quantas of [...Object.values(depoisDela), ...Object.values(depoisDele)]) {
        expect(Number.isInteger(quantas) && quantas >= 0, caso).toBe(true);
      }
      expect(depoisDela.pe <= dela.pe && depoisDela.pl <= dela.pl, caso).toBe(true);
      if (entregue === preco) {
        expect(emOrdem.every((moeda) => depoisDela[moeda] <= dela[moeda]), caso).toBe(true);
        vistos.exato++;
      } else vistos.troco++;
    }
    expect(Math.min(...Object.values(vistos))).toBeGreaterThan(100);
  });
});

describe("desfazer uma compra", () => {
  const desfazer = () => regras.acoes.desfazerTransferencia();
  const tudo = (id: string) => [inventario(id), regras.consultas.precosDeVenda(id)];

  test("devolve os itens com o preço e o sem limite, e o dinheiro nas mesmas moedas", () => {
    const [lojista, ana] = [criarLojista({ pp: 2 }), criarPc({ pl: 1, pc: 3 })];
    const espada = vender(lojista, ESPADA, { preco: emPo(3) });
    const flechas = vender(lojista, FLECHAS, { semLimite: true });
    por(ana, FLECHAS, { quantidade: 3 });
    for (const para of [ana, GRUPO]) {
      pagarCom(GRUPO, { pl: 1 });
      const antes = [tudo(lojista), tudo(para)];
      const compra = { de: lojista, para, linhas: { [espada]: 1, [flechas]: 2 } };
      expect(comprar(compra)).toEqual(feito);
      expect([tudo(lojista), tudo(para)]).not.toEqual(antes);
      expect(regras.consultas.transferenciaADesfazer()).toEqual({ de: lojista, para });
      expect(desfazer()).toEqual(feito);
      expect([tudo(lojista), tudo(para)]).toEqual(antes);
      expect(regras.consultas.transferenciaADesfazer()).toBeNull();
    }
  });

  test("não dá mais se o dinheiro mudou depois; uma compra recusada não atrapalha", () => {
    const [lojista, ana] = [criarLojista(), criarPc({ po: 2 })];
    const flechas = vender(lojista, FLECHAS, { quantidade: 5 });
    const compra = { de: lojista, para: ana, linhas: { [flechas]: 1 } };
    expect(comprar(compra)).toEqual(feito);
    naoCompra({ ...compra, linhas: { [flechas]: 2 } }, "Dinheiro insuficiente");
    expect(regras.consultas.transferenciaADesfazer()).not.toBeNull();
    pagarCom(ana, { po: 7 });
    expect(regras.consultas.transferenciaADesfazer()).toBeNull();
    expect(desfazer()).toMatchObject({ ok: false });
  });
});

describe("uma queda na compra do grupo, que fica em outro arquivo", () => {
  /** O que ficou em disco para outro uso do app. */
  async function noDisco(lojista: string) {
    await reabrir();
    return { lojista: [itens(lojista), moedas(lojista)], grupo: [itens(GRUPO), moedas(GRUPO)] };
  }
  const espada = ["Espada Longa", 1];
  const antes = { lojista: [[espada], { pp: 1 }], grupo: [[], { po: 20 }] };
  const depois = { lojista: [[], { po: 15, pp: 1 }], grupo: [[espada], { po: 5 }] };

  async function preparar(): Promise<Compra> {
    const lojista = criarLojista({ pp: 1 });
    pagarCom(GRUPO, { po: 20 });
    const compra = { de: lojista, para: GRUPO, linhas: { [vender(lojista, ESPADA)]: 1 } };
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
    return compra;
  }

  test.each([
    [0, antes],
    // O item está nos dois, e o grupo já pagou: nada some.
    [1, { lojista: antes.lojista, grupo: depois.grupo }],
    [2, depois],
  ])("na gravação %i, o item nunca some", async (queda, esperado) => {
    const compra = await preparar();
    disco.falharNaMudanca(queda, "sempre");
    expect(comprar(compra)).toEqual(feito);
    const salvou = await regras.acoes.salvarPendencias();
    expect(salvou.ok).toBe(!disco.normalizarMudancas());
    expect(await noDisco(compra.de)).toEqual(esperado);
  });

  test.each([
    [0, depois],
    // Ao desfazer, quem vendeu recebe o item de volta antes de o grupo ficar sem ele.
    [1, { lojista: antes.lojista, grupo: depois.grupo }],
    [2, antes],
  ])("ao desfazer, na gravação %i, também não", async (queda, esperado) => {
    const compra = await preparar();
    expect(comprar(compra)).toEqual(feito);
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
    disco.falharNaMudanca(queda, "sempre");
    expect(regras.acoes.desfazerTransferencia()).toEqual(feito);
    const salvou = await regras.acoes.salvarPendencias();
    expect(salvou.ok).toBe(!disco.normalizarMudancas());
    expect(await noDisco(compra.de)).toEqual(esperado);
  });
});

test("sem ninguém escolhido para comprar, a prévia já diz o total", () => {
  const lojista = criarLojista();
  const espada = vender(lojista, ESPADA, { quantidade: 2 });
  expect(previa({ de: lojista, para: "", linhas: { [espada]: 2 } })).toMatchObject({
    total: "30 po",
    valor: "30 po",
    falta: null,
    paga: null,
    troco: null,
  });
});

test("sem nenhuma Campanha aberta, não há o que comprar", async () => {
  await regras.acoes.fecharCampanha();
  expect(comprar({ de: "bildrath", para: GRUPO, linhas: { espada: 1 } })).toMatchObject({
    ok: false,
    erro: { codigo: "nenhuma-campanha-aberta" },
  });
});

describe("quem é Lojista", () => {
  const ehLojista = (id: string) => regras.consultas.ehLojista(id);

  test("é o NPC de qualquer Ficha com algo À venda, até ficar sem nada", () => {
    for (const ficha of [{ tipo: "simples" }, { tipo: "completa" }] as const) {
      const npc = criar("Ismark", { tipo: "npc", ficha });
      expect(ehLojista(npc)).toBe(false);
      const deUso = por(npc, ESPADA);
      expect(ehLojista(npc)).toBe(false);
      expect(regras.acoes.alterarNoInventario(npc, deUso, { aVenda: true })).toEqual(feito);
      expect(ehLojista(npc)).toBe(true);
      expect(regras.acoes.alterarNoInventario(npc, deUso, { aVenda: false })).toEqual(feito);
      expect(ehLojista(npc)).toBe(false);
    }
  });

  test("não é um PC com algo À venda, nem o grupo", () => {
    const ana = criar("Ana");
    vender(ana, ESPADA);
    expect([ehLojista(ana), ehLojista(GRUPO)]).toEqual([false, false]);
  });

  test("deixa de ser ao vender o último item, e volta a ser ao desfazer a compra", () => {
    const [lojista, ana] = [criarLojista(), criarPc({ po: 20 })];
    const espada = vender(lojista, ESPADA);
    expect(comprar({ de: lojista, para: ana, linhas: { [espada]: 1 } })).toEqual(feito);
    expect(ehLojista(lojista)).toBe(false);
    expect(regras.acoes.desfazerTransferencia()).toEqual(feito);
    expect(ehLojista(lojista)).toBe(true);
  });

  test("não é quem foi excluído nem quem não existe", () => {
    const lojista = criarLojista();
    vender(lojista, ESPADA);
    expect(regras.acoes.excluir(lojista)).toEqual(feito);
    expect([ehLojista(lojista), ehLojista("ninguém")]).toEqual([false, false]);
    expect(regras.acoes.restaurar(lojista)).toEqual(feito);
    expect(ehLojista(lojista)).toBe(true);
  });
});
