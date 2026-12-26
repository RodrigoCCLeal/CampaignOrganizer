import { beforeEach, describe, expect, test } from "vitest";
import type { CombateDescrito, Condicao, ModuloDeRegras, NovoCombate, ResultadoDaCriacao } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote } from "./apoio-da-biblioteca";

const PASTA = "D:\\Mesas\\Barovia";
const ARQUIVO = "combate.json";

const inimigo = (chave: string, nome: string, pv: number) =>
  item("inimigo", chave, nome, {
    tamanho: "medio",
    tipoDeCriatura: "humanoide",
    tendencia: "neutro",
    ca: { valor: 12 },
    pv: { media: pv },
    deslocamento: [{ modo: "caminhada", metros: 9 }],
    atributos: { for: 10, des: 10, con: 14, int: 10, sab: 10, car: 10 },
    nd: 1,
    xp: 200,
  });

const monstros = pacote("monstros", "Livro dos Monstros", "2014-09-30", [
  inimigo("mage", "Mago", 40),
  inimigo("ogre", "Ogro", 59),
  inimigo("goblin", "Goblin", 7),
]);

const ninguem: NovoCombate = { encontro: null, pcs: [], npcs: [], inimigos: [] };
const feito = { ok: true };
const recusa = (parte: string) => ({ ok: false, erro: { mensagem: expect.stringContaining(parte) } });

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

async function abrir(): Promise<void> {
  regras = montarApp(disco, undefined, [JSON.stringify(monstros)]);
  expect(await regras.acoes.iniciar()).toEqual(feito);
}

async function reabrir(): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual(feito);
  await abrir();
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
}

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

/** Com 20 PV, por um Valor fixado, para não depender de uma classe. */
function criarPc(nome: string): string {
  const id = idDe(regras.acoes.criarPersonagem({ tipo: "pc", nome }));
  expect(regras.acoes.alterarFichaCompleta(id, { fixados: { pv: 20 } })).toEqual(feito);
  return id;
}

/** Os Inimigos entram na ordem pedida, um de cada. */
function iniciar(chaves: readonly string[], pcs: readonly string[] = []): void {
  const inimigos = chaves.map((chave) => ({ inimigo: `inimigo:${chave}`, quantidade: 1 }));
  expect(regras.acoes.iniciarCombate({ ...ninguem, pcs, inimigos })).toEqual(feito);
}

function combate(): CombateDescrito {
  const descrito = regras.consultas.combate();
  if (!descrito) throw new Error("Não há Combate.");
  return descrito;
}

function participante(nome: string) {
  const { participantes, sairam } = combate();
  const achado = [...participantes, ...sairam].find((quem) => quem.nome === nome);
  if (!achado) throw new Error(`${nome} não está no Combate.`);
  return achado;
}

const idNoCombate = (nome: string) => participante(nome).id;
const marcar = (condicao: Condicao, rodadas: number | null, ...nomes: string[]) =>
  regras.acoes.marcarCondicaoNoCombate({ participantes: nomes.map(idNoCombate), condicao, rodadas });
/** Como "Cego: 2 rodadas"; só o nome se não tem prazo. */
const condicoes = (nome: string) =>
  participante(nome).condicoes.map(({ nome, prazo }) => (prazo === null ? nome : `${nome}: ${prazo}`));

function avancar(vezes = 1): void {
  for (let vez = 0; vez < vezes; vez++) expect(regras.acoes.avancarTurno()).toEqual(feito);
}

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  await abrir();
  expect(
    await regras.acoes.criarCampanha({ nome: "Barovia", sistema: "dnd5e-2014", evolucao: "xp", pasta: PASTA }),
  ).toEqual(feito);
});

describe("marcar uma condição", () => {
  test("sem prazo, em vários de uma vez: a do exemplar fica no Combate e a do Personagem, na Ficha", () => {
    const aria = criarPc("Aria");
    iniciar(["ogre", "goblin"], [aria]);
    expect(marcar("cego", null, "Aria", "Ogro")).toEqual(feito);
    expect(["Aria", "Ogro", "Goblin"].map(condicoes)).toEqual([["Cego"], ["Cego"], []]);
    expect(regras.consultas.ficha(aria)?.estado.condicoes).toEqual(["cego"]);
  });
});

