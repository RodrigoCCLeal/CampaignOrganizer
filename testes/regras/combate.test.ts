import { beforeEach, describe, expect, test } from "vitest";
import type {
  CombateDescrito,
  ModuloDeRegras,
  NovoCombate,
  PreparoDoCombate,
  ResultadoDaCriacao,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote } from "./apoio-da-biblioteca";

const PASTA = "D:\\Mesas\\Barovia";
const OUTRA_PASTA = "D:\\Mesas\\Phlan";
const VALE = "C:\\Imagens\\Vale.png";
const ZIP = "C:\\Exportadas\\Barovia.zip";
const ARQUIVO = "combate.json";

const inimigo = (chave: string, nome: string, pv: number, des: number) =>
  item("inimigo", chave, nome, {
    tamanho: "medio",
    tipoDeCriatura: "humanoide",
    tendencia: "neutro",
    ca: { valor: 12 },
    pv: { media: pv },
    deslocamento: [{ modo: "caminhada", metros: 9 }],
    atributos: { for: 10, des, con: 10, int: 10, sab: 10, car: 10 },
    nd: 1,
    xp: 200,
  });

const monstros = pacote("monstros", "Livro dos Monstros", "2014-09-30", [
  inimigo("goblin", "Goblin", 7, 14),
  inimigo("ogre", "Ogro", 59, 8),
  item("talento", "grappler", "Agarrador", {}),
]);

const GOBLIN = "inimigo:goblin";
const OGRO = "inimigo:ogre";
const ninguem: NovoCombate = { encontro: null, pcs: [], npcs: [], inimigos: [] };

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;
/** O que os próximos dados darão. */
let dados: number[];

async function abrir(pacotes: readonly object[] = [monstros]): Promise<void> {
  dados = [];
  regras = montarApp(disco, undefined, pacotes.map((conteudo) => JSON.stringify(conteudo)), dados);
  expect(await regras.acoes.iniciar()).toEqual({ ok: true });
}

/** Salva e reabre a Campanha em outro uso do app, talvez em um computador com outros Pacotes. */
async function reabrir(pacotes?: readonly object[]): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  await abrir(pacotes);
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
}

function criarCampanha(pasta = PASTA) {
  return regras.acoes.criarCampanha({ nome: "Barovia", sistema: "dnd5e-2014", evolucao: "xp", pasta });
}

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  disco.criarPasta(OUTRA_PASTA);
  disco.colocarImagemNoComputador(VALE, "bytes do vale", { largura: 8000, altura: 6000 });
  await abrir();
  expect(await criarCampanha()).toEqual({ ok: true });
});

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

const feito = { ok: true };
const recusa = (parte: string) => ({ ok: false, erro: { mensagem: expect.stringContaining(parte) } });

const criarPc = (nome: string) => idDe(regras.acoes.criarPersonagem({ tipo: "pc", nome }));
const criarNpc = (nome: string, origem = GOBLIN) =>
  idDe(regras.acoes.criarPersonagem({ tipo: "npc", nome, ficha: { tipo: "simples", inimigo: origem } }));

function preparo(encontro?: string): PreparoDoCombate {
  const preparado = regras.consultas.preparoDoCombate(encontro);
  if (!preparado) throw new Error("Não há o que preparar.");
  return preparado;
}

function iniciar(novo: Partial<NovoCombate>): void {
  expect(regras.acoes.iniciarCombate({ ...ninguem, ...novo })).toEqual(feito);
}

function combate(): CombateDescrito {
  const descrito = regras.consultas.combate();
  if (!descrito) throw new Error("Não há Combate.");
  return descrito;
}

const nomes = () => combate().participantes.map(({ nome }) => nome);

function idDoParticipante(nome: string): string {
  const achado = combate().participantes.find((participante) => participante.nome === nome);
  if (!achado) throw new Error(`${nome} não está no Combate.`);
  return achado.id;
}

const definir = (nome: string, iniciativa: number | null) =>
  regras.acoes.definirIniciativa(idDoParticipante(nome), iniciativa);

const mover = (nome: string, posicao: number) =>
  regras.acoes.moverNoCombate(idDoParticipante(nome), posicao);

