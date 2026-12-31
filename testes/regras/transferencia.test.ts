import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import {
  INVENTARIO_DO_GRUPO,
  type InventarioDescrito,
  type ModuloDeRegras,
  type Moedas,
  type MudancaNoInventario,
  type NovoPersonagem,
  type ResultadoDaCriacao,
  type Transferencia,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { fichaCompletaDe } from "./apoio-da-ficha";

const PASTA = "D:\\Mesas\\Barovia";
const GRUPO = INVENTARIO_DO_GRUPO;
const FLECHAS = "equipamento:arrows";
const MANTO = "item-magico:cloak-of-protection";
const ARMA_MAGICA = "item-magico:weapon-1-2-or-3";

const feito = { ok: true };
const recusa = (mensagem: string) => ({ ok: false, erro: { mensagem: expect.stringContaining(mensagem) } });

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

async function abrirApp(): Promise<void> {
  regras = montarApp(disco, undefined, [JSON.stringify(srd)]);
  expect(await regras.acoes.iniciar()).toEqual(feito);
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
const criarNpc = (nome: string) =>
  criar(nome, { tipo: "npc", ficha: { tipo: "simples", inimigo: "inimigo:goblin" } });

/** Põe um item da Biblioteca ou, sem ":", só um nome, já com esta mudança, e devolve a linha dele. */
function por(id: string, qual: string, mudanca: MudancaNoInventario = {}): string {
  const novo = qual.includes(":") ? { item: qual } : { nome: qual };
  const linha = idDe(regras.acoes.acrescentarAoInventario(id, novo));
  expect(regras.acoes.alterarNoInventario(id, linha, mudanca)).toEqual(feito);
  return linha;
}

const inventario = (id: string): InventarioDescrito =>
  id === GRUPO ? regras.consultas.inventarioDoGrupo() : regras.consultas.ficha(id)!.inventario;
const itens = (id: string) => inventario(id).itens.map(({ nome, quantidade }) => [nome, quantidade]);
/** Só as que ele tem. */
const moedas = (id: string): Partial<Moedas> =>
  Object.fromEntries(
    inventario(id)
      .moedas.filter(({ quantidade }) => quantidade > 0)
      .map(({ moeda, quantidade }) => [moeda, quantidade]),
  );

describe("o que passa de um Inventário para outro", () => {
  test("vários itens, parte de uma quantidade e dinheiro, em um só passo, e continuam ao reabrir", async () => {
    const [ana, bram] = [criar("Ana"), criar("Bram")];
    const flechas = por(ana, FLECHAS, { quantidade: 20 });
    const carta = por(ana, "Carta", { peso: 0.5 });
    por(ana, "Diário");
    regras.acoes.alterarMoedas(ana, { po: 30, pp: 8 });
    regras.acoes.alterarMoedas(bram, { po: 5 });
    expect(
      regras.acoes.transferir({
        de: ana,
        para: bram,
        linhas: { [flechas]: 5, [carta]: 1 },
        moedas: { po: 10, pp: 8 },
      }),
    ).toEqual(feito);
    const conferir = () => {
      expect(itens(ana)).toEqual([
        ["Flechas (20)", 15],
        ["Diário", 1],
      ]);
      expect(itens(bram)).toEqual([
        ["Flechas (20)", 5],
        ["Carta", 1],
      ]);
      expect(inventario(bram).itens[1]).toMatchObject({ item: null, pesoAnotado: 0.5 });
      expect(moedas(ana)).toEqual({ po: 20 });
      expect(moedas(bram)).toEqual({ po: 15, pp: 8 });
    };
    conferir();
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
    await abrirApp();
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
    conferir();
  });

  test("as quantidades se somam quando o destino já tem um item igual e simples", () => {
    const [ana, bram] = [criar("Ana"), criar("Bram")];
    const [flechas, carta] = [por(ana, FLECHAS, { quantidade: 20 }), por(ana, "Carta", { peso: 0.5 })];
    const [asDeBram, aDeBram] = [por(bram, FLECHAS, { quantidade: 3 }), por(bram, "Carta", { peso: 0.5 })];
    expect(regras.acoes.transferir({ de: ana, para: bram, linhas: { [flechas]: 5, [carta]: 1 } })).toEqual(feito);
    expect(inventario(bram).itens).toMatchObject([
      { id: asDeBram, quantidade: 8 },
      { id: aDeBram, quantidade: 2 },
    ]);
  });

  test("duas linhas iguais do mesmo Inventário chegam em uma só", () => {
    const [ana, bram] = [criar("Ana"), criar("Bram")];
    const espadas = [por(ana, "equipamento:longsword", { equipado: true }), por(ana, "equipamento:longsword")];
    const linhas = Object.fromEntries(espadas.map((linha) => [linha, 1]));
    expect(regras.acoes.transferir({ de: ana, para: bram, linhas })).toEqual(feito);
    expect(itens(bram)).toEqual([["Espada Longa", 2]]);
  });

  test("uma linha do destino que não é igual, ou que tem algo de próprio, não muda", () => {
    const [ana, bram] = [criar("Ana"), criar("Bram")];
    const diferentes: [string, MudancaNoInventario, MudancaNoInventario][] = [
      [FLECHAS, {}, { equipado: true }],
      [MANTO, {}, { sintonizado: true }],
      ["Carta", {}, { peso: 0.5 }],
      ["Carta", { nome: "Mapa" }, {}],
      [ARMA_MAGICA, { base: "equipamento:longsword" }, { base: "equipamento:dagger" }],
    ];
    for (const [qual, deAna, deBram] of diferentes) {
      const [sai, fica] = [por(ana, qual, deAna), por(bram, qual, deBram)];
      const antes = inventario(bram).itens;
      expect(regras.acoes.transferir({ de: ana, para: bram, linhas: { [sai]: 1 } })).toEqual(feito);
      expect(inventario(bram).itens.slice(0, -1)).toEqual(antes);
      expect(regras.acoes.retirarDoInventario(bram, fica)).toEqual(feito);
      expect(regras.acoes.retirarDoInventario(bram, inventario(bram).itens.at(-1)!.id)).toEqual(feito);
    }
  });
});

describe("as escolhas e os Valores fixados de uma linha", () => {
  /** Um guerreiro com uma arma +1, já escolhida, e o ataque com ela fixado. */
  function comArma(nome: string, quantidade: number): { id: string; arma: string } {
    const id = criar(nome);
    const guerreiro = { classe: "classe:fighter", nivel: 1, atributos: { for: 16 } };
    expect(regras.acoes.alterarFichaCompleta(id, guerreiro)).toEqual(feito);
    const arma = por(id, ARMA_MAGICA, { base: "equipamento:longsword", quantidade });
    fixar(id, arma);
    return { id, arma };
  }

  function fixar(id: string, arma: string): void {
    expect(regras.acoes.alterarNoInventario(id, arma, { equipado: true })).toEqual(feito);
    const { alvo } = fichaCompletaDe(regras, id).decisoes.find(({ alvo }) => alvo.linha === arma)!;
    const { alterarFichaCompleta } = regras.acoes;
    expect(alterarFichaCompleta(id, { decisoes: [{ ...alvo, opcoes: ["plus-1"] }] })).toEqual(feito);
    expect(alterarFichaCompleta(id, { fixados: { [`ataque:${arma}`]: 9 } })).toEqual(feito);
  }

  async function guardados(): Promise<Record<string, { decisoes: unknown[]; fixados: object }>> {
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
    const { personagens } = JSON.parse(disco.conteudo(PASTA, "personagens.json")!);
    return Object.fromEntries(personagens.map(({ nome, fichaCompleta }: any) => [nome, fichaCompleta]));
  }

  test("ficam se sai só parte, e saem com a linha inteira; nada disso chega ao destino", async () => {
    const { id: ana, arma } = comArma("Ana", 2);
    const bram = criar("Bram");
    const passar = () => regras.acoes.transferir({ de: ana, para: bram, linhas: { [arma]: 1 } });
    expect(passar()).toEqual(feito);
    expect(inventario(ana).itens).toMatchObject([{ id: arma, quantidade: 1, equipado: true }]);
    expect(await guardados()).toMatchObject({
      Ana: { decisoes: [{ linha: arma, opcoes: ["plus-1"] }], fixados: { [`ataque:${arma}`]: 9 } },
    });
    expect(passar()).toEqual(feito);
    expect(itens(ana)).toEqual([]);
    const { Ana, Bram } = await guardados();
    expect(Ana).toMatchObject({ decisoes: [], fixados: {} });
    expect(Bram?.decisoes ?? []).toEqual([]);
    expect(itens(bram)).toEqual([["Espada Longa (Arma +1, +2 ou +3)", 2]]);
  });

  test("valem também com a Ficha completa fora de uso", async () => {
    const npc = criar("Ismark", { tipo: "npc" });
    const guerreiro = { classe: "classe:fighter", nivel: 1, atributos: { for: 16 } };
    expect(regras.acoes.alterarFichaCompleta(npc, guerreiro)).toEqual(feito);
    const arma = por(npc, ARMA_MAGICA, { base: "equipamento:longsword" });
    fixar(npc, arma);
    expect(regras.acoes.alterarNoInventario(npc, arma, { equipado: false })).toEqual(feito);
    expect(regras.acoes.escolherFicha(npc, { tipo: "simples" })).toEqual(feito);
    const outra = por(GRUPO, ARMA_MAGICA, { base: "equipamento:longsword" });
    expect(regras.acoes.transferir({ de: GRUPO, para: npc, linhas: { [outra]: 1 } })).toEqual(feito);
    expect(inventario(npc).itens).toMatchObject([{ id: arma, quantidade: 1 }, { quantidade: 1 }]);
    expect(regras.acoes.transferir({ de: npc, para: GRUPO, linhas: { [arma]: 1 } })).toEqual(feito);
    expect(await guardados()).toMatchObject({ Ismark: { decisoes: [], fixados: {} } });
  });

  test("uma linha do destino que os tem não é igual e simples, mesmo desequipada", () => {
    const { id: ana, arma } = comArma("Ana", 1);
    const bram = criar("Bram");
    const outra = por(bram, ARMA_MAGICA, { base: "equipamento:longsword" });
    expect(regras.acoes.alterarNoInventario(ana, arma, { equipado: false })).toEqual(feito);
    expect(regras.acoes.transferir({ de: bram, para: ana, linhas: { [outra]: 1 } })).toEqual(feito);
    expect(inventario(ana).itens).toMatchObject([{ id: arma, quantidade: 1 }, { quantidade: 1 }]);
  });
});

describe("quem dá e quem recebe", () => {
  test("um PC, um NPC de qualquer Ficha e o grupo dão e recebem uns dos outros", () => {
    const nomes = { ana: criar("Ana"), ismark: criar("Ismark", { tipo: "npc" }), goblin: criarNpc("Goblin") };
    const caminho = [nomes.ana, nomes.goblin, GRUPO, nomes.ismark, GRUPO, nomes.goblin, nomes.ana];
    por(nomes.ana, MANTO, { equipado: true, sintonizado: true });
    regras.acoes.alterarMoedas(nomes.ana, { pl: 2 });
    // O dinheiro que chega a um NPC só se soma se for controlado.
    for (const npc of [nomes.ismark, nomes.goblin]) regras.acoes.alterarMoedas(npc, { pl: 0 });
    for (const [indice, para] of caminho.slice(1).entries()) {
      const de = caminho[indice]!;
      const { id } = inventario(de).itens[0]!;
      expect(regras.acoes.transferir({ de, para, linhas: { [id]: 1 }, moedas: { pl: 2 } })).toEqual(feito);
      expect([itens(de), moedas(de)]).toEqual([[], {}]);
      expect(inventario(para).itens).toMatchObject([{ item: MANTO, equipado: false, sintonizado: false }]);
      expect(moedas(para)).toEqual({ pl: 2 });
    }
  });

  test("tudo o que um NPC tem passa de uma vez para o grupo", () => {
    const goblin = criarNpc("Goblin");
    por(goblin, "equipamento:shield", { equipado: true });
    por(goblin, FLECHAS, { quantidade: 20 });
    por(goblin, "Chave enferrujada");
    regras.acoes.alterarMoedas(goblin, { pc: 12, po: 3 });
    por(GRUPO, FLECHAS, { quantidade: 2 });
    const { itens: dele, moedas: dinheiro } = inventario(goblin);
    expect(
      regras.acoes.transferir({
        de: goblin,
        para: GRUPO,
        linhas: Object.fromEntries(dele.map(({ id, quantidade }) => [id, quantidade])),
        moedas: Object.fromEntries(dinheiro.map(({ moeda, quantidade }) => [moeda, quantidade])),
      }),
    ).toEqual(feito);
    expect([itens(goblin), moedas(goblin)]).toEqual([[], {}]);
    expect(itens(GRUPO)).toEqual([
      ["Flechas (20)", 22],
      ["Escudo", 1],
      ["Chave enferrujada", 1],
    ]);
    expect(moedas(GRUPO)).toEqual({ pc: 12, po: 3 });
  });
});

describe("uma Transferência recusada não muda nenhum dos dois Inventários", () => {
  let ana: string;
  let flechas: string;
  beforeEach(() => {
    ana = criar("Ana");
    flechas = por(ana, FLECHAS, { quantidade: 20 });
    regras.acoes.alterarMoedas(ana, { po: 10 });
    por(GRUPO, FLECHAS, { quantidade: 99_990 });
  });

  function recusar(transferencia: Partial<Transferencia>, mensagem: string): void {
    const antes = [inventario(ana), inventario(GRUPO)];
    expect(regras.acoes.transferir({ de: ana, para: GRUPO, ...transferencia })).toMatchObject(
      recusa(mensagem),
    );
    expect([inventario(ana), inventario(GRUPO)]).toEqual(antes);
  }

  test("sem nada marcado", () => {
    recusar({}, "Marque o que passar");
    recusar({ linhas: {}, moedas: { po: 0 } }, "Marque o que passar");
  });

  test("com uma moeda que não é do Sistema", () => {
    const moedas: Record<string, number> = { po: 1, ed: 5 };
    recusar({ moedas }, "não é do Sistema");
  });

  test("para o mesmo Inventário", () => {
    recusar({ para: ana, linhas: { [flechas]: 1 } }, "outro Inventário");
    recusar({ de: GRUPO, moedas: { po: 1 } }, "outro Inventário");
  });

  test("de ou para um Personagem que não existe ou está na Lixeira", () => {
    const bram = criar("Bram");
    expect(regras.acoes.excluir(bram)).toEqual(feito);
    for (const id of [bram, "ninguém"]) {
      recusar({ para: id, linhas: { [flechas]: 1 } }, "Este Personagem não existe mais.");
      recusar({ de: id, moedas: { po: 1 } }, "Este Personagem não existe mais.");
    }
  });

  test("com uma linha que não está mais lá, mesmo com outra que está", () => {
    recusar({ linhas: { [flechas]: 1, sumiu: 1 } }, "Este item não está mais no inventário.");
  });

  test("com uma quantidade que não serve ou maior que a que há", () => {
    for (const quantidade of [0, -1, 1.5, Number.NaN]) {
      recusar({ linhas: { [flechas]: quantidade } }, "A quantidade de “Flechas (20)” deve ser um número inteiro de 1 a 20.");
    }
    recusar({ linhas: { [flechas]: 21 }, moedas: { po: 1 } }, "de 1 a 20");
    recusar({ linhas: { [por(ana, "Carta")]: 2 } }, "Só há 1 de “Carta”.");
  });

  test("com moedas a mais ou que não servem", () => {
    recusar({ linhas: { [flechas]: 1 }, moedas: { po: 11 } }, "“Peças de ouro” deve ser um número inteiro de 0 a 10.");
    for (const po of [-1, 0.5, Number.NaN]) recusar({ moedas: { po } }, "de 0 a 10");
    recusar({ moedas: { pp: 1 } }, "Não há peças de prata neste Inventário.");
  });

  test("se o destino ficasse com mais moedas do que dá para guardar", () => {
    regras.acoes.alterarMoedas(GRUPO, { po: Number.MAX_SAFE_INTEGER });
    recusar({ linhas: { [flechas]: 1 }, moedas: { po: 1 } }, "O destino não pode guardar tantas peças de ouro.");
  });

  test("se a soma no destino passar do limite de quantidade", () => {
    recusar(
      { linhas: { [flechas]: 10 }, moedas: { po: 10 } },
      "O destino já tem 99.990 de “Flechas (20)”, e o limite é 99.999.",
    );
    expect(regras.acoes.transferir({ de: ana, para: GRUPO, linhas: { [flechas]: 9 } })).toEqual(feito);
    expect(itens(GRUPO)).toEqual([["Flechas (20)", 99_999]]);
  });
});

test("sem nenhuma Campanha aberta, não há o que transferir", async () => {
  await regras.acoes.fecharCampanha();
  expect(regras.acoes.transferir({ de: GRUPO, para: "ana", moedas: { po: 1 } })).toMatchObject({
    ok: false,
    erro: { codigo: "nenhuma-campanha-aberta" },
  });
});

describe("entre um Personagem e o grupo, que ficam em arquivos diferentes", () => {
  let ana: string;
  beforeEach(() => {
    ana = criar("Ana");
  });

  /** Quem tem cada item para outro uso do app, sem o que ainda não foi gravado. */
  async function noDisco(): Promise<Record<"ana" | "grupo", string[]>> {
    await abrirApp();
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
    const nomes = (id: string) => inventario(id).itens.map(({ nome }) => nome);
    return { ana: nomes(ana), grupo: nomes(GRUPO) };
  }

  const passar = (de: string, para: string, linha: string) =>
    expect(regras.acoes.transferir({ de, para, linhas: { [linha]: 1 } })).toEqual(feito);

  test.each([
    ["ana", "grupo"],
    ["grupo", "ana"],
  ] as const)("com o app encerrado à força, o que sai de %s pode sobrar, mas nunca falta", async (de, para) => {
    const ids = { ana, grupo: GRUPO };
    const coroa = por(ids[de], "Coroa");
    await regras.acoes.salvarPendencias();
    disco.falharNaMudanca(1, "sempre");
    passar(ids[de], ids[para], coroa);
    await regras.acoes.salvarPendencias();
    expect(disco.normalizarMudancas()).toBe(true);
    expect(await noDisco()).toEqual({ ana: ["Coroa"], grupo: ["Coroa"] });
  });

  test("se o que chega não puder ser gravado, o que sai espera, até dar certo", async () => {
    const coroa = por(GRUPO, "Coroa");
    await regras.acoes.salvarPendencias();
    disco.trancar("personagens.json");
    passar(GRUPO, ana, coroa);
    // Uma mudança no grupo feita depois não fura a fila.
    por(GRUPO, "Carta");
    expect(await regras.acoes.salvarPendencias()).toMatchObject(recusa("os Personagens"));
    const emUso = regras;
    expect(await noDisco()).toEqual({ ana: [], grupo: ["Coroa"] });
    disco.destrancar("personagens.json");
    expect(await emUso.acoes.salvarPendencias()).toEqual(feito);
    expect(await noDisco()).toEqual({ ana: ["Coroa"], grupo: ["Carta"] });
  });

  test.each([0, 1, 2, 3, 4])(
    "com idas e vindas antes de o disco responder e uma queda na gravação %i, nada falta",
    async (gravacao) => {
      const [coroa, anel, elmo] = [por(GRUPO, "Coroa"), por(ana, "Anel"), por(GRUPO, "Elmo")];
      await regras.acoes.salvarPendencias();
      disco.falharNaMudanca(gravacao, "sempre");
      passar(GRUPO, ana, coroa);
      passar(ana, GRUPO, anel);
      passar(GRUPO, ana, elmo);
      const salvou = await regras.acoes.salvarPendencias();
      const caiu = disco.normalizarMudancas();
      // O que falta gravar nunca passa por salvo.
      expect(salvou.ok).toBe(!caiu);
      const { ana: dela, grupo } = await noDisco();
      expect([...new Set([...dela, ...grupo])].sort()).toEqual(["Anel", "Coroa", "Elmo"]);
      if (!caiu) expect({ dela, grupo }).toEqual({ dela: ["Coroa", "Elmo"], grupo: ["Anel"] });
    },
  );

  test("ida e volta com o disco falhando é gravada quando ele voltar", async () => {
    const [coroa, anel] = [por(GRUPO, "Coroa"), por(ana, "Anel")];
    await regras.acoes.salvarPendencias();
    disco.falharAoGravar(PASTA, "disco-cheio");
    passar(GRUPO, ana, coroa);
    await regras.acoes.salvarPendencias();
    passar(ana, GRUPO, anel);
    expect(await regras.acoes.salvarPendencias()).toMatchObject(recusa("cheio"));
    disco.normalizarGravacao(PASTA);
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
    expect(await noDisco()).toEqual({ ana: ["Coroa"], grupo: ["Anel"] });
  });

  test("muitas idas e vindas com o disco falhando não travam o app", async () => {
    por(GRUPO, "Coroa");
    await regras.acoes.salvarPendencias();
    disco.falharAoGravar(PASTA, "disco-cheio");
    for (let vez = 0; vez < 60; vez++) {
      const [de, para] = vez % 2 === 0 ? [GRUPO, ana] : [ana, GRUPO];
      passar(de, para, inventario(de).itens[0]!.id);
    }
    disco.normalizarGravacao(PASTA);
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
    expect(await noDisco()).toEqual({ ana: [], grupo: ["Coroa"] });
  });

  test("não adianta o XP de um Combate cujo fim ainda não foi gravado", async () => {
    expect(regras.acoes.alterarCampanha({ evolucao: "xp" })).toEqual(feito);
    const anel = por(ana, "Anel");
    expect(regras.acoes.iniciarCombate({ encontro: null, pcs: [ana], npcs: [], inimigos: [] })).toEqual(feito);
    await regras.acoes.salvarPendencias();
    disco.trancar("combate.json");
    expect(regras.acoes.encerrarCombate({ [ana]: 100 })).toEqual(feito);
    passar(ana, GRUPO, anel);
    await regras.acoes.salvarPendencias();
    disco.destrancar("combate.json");
    await noDisco();
    expect(regras.consultas.combate()).not.toBeNull();
    expect(regras.consultas.personagem(ana)!.xp).toBeNull();
  });
});
