import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import {
  INVENTARIO_DO_GRUPO,
  type InventarioDescrito,
  type ModuloDeRegras,
  type Moedas,
  type MudancaNoInventario,
  type NovoPersonagem,
  type Quantia,
  type ResultadoDaCriacao,
  type VendaALojista,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { paragrafo } from "./apoio-da-biblioteca";
import { cadastrar } from "./apoio-do-formulario";

const PASTA = "D:\\Mesas\\Barovia";
const GRUPO = INVENTARIO_DO_GRUPO;
/** Os preços do SRD: 1 po, 15 po e 5 pc. */
const FLECHAS = "equipamento:arrows";
const ESPADA = "equipamento:longsword";
const DARDO = "equipamento:dart";
/** Pode ser uma espada longa, mas não tem o preço dela. */
const ARMA_MAGICA = "item-magico:weapon-1-2-or-3";

const feito = { ok: true };

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

async function reabrir(): Promise<void> {
  regras = montarApp(disco, undefined, [JSON.stringify(srd)]);
  expect(await regras.acoes.iniciar()).toEqual(feito);
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
}

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  regras = montarApp(disco, undefined, [JSON.stringify(srd)]);
  expect(await regras.acoes.iniciar()).toEqual(feito);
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
function criarNpc(moedas?: Partial<Moedas>, nome = "Bildrath"): string {
  const id = criar(nome, { tipo: "npc", ficha: { tipo: "simples" } });
  if (moedas) porMoedas(id, moedas);
  return id;
}
const porMoedas = (id: string, moedas: Partial<Moedas>) =>
  expect(regras.acoes.alterarMoedas(id, moedas)).toEqual(feito);

/** Põe um item da Biblioteca ou, sem ":", só um nome, já com esta mudança, e devolve a linha dele. */
function por(id: string, qual: string, mudanca: MudancaNoInventario = {}): string {
  const novo = qual.includes(":") ? { item: qual } : { nome: qual };
  const linha = idDe(regras.acoes.acrescentarAoInventario(id, novo));
  expect(regras.acoes.alterarNoInventario(id, linha, mudanca)).toEqual(feito);
  return linha;
}
const emPo = (quantidade: number): Quantia => ({ quantidade, moeda: "po" });

const inventario = (id: string): InventarioDescrito =>
  id === GRUPO ? regras.consultas.inventarioDoGrupo() : regras.consultas.ficha(id)!.inventario;
const itens = (id: string) => inventario(id).itens.map(({ nome, quantidade }) => [nome, quantidade]);
/** Só as que ele tem; `null` se o dinheiro não é controlado. */
const moedas = (id: string): Partial<Moedas> | null => {
  const { controlaDinheiro, moedas } = inventario(id);
  const ha = moedas.filter(({ quantidade }) => quantidade > 0);
  return controlaDinheiro ? Object.fromEntries(ha.map(({ moeda, quantidade }) => [moeda, quantidade])) : null;
};
const vender = (venda: VendaALojista) => regras.acoes.vender(venda);
const previa = (venda: VendaALojista) => regras.consultas.previaDaVenda(venda);

describe("vender", () => {
  test("por metade do preço da Biblioteca, com troco, como a prévia diz", async () => {
    const [ana, lojista] = [criar("Ana"), criarNpc({ po: 20 })];
    const espada = por(ana, ESPADA, { quantidade: 3 });
    const venda = { de: ana, para: lojista, linhas: { [espada]: 1 } };
    expect(previa(venda)).toEqual({
      total: "7 po e 5 pp",
      semPreco: [],
      tem: "20 po",
      valor: "7 po e 5 pp",
      falta: null,
      paga: "8 po",
      troco: "5 pp",
      recusa: null,
    });
    expect(vender(venda)).toEqual(feito);
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
    await reabrir();
    expect([itens(ana), moedas(ana)]).toEqual([[["Espada Longa", 2]], { po: 7, pp: 5 }]);
    expect([itens(lojista), moedas(lojista)]).toEqual([[["Espada Longa", 1]], { po: 12, pp: 5 }]);
  });
});

/** A ação recusa com o que a prévia diz, e nada muda em ninguém. */
function naoVende(venda: VendaALojista, mensagem: string): void {
  const todos = () => [
    ...regras.consultas.personagens().map(({ id }) => regras.consultas.personagem(id)),
    inventario(GRUPO),
  ];
  const antes = todos();
  const { recusa } = previa(venda);
  expect(recusa).toContain(mensagem);
  expect(vender(venda)).toMatchObject({ ok: false, erro: { mensagem: recusa } });
  expect(todos()).toEqual(antes);
}

describe("quem vende e quem compra", () => {
  test("um PC ou o grupo vende a um NPC de qualquer Ficha, Lojista ou não", () => {
    const [lojista, completo] = [criarNpc({ po: 100 }), criar("Ismark", { tipo: "npc" })];
    por(lojista, FLECHAS, { aVenda: true });
    porMoedas(completo, { po: 100 });
    const ana = criar("Ana");
    for (const de of [ana, GRUPO]) {
      const flechas = por(de, FLECHAS, { quantidade: 10 });
      for (const para of [lojista, completo]) {
        expect(vender({ de, para, linhas: { [flechas]: 4 } })).toEqual(feito);
      }
      // 2 vezes 4 × 1 po ÷ 2.
      expect([itens(de), moedas(de)]).toEqual([[["Flechas (20)", 2]], { po: 4 }]);
    }
    // As que ele tem À venda não se misturam com as que chegam.
    expect([itens(lojista), moedas(lojista)]).toEqual([
      [
        ["Flechas (20)", 1],
        ["Flechas (20)", 8],
      ],
      { po: 96 },
    ]);
    expect([itens(completo), moedas(completo)]).toEqual([[["Flechas (20)", 8]], { po: 96 }]);
  });

  test("um NPC não vende assim, e um PC ou o grupo não compra", () => {
    const [ana, bram, lojista] = [criar("Ana"), criar("Bram"), criarNpc()];
    const linhas = { [por(ana, ESPADA)]: 1 };
    naoVende({ de: ana, para: bram, linhas }, "Quem compra deve ser um NPC.");
    naoVende({ de: ana, para: GRUPO, linhas }, "Quem compra deve ser um NPC.");
    const dele = { [por(lojista, ESPADA, { aVenda: true })]: 1 };
    const outro = criarNpc({}, "Arasek");
    naoVende({ de: lojista, para: outro, linhas: dele }, "Quem vende deve ser um PC ou o grupo.");
  });

  test("os NPCs a escolher vêm com os Lojistas antes, cada parte em ordem alfabética", () => {
    expect(regras.consultas.compradoresDaVenda()).toEqual([]);
    const vendeAlgo = criar("Ana");
    por(vendeAlgo, ESPADA, { aVenda: true });
    const [zuleika, arasek, bildrath] = ["Zuleika", "Arasek", "Bildrath"].map((nome) => criarNpc({}, nome));
    for (const id of [zuleika!, bildrath!]) por(id, FLECHAS, { aVenda: true });
    por(arasek!, FLECHAS);
    expect(regras.consultas.compradoresDaVenda()).toEqual([
      { id: bildrath, nome: "Bildrath", lojista: true },
      { id: zuleika, nome: "Zuleika", lojista: true },
      { id: arasek, nome: "Arasek", lojista: false },
    ]);
  });
});

test("sem nada marcado, não há o que vender", () => {
  naoVende({ de: criar("Ana"), para: criarNpc(), linhas: {}, valorFinal: emPo(1) }, "Marque o que vender.");
});

test("o preço de cada item na Biblioteca, sem ajuste nem preço do Mestre, À venda ou não", () => {
  const ana = criar("Ana");
  expect(regras.acoes.alterarPersonagem(ana, { ajusteDePrecos: 100 })).toEqual(feito);
  const espada = por(ana, ESPADA, { aVenda: true, preco: emPo(99) });
  const dardo = por(ana, DARDO, { quantidade: 3 });
  const amuleto = por(ana, "Amuleto");
  expect(regras.consultas.precosNaBiblioteca(ana)).toEqual({ [espada]: "15 po", [dardo]: "5 pc", [amuleto]: null });
  expect(regras.consultas.precosNaBiblioteca("ninguém")).toEqual({});
});

describe("o valor sugerido", () => {
  let ana: string;
  let lojista: string;
  beforeEach(() => {
    [ana, lojista] = [criar("Ana"), criarNpc()];
  });

  test("diz de onde vem", () => {
    expect(regras.consultas.regraDaVenda()).toMatch(/Livro do Jogador, página 146: metade do preço/);
  });

  test.each([
    // Um dardo custa 5 pc: 2,5 pc, 5 pc e 7,5 pc.
    [1, "2 pc"],
    [2, "5 pc"],
    [3, "7 pc"],
  ])("a metade é de todos os %i dardos juntos e desce à peça de cobre", (quantidade, total) => {
    const dardos = por(ana, DARDO, { quantidade: 3 });
    expect(previa({ de: ana, para: lojista, linhas: { [dardos]: quantidade } })).toMatchObject({ total, recusa: null });
  });

  test("cada linha é arredondada por si", () => {
    const linhas = { [por(ana, DARDO)]: 1, [por(ana, DARDO, { equipado: true })]: 1 };
    expect(previa({ de: ana, para: lojista, linhas })).toMatchObject({ total: "4 pc" });
  });

  test("de algo de 1 pc é zero, um valor conhecido, e duas unidades dão 1 pc", () => {
    const dados = { categoria: "equipamento", preco: { quantidade: 1, moeda: "pc" } };
    const vela = { nome: "Vela", texto: [paragrafo("Ilumina.")], dados };
    const velas = por(ana, idDe(cadastrar(regras, "equipamento", vela)), { quantidade: 3 });
    const venda = { de: ana, para: lojista, linhas: { [velas]: 1 } };
    expect(previa(venda)).toMatchObject({ total: "0 po", semPreco: [], valor: "0 po", recusa: null });
    expect(vender(venda)).toEqual(feito);
    expect(previa({ ...venda, linhas: { [velas]: 2 } })).toMatchObject({ total: "1 pc" });
  });

  test("não conta o ajuste do Lojista, nem o de quem vende, nem o preço do Mestre", () => {
    for (const id of [ana, lojista]) {
      expect(regras.acoes.alterarPersonagem(id, { ajusteDePrecos: 100 })).toEqual(feito);
    }
    por(lojista, ESPADA, { aVenda: true, preco: emPo(50) });
    const linhas = { [por(ana, ESPADA, { aVenda: true, preco: emPo(80) })]: 1 };
    expect(previa({ de: ana, para: lojista, linhas })).toMatchObject({ total: "7 po e 5 pp" });
  });
});

describe("o valor final da venda", () => {
  test.each<[number, string, Partial<Moedas>]>([
    [5, "5 po", { po: 5 }],
    [15, "15 po", { po: 15 }],
    [0, "0 po", {}],
  ])("vale no lugar do sugerido, para baixo, para cima e até zero: %i po", (final, valor, dela) => {
    const [ana, lojista] = [criar("Ana"), criarNpc({ po: 20 })];
    const venda = { de: ana, para: lojista, linhas: { [por(ana, ESPADA)]: 1 }, valorFinal: emPo(final) };
    expect(previa(venda)).toMatchObject({ total: "7 po e 5 pp", valor, recusa: null });
    expect(vender(venda)).toEqual(feito);
    expect([moedas(ana), moedas(lojista)]).toEqual([dela, { po: 20 - final }]);
  });

  test.each([
    ["Amuleto", "Amuleto"],
    [ARMA_MAGICA, "Arma"],
  ])("é preciso para o que não tem preço, e zero só vale se dito: %s", (qual, nome) => {
    const [ana, lojista] = [criar("Ana"), criarNpc({ po: 9 })];
    const semPreco = por(ana, qual, qual === ARMA_MAGICA ? { base: ESPADA } : {});
    const venda = { de: ana, para: lojista, linhas: { [semPreco]: 1, [por(ana, ESPADA)]: 1 } };
    expect(previa(venda)).toMatchObject({ total: null, valor: null, semPreco: [expect.stringContaining(nome)] });
    naoVende(venda, "diga o valor final.");
    expect(vender({ ...venda, valorFinal: emPo(0) })).toEqual(feito);
    expect([itens(lojista).length, moedas(lojista), moedas(ana)]).toEqual([2, { po: 9 }, {}]);
  });

  test("que não serve é recusado", () => {
    const [ana, lojista] = [criar("Ana"), criarNpc()];
    const linhas = { [por(ana, ESPADA)]: 1 };
    naoVende({ de: ana, para: lojista, linhas, valorFinal: emPo(-1) }, "O valor final deve ser");
  });
});

describe("o dinheiro do Lojista", () => {
  test("controlado, só paga o que tem: diz quanto falta e nada muda, nem em disco", async () => {
    const [ana, lojista] = [criar("Ana"), criarNpc({ po: 7, pp: 4 })];
    porMoedas(ana, { pc: 3 });
    const venda = { de: ana, para: lojista, linhas: { [por(ana, ESPADA)]: 1 } };
    // 7 po e 5 pp menos 7 po e 4 pp.
    expect(previa(venda)).toMatchObject({ tem: "7 po e 4 pp", falta: "1 pp", paga: null, troco: null });
    naoVende(venda, "Dinheiro insuficiente: falta o valor de 1 pp.");
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
    await reabrir();
    expect([itens(ana), moedas(ana)]).toEqual([[["Espada Longa", 1]], { pc: 3 }]);
    expect([itens(lojista), moedas(lojista)]).toEqual([[], { po: 7, pp: 4 }]);
    // Por menos, ele paga.
    expect(vender({ ...venda, valorFinal: emPo(7) })).toEqual(feito);
    expect([moedas(ana), moedas(lojista)]).toEqual([{ po: 7, pc: 3 }, { pp: 4 }]);
  });

  test("não controlado, sempre paga, e nada é descontado", () => {
    const [ana, lojista] = [criar("Ana"), criarNpc()];
    const venda = { de: ana, para: lojista, linhas: { [por(ana, ESPADA)]: 1 }, valorFinal: emPo(5000) };
    expect(previa(venda)).toMatchObject({ tem: null, falta: null, paga: null, recusa: null });
    expect(vender(venda)).toEqual(feito);
    expect([moedas(ana), moedas(lojista)]).toEqual([{ po: 5000 }, null]);
  });
});

test("o que chega ao Lojista está fora de venda e desequipado", () => {
  const [ana, lojista] = [criar("Ana"), criarNpc()];
  const espada = por(ana, ESPADA, { aVenda: true, preco: emPo(80), equipado: true });
  expect(vender({ de: ana, para: lojista, linhas: { [espada]: 1 } })).toEqual(feito);
  expect(inventario(lojista).itens).toMatchObject([{ nome: "Espada Longa", aVenda: false, equipado: false }]);
  expect(regras.consultas.precosDeVenda(lojista)).toEqual({});
});

test("o que um PC tem sem limite não diminui ao ser vendido, e chega com quantidade certa", () => {
  const [ana, lojista] = [criar("Ana"), criarNpc()];
  const flechas = por(ana, FLECHAS, { quantidade: 2, aVenda: true, semLimite: true });
  expect(vender({ de: ana, para: lojista, linhas: { [flechas]: 7 } })).toEqual(feito);
  expect(inventario(ana).itens).toMatchObject([{ id: flechas, quantidade: 2, semLimite: true }]);
  expect(inventario(lojista).itens).toMatchObject([{ quantidade: 7, semLimite: false }]);
  expect(moedas(ana)).toEqual({ po: 3, pp: 5 });
});

describe("desfazer uma venda", () => {
  test("devolve itens e dinheiro, de um PC e do grupo, e só enquanto nada mudou", () => {
    const [ana, lojista] = [criar("Ana"), criarNpc({ pl: 1 })];
    const tudo = (id: string) => [inventario(id), regras.consultas.precosDeVenda(id)];
    for (const de of [ana, GRUPO]) {
      const espada = por(de, ESPADA, de === ana ? { equipado: true, aVenda: true, preco: emPo(3) } : {});
      const flechas = por(de, FLECHAS, { quantidade: 5 });
      porMoedas(de, { pe: 1 });
      const antes = [tudo(de), tudo(lojista)];
      const venda = { de, para: lojista, linhas: { [espada]: 1, [flechas]: 2 } };
      expect(vender(venda)).toEqual(feito);
      expect(regras.consultas.transferenciaADesfazer()).toEqual({ de, para: lojista });
      expect(regras.acoes.desfazerTransferencia()).toEqual(feito);
      expect([tudo(de), tudo(lojista)]).toEqual(antes);
      expect(vender(venda)).toEqual(feito);
      porMoedas(lojista, { pc: 1 });
      expect(regras.consultas.transferenciaADesfazer()).toBeNull();
      expect(regras.acoes.desfazerTransferencia()).toMatchObject({ ok: false });
      porMoedas(lojista, { pl: 1, po: 0, pp: 0, pc: 0 });
    }
  });
});

describe("uma queda na venda do grupo, que fica em outro arquivo", () => {
  const espada = ["Espada Longa", 1];
  const antes = { grupo: [[espada], { pp: 1 }], lojista: [[], { po: 20 }] };
  const depois = { grupo: [[], { po: 7, pp: 6 }], lojista: [[espada], { po: 12, pp: 5 }] };
  // O item está nos dois, e o Lojista já pagou: nada some.
  const noMeio = { grupo: antes.grupo, lojista: depois.lojista };

  async function preparar(): Promise<VendaALojista> {
    const lojista = criarNpc({ po: 20 });
    porMoedas(GRUPO, { pp: 1 });
    const venda = { de: GRUPO, para: lojista, linhas: { [por(GRUPO, ESPADA)]: 1 } };
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
    return venda;
  }

  async function cair(queda: number, mudar: () => unknown, lojista: string) {
    disco.falharNaMudanca(queda, "sempre");
    expect(mudar()).toEqual(feito);
    const salvou = await regras.acoes.salvarPendencias();
    expect(salvou.ok).toBe(!disco.normalizarMudancas());
    await reabrir();
    return { grupo: [itens(GRUPO), moedas(GRUPO)], lojista: [itens(lojista), moedas(lojista)] };
  }

  test.each([
    [0, antes],
    [1, noMeio],
    [2, depois],
  ])("na gravação %i, o item nunca some", async (queda, esperado) => {
    const venda = await preparar();
    expect(await cair(queda, () => vender(venda), venda.para)).toEqual(esperado);
  });

  test.each([
    [0, depois],
    // Ao desfazer, o grupo recebe o item de volta antes de o Lojista ficar sem ele.
    [1, noMeio],
    [2, antes],
  ])("ao desfazer, na gravação %i, também não", async (queda, esperado) => {
    const venda = await preparar();
    expect(vender(venda)).toEqual(feito);
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
    expect(await cair(queda, () => regras.acoes.desfazerTransferencia(), venda.para)).toEqual(esperado);
  });
});

test("sem ninguém escolhido para comprar, a prévia já diz o valor sugerido", () => {
  const ana = criar("Ana");
  expect(previa({ de: ana, para: "", linhas: { [por(ana, ESPADA)]: 1 } })).toMatchObject({
    total: "7 po e 5 pp",
    tem: null,
    falta: null,
  });
});

test("sem nenhuma Campanha aberta, não há o que vender", async () => {
  await regras.acoes.fecharCampanha();
  expect(vender({ de: GRUPO, para: "bildrath", linhas: { espada: 1 } })).toMatchObject({
    ok: false,
    erro: { codigo: "nenhuma-campanha-aberta" },
  });
});