const iniciativas = () =>
  Object.fromEntries(combate().participantes.map(({ nome, iniciativa }) => [nome, iniciativa]));

/** A rodada e o nome de quem está no turno. */
function vez(): [number, string | null] {
  const { rodada, atual, participantes } = combate();
  return [rodada, participantes.find(({ id }) => id === atual)?.nome ?? null];
}

describe("iniciar", () => {
  test("sem nenhum, não há Combate nem arquivo", async () => {
    await reabrir();
    expect(regras.consultas.combate()).toBeNull();
    expect(disco.conteudo(PASTA, ARQUIVO)).toBeUndefined();
  });

  test("por um Encontro: os PCs que ele diz, os NPCs e cada exemplar de Inimigo", () => {
    const aria = criarPc("Aria");
    const bento = criarPc("Bento");
    const grak = criarNpc("Grak");
    const ireena = criarNpc("Ireena");
    const encontro = idDe(regras.acoes.criarEncontro({ nome: "Emboscada" }));
    for (const quem of [GOBLIN, OGRO, grak, ireena]) regras.acoes.acrescentarAoEncontro(encontro, quem);
    regras.acoes.alterarNoEncontro(encontro, GOBLIN, { quantidade: 3 });
    regras.acoes.alterarNoEncontro(encontro, ireena, { aliado: true });
    regras.acoes.escolherPcDoEncontro(encontro, bento, false);

    const { novo, deFora } = preparo(encontro);
    expect(novo).toEqual({
      encontro,
      pcs: [aria],
      npcs: [
        { npc: grak, aliado: false },
        { npc: ireena, aliado: true },
      ],
      inimigos: [
        { inimigo: GOBLIN, quantidade: 3 },
        { inimigo: OGRO, quantidade: 1 },
      ],
    });
    expect(deFora).toEqual([]);
    iniciar(novo);
    expect(combate()).toMatchObject({ nome: "Emboscada", rodada: 0, atual: null });
    expect(nomes()).toEqual(["Aria", "Grak", "Ireena", "Goblin 1", "Goblin 2", "Goblin 3", "Ogro"]);
    expect(combate().participantes.map(({ detalhe }) => detalhe)).toEqual([
      "PC",
      "NPC",
      "NPC, aliado",
      "Inimigo",
      "Inimigo",
      "Inimigo",
      "Inimigo",
    ]);
  });

  test("por um Marcador: pelos Encontros ligados a ele ou citados nas anotações", async () => {
    const mapa = idDe(await regras.acoes.criarMapa({ nome: "Vale", imagem: VALE }));
    const marcador = idDe(regras.acoes.criarMarcador(mapa, { x: 0.5, y: 0.5 }));
    const [ponte, moinho, excluido] = ["Ponte", "Moinho", "Excluído"].map((nome) =>
      idDe(regras.acoes.criarEncontro({ nome })),
    ) as [string, string, string];
    regras.acoes.acrescentarAoEncontro(ponte, GOBLIN);
    for (const link of [criarNpc("Grak"), ponte, excluido]) regras.acoes.ligarMarcador(marcador, link);
    regras.acoes.alterarMarcador(marcador, {
      anotacoes: [{ tipo: "paragrafo", trechos: [{ link: ponte }, { link: moinho }] }],
    });
    regras.acoes.excluir(excluido);

    const encontros = regras.consultas.encontrosDoMarcador(marcador);
    expect(encontros).toMatchObject([
      { id: ponte, nome: "Ponte" },
      { id: moinho, nome: "Moinho" },
    ]);
    iniciar(preparo(encontros[0]!.id).novo);
    expect(combate().nome).toBe("Ponte");
    expect(nomes()).toEqual(["Goblin"]);
    expect(regras.consultas.encontrosDoMarcador("outro")).toEqual([]);
  });

  test("do zero: todos os PCs, e o Mestre acrescenta o resto", () => {
    const aria = criarPc("Aria");
    const bento = criarPc("Bento");
    const grak = criarNpc("Grak");
    expect(preparo()).toEqual({ novo: { ...ninguem, pcs: [aria, bento] }, deFora: [] });
    const achados = (busca: string, exceto?: string[]) =>
      regras.consultas.sugestoesParaCombate(busca, exceto).map(({ id }) => id);
    expect(achados("")).toEqual([grak, GOBLIN, OGRO]);
    expect(achados("g", [GOBLIN])).toEqual([grak, OGRO]);

    iniciar({ pcs: [bento], npcs: [{ npc: grak, aliado: false }], inimigos: [{ inimigo: OGRO, quantidade: 2 }] });
    expect(combate().nome).toBeNull();
    expect(nomes()).toEqual(["Bento", "Grak", "Ogro 1", "Ogro 2"]);
  });

  test("do Encontro, fica de fora quem não existe mais, com o motivo, e quem virou PC entra só como PC", async () => {
    const [grak, ireena] = [criarNpc("Grak"), criarNpc("Ireena")];
    const encontro = idDe(regras.acoes.criarEncontro({ nome: "Emboscada" }));
    for (const quem of [GOBLIN, grak, ireena]) regras.acoes.acrescentarAoEncontro(encontro, quem);
    regras.acoes.excluir(grak);
    regras.acoes.alterarPersonagem(ireena, { tipo: "pc" });
    await reabrir([]);
    const { novo, deFora } = preparo(encontro);
    expect(novo).toEqual({ ...ninguem, encontro, pcs: [ireena] });
    expect(deFora).toEqual([
      { id: GOBLIN, nome: expect.stringContaining("Goblin (ausente"), motivo: expect.stringContaining("importe-o") },
      { id: grak, nome: "item excluído", motivo: expect.stringContaining("Lixeira") },
    ]);
    expect(regras.consultas.preparoDoCombate("outro")).toBeNull();
  });

  test("recusa o que não pode lutar, sem iniciar nada", () => {
    const aria = criarPc("Aria");
    const grak = criarNpc("Grak");
    const recusados: [Partial<NovoCombate>, string][] = [
      [{}, "ao menos um"],
      [{ pcs: ["outro"] }, "não existe mais"],
      [{ pcs: [grak] }, "não é um PC"],
      [{ npcs: [{ npc: aria, aliado: false }] }, "não é um NPC"],
      [{ inimigos: [{ inimigo: "talento:grappler", quantidade: 1 }] }, "Biblioteca"],
      [{ inimigos: [{ inimigo: "inimigo:troll", quantidade: 1 }] }, "Biblioteca"],
      [{ inimigos: [{ inimigo: GOBLIN, quantidade: 0 }] }, "de 1 a 100"],
      [{ inimigos: [{ inimigo: GOBLIN, quantidade: 1.5 }] }, "de 1 a 100"],
    ];
    for (const [novo, mensagem] of recusados) {
      expect(regras.acoes.iniciarCombate({ ...ninguem, ...novo })).toMatchObject(recusa(mensagem));
    }
    expect(regras.consultas.combate()).toBeNull();
  });

  test("sem Campanha aberta, nada se inicia", async () => {
    await regras.acoes.fecharCampanha();
    expect(regras.acoes.iniciarCombate(ninguem)).toMatchObject({
      ok: false,
      erro: { codigo: "nenhuma-campanha-aberta" },
    });
    expect(regras.consultas.preparoDoCombate()).toBeNull();
  });

  test("só há um em andamento por Campanha, até ser encerrado", async () => {
    iniciar({ inimigos: [{ inimigo: GOBLIN, quantidade: 1 }] });
    const outro = { ...ninguem, inimigos: [{ inimigo: OGRO, quantidade: 1 }] };
    expect(regras.acoes.iniciarCombate(outro)).toMatchObject(recusa("Já há um Combate"));
    expect(nomes()).toEqual(["Goblin"]);

    expect(regras.acoes.encerrarCombate()).toEqual(feito);
    expect(regras.consultas.combate()).toBeNull();
    await reabrir();
    expect(regras.consultas.combate()).toBeNull();
    expect(regras.acoes.encerrarCombate()).toMatchObject(recusa("Não há um Combate"));
    iniciar(outro);
    expect(nomes()).toEqual(["Ogro"]);
  });
});