describe("a duração", () => {
  test("conta os turnos inteiros de quem sofre, e acaba no fim do último", () => {
    iniciar(["mage", "ogre", "goblin"]);
    avancar();
    // O Ogro ainda vai agir nesta rodada: ela já conta.
    marcar("cego", 2, "Ogro");
    expect(condicoes("Ogro")).toEqual(["Cego: 2 rodadas"]);
    avancar();
    expect(condicoes("Ogro")).toEqual(["Cego: 1 rodada"]);
    avancar(2);
    expect(condicoes("Ogro")).toEqual(["Cego: 1 rodada"]);
    avancar();
    expect(condicoes("Ogro")).toEqual(["Cego: acaba no fim deste turno"]);
    avancar();
    expect(condicoes("Ogro")).toEqual(["Cego: acabou"]);
  });

  test("“Turno anterior” traz de volta o que faltava, e desfazer também", () => {
    iniciar(["mage", "ogre"]);
    avancar();
    marcar("cego", 1, "Mago");
    avancar(3);
    expect(condicoes("Mago")).toEqual(["Cego: acabou"]);
    expect(regras.acoes.voltarTurno()).toEqual(feito);
    expect(condicoes("Mago")).toEqual(["Cego: acaba no fim deste turno"]);
    expect(regras.acoes.voltarTurno()).toEqual(feito);
    expect(condicoes("Mago")).toEqual(["Cego: 1 rodada"]);
    for (let vez = 0; vez < 2; vez++) regras.acoes.desfazerNoCombate();
    expect(condicoes("Mago")).toEqual(["Cego: acabou"]);
    regras.acoes.desfazerNoCombate();
    expect(condicoes("Mago")).toEqual(["Cego: acaba no fim deste turno"]);
  });

  test("sair no próprio turno termina o turno, e fora da luta o tempo continua a passar", () => {
    iniciar(["mage", "ogre", "goblin"]);
    avancar();
    marcar("cego", 1, "Ogro", "Goblin");
    avancar();
    expect(regras.acoes.tirarDoCombate(idNoCombate("Ogro"))).toEqual(feito);
    expect(regras.acoes.trazerDeVolta(idNoCombate("Ogro"))).toEqual(feito);
    expect(condicoes("Ogro")).toEqual(["Cego: acabou"]);
    // O Goblin sai antes do turno dele: a rodada precisa terminar.
    regras.acoes.voltarTurno();
    expect(regras.acoes.tirarDoCombate(idNoCombate("Goblin"))).toEqual(feito);
    expect(condicoes("Goblin")).toEqual(["Cego: acaba no fim desta rodada"]);
    avancar(2);
    expect(combate().rodada).toBe(2);
    expect(condicoes("Goblin")).toEqual(["Cego: acabou"]);
  });

  test("mudar a ordem ou receber reforços não a encurta nem alonga", () => {
    iniciar(["mage", "ogre", "goblin"]);
    avancar();
    marcar("cego", 2, "Mago", "Ogro", "Goblin");
    avancar();
    // Quem já agiu age de novo nesta rodada: é a mesma rodada.
    expect(regras.acoes.moverNoCombate(idNoCombate("Mago"), 2)).toEqual(feito);
    // Quem ia agir perde a vez nela.
    expect(regras.acoes.moverNoCombate(idNoCombate("Goblin"), 0)).toEqual(feito);
    expect(
      regras.acoes.entrarNoCombate({
        ...ninguem,
        inimigos: [{ inimigo: "inimigo:goblin", quantidade: 1 }],
        iniciativas: { "inimigo:goblin": 20 },
      }),
    ).toEqual(feito);
    expect(["Mago", "Ogro", "Goblin"].map(condicoes)).toEqual([
      ["Cego: 2 rodadas"],
      ["Cego: 1 rodada"],
      ["Cego: 1 rodada"],
    ]);
    avancar(2);
    expect(combate()).toMatchObject({ rodada: 2, atual: idNoCombate("Goblin 2") });
    expect(["Mago", "Ogro", "Goblin"].map(condicoes)).toEqual([
      ["Cego: 2 rodadas"],
      ["Cego: 1 rodada"],
      ["Cego: 1 rodada"],
    ]);
  });

  test("antes do primeiro turno, começa a contar na 1ª rodada; quem perde o último turno espera o fim da rodada", () => {
    iniciar(["mage", "ogre", "goblin"]);
    marcar("cego", 1, "Mago", "Goblin");
    expect(["Mago", "Goblin"].map(condicoes)).toEqual([["Cego: 1 rodada"], ["Cego: 1 rodada"]]);
    avancar();
    expect(condicoes("Mago")).toEqual(["Cego: acaba no fim deste turno"]);
    avancar();
    regras.acoes.moverNoCombate(idNoCombate("Goblin"), 0);
    expect(["Mago", "Goblin"].map(condicoes)).toEqual([["Cego: acabou"], ["Cego: acaba no fim desta rodada"]]);
    avancar();
    expect(condicoes("Goblin")).toEqual(["Cego: acabou"]);
  });

  test("ao acabar, é um lembrete, que continua ao reabrir, e a condição só sai se o Mestre a tirar", async () => {
    iniciar(["mage", "ogre"]);
    avancar();
    marcar("cego", 1, "Ogro");
    avancar();
    expect(combate().lembretes).toEqual([]);
    avancar();
    const ogro = idNoCombate("Ogro");
    const lembrete = { tipo: "condicao", participante: ogro, nome: "Ogro", condicao: "cego", texto: "Cego: acabou." };
    expect(combate().lembretes).toEqual([lembrete]);
    await reabrir();
    expect(combate().lembretes).toEqual([lembrete]);
    // Nada impede de seguir.
    avancar();
    expect(condicoes("Ogro")).toEqual(["Cego: acabou"]);
    expect(regras.acoes.tirarCondicaoNoCombate(ogro, "cego")).toEqual(feito);
    expect(condicoes("Ogro")).toEqual([]);
    expect(combate().lembretes).toEqual([]);
    expect(combate().ultimaAcao).toBe("fim de cego em Ogro");
    regras.acoes.desfazerNoCombate();
    expect(combate().lembretes).toEqual([lembrete]);
  });

  test("a já marcada na Ficha aparece sem prazo, e pode receber um", () => {
    const aria = criarPc("Aria");
    regras.acoes.alterarEstado(aria, { condicoes: ["cego", "surdo"] });
    iniciar(["ogre"], [aria]);
    avancar();
    expect(condicoes("Aria")).toEqual(["Cego", "Surdo"]);
    // Marcar de novo o que já está assim não é uma ação.
    expect(marcar("cego", null, "Aria")).toEqual(feito);
    expect(combate().ultimaAcao).toBe("próximo turno");
    marcar("cego", 1, "Aria");
    avancar(3);
    expect(condicoes("Aria")).toEqual(["Cego: acabou", "Surdo"]);
    // Prolongada pelo Mestre, o lembrete some.
    marcar("cego", null, "Aria");
    expect(condicoes("Aria")).toEqual(["Cego", "Surdo"]);
    expect(combate().lembretes).toEqual([]);
    expect(regras.consultas.ficha(aria)?.estado.condicoes).toEqual(["cego", "surdo"]);
  });

  test("a que o Mestre tira direto na Ficha não avisa, e marcá-la de novo no Combate começa outra conta", () => {
    const aria = criarPc("Aria");
    iniciar(["ogre"], [aria]);
    avancar();
    marcar("cego", 1, "Aria");
    regras.acoes.alterarEstado(aria, { condicoes: [] });
    avancar(3);
    expect(condicoes("Aria")).toEqual([]);
    expect(combate().lembretes).toEqual([]);
    marcar("cego", null, "Aria");
    expect(condicoes("Aria")).toEqual(["Cego"]);
  });

  test("tirar e desfazer valem também para a Ficha, e o que mudou nela depois não se perde", async () => {
    const aria = criarPc("Aria");
    iniciar(["ogre"], [aria]);
    avancar();
    marcar("cego", 3, "Aria");
    regras.acoes.tirarCondicaoNoCombate(aria, "cego");
    expect(regras.consultas.ficha(aria)?.estado.condicoes).toEqual([]);
    await reabrir();
    expect(regras.acoes.desfazerNoCombate()).toEqual({ ok: true, aviso: null });
    expect(condicoes("Aria")).toEqual(["Cego: 3 rodadas"]);
    regras.acoes.alterarEstado(aria, { condicoes: ["cego", "surdo"] });
    expect(regras.acoes.desfazerNoCombate()).toEqual({
      ok: true,
      aviso: expect.stringContaining("Aria: ficou como está"),
    });
    expect(condicoes("Aria")).toEqual(["Cego", "Surdo"]);
  });

  test("tirar o prazo que sobrou de uma condição tirada na Ficha não é uma ação", () => {
    const aria = criarPc("Aria");
    iniciar(["ogre"], [aria]);
    marcar("cego", 1, "Aria");
    regras.acoes.alterarEstado(aria, { condicoes: [] });
    expect(regras.acoes.tirarCondicaoNoCombate(aria, "cego")).toEqual(feito);
    expect(combate().ultimaAcao).toBe("cego em Aria");
  });

  test("recusa uma duração ou um nível que não serve, um alvo repetido ou que não está na luta", () => {
    iniciar(["ogre", "goblin"]);
    const participantes = [idNoCombate("Ogro")];
    const pedir = (outros: object) =>
      regras.acoes.marcarCondicaoNoCombate({ participantes, condicao: "cego", rodadas: null, ...outros });
    for (const rodadas of [0, -1, 1.5, NaN, 1000]) {
      expect(pedir({ rodadas })).toMatchObject(recusa("de 1 a 999 rodadas"));
    }
    for (const nivel of [0, 7, 1.5]) {
      expect(pedir({ condicao: "exausto", nivel })).toMatchObject(recusa("exaustão"));
    }
    expect(pedir({ participantes: [] })).toMatchObject(recusa("ao menos um"));
    expect(pedir({ participantes: [...participantes, ...participantes] })).toMatchObject(recusa("repetido"));
    expect(pedir({ participantes: [...participantes, "outro"] })).toMatchObject(recusa("não está mais no Combate"));
    expect(regras.acoes.tirarCondicaoNoCombate("outro", "cego")).toMatchObject(recusa("não está mais no Combate"));
    expect(condicoes("Ogro")).toEqual([]);
    expect(combate().ultimaAcao).toBeNull();
  });

  test("a exaustão tem nível, e marcá-la de novo sem dizer o nível não o muda", () => {
    iniciar(["ogre"]);
    const participantes = [idNoCombate("Ogro")];
    regras.acoes.marcarCondicaoNoCombate({ participantes, condicao: "exausto", rodadas: null, nivel: 3 });
    expect(condicoes("Ogro")).toEqual(["Exausto, nível 3"]);
    marcar("exausto", 2, "Ogro");
    expect(condicoes("Ogro")).toEqual(["Exausto, nível 3: 2 rodadas"]);
    regras.acoes.tirarCondicaoNoCombate(participantes[0]!, "exausto");
    expect(condicoes("Ogro")).toEqual([]);
    marcar("exausto", null, "Ogro");
    expect(condicoes("Ogro")).toEqual(["Exausto, nível 1"]);
  });
});

