import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import {
  INVENTARIO_DO_GRUPO,
  type InventarioDescrito,
  type ModuloDeRegras,
  type Moedas,
  type MudancaNoInventario,
  type NovoPersonagem,
  type Resultado,
  type ResultadoDaCriacao,
  type Transferencia,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { fichaCompletaDe } from "./apoio-da-ficha";

const PASTA = "D:\\Mesas\\Barovia";
const GRUPO = INVENTARIO_DO_GRUPO;
/** Os preços do SRD: 1 po, 15 po, 2 pp e 5 pc. */
const FLECHAS = "equipamento:arrows";
const ESPADA = "equipamento:longsword";
const BORDAO = "equipamento:quarterstaff";
const DARDO = "equipamento:dart";
const ARMA_MAGICA = "item-magico:weapon-1-2-or-3";

const feito = { ok: true };
const recusa = (mensagem: string) => ({ ok: false, erro: { mensagem: expect.stringContaining(mensagem) } });

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

async function abrirApp(): Promise<void> {
  regras = montarApp(disco, undefined, [JSON.stringify(srd)]);
  expect(await regras.acoes.iniciar()).toEqual(feito);
}

async function reabrir(): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual(feito);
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

const criar = (novo: Partial<NovoPersonagem> = {}) =>
  idDe(regras.acoes.criarPersonagem({ tipo: "npc", nome: "Bildrath", ...novo }));
const criarSimples = () => criar({ ficha: { tipo: "simples" } });

/** Põe um item da Biblioteca ou, sem ":", só um nome, já com esta mudança, e devolve a linha dele. */
function por(id: string, qual: string, mudanca: MudancaNoInventario = {}): string {
  const linha = idDe(
    regras.acoes.acrescentarAoInventario(id, qual.includes(":") ? { item: qual } : { nome: qual }),
  );
  expect(alterar(id, linha, mudanca)).toEqual(feito);
  return linha;
}
const alterar = (id: string, linha: string, mudanca: MudancaNoInventario) =>
  regras.acoes.alterarNoInventario(id, linha, mudanca);
const ajustar = (id: string, ajusteDePrecos: number) =>
  regras.acoes.alterarPersonagem(id, { ajusteDePrecos });

const inventario = (id: string): InventarioDescrito =>
  id === GRUPO ? regras.consultas.inventarioDoGrupo() : regras.consultas.ficha(id)!.inventario;
const preco = (id: string, linha: string) => regras.consultas.precosDeVenda(id)[linha];
const escrito = (id: string, linha: string) => preco(id, linha)?.escrito;
/** Só as que há; `null` se o dinheiro não é controlado. */
const dinheiro = (id: string): Partial<Moedas> | null => {
  const { controlaDinheiro, moedas } = inventario(id);
  const ha = moedas.filter(({ quantidade }) => quantidade > 0);
  return controlaDinheiro ? Object.fromEntries(ha.map(({ moeda, quantidade }) => [moeda, quantidade])) : null;
};

describe("o que está À venda e por quanto", () => {
  test("só os itens marcados, com as duas Fichas; os outros continuam de uso próprio", async () => {
    const id = criarSimples();
    const [espada, flechas] = [por(id, ESPADA, { equipado: true }), por(id, FLECHAS, { aVenda: true })];
    const conferir = () => {
      expect(inventario(id).itens.map(({ id, aVenda }) => [id, aVenda])).toEqual([
        [espada, false],
        [flechas, true],
      ]);
      expect(Object.keys(regras.consultas.precosDeVenda(id))).toEqual([flechas]);
    };
    conferir();
    await reabrir();
    conferir();
    expect(regras.acoes.escolherFicha(id, { tipo: "completa" })).toEqual(feito);
    conferir();
    expect(alterar(id, flechas, { aVenda: false })).toEqual(feito);
    expect(regras.consultas.precosDeVenda(id)).toEqual({});
  });

  test("sem outro preço, vale o da Biblioteca, do item como é vendido, qualquer que seja a quantidade", () => {
    const id = criarSimples();
    const flechas = por(id, FLECHAS, { aVenda: true, quantidade: 7 });
    expect(preco(id, flechas)).toEqual({
      valor: 100,
      escrito: "1 po",
      definido: null,
      daBiblioteca: "1 po",
      sugerido: "1 po",
    });
    expect(escrito(id, por(id, DARDO, { aVenda: true }))).toBe("5 pc");
  });

  test("o ajuste geral vale para todos os preços da Biblioteca, e continua ao reabrir", async () => {
    const id = criarSimples();
    const [flechas, espada] = [por(id, FLECHAS, { aVenda: true }), por(id, ESPADA, { aVenda: true })];
    expect(ajustar(id, 20)).toEqual(feito);
    const conferir = () => {
      expect(preco(id, flechas)).toMatchObject({ valor: 120, escrito: "1 po e 2 pp", daBiblioteca: "1 po" });
      expect(preco(id, espada)).toMatchObject({ valor: 1800, escrito: "18 po", daBiblioteca: "15 po" });
      expect(regras.consultas.personagem(id)!.ajusteDePrecos).toBe(20);
    };
    conferir();
    await reabrir();
    conferir();
    expect(ajustar(id, -15)).toEqual(feito);
    expect([flechas, espada].map((linha) => escrito(id, linha))).toEqual(["8 pp e 5 pc", "12 po, 7 pp e 5 pc"]);
    expect(ajustar(id, 0)).toEqual(feito);
    expect(escrito(id, flechas)).toBe("1 po");
  });

  test.each([
    // [ajuste, o de 5 pc, o de 2 pp]
    [10, 6, 22], // 5,5: a metade sobe
    [9, 5, 22], // 5,45 e 21,8
    [-49, 3, 10], // 2,55 e 10,2
    [-89, 1, 2], // 0,55 e 2,2
    [-95, 1, 1], // 0,25 não vira de graça
    [-100, 0, 0],
    [1000, 55, 220],
  ])("com o ajuste de %i%, o preço é arredondado para a peça de cobre mais próxima", (ajuste, dardo, bordao) => {
    const id = criarSimples();
    const linhas = [por(id, DARDO, { aVenda: true }), por(id, BORDAO, { aVenda: true })];
    expect(ajustar(id, ajuste)).toEqual(feito);
    expect(linhas.map((linha) => preco(id, linha)!.valor)).toEqual([dardo, bordao]);
  });

  test("um ajuste que não serve é recusado, e nada muda", () => {
    const id = criarSimples();
    expect(ajustar(id, 20)).toEqual(feito);
    for (const ajuste of [-101, 1001, 2.5, Number.NaN]) {
      expect(ajustar(id, ajuste)).toMatchObject(recusa("número inteiro de -100 a 1.000"));
    }
    expect(regras.consultas.personagem(id)!.ajusteDePrecos).toBe(20);
  });

  test("o preço do Mestre vale no lugar do da Biblioteca, sem o ajuste, até ele o tirar", async () => {
    const id = criarSimples();
    const espada = por(id, ESPADA, { aVenda: true, preco: { quantidade: 12, moeda: "po" } });
    ajustar(id, 20);
    const definido = {
      valor: 1200,
      escrito: "12 po",
      definido: [
        { quantidade: 12, moeda: "po" },
        { quantidade: 120, moeda: "pp" },
        { quantidade: 1200, moeda: "pc" },
        { quantidade: 24, moeda: "pe" },
      ],
      daBiblioteca: "15 po",
      sugerido: "18 po",
    };
    expect(preco(id, espada)).toEqual(definido);
    await reabrir();
    expect(preco(id, espada)).toEqual(definido);
    expect(alterar(id, espada, { quantidade: 3 })).toEqual(feito);
    expect(preco(id, espada)).toEqual(definido);
    expect(alterar(id, espada, { preco: null })).toEqual(feito);
    expect(preco(id, espada)).toMatchObject({ valor: 1800, escrito: "18 po", definido: null });
  });

  test("ele é guardado na menor moeda, em número inteiro", async () => {
    const id = criarSimples();
    const precos: [MudancaNoInventario["preco"], number, string][] = [
      [{ quantidade: 7, moeda: "pc" }, 7, "7 pc"],
      [{ quantidade: 25, moeda: "pp" }, 250, "2 po e 5 pp"],
      [{ quantidade: 3, moeda: "pe" }, 150, "1 po e 5 pp"],
      [{ quantidade: 1234, moeda: "pl" }, 1_234_000, "12.340 po"],
      [{ quantidade: 0, moeda: "po" }, 0, "0 po"],
      [{ quantidade: 0.5, moeda: "po" }, 50, "5 pp"],
      [{ quantidade: 1.1, moeda: "po" }, 110, "1 po e 1 pp"],
    ];
    const linhas = precos.map(([preco]) => por(id, "Poção", { aVenda: true, preco: preco! }));
    expect(linhas.map((linha) => [preco(id, linha)!.valor, escrito(id, linha)])).toEqual(
      precos.map(([, valor, escrito]) => [valor, escrito]),
    );
    await regras.acoes.salvarPendencias();
    const [{ inventario: guardado }] = JSON.parse(disco.conteudo(PASTA, "personagens.json")!).personagens;
    expect(guardado.itens.map(({ venda }: any) => venda.preco)).toEqual([7, 250, 150, 1_234_000, 0, 50, 110]);
  });

  test("sem um na Biblioteca, falta o preço, e o item pode estar À venda assim mesmo", () => {
    const id = criarSimples();
    ajustar(id, 20);
    const falta = { valor: null, escrito: null, definido: null, daBiblioteca: null, sugerido: null };
    // O de uma espada mágica não é o de uma espada.
    const magica = por(id, ARMA_MAGICA, { base: ESPADA, aVenda: true });
    const poeira = por(id, "Poeira de osso", { aVenda: true });
    expect([magica, poeira].map((linha) => preco(id, linha))).toEqual([falta, falta]);
    expect(alterar(id, magica, { preco: { quantidade: 500, moeda: "po" } })).toEqual(feito);
    expect(preco(id, magica)).toMatchObject({ valor: 50_000, escrito: "500 po", sugerido: null });
  });

  test("um preço que não serve, ou de um item que não está À venda, é recusado, e nada muda", () => {
    const id = criarSimples();
    const [espada, flechas] = [por(id, ESPADA, { aVenda: true }), por(id, FLECHAS)];
    const antes = regras.consultas.personagem(id);
    for (const quantidade of [-1, 0.005, Number.NaN, Number.MAX_SAFE_INTEGER]) {
      expect(alterar(id, espada, { preco: { quantidade, moeda: "po" } })).toMatchObject(
        recusa("O preço deve ser um número a partir de 0"),
      );
    }
    const preco = { quantidade: 1, moeda: "po" } as const;
    expect(alterar(id, flechas, { preco })).toMatchObject(recusa("À venda"));
    expect(alterar(id, espada, { aVenda: false, preco })).toMatchObject(recusa("À venda"));
    expect(alterar(id, flechas, { semLimite: true })).toMatchObject(recusa("À venda"));
    expect(regras.consultas.personagem(id)).toEqual(antes);
  });

  test("um PC também pode oferecer itens; o grupo, não", () => {
    const pc = criar({ tipo: "pc" });
    expect(escrito(pc, por(pc, FLECHAS, { aVenda: true }))).toBe("1 po");
    const doGrupo = por(GRUPO, FLECHAS);
    expect(alterar(GRUPO, doGrupo, { aVenda: true })).toMatchObject(recusa("Só um Personagem"));
    expect(alterar(GRUPO, doGrupo, { semLimite: true })).toMatchObject(recusa("À venda"));
    expect(alterar(GRUPO, doGrupo, { aVenda: false })).toEqual(feito);
    expect(regras.consultas.precosDeVenda(GRUPO)).toEqual({});
  });
});

describe("um item À venda sem limite de quantidade", () => {
  test("fica assim ao reabrir, até deixar de estar À venda, e a quantidade de antes volta", async () => {
    const id = criarSimples();
    const flechas = por(id, FLECHAS, { quantidade: 5, aVenda: true, semLimite: true });
    await reabrir();
    expect(inventario(id).itens).toMatchObject([{ id: flechas, aVenda: true, semLimite: true }]);
    expect(alterar(id, flechas, { preco: { quantidade: 2, moeda: "po" } })).toEqual(feito);
    expect(inventario(id).itens[0]!.semLimite).toBe(true);
    expect(alterar(id, flechas, { semLimite: false })).toEqual(feito);
    expect(inventario(id).itens[0]).toMatchObject({ aVenda: true, semLimite: false, quantidade: 5 });
    expect(escrito(id, flechas)).toBe("2 po");
    alterar(id, flechas, { semLimite: true });
    expect(alterar(id, flechas, { aVenda: false })).toEqual(feito);
    expect(inventario(id).itens[0]).toMatchObject({ aVenda: false, semLimite: false, quantidade: 5 });
  });

  test("não entra na carga, nem conta como peso desconhecido", () => {
    const id = criarSimples();
    por(id, ESPADA, { quantidade: 2, aVenda: true }); // 1,5 kg cada
    const flechas = por(id, FLECHAS, { quantidade: 4, aVenda: true, semLimite: true });
    por(id, "Pão", { aVenda: true, semLimite: true });
    expect(inventario(id).peso).toEqual({ total: "3 kg", semPeso: [] });
    expect(inventario(id).itens.map(({ peso }) => peso)).toEqual(["3 kg", null, null]);
    alterar(id, flechas, { semLimite: false });
    expect(inventario(id).peso?.total).toBe("5 kg"); // e 0,5 kg cada
  });
});

describe("o dinheiro não controlado", () => {
  test("é como um NPC começa; um PC e o grupo começam em zero, que é diferente", () => {
    expect(dinheiro(criar())).toBeNull();
    expect(dinheiro(criarSimples())).toBeNull();
    expect(dinheiro(criar({ tipo: "pc" }))).toEqual({});
    expect(dinheiro(GRUPO)).toEqual({});
  });

  test("passa a ser controlado ao ser preenchido, até com zero, e o Mestre pode voltar atrás", async () => {
    const id = criarSimples();
    expect(regras.acoes.alterarMoedas(id, { po: -1 })).toMatchObject(recusa("a partir de 0"));
    expect(dinheiro(id)).toBeNull();
    expect(regras.acoes.alterarMoedas(id, { po: 0 })).toEqual(feito);
    expect(dinheiro(id)).toEqual({});
    await reabrir();
    expect(dinheiro(id)).toEqual({});
    expect(regras.acoes.alterarMoedas(id, { po: 30 })).toEqual(feito);
    expect(regras.acoes.alterarMoedas(id, { pp: 5 })).toEqual(feito);
    expect(dinheiro(id)).toEqual({ po: 30, pp: 5 });
    expect(regras.acoes.alterarMoedas(id, null)).toEqual(feito);
    expect(dinheiro(id)).toBeNull();
    await reabrir();
    expect(dinheiro(id)).toBeNull();
  });

  test("não pesa", () => {
    const id = criarSimples();
    regras.acoes.alterarMoedas(id, { po: 200 });
    expect(inventario(id).peso?.total).toBe("2 kg");
    regras.acoes.alterarMoedas(id, null);
    expect(inventario(id).peso?.total).toBe("0 kg");
  });

  test("o de um PC e o do grupo são sempre controlados", () => {
    const pc = criar({ tipo: "pc" });
    for (const id of [pc, GRUPO]) {
      regras.acoes.alterarMoedas(id, { po: 3 });
      expect(regras.acoes.alterarMoedas(id, null)).toMatchObject(recusa("Só um NPC"));
      expect(dinheiro(id)).toEqual({ po: 3 });
    }
  });

  test("vira zero se o NPC vira PC; o de um PC que vira NPC fica como está", () => {
    const [semControle, comDinheiro] = [criar(), criar()];
    regras.acoes.alterarMoedas(comDinheiro, { po: 8 });
    const tornar = (id: string, tipo: "pc" | "npc") =>
      expect(regras.acoes.alterarPersonagem(id, { tipo })).toEqual(feito);
    tornar(semControle, "pc");
    tornar(comDinheiro, "pc");
    expect([semControle, comDinheiro].map(dinheiro)).toEqual([{}, { po: 8 }]);
    tornar(semControle, "npc");
    tornar(comDinheiro, "npc");
    expect([semControle, comDinheiro].map(dinheiro)).toEqual([{}, { po: 8 }]);
  });

  test("o equipamento inicial de um NPC não perde as moedas: passam a ser controladas", () => {
    const id = criar();
    expect(regras.acoes.alterarFichaCompleta(id, { antecedente: "antecedente:acolyte" })).toEqual(feito);
    const receber = (opcoes: null[] | null) =>
      regras.acoes.receberEquipamentoInicial(id, "antecedente:acolyte", opcoes);
    expect(receber(null)).toEqual(feito);
    expect(dinheiro(id)).toBeNull();
    expect(regras.acoes.reabrirEquipamentoInicial(id, "antecedente:acolyte")).toEqual(feito);
    expect(receber([null, null, null, null, null, null])).toEqual(feito);
    expect(dinheiro(id)).toEqual({ po: 15 });
  });

  test("a cópia de um Personagem leva o dinheiro, o ajuste e o que está À venda", () => {
    const id = criarSimples();
    por(id, FLECHAS, { aVenda: true });
    ajustar(id, 20);
    const copia = idDe(regras.acoes.duplicarPersonagem(id));
    expect(dinheiro(copia)).toBeNull();
    expect(Object.values(regras.consultas.precosDeVenda(copia)).map(({ escrito }) => escrito)).toEqual([
      "1 po e 2 pp",
    ]);
  });
});

describe("na Transferência", () => {
  const passar = (de: string, para: string, passa: Omit<Transferencia, "de" | "para">) =>
    regras.acoes.transferir({ de, para, ...passa });
  const linhas = (id: string) =>
    inventario(id).itens.map(({ nome, quantidade, aVenda }) => [nome, quantidade, aVenda]);

  test("o item chega fora de venda, sem o preço nem o sem limite, e o que fica continua À venda", () => {
    const [lojista, pc] = [criarSimples(), criar({ tipo: "pc" })];
    const venda = { aVenda: true, preco: { quantidade: 3, moeda: "po" } } as const;
    const espada = por(lojista, ESPADA, { quantidade: 4, ...venda });
    const flechas = por(lojista, FLECHAS, { ...venda, semLimite: true });
    for (const para of [pc, GRUPO]) {
      expect(passar(lojista, para, { linhas: { [espada]: 1, [flechas]: 2 } })).toEqual(feito);
      expect(linhas(para)).toEqual([
        ["Espada Longa", 1, false],
        ["Flechas (20)", 2, false],
      ]);
      expect(regras.consultas.precosDeVenda(para)).toEqual({});
    }
    expect(inventario(lojista).itens).toMatchObject([
      { id: espada, quantidade: 2, aVenda: true },
      { id: flechas, aVenda: true, semLimite: true },
    ]);
    expect(escrito(lojista, espada)).toBe("3 po");
  });

  test("do que é sem limite nada é descontado, e passa quanto o Mestre quiser, até o máximo de uma linha", () => {
    const [lojista, pc] = [criarSimples(), criar({ tipo: "pc" })];
    const flechas = por(lojista, FLECHAS, { quantidade: 5, aVenda: true, semLimite: true });
    const antes = inventario(lojista);
    for (const quantas of [0, 1.5, 100_000]) {
      expect(passar(lojista, pc, { linhas: { [flechas]: quantas } })).toMatchObject(recusa("de 1 a 99.999"));
    }
    expect(passar(lojista, pc, { linhas: { [flechas]: 5 } })).toEqual(feito);
    expect(passar(lojista, pc, { linhas: { [flechas]: 60 } })).toEqual(feito);
    expect(linhas(pc)).toEqual([["Flechas (20)", 65, false]]);
    expect(inventario(lojista)).toEqual(antes);
  });

  test("uma linha sem limite não perde as escolhas nem os Valores fixados dela", () => {
    const [npc, pc] = [criar(), criar({ tipo: "pc" })];
    const { alterarFichaCompleta } = regras.acoes;
    expect(alterarFichaCompleta(npc, { classe: "classe:fighter", nivel: 1, atributos: { for: 16 } })).toEqual(feito);
    const arma = por(npc, ARMA_MAGICA, { base: ESPADA, equipado: true, aVenda: true, semLimite: true });
    const { alvo } = fichaCompletaDe(regras, npc).decisoes.find(({ alvo }) => alvo.linha === arma)!;
    expect(alterarFichaCompleta(npc, { decisoes: [{ ...alvo, opcoes: ["plus-1"] }] })).toEqual(feito);
    expect(alterarFichaCompleta(npc, { fixados: { [`ataque:${arma}`]: 9 } })).toEqual(feito);
    const antes = regras.consultas.ficha(npc);
    expect(passar(npc, pc, { linhas: { [arma]: 1 } })).toEqual(feito);
    expect(regras.consultas.ficha(npc)).toEqual(antes);
  });

  test("o que chega não se soma a uma linha À venda do destino", () => {
    const [pc, lojista] = [criar({ tipo: "pc" }), criarSimples()];
    const [flechas] = [por(pc, FLECHAS, { quantidade: 5 }), por(lojista, FLECHAS, { quantidade: 9, aVenda: true })];
    expect(passar(pc, lojista, { linhas: { [flechas]: 2 } })).toEqual(feito);
    expect(passar(pc, lojista, { linhas: { [flechas]: 1 } })).toEqual(feito);
    expect(linhas(lojista)).toEqual([
      ["Flechas (20)", 9, true],
      ["Flechas (20)", 3, false],
    ]);
  });

  test("o dinheiro de quem não o controla não tem limite, e nada é descontado", () => {
    const lojista = criarSimples();
    expect(passar(lojista, GRUPO, { moedas: { po: 5000, pc: 3 } })).toEqual(feito);
    expect(dinheiro(GRUPO)).toEqual({ po: 5000, pc: 3 });
    expect(dinheiro(lojista)).toBeNull();
    for (const po of [-1, 0.5, Number.NaN]) {
      expect(passar(lojista, GRUPO, { moedas: { po } })).toMatchObject(
        recusa("“Peças de ouro” deve ser um número inteiro a partir de 0."),
      );
    }
  });

  test("o que ele recebe sai de quem deu e não é somado", () => {
    const [pc, lojista] = [criar({ tipo: "pc" }), criarSimples()];
    regras.acoes.alterarMoedas(pc, { po: 10 });
    expect(passar(pc, lojista, { moedas: { po: 11 } })).toMatchObject(recusa("de 0 a 10"));
    expect(passar(pc, lojista, { moedas: { po: 4 } })).toEqual(feito);
    expect([dinheiro(pc), dinheiro(lojista)]).toEqual([{ po: 6 }, null]);
  });

  test("entre dois que não o controlam, só dinheiro não muda nada, e é recusado; com itens, vale", () => {
    const [um, outro] = [criarSimples(), criarSimples()];
    const espada = por(um, ESPADA);
    expect(passar(um, outro, { moedas: { po: 4 } })).toMatchObject(recusa("Nenhum dos dois controla o dinheiro"));
    expect(passar(um, outro, { linhas: { [espada]: 1 }, moedas: { po: 4 } })).toEqual(feito);
    expect([dinheiro(um), dinheiro(outro), linhas(outro)]).toEqual([null, null, [["Espada Longa", 1, false]]]);
  });

  test("“tudo” é só o que se conta: nem o que é sem limite, nem o dinheiro não controlado", () => {
    const [lojista, pc] = [criarSimples(), criar({ tipo: "pc" })];
    const espada = por(lojista, ESPADA, { quantidade: 2, aVenda: true });
    const flechas = por(lojista, FLECHAS, { quantidade: 5, aVenda: true, semLimite: true });
    const tudo = (id: string) => regras.consultas.tudoParaTransferir(id);
    expect(tudo(lojista)).toEqual({ linhas: { [espada]: 2 }, moedas: {} });
    regras.acoes.alterarMoedas(lojista, { po: 7 });
    expect(tudo(lojista)).toEqual({ linhas: { [espada]: 2 }, moedas: { po: 7 } });
    expect(passar(lojista, pc, tudo(lojista))).toEqual(feito);
    expect([linhas(pc), dinheiro(pc)]).toEqual([[["Espada Longa", 2, false]], { po: 7 }]);
    expect(inventario(lojista).itens.map(({ id }) => id)).toEqual([flechas]);
    expect(tudo(lojista)).toEqual({ linhas: {}, moedas: {} });
    expect(tudo("ninguém")).toEqual({ linhas: {}, moedas: {} });
  });
});

describe("uma Campanha da versão 17", () => {
  const SEM_MOEDAS: Moedas = { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 };
  const espada = {
    id: "espada", item: ESPADA, nome: null, base: null, peso: null,
    quantidade: 2, equipado: true, sintonizado: false,
  };
  const guerreiro = {
    raca: null, subRaca: null, classe: "classe:fighter", subclasses: {}, antecedente: null, nivel: 1,
    pvDigitados: [], caracteristicasOpcionais: [], magias: [], decisoes: [], equipamentosRecebidos: [],
    atributos: { for: 16, des: null, con: null, int: null, sab: null, car: null },
    fixados: { "ataque:espada": 9 },
    estado: { pvAtuais: null, pvTemporarios: 0, condicoes: [], exaustao: 2, gastos: {} },
  };
  const personagem = (id: string, tipo: "pc" | "npc", moedas: Partial<Moedas>) => ({
    id, tipo, nome: id, anotacoes: [], tipoDeFicha: "completa", fichaSimples: null,
    fichaCompleta: guerreiro, inventario: { itens: [espada], moedas: { ...SEM_MOEDAS, ...moedas } },
    xp: null, imagem: null,
  });
  const versao17 = {
    versaoDoFormato: 17,
    personagens: [
      personagem("sem-dinheiro", "npc", {}),
      personagem("com-dinheiro", "npc", { pc: 1 }),
      personagem("jogador", "pc", {}),
    ],
    lixeira: [{ excluidoEm: "2026-01-02T10:00:00.000Z", item: personagem("excluido", "npc", {}) }],
    citados: [],
  };
  const arquivo = () => JSON.parse(disco.conteudo(PASTA, "personagens.json")!);

  async function abrirCom(conteudo: object): Promise<Resultado> {
    disco.colocar(PASTA, "personagens.json", JSON.stringify(conteudo));
    await abrirApp();
    return regras.acoes.abrirCampanha(PASTA);
  }

  test("abre com o que tinha; só o dinheiro nunca preenchido de um NPC passa a não controlado", async () => {
    expect(await abrirCom(versao17)).toEqual(feito);
    expect(regras.acoes.restaurar("excluido")).toEqual(feito);
    const conferir = () => {
      const ids = ["sem-dinheiro", "com-dinheiro", "jogador", "excluido"];
      expect(ids.map(dinheiro)).toEqual([null, { pc: 1 }, {}, null]);
      for (const id of ids) {
        expect(inventario(id).itens).toMatchObject([
          { id: "espada", nome: "Espada Longa", quantidade: 2, equipado: true, aVenda: false },
        ]);
        expect(regras.consultas.personagem(id)).toMatchObject({ ajusteDePrecos: 0, fichaCompleta: guerreiro });
      }
    };
    conferir();
    await reabrir();
    conferir();
    expect(arquivo().versaoDoFormato).toBe(18);
  });

  test("o zero de um NPC, na versão 18, foi o Mestre que pôs, e fica", async () => {
    const [semDinheiro] = versao17.personagens;
    const personagens = [{ ...semDinheiro, ajusteDePrecos: 0 }];
    expect(await abrirCom({ ...versao17, versaoDoFormato: 18, personagens, lixeira: [] })).toEqual(feito);
    expect(dinheiro("sem-dinheiro")).toEqual({});
  });

  test.each<[string, object]>([
    ["sem o ajuste de preços", { ajusteDePrecos: undefined }],
    ["com um ajuste que não serve", { ajusteDePrecos: -101 }],
    ["de um PC com dinheiro não controlado", { tipo: "pc", inventario: { itens: [], moedas: null } }],
    ["com uma venda que não serve", { inventario: { itens: [{ ...espada, venda: true }], moedas: null } }],
  ])("na versão 18, um Personagem %s é dado como danificado", async (_caso, errado) => {
    const personagens = [{ ...personagem("a", "npc", {}), ajusteDePrecos: 0, ...errado }];
    expect(await abrirCom({ ...versao17, versaoDoFormato: 18, personagens, lixeira: [] })).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado" },
    });
  });
});

test("o arquivo do grupo continua na versão 1 e não aceita venda nem dinheiro não controlado", async () => {
  por(GRUPO, FLECHAS);
  await regras.acoes.salvarPendencias();
  const ARQUIVO = "inventario-do-grupo.json";
  const guardado = JSON.parse(disco.conteudo(PASTA, ARQUIVO)!);
  const { itens, moedas } = guardado.inventario;
  expect(guardado.versaoDoFormato).toBe(1);
  expect(itens[0]).not.toHaveProperty("venda");
  const errados = [
    { itens, moedas: null },
    { itens: [{ ...itens[0], venda: { preco: null, semLimite: false } }], moedas },
    { itens, moedas: { ...moedas, ed: 1 } },
    { itens, moedas: { po: 1 } },
    // É como a Ficha chama o ataque sem arma.
    { itens: [{ ...itens[0], id: "desarmado" }], moedas },
  ];
  for (const inventario of errados) {
    disco.colocar(PASTA, ARQUIVO, JSON.stringify({ ...guardado, inventario }));
    await abrirApp();
    expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado" },
    });
  }
});