describe("Participantes", () => {
  test("cada exemplar tem PV próprio, e o Personagem, os da Ficha", () => {
    const grak = criarNpc("Grak");
    iniciar({
      npcs: [{ npc: grak, aliado: false }],
      inimigos: [
        { inimigo: GOBLIN, quantidade: 2 },
        { inimigo: OGRO, quantidade: 1 },
      ],
    });
    regras.acoes.receberDano(grak, 3);
    expect(combate().participantes.map(({ nome, estado }) => [nome, estado?.pvAtuais, estado?.pvMaximos])).toEqual([
      ["Grak", 4, 7],
      ["Goblin 1", 7, 7],
      ["Goblin 2", 7, 7],
      ["Ogro", 59, 59],
    ]);
    expect(new Set(combate().participantes.map(({ id }) => id)).size).toBe(4);
    // O que consultar de cada um: a Ficha ou o Inimigo.
    expect(combate().participantes.map(({ item }) => item)).toEqual([grak, GOBLIN, GOBLIN, OGRO]);
  });

  test("os nomes dos exemplares são sempre distintos, também dos que já existem", () => {
    const { rascunhoDoItem, nomeDoLink } = regras.consultas;
    const copia = idDe(regras.acoes.duplicarNaBiblioteca(GOBLIN));
    regras.acoes.alterarNaBiblioteca(copia, { ...rascunhoDoItem(copia)!, nome: "goblin" });
    expect(nomeDoLink(copia)).toBe("goblin");
    iniciar({
      npcs: [
        { npc: criarNpc("Goblin 2"), aliado: false },
        { npc: criarNpc("Ogro"), aliado: false },
      ],
      inimigos: [
        { inimigo: GOBLIN, quantidade: 2 },
        { inimigo: copia, quantidade: 1 },
        { inimigo: OGRO, quantidade: 1 },
      ],
    });
    expect(nomes()).toEqual(["Goblin 2", "Ogro", "Goblin 1", "Goblin 3", "goblin 4", "Ogro 2"]);
  });

  test("os PV de um exemplar não mudam com a Biblioteca, nem se o Inimigo faltar neste computador", async () => {
    iniciar({ inimigos: [{ inimigo: GOBLIN, quantidade: 1 }] });
    await reabrir([]);
    expect(combate().participantes).toMatchObject([
      { nome: "Goblin", estado: { pvAtuais: 7, pvMaximos: 7 }, aviso: expect.stringContaining("Livro dos Monstros") },
    ]);
    await reabrir([pacote("monstros", "Livro dos Monstros", "2014-09-30", [inimigo("goblin", "Goblin", 20, 14)])]);
    expect(combate().participantes).toMatchObject([{ estado: { pvMaximos: 7 }, aviso: null }]);
  });

  test("um Personagem excluído continua na ordem, com aviso, e volta ao normal se for restaurado", async () => {
    const grak = criarNpc("Grak");
    iniciar({ npcs: [{ npc: grak, aliado: false }], inimigos: [{ inimigo: GOBLIN, quantidade: 1 }] });
    regras.acoes.avancarTurno();
    regras.acoes.excluir(grak);
    const excluido = { nome: "Grak", detalhe: "NPC", estado: null, aviso: expect.stringContaining("Lixeira") };
    expect(combate().participantes[0]).toMatchObject(excluido);
    expect(vez()).toEqual([1, "Grak"]);
    expect(definir("Grak", 12)).toEqual(feito);
    expect(regras.acoes.avancarTurno()).toEqual(feito);

    regras.acoes.restaurar(grak);
    regras.acoes.alterarPersonagem(grak, { nome: "Grak, o Velho" });
    expect(combate().participantes[0]).toMatchObject({ nome: "Grak, o Velho", estado: { pvAtuais: 7 }, aviso: null });

    regras.acoes.excluir(grak);
    expect(await regras.acoes.apagarDeVez(grak)).toMatchObject(feito);
    await reabrir();
    expect(combate().participantes[0]).toMatchObject(excluido);
  });
});