describe("a concentração", () => {
  const concentrar = (nome: string, magia: string | null = null) =>
    regras.acoes.concentrarNoCombate(idNoCombate(nome), magia);
  const ferir = (valores: Readonly<Record<string, number>>) =>
    regras.acoes.aplicarNoCombate({
      tipo: "dano",
      alvos: Object.entries(valores).map(([nome, valor]) => ({ participante: idNoCombate(nome), valor })),
    });
  const lembretes = () => combate().lembretes.map(({ nome, texto }) => `${nome}: ${texto}`);

  test("tem ou não a magia, e uma segunda substitui a primeira", () => {
    iniciar(["mage", "ogre"]);
    expect(participante("Mago").concentracao).toBeNull();
    expect(concentrar("Mago", "  Bênção ")).toEqual(feito);
    expect(participante("Mago").concentracao).toEqual({ magia: "Bênção" });
    expect(combate().ultimaAcao).toBe("concentração de Mago em Bênção");
    expect(concentrar("Mago", "Teia")).toEqual(feito);
    expect(participante("Mago").concentracao).toEqual({ magia: "Teia" });
    expect(concentrar("Ogro", " ")).toEqual(feito);
    expect(participante("Ogro").concentracao).toEqual({ magia: null });
    expect(combate().ultimaAcao).toBe("concentração de Ogro");
    expect(regras.acoes.encerrarConcentracao(idNoCombate("Ogro"))).toEqual(feito);
    expect(participante("Ogro").concentracao).toBeNull();
    expect(combate().ultimaAcao).toBe("fim da concentração de Ogro");
    // Quem já não se concentra não tem o que encerrar.
    expect(regras.acoes.encerrarConcentracao(idNoCombate("Ogro"))).toEqual(feito);
    regras.acoes.desfazerNoCombate();
    expect(participante("Ogro").concentracao).toEqual({ magia: null });
    expect(regras.acoes.concentrarNoCombate("outro", null)).toMatchObject(recusa("não está mais no Combate"));
  });


  test("cada dano sofrido pede um teste, com CD 10 ou a metade do dano, a que for maior", () => {
    iniciar(["mage", "ogre"]);
    concentrar("Mago", "Teia");
    ferir({ Mago: 3, Ogro: 5 });
    ferir({ Mago: 21 });
    regras.acoes.aplicarNoCombate({ tipo: "cura", alvos: [{ participante: idNoCombate("Mago"), valor: 30 }] });
    ferir({ Mago: 22 });
    const mago = { tipo: "teste-de-concentracao", participante: idNoCombate("Mago"), nome: "Mago" };
    expect(combate().lembretes).toMatchObject([
      { ...mago, teste: 0, cd: 10, rolagem: { de: mago.participante, chave: "salvaguarda:con" } },
      { ...mago, teste: 1, cd: 10 },
      { ...mago, teste: 2, cd: 11 },
    ]);
    expect(lembretes()[2]).toBe("Mago: Concentração em Teia: 22 de dano, teste de Constituição com CD 11.");
  });


  test("manter tira só aquele teste, e encerrar tira todos", () => {
    iniciar(["mage"]);
    concentrar("Mago", "Teia");
    ferir({ Mago: 1 });
    ferir({ Mago: 24 });
    const mago = idNoCombate("Mago");
    expect(regras.acoes.manterConcentracao(mago, 2)).toMatchObject(recusa("teste"));
    expect(regras.acoes.manterConcentracao(mago, 0)).toEqual(feito);
    expect(combate().ultimaAcao).toBe("teste de concentração de Mago");
    expect(combate().lembretes).toMatchObject([{ teste: 0, cd: 12 }]);
    regras.acoes.desfazerNoCombate();
    expect(combate().lembretes).toHaveLength(2);
    regras.acoes.encerrarConcentracao(mago);
    expect(combate().lembretes).toEqual([]);
    expect(regras.acoes.manterConcentracao(mago, 0)).toMatchObject(recusa("teste"));
  });


  test("a 0 PV ela acaba: um lembrete no lugar dos testes, que a cura não apaga", async () => {
    const aria = criarPc("Aria");
    iniciar(["mage", "ogre"], [aria]);
    concentrar("Mago", "Teia");
    concentrar("Aria");
    ferir({ Mago: 5, Aria: 5 });
    ferir({ Mago: 35, Aria: 15 });
    const esperados = ["Aria: Concentração: acabou (0 PV).", "Mago: Concentração em Teia: acabou (0 PV)."];
    expect(lembretes()).toEqual(esperados);
    expect(combate().lembretes[0]).toMatchObject({ tipo: "fim-da-concentracao", participante: aria });
    regras.acoes.aplicarNoCombate({
      tipo: "cura",
      alvos: ["Mago", "Aria"].map((nome) => ({ participante: idNoCombate(nome), valor: 5 })),
    });
    ferir({ Aria: 1 });
    await reabrir();
    expect(lembretes()).toEqual(esperados);
    // Nada é bloqueado: quem se concentra em outra depois de se levantar começa do zero.
    concentrar("Aria", "Escudo");
    regras.acoes.encerrarConcentracao(idNoCombate("Mago"));
    expect(lembretes()).toEqual([]);
    // Também se o Mestre mudar os PV direto na Ficha.
    regras.acoes.alterarEstado(aria, { pvAtuais: 0 });
    expect(lembretes()).toEqual(["Aria: Concentração em Escudo: acabou (0 PV)."]);
  });

  test("uma condição que incapacita a encerra, e outra não", () => {
    iniciar(["mage", "ogre"]);
    concentrar("Mago");
    marcar("caido", null, "Mago", "Ogro");
    expect(lembretes()).toEqual([]);
    for (const [condicao, nome] of [
      ["atordoado", "atordoado"],
      ["incapacitado", "incapacitado"],
      ["inconsciente", "inconsciente"],
      ["paralisado", "paralisado"],
      ["petrificado", "petrificado"],
    ] as const) {
      marcar(condicao, null, "Mago", "Ogro");
      expect(lembretes()).toEqual([`Mago: Concentração: acabou (${nome}).`]);
      // Passada a condição, a concentração continua perdida.
      regras.acoes.tirarCondicaoNoCombate(idNoCombate("Mago"), condicao);
      expect(lembretes()).toEqual([`Mago: Concentração: acabou (${nome}).`]);
      concentrar("Mago");
    }
  });


  test("a salvaguarda do lembrete sai na Bandeja em nome do Participante", () => {
    iniciar(["mage"]);
    concentrar("Mago");
    ferir({ Mago: 8 });
    const [lembrete] = combate().lembretes;
    if (lembrete?.tipo !== "teste-de-concentracao") throw new Error("Falta o teste.");
    expect(regras.acoes.rolar(lembrete.rolagem, { digitados: [9] })).toMatchObject({
      ok: true,
      rolagem: { de: "Mago", rotulo: "Salvaguarda de Constituição", total: 11 },
    });
  });

  test("quem saiu da luta não tem lembretes, e quem volta os tem de novo", () => {
    iniciar(["mage", "ogre"]);
    concentrar("Mago");
    ferir({ Mago: 8 });
    regras.acoes.tirarDoCombate(idNoCombate("Mago"));
    expect(lembretes()).toEqual([]);
    regras.acoes.trazerDeVolta(idNoCombate("Mago"));
    expect(lembretes()).toHaveLength(1);
  });
});

