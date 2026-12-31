import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import {
  INVENTARIO_DO_GRUPO,
  type ModuloDeRegras,
  type MudancaNoInventario,
  type NovoPersonagem,
  type ResultadoDaCriacao,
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

const nova = (nome: string, pasta: string) =>
  regras.acoes.criarCampanha({ nome, sistema: "dnd5e-2014", evolucao: "marco", pasta });

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  await abrirApp();
  expect(await nova("Barovia", PASTA)).toEqual(feito);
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

/** Tudo o que a tela mostra dele, com os preços. */
const inventario = (id: string) => ({
  ...(id === GRUPO ? regras.consultas.inventarioDoGrupo() : regras.consultas.ficha(id)!.inventario),
  precos: regras.consultas.precosDeVenda(id),
});

const transferir = (de: string, para: string, linhas: Record<string, number>, moedas = {}) =>
  expect(regras.acoes.transferir({ de, para, linhas, moedas })).toEqual(feito);
const desfazer = () => regras.acoes.desfazerTransferencia();
const haOQueDesfazer = () => regras.consultas.transferenciaADesfazer();

function naoDesfaz(mensagem: string): void {
  expect(haOQueDesfazer()).toBeNull();
  const personagens = regras.consultas.personagens();
  const doGrupo = inventario(GRUPO);
  expect(desfazer()).toMatchObject(recusa(mensagem));
  expect(regras.consultas.personagens()).toEqual(personagens);
  expect(inventario(GRUPO)).toEqual(doGrupo);
}

describe("desfazer devolve os dois Inventários ao que eram", () => {
  test("de PC para PC, com o que estava em uso, somado e na mesma ordem", async () => {
    const [ana, bram] = [criar("Ana"), criar("Bram")];
    const manto = por(ana, MANTO, { equipado: true, sintonizado: true });
    const flechas = por(ana, FLECHAS, { quantidade: 20 });
    por(ana, "Diário");
    por(bram, FLECHAS, { quantidade: 3 });
    regras.acoes.alterarMoedas(ana, { po: 30, pp: 8 });
    const antes = [inventario(ana), inventario(bram)];
    expect(haOQueDesfazer()).toBeNull();

    transferir(ana, bram, { [manto]: 1, [flechas]: 5 }, { po: 10 });
    expect(haOQueDesfazer()).toEqual({ de: ana, para: bram });
    expect(desfazer()).toEqual(feito);
    expect([inventario(ana), inventario(bram)]).toEqual(antes);

    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
    await abrirApp();
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
    expect([inventario(ana), inventario(bram)]).toEqual(antes);
  });
  test("de um Lojista que não controla o dinheiro, com o preço e o que é sem limite", () => {
    const [lojista, bram] = [criarNpc("Bildrath"), criar("Bram")];
    const espadas = por(lojista, "equipamento:longsword", {
      quantidade: 3,
      aVenda: true,
      preco: { quantidade: 20, moeda: "po" },
    });
    const flechas = por(lojista, FLECHAS, { quantidade: 7, aVenda: true, semLimite: true });
    const antes = [inventario(lojista), inventario(bram)];
    transferir(lojista, bram, { [espadas]: 3, [flechas]: 40 }, { po: 5 });
    expect(desfazer()).toEqual(feito);
    expect([inventario(lojista), inventario(bram)]).toEqual(antes);
  });

  test("entre um NPC e o grupo, nos dois sentidos, com tudo o que ele tem", () => {
    const goblin = criarNpc("Goblin");
    por(goblin, "equipamento:shield", { equipado: true });
    por(goblin, FLECHAS, { quantidade: 20 });
    regras.acoes.alterarMoedas(goblin, { pc: 12 });
    por(GRUPO, FLECHAS, { quantidade: 2 });
    const antes = [inventario(goblin), inventario(GRUPO)];
    for (const [de, para] of [[goblin, GRUPO], [GRUPO, goblin]] as const) {
      const { linhas, moedas } = regras.consultas.tudoParaTransferir(de);
      transferir(de, para, linhas, moedas);
      expect(haOQueDesfazer()).toEqual({ de, para });
      expect(desfazer()).toEqual(feito);
      expect([inventario(goblin), inventario(GRUPO)]).toEqual(antes);
    }
  });
});

describe("as escolhas e os Valores fixados", () => {
  const guerreiro = { classe: "classe:fighter", nivel: 1, atributos: { for: 16 } };

  /** Põe nele uma arma +1, já escolhida e em uso, com o ataque fixado. */
  function armar(id: string): string {
    expect(regras.acoes.alterarFichaCompleta(id, guerreiro)).toEqual(feito);
    const arma = por(id, ARMA_MAGICA, { base: "equipamento:longsword", equipado: true });
    escolher(id, arma);
    fixar(id, `ataque:${arma}`, 9);
    return arma;
  }

  function escolher(id: string, arma: string): void {
    const { alvo } = fichaCompletaDe(regras, id).decisoes.find(({ alvo }) => alvo.linha === arma)!;
    const decisoes = [{ ...alvo, opcoes: ["plus-1"] }];
    expect(regras.acoes.alterarFichaCompleta(id, { decisoes })).toEqual(feito);
  }

  const fixar = (id: string, chave: string, valor: number | null) =>
    expect(regras.acoes.alterarFichaCompleta(id, { fixados: { [chave]: valor } })).toEqual(feito);

  test("voltam com a linha, e o que mudou depois no resto da Ficha fica", () => {
    const [ana, bram] = [criar("Ana"), criar("Bram")];
    const arma = armar(ana);
    fixar(ana, "ca", 15);
    fixar(ana, "iniciativa", 4);
    const antes = regras.consultas.personagem(ana)!.fichaCompleta!;
    transferir(ana, bram, { [arma]: 1 });
    expect(regras.acoes.alterarFichaCompleta(ana, { nivel: 2 })).toEqual(feito);
    fixar(ana, "ca", 18);
    fixar(ana, "iniciativa", null);
    expect(regras.acoes.alterarEstado(ana, { pvAtuais: 5, condicoes: ["caido"] })).toEqual(feito);
    const anotacoes = [{ tipo: "paragrafo" as const, trechos: [{ texto: "Deu a espada." }] }];
    expect(regras.acoes.alterarPersonagem(ana, { nome: "Ana, a Justa", anotacoes })).toEqual(feito);
    const depois = regras.consultas.personagem(ana)!;

    expect(desfazer()).toEqual(feito);
    const { inventario: itens, fichaCompleta, ...resto } = regras.consultas.personagem(ana)!;
    expect(itens.itens).toMatchObject([{ id: arma, equipado: true }]);
    expect(depois).toMatchObject(resto);
    expect(fichaCompleta).toEqual({
      ...depois.fichaCompleta,
      decisoes: antes.decisoes,
      fixados: { ca: 18, [`ataque:${arma}`]: 9 },
    });
  });

  test("uma feita em uma linha que chegou impede; em uma que já estava lá, não, e continua", () => {
    const [ana, bram] = [criar("Ana"), criar("Bram")];
    const [arma, flechas] = [armar(ana), por(ana, FLECHAS, { quantidade: 20 })];
    const deBram = armar(bram);
    transferir(ana, bram, { [arma]: 1 });
    const chegou = inventario(bram).itens.at(-1)!.id;
    const usar = (equipado: boolean) =>
      expect(regras.acoes.alterarNoInventario(bram, chegou, { equipado })).toEqual(feito);
    usar(true);
    fixar(bram, `ataque:${chegou}`, 7);
    usar(false);
    naoDesfaz("ganhou uma escolha ou um Valor fixado");

    transferir(ana, bram, { [flechas]: 5 });
    fixar(bram, `ataque:${deBram}`, 3);
    expect(desfazer()).toEqual(feito);
    expect(regras.consultas.personagem(bram)!.fichaCompleta!.fixados).toMatchObject({
      [`ataque:${deBram}`]: 3,
    });
  });

  test("voltam também com a Ficha completa fora de uso", () => {
    const ismark = criar("Ismark", { tipo: "npc" });
    const arma = armar(ismark);
    expect(regras.acoes.escolherFicha(ismark, { tipo: "simples" })).toEqual(feito);
    const antes = regras.consultas.personagem(ismark);
    transferir(ismark, GRUPO, { [arma]: 1 });
    expect(desfazer()).toEqual(feito);
    expect(regras.consultas.personagem(ismark)).toEqual(antes);
  });
});

describe("quando não é mais possível", () => {
  let ana: string;
  let bram: string;
  let flechas: string;
  beforeEach(() => {
    [ana, bram] = [criar("Ana"), criar("Bram")];
    flechas = por(ana, FLECHAS, { quantidade: 20 });
  });

  test("sem nenhuma Transferência, ou depois de uma recusada", () => {
    naoDesfaz("Não há Transferência a desfazer.");
    expect(regras.acoes.transferir({ de: ana, para: bram, moedas: { po: 1 } })).toMatchObject({ ok: false });
    naoDesfaz("Não há Transferência a desfazer.");
    transferir(ana, bram, { [flechas]: 5 });
    expect(regras.acoes.transferir({ de: ana, para: bram, moedas: { po: 1 } })).toMatchObject({ ok: false });
    expect(haOQueDesfazer()).toEqual({ de: ana, para: bram });
  });

  test("só a última, uma vez, sem refazer nem chegar à anterior", () => {
    transferir(ana, bram, { [flechas]: 5 });
    transferir(ana, GRUPO, { [flechas]: 1 });
    expect(haOQueDesfazer()).toEqual({ de: ana, para: GRUPO });
    expect(desfazer()).toEqual(feito);
    expect(inventario(ana).itens).toMatchObject([{ quantidade: 15 }]);
    naoDesfaz("Não há Transferência a desfazer.");
  });

  test.each<[string, () => unknown]>([
    ["um item acrescentado a quem deu", () => por(ana, "Carta")],
    ["um item acrescentado a quem recebeu", () => por(bram, "Carta")],
    ["um item retirado", () => regras.acoes.retirarDoInventario(ana, flechas)],
    ["uma quantidade", () => regras.acoes.alterarNoInventario(ana, flechas, { quantidade: 9 })],
    ["o que chegou, equipado", () => {
      const { id } = inventario(bram).itens[0]!;
      return regras.acoes.alterarNoInventario(bram, id, { equipado: true });
    }],
    ["o que ficou, posto À venda", () => regras.acoes.alterarNoInventario(ana, flechas, { aVenda: true })],
    ["o dinheiro", () => regras.acoes.alterarMoedas(bram, { po: 1 })],
  ])("depois de mudar um dos dois Inventários: %s", (_, mudar) => {
    transferir(ana, bram, { [flechas]: 5 });
    expect(haOQueDesfazer()).not.toBeNull();
    mudar();
    naoDesfaz("mudou depois");
  });

  test("uma mudança no Inventário do grupo conta, se ele participou", () => {
    transferir(ana, bram, { [flechas]: 5 });
    por(GRUPO, "Carta");
    por(criar("Carla"), "Carta");
    expect(haOQueDesfazer()).toEqual({ de: ana, para: bram });
    transferir(ana, GRUPO, { [flechas]: 5 });
    por(GRUPO, "Mapa");
    naoDesfaz("mudou depois");
  });

  test("enquanto um dos Personagens está excluído; restaurado como estava, volta a ser", () => {
    for (const id of [ana, bram]) {
      transferir(ana, bram, { [flechas]: 5 });
      expect(regras.acoes.excluir(id)).toEqual(feito);
      naoDesfaz("foi excluído");
      expect(regras.acoes.restaurar(id)).toEqual(feito);
      expect(desfazer()).toEqual(feito);
      expect([inventario(ana).itens, inventario(bram).itens]).toMatchObject([[{ quantidade: 20 }], []]);
    }
  });

  test("depois de fechar, trocar, restaurar ou importar por cima a Campanha, ou de abrir o app de novo", async () => {
    const OUTRA = "D:\\Mesas\\Outra";
    disco.criarPasta(OUTRA);
    const abrir = () => regras.acoes.abrirCampanha(PASTA);
    const restaurar = async () => {
      const copias = await regras.acoes.listarCopias(PASTA);
      if (!copias.ok) throw new Error(copias.erro.mensagem);
      return regras.acoes.restaurarCopia(PASTA, copias.copias[0]!.id);
    };
    const importarPorCima = async () => {
      const arquivo = "D:\\barovia.zip";
      const destino = { tipo: "substituir", pasta: PASTA } as const;
      expect(await regras.acoes.exportarCampanha(arquivo)).toMatchObject(feito);
      expect(await regras.acoes.importarCampanha(arquivo, { destino })).toEqual(feito);
    };
    const saidas: (() => Promise<unknown>)[] = [
      async () => [await regras.acoes.fecharCampanha(), await abrir()],
      async () => [await nova("Outra", OUTRA), await abrir()],
      restaurar,
      importarPorCima,
      async () => [await regras.acoes.salvarPendencias(), await abrirApp(), await abrir()],
    ];
    for (const sair of saidas) {
      const linha = por(ana, "Carta");
      transferir(ana, bram, { [linha]: 1 });
      await sair();
      expect(regras.consultas.personagem(ana)).not.toBeNull();
      naoDesfaz("Não há Transferência a desfazer.");
    }
    await regras.acoes.fecharCampanha();
    expect(haOQueDesfazer()).toBeNull();
    expect(desfazer()).toMatchObject({ ok: false, erro: { codigo: "nenhuma-campanha-aberta" } });
  });
});

describe("entre um Personagem e o grupo, que ficam em arquivos diferentes", () => {
  const nomes = (id: string) => inventario(id).itens.map(({ nome }) => nome);

  /** O que cada um tem para outro uso do app, sem o que ainda não foi gravado. */
  async function noDisco(ana: string): Promise<{ ana: string[]; grupo: string[]; po: number }> {
    await abrirApp();
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
    const po = [ana, GRUPO].map((id) => inventario(id).moedas.find(({ moeda }) => moeda === "po")!.quantidade);
    return { ana: nomes(ana), grupo: nomes(GRUPO), po: po[0]! + po[1]! };
  }

  const casos = (["ana", "grupo"] as const).flatMap((de) =>
    [0, 1, 2, 3].flatMap((queda) => [true, false].map((gravada) => ({ de, queda, gravada }))),
  );
  test.each(casos)(
    "o que saiu de $de e voltou nunca some, com uma queda na gravação $queda (já gravada: $gravada)",
    async ({ de, queda, gravada }) => {
      const ana = criar("Ana");
      const ids = { ana, grupo: GRUPO };
      const para = de === "ana" ? "grupo" : "ana";
      const coroa = por(ids[de], "Coroa");
      por(ids[para], "Anel");
      regras.acoes.alterarMoedas(ids[de], { po: 10 });
      await regras.acoes.salvarPendencias();
      if (!gravada) disco.falharNaMudanca(queda, "sempre");
      transferir(ids[de], ids[para], { [coroa]: 1 }, { po: 10 });
      if (gravada) {
        expect(await regras.acoes.salvarPendencias()).toEqual(feito);
        disco.falharNaMudanca(queda, "sempre");
      }
      expect(desfazer()).toEqual(feito);
      const salvou = await regras.acoes.salvarPendencias();
      const caiu = disco.normalizarMudancas();
      expect(salvou.ok).toBe(!caiu);
      const { po, ...itens } = await noDisco(ana);
      expect([...new Set([...itens.ana, ...itens.grupo])].sort()).toEqual(["Anel", "Coroa"]);
      expect(po).toBeGreaterThanOrEqual(10);
      if (!caiu) expect({ ...itens, po }).toEqual({ [de]: ["Coroa"], [para]: ["Anel"], po: 10 });
    },
  );

  test("se o que volta não puder ser gravado, quem o tinha recebido espera, até dar certo", async () => {
    const ana = criar("Ana");
    const coroa = por(ana, "Coroa");
    transferir(ana, GRUPO, { [coroa]: 1 });
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
    disco.trancar("personagens.json");
    expect(desfazer()).toEqual(feito);
    expect(await regras.acoes.salvarPendencias()).toMatchObject(recusa("os Personagens"));
    const emUso = regras;
    expect(await noDisco(ana)).toMatchObject({ ana: [], grupo: ["Coroa"] });
    disco.destrancar("personagens.json");
    expect(await emUso.acoes.salvarPendencias()).toEqual(feito);
    expect(await noDisco(ana)).toMatchObject({ ana: ["Coroa"], grupo: [] });
  });
});