describe("iniciativa", () => {
  beforeEach(() => {
    const [aria, bento] = [criarPc("Aria"), criarPc("Bento")];
    iniciar({
      pcs: [aria, bento],
      npcs: [{ npc: criarNpc("Grak", OGRO), aliado: false }],
      inimigos: [{ inimigo: GOBLIN, quantidade: 2 }],
    });
  });

  test("digitada, põe cada um na ordem; quem ainda não tem fica no fim", () => {
    expect(nomes()).toEqual(["Aria", "Bento", "Grak", "Goblin 1", "Goblin 2"]);
    expect(definir("Bento", 12)).toEqual(feito);
    expect(definir("Goblin 2", 18)).toEqual(feito);
    expect(definir("Grak", -1)).toEqual(feito);
    expect(nomes()).toEqual(["Goblin 2", "Bento", "Grak", "Aria", "Goblin 1"]);
    expect(iniciativas()).toEqual({ "Goblin 2": 18, Bento: 12, Grak: -1, Aria: null, "Goblin 1": null });
  });

  test("pode ser corrigida ou retirada", () => {
    definir("Bento", 12);
    definir("Aria", 15);
    definir("Bento", 20);
    expect(nomes().slice(0, 2)).toEqual(["Bento", "Aria"]);
    definir("Bento", null);
    expect(nomes()).toEqual(["Aria", "Grak", "Goblin 1", "Goblin 2", "Bento"]);
  });

  test("no empate, fica depois de quem já a tinha, e o Mestre troca se quiser", () => {
    definir("Goblin 1", 14);
    definir("Aria", 14);
    definir("Bento", 9);
    expect(nomes().slice(0, 3)).toEqual(["Goblin 1", "Aria", "Bento"]);
    const empatados = () =>
      combate().participantes.filter(({ empatado }) => empatado).map(({ nome }) => nome);
    expect(empatados()).toEqual(["Goblin 1", "Aria"]);

    expect(mover("Aria", 0)).toEqual(feito);
    expect(nomes().slice(0, 3)).toEqual(["Aria", "Goblin 1", "Bento"]);
    // De novo a mesma, ou a de outro, não desfaz a escolha.
    definir("Aria", 14);
    definir("Bento", 14);
    expect(nomes().slice(0, 3)).toEqual(["Aria", "Goblin 1", "Bento"]);
    expect(empatados()).toEqual(["Aria", "Goblin 1", "Bento"]);
  });

  test("a ordem pode contrariar as iniciativas, que continuam as mesmas", () => {
    definir("Aria", 20);
    definir("Bento", 10);
    mover("Bento", 0);
    expect(nomes().slice(0, 2)).toEqual(["Bento", "Aria"]);
    expect(iniciativas()).toMatchObject({ Bento: 10, Aria: 20 });
    mover("Bento", 4);
    expect(nomes().at(-1)).toBe("Bento");
  });

  test("a rolagem usa o bônus e o nome de cada um, no app ou com o d20 digitado", () => {
    const alvo = { de: idDoParticipante("Goblin 2"), chave: "iniciativa" };
    expect(regras.consultas.rolagemPreparada(alvo)).toMatchObject({
      ok: true,
      preparada: { de: "Goblin 2", rotulo: "Iniciativa", formula: "1d20+2", aceitaVantagem: true },
    });
    dados.push(11);
    expect(regras.acoes.rolar(alvo)).toMatchObject({ ok: true, rolagem: { de: "Goblin 2", total: 13 } });
    expect(regras.acoes.rolar(alvo, { digitados: [5] })).toMatchObject({ ok: true, rolagem: { total: 7 } });
    // Rolar só mostra; quem define é `definirIniciativa`.
    expect(iniciativas()["Goblin 2"]).toBeNull();
    // Destreza 8.
    const doNpc = { de: idDoParticipante("Grak"), chave: "iniciativa" };
    expect(regras.acoes.rolar(doNpc, { digitados: [5] })).toMatchObject({ ok: true, rolagem: { de: "Grak", total: 4 } });
  });

  test("a de um PC vem da Ficha completa, também com Valor fixado", () => {
    const aria = idDoParticipante("Aria");
    const alvo = { de: aria, chave: "iniciativa" };
    expect(regras.acoes.rolar(alvo)).toMatchObject(recusa("Ainda não dá para rolar Iniciativa"));
    regras.acoes.alterarFichaCompleta(aria, { atributos: { des: 16 } });
    expect(regras.acoes.rolar(alvo, { digitados: [10] })).toMatchObject({ ok: true, rolagem: { total: 13 } });
    regras.acoes.alterarFichaCompleta(aria, { fixados: { iniciativa: 7 } });
    expect(regras.acoes.rolar(alvo, { digitados: [10] })).toMatchObject({ ok: true, rolagem: { total: 17 } });
  });

  test("rola de uma vez as que faltam, menos as dos PCs", () => {
    definir("Goblin 1", 3);
    dados.push(10, 15);
    expect(regras.acoes.rolarIniciativas()).toEqual(feito);
    expect(iniciativas()).toEqual({ "Goblin 2": 17, Grak: 9, "Goblin 1": 3, Aria: null, Bento: null });
    // Não falta mais nenhuma: nenhum dado é rolado.
    expect(regras.acoes.rolarIniciativas()).toEqual(feito);
  });

  test("ao rolar as que faltam, quem não pode fica sem; se for o único, diz por quê", () => {
    regras.acoes.excluir(idDoParticipante("Grak"));
    dados.push(10, 15);
    expect(regras.acoes.rolarIniciativas()).toEqual(feito);
    expect(iniciativas()).toMatchObject({ Grak: null, "Goblin 1": 12, "Goblin 2": 17 });
    expect(regras.acoes.rolarIniciativas()).toMatchObject(recusa("não existe mais"));
  });

  test("um total rolado fora do limite não é gravado, e a Campanha continua abrindo", async () => {
    const npc = criarNpc("Rápido", OGRO);
    regras.acoes.encerrarCombate();
    const completo = idDe(regras.acoes.criarPersonagem({ tipo: "npc", nome: "Ligeiro" }));
    regras.acoes.alterarFichaCompleta(completo, { fixados: { iniciativa: 1000 } });
    iniciar({
      npcs: [
        { npc: completo, aliado: false },
        { npc, aliado: false },
      ],
    });
    dados.push(10, 10);
    expect(regras.acoes.rolarIniciativas()).toEqual(feito);
    expect(iniciativas()).toEqual({ Rápido: 9, Ligeiro: null });
    dados.push(10);
    expect(regras.acoes.rolarIniciativas()).toMatchObject(recusa("número inteiro"));
    await regras.acoes.salvarPendencias();
    await reabrir();
    expect(iniciativas()).toEqual({ Rápido: 9, Ligeiro: null });
  });

  test("recusa o que não serve, sem mudar nada", () => {
    for (const errada of [1.5, NaN, 1000, -100]) {
      expect(definir("Aria", errada)).toMatchObject(recusa("número inteiro"));
    }
    for (const errada of [-1, 5, 0.5]) expect(mover("Aria", errada)).toMatchObject(recusa("posição"));
    expect(regras.acoes.definirIniciativa("outro", 10)).toMatchObject(recusa("não está mais no Combate"));
    expect(regras.acoes.moverNoCombate("outro", 0)).toMatchObject(recusa("não está mais no Combate"));
    expect(nomes()).toEqual(["Aria", "Bento", "Grak", "Goblin 1", "Goblin 2"]);
  });
});