describe("o arquivo", () => {
  const lerArquivo = () => JSON.parse(disco.conteudo(PASTA, ARQUIVO)!);
  const abrirCom = async (arquivo: object) => {
    disco.colocar(PASTA, ARQUIVO, JSON.stringify(arquivo));
    await abrir();
    return regras.acoes.abrirCampanha(PASTA);
  };

  test("o da versão 4 abre como estava e recebe condições", async () => {
    iniciar(["mage", "ogre", "goblin"]);
    avancar();
    const mago = idNoCombate("Mago");
    regras.acoes.aplicarNoCombate({ tipo: "dano", alvos: [{ participante: mago, valor: 4 }] });
    regras.acoes.tirarDoCombate(idNoCombate("Goblin"));
    await regras.acoes.salvarPendencias();
    const arquivo = lerArquivo();
    expect(arquivo.versaoDoFormato).toBe(6);
    expect(await abrirCom({ ...arquivo, versaoDoFormato: 4 })).toEqual(feito);
    expect(combate()).toMatchObject({ rodada: 1, atual: mago, lembretes: [], ultimaAcao: "saída de Goblin" });
    expect(participante("Mago")).toMatchObject({ estado: { pvAtuais: 36 }, condicoes: [], concentracao: null });
    expect(marcar("cego", 1, "Ogro")).toEqual(feito);
    await reabrir();
    expect(condicoes("Ogro")).toEqual(["Cego: 1 rodada"]);
  });

  test("com uma condição ou uma concentração que não serve, é danificado", async () => {
    iniciar(["ogre"]);
    await regras.acoes.salvarPendencias();
    const arquivo = lerArquivo();
    const participante = idNoCombate("Ogro");
    const certa = { tipo: "marcar-condicao", participantes: [participante], condicao: "cego", rodadas: 2, nivel: null };
    const comAcao = (acao: object) => abrirCom({ ...arquivo, combate: { ...arquivo.combate, acoes: [acao] } });
    expect(await comAcao(certa)).toEqual(feito);
    for (const errada of [
      { ...certa, participantes: [] },
      { ...certa, participantes: [participante, participante] },
      { ...certa, condicao: "voando" },
      { ...certa, rodadas: 0 },
      { ...certa, nivel: 7 },
      { tipo: "tirar-condicao", participante },
      { tipo: "concentrar", participante, magia: "" },
      { tipo: "manter-concentracao", participante, teste: -1 },
    ]) {
      expect(await comAcao(errada)).toMatchObject({ erro: { codigo: "arquivo-danificado" } });
    }
  });
});