describe("turnos", () => {
  beforeEach(() => {
    iniciar({ inimigos: [{ inimigo: GOBLIN, quantidade: 3 }] });
    definir("Goblin 1", 5);
    definir("Goblin 2", 15);
    definir("Goblin 3", 10);
  });

  test("avançar passa por todos e, depois do último, começa outra rodada", () => {
    expect(vez()).toEqual([0, null]);
    const passados = Array.from({ length: 4 }, () => {
      expect(regras.acoes.avancarTurno()).toEqual(feito);
      return vez();
    });
    expect(passados).toEqual([
      [1, "Goblin 2"],
      [1, "Goblin 3"],
      [1, "Goblin 1"],
      [2, "Goblin 2"],
    ]);
  });

  test("voltar refaz o caminho até o primeiro turno, também para a rodada anterior", () => {
    for (let turno = 0; turno < 4; turno++) regras.acoes.avancarTurno();
    expect(regras.acoes.voltarTurno()).toEqual(feito);
    expect(vez()).toEqual([1, "Goblin 1"]);
    regras.acoes.voltarTurno();
    expect(combate().podeVoltar).toBe(true);
    regras.acoes.voltarTurno();
    expect(vez()).toEqual([1, "Goblin 2"]);
    expect(combate().podeVoltar).toBe(false);
    expect(regras.acoes.voltarTurno()).toMatchObject(recusa("Não há um turno antes"));
    expect(vez()).toEqual([1, "Goblin 2"]);
  });

  test("antes do primeiro turno, não há para onde voltar", () => {
    expect(combate().podeVoltar).toBe(false);
    expect(regras.acoes.voltarTurno()).toMatchObject(recusa("Não há um turno antes"));
  });

  test("mudar a ordem ou a iniciativa não tira o turno de quem está agindo", () => {
    regras.acoes.avancarTurno();
    mover("Goblin 2", 2);
    expect(vez()).toEqual([1, "Goblin 2"]);
    definir("Goblin 1", 30);
    expect(nomes()).toEqual(["Goblin 1", "Goblin 3", "Goblin 2"]);
    expect(vez()).toEqual([1, "Goblin 2"]);
    regras.acoes.avancarTurno();
    expect(vez()).toEqual([2, "Goblin 1"]);
  });

  test("sem Combate, nenhuma ação dele vale", () => {
    regras.acoes.encerrarCombate();
    const acoes = [
      regras.acoes.avancarTurno(),
      regras.acoes.voltarTurno(),
      regras.acoes.rolarIniciativas(),
      regras.acoes.definirIniciativa("outro", 1),
      regras.acoes.moverNoCombate("outro", 1),
    ];
    for (const resultado of acoes) expect(resultado).toMatchObject(recusa("Não há um Combate"));
  });
});

describe("como é guardado", () => {
  /** Um Combate na 1ª rodada, no segundo turno. */
  async function lutar(): Promise<void> {
    iniciar({ pcs: [criarPc("Aria")], inimigos: [{ inimigo: GOBLIN, quantidade: 1 }] });
    definir("Aria", 10);
    definir("Goblin", 10);
    mover("Goblin", 0);
    regras.acoes.avancarTurno();
    regras.acoes.avancarTurno();
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
  }

  const lerArquivo = () => JSON.parse(disco.conteudo(PASTA, ARQUIVO)!);

  test("como o que o Mestre fez, em sequência, e reabrir volta ao mesmo turno", async () => {
    await lutar();
    const antes = combate();
    const [aria, goblin] = [idDoParticipante("Aria"), idDoParticipante("Goblin")];
    expect(lerArquivo()).toMatchObject({
      versaoDoFormato: 1,
      combate: {
        nome: null,
        inicio: [
          { tipo: "pc", id: aria, nome: "Aria" },
          { tipo: "inimigo", id: goblin, inimigo: GOBLIN, nome: "Goblin", pvMaximos: 7 },
        ],
        acoes: [
          { tipo: "iniciativa", valores: [{ participante: aria, iniciativa: 10 }] },
          { tipo: "iniciativa", valores: [{ participante: goblin, iniciativa: 10 }] },
          { tipo: "mover", participante: goblin, posicao: 0 },
          { tipo: "avancar" },
          { tipo: "avancar" },
        ],
      },
      citados: [{ id: GOBLIN, nome: "Goblin", pacote: { id: "monstros", nome: "Livro dos Monstros" } }],
    });
    await reabrir();
    expect(combate()).toEqual(antes);
    expect(vez()).toEqual([1, "Aria"]);
  });

  test("o que não muda nada não é uma ação", async () => {
    await lutar();
    const antes = lerArquivo();
    definir("Aria", 10);
    mover("Goblin", 0);
    regras.acoes.voltarTurno();
    regras.acoes.voltarTurno();
    await regras.acoes.salvarPendencias();
    expect(lerArquivo().combate.acoes).toEqual([...antes.combate.acoes, { tipo: "voltar" }]);
  });

  test("cada Campanha tem o seu", async () => {
    await lutar();
    expect(await criarCampanha(OUTRA_PASTA)).toEqual(feito);
    expect(regras.consultas.combate()).toBeNull();
    iniciar({ inimigos: [{ inimigo: OGRO, quantidade: 1 }] });
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
    expect(nomes()).toEqual(["Goblin", "Aria"]);
    await regras.acoes.fecharCampanha();
    expect(regras.consultas.combate()).toBeNull();
  });

  test("um arquivo danificado impede abrir a Campanha e não é alterado", async () => {
    await lutar();
    const bom = lerArquivo();
    const { inicio, acoes } = bom.combate;
    const errados = [
      { ...bom, combate: undefined },
      { ...bom, citados: "goblin" },
      { ...bom, combate: { ...bom.combate, inicio: [] } },
      { ...bom, combate: { ...bom.combate, inicio: [inicio[0], inicio[0]] } },
      { ...bom, combate: { ...bom.combate, acoes: [...acoes, { tipo: "outra" }] } },
      { ...bom, combate: { ...bom.combate, acoes: [{ tipo: "mover", participante: "x", posicao: -1 }] } },
    ];
    for (const errado of errados) {
      const texto = JSON.stringify(errado);
      await abrir();
      disco.colocar(PASTA, ARQUIVO, texto);
      expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({
        ok: false,
        erro: { codigo: "arquivo-danificado", mensagem: expect.stringContaining(ARQUIVO) },
      });
      expect(disco.conteudo(PASTA, ARQUIVO)).toBe(texto);
    }
  });

  test("uma pasta que só tem um Combate não recebe outra Campanha", async () => {
    disco.colocar(OUTRA_PASTA, ARQUIVO, "{}");
    expect(await criarCampanha(OUTRA_PASTA)).toMatchObject(recusa(ARQUIVO));
  });

  test("as cópias de segurança levam o Combate, e restaurar uma de antes dele o retira", async () => {
    await reabrir();
    await lutar();
    await reabrir();
    const listar = async () => {
      const lidas = await regras.acoes.listarCopias(PASTA);
      if (!lidas.ok) throw new Error(lidas.erro.mensagem);
      return lidas.copias;
    };
    const [com, sem] = await listar();
    expect(await regras.acoes.restaurarCopia(PASTA, sem!.id)).toEqual(feito);
    expect(regras.consultas.combate()).toBeNull();
    expect(disco.conteudo(PASTA, ARQUIVO)).toBeUndefined();
    expect(await regras.acoes.restaurarCopia(PASTA, com!.id)).toEqual(feito);
    expect(vez()).toEqual([1, "Aria"]);
  });

  test("exportar e importar leva o Combate e o Conteúdo próprio e os Pacotes de que ele precisa", async () => {
    const proprio = idDe(regras.acoes.duplicarNaBiblioteca(OGRO));
    iniciar({
      inimigos: [
        { inimigo: GOBLIN, quantidade: 1 },
        { inimigo: proprio, quantidade: 1 },
      ],
    });
    regras.acoes.avancarTurno();
    const antes = combate();
    expect(await regras.acoes.exportarCampanha(ZIP)).toMatchObject(feito);

    // Outro computador, sem nada.
    const exportado = disco.exportado(ZIP)!;
    disco = new ArmazenamentoEmMemoria();
    disco.criarPasta(PASTA);
    disco.colocarExportado(ZIP, exportado);
    await abrir([]);
    expect(await regras.acoes.examinarExportado(ZIP)).toMatchObject({
      ok: true,
      exame: { pacotesAusentes: ["Livro dos Monstros"] },
    });
    const destino = { tipo: "nova", pasta: PASTA } as const;
    expect(await regras.acoes.importarCampanha(ZIP, { destino })).toMatchObject(feito);
    expect(combate()).toMatchObject({ ...antes, participantes: [{ nome: "Goblin" }, { item: proprio, aviso: null }] });
    expect(regras.consultas.nomeDoLink(GOBLIN)).toContain("Livro dos Monstros");
  });
});
