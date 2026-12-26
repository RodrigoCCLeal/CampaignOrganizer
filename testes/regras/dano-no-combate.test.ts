import { beforeEach, describe, expect, test } from "vitest";
import type {
  AlvoDoPedido,
  CombateDescrito,
  ModuloDeRegras,
  NovoCombate,
  ParcelaDeDano,
  ResultadoDaCriacao,
  ValorSugerido,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, paragrafo, type Objeto } from "./apoio-da-biblioteca";

const PASTA = "D:\\Mesas\\Barovia";
const ARQUIVO = "combate.json";
const NAO_MAGICOS = "de ataques não mágicos";

const inimigo = (chave: string, nome: string, pv: number, outros: Objeto = {}) =>
  item("inimigo", chave, nome, {
    tamanho: "medio",
    tipoDeCriatura: "humanoide",
    tendencia: "neutro",
    ca: { valor: 12 },
    pv: { media: pv },
    deslocamento: [{ modo: "caminhada", metros: 9 }],
    atributos: { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 },
    nd: 1,
    xp: 200,
    ...outros,
  });

const monstros = pacote("monstros", "Livro dos Monstros", "2014-09-30", [
  inimigo("goblin", "Goblin", 7, {
    acoes: [
      {
        nome: "Mordida",
        texto: [paragrafo("Um texto.")],
        ataque: 4,
        danos: [
          { formula: "1d6+2", tipo: "perfurante" },
          { formula: "2d4", tipo: "veneno" },
          { formula: "1", tipo: "fogo" },
        ],
      },
    ],
  }),
  inimigo("ogre", "Ogro", 59),
  inimigo("salamander", "Salamandra", 90, {
    vulnerabilidades: [{ tipos: ["frio"] }],
    // Repetida, o aviso é um só.
    resistencias: [
      { tipos: ["concussao", "cortante"], condicao: NAO_MAGICOS },
      { tipos: ["cortante"], condicao: NAO_MAGICOS },
    ],
    imunidades: [{ tipos: ["fogo"] }],
  }),
  inimigo("tiefling", "Tiefling", 30, {
    vulnerabilidades: [{ tipos: ["trovejante"] }],
    // A mesma duas vezes não reduz duas vezes.
    resistencias: [
      { tipos: ["fogo", "trovejante"] },
      { tipos: ["fogo"], condicao: "de magias" },
      { tipos: ["fogo"] },
    ],
  }),
  item("equipamento", "longsword", "Espada Longa", {
    categoria: "arma",
    grupo: "marcial",
    alcance: "corpo-a-corpo",
    dano: { formula: "1d8", tipo: "cortante" },
    propriedades: ["versatil"],
    danoComDuasMaos: "1d10",
  }),
  item("item-magico", "ring", "Anel do Gelo", {
    tipoDeItem: "anel",
    raridade: "raro",
    efeitos: [
      { tipo: "resistencia", danos: ["frio"] },
      { tipo: "resistencia", danos: ["cortante"], condicao: NAO_MAGICOS },
      { tipo: "imunidade", danos: ["veneno"] },
    ],
  }),
]);

const ninguem: NovoCombate = { encontro: null, pcs: [], npcs: [], inimigos: [] };
const feito = { ok: true };
const recusa = (parte: string) => ({ ok: false, erro: { mensagem: expect.stringContaining(parte) } });

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;
let dados: number[];

async function abrir(pacotes: readonly object[] = [monstros]): Promise<void> {
  dados = [];
  regras = montarApp(disco, undefined, pacotes.map((conteudo) => JSON.stringify(conteudo)), dados);
  expect(await regras.acoes.iniciar()).toEqual(feito);
}

async function reabrir(pacotes?: readonly object[]): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual(feito);
  await abrir(pacotes);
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

const criarNpc = (nome: string, origem: string) =>
  idDe(regras.acoes.criarPersonagem({ tipo: "npc", nome, ficha: { tipo: "simples", inimigo: origem } }));

function iniciar(novo: Partial<NovoCombate>): void {
  expect(regras.acoes.iniciarCombate({ ...ninguem, ...novo })).toEqual(feito);
}

const exemplares = (...chaves: string[]) =>
  chaves.map((chave) => ({ inimigo: `inimigo:${chave}`, quantidade: 1 }));

function combate(): CombateDescrito {
  const descrito = regras.consultas.combate();
  if (!descrito) throw new Error("Não há Combate.");
  return descrito;
}

function participante(nome: string) {
  const achado = combate().participantes.find((quem) => quem.nome === nome);
  if (!achado) throw new Error(`${nome} não está no Combate.`);
  return achado;
}

const idNoCombate = (nome: string) => participante(nome).id;
const pv = (nome: string) => participante(nome).estado?.pvAtuais;
const estadoDaFicha = (id: string) => regras.consultas.ficha(id)!.estado;

const alvo = (nome: string, metade = false): AlvoDoPedido => ({ participante: idNoCombate(nome), metade });

function sugerir(parcelas: readonly ParcelaDeDano[], ...alvos: AlvoDoPedido[]): readonly ValorSugerido[] {
  const resultado = regras.consultas.sugestaoNoCombate({ tipo: "dano", parcelas, alvos });
  if (!resultado.ok) throw new Error(resultado.erro.mensagem);
  return resultado.alvos;
}

const aplicar = (tipo: "dano" | "cura", valores: Readonly<Record<string, number>>) =>
  regras.acoes.aplicarNoCombate({
    tipo,
    alvos: Object.entries(valores).map(([nome, valor]) => ({ participante: idNoCombate(nome), valor })),
  });

const lerArquivo = () => JSON.parse(disco.conteudo(PASTA, ARQUIVO)!);

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  await abrir();
  expect(
    await regras.acoes.criarCampanha({ nome: "Barovia", sistema: "dnd5e-2014", evolucao: "xp", pasta: PASTA }),
  ).toEqual(feito);
});

describe("a sugestão de dano", () => {
  beforeEach(() => iniciar({ inimigos: exemplares("goblin", "ogre", "salamander", "tiefling") }));

  test("sem defesas, é o próprio dano, e nada muda no Combate", () => {
    expect(sugerir([{ valor: 28, tipo: "fogo" }], alvo("Ogro"))).toEqual([
      { participante: idNoCombate("Ogro"), nome: "Ogro", valor: 28, motivos: [], avisos: [] },
    ]);
    expect(pv("Ogro")).toBe(59);
    expect(combate().ultimaAcao).toBeNull();
  });

  test("uma bola de fogo em vários: metade para quem passou, antes da resistência, e o motivo de cada um", () => {
    const sugeridos = sugerir(
      [{ valor: 27, tipo: "fogo" }],
      alvo("Goblin"),
      alvo("Ogro", true),
      alvo("Tiefling", true),
      alvo("Salamandra", true),
    );
    expect(sugeridos.map(({ nome, valor, motivos }) => [nome, valor, motivos])).toEqual([
      ["Goblin", 27, []],
      ["Ogro", 13, ["Metade: 27 → 13."]],
      ["Tiefling", 6, ["Metade: 27 → 13.", "Resistência a fogo: 13 → 6."]],
      ["Salamandra", 0, ["Metade: 27 → 13.", "Imunidade a fogo: 13 → 0."]],
    ]);
    // A condicional não mudaria nada: ele já resiste.
    expect(sugeridos[2]!.avisos).toEqual([]);
  });

  test("a vulnerabilidade dobra, e vem depois da resistência", () => {
    expect(sugerir([{ valor: 9, tipo: "frio" }], alvo("Salamandra"))).toMatchObject([
      { valor: 18, motivos: ["Vulnerabilidade a frio: 9 → 18."] },
    ]);
    expect(sugerir([{ valor: 9, tipo: "trovejante" }], alvo("Tiefling"))).toMatchObject([
      { valor: 8, motivos: ["Resistência a trovejante: 9 → 4.", "Vulnerabilidade a trovejante: 4 → 8."] },
    ]);
  });

  test("com mais de um tipo, cada um tem a sua conta, e os do mesmo tipo se somam antes", () => {
    const parcelas: ParcelaDeDano[] = [
      { valor: 5, tipo: "fogo" },
      { valor: 7, tipo: "perfurante" },
      { valor: 4, tipo: "fogo" },
    ];
    expect(sugerir(parcelas, alvo("Tiefling"), alvo("Tiefling", true))).toMatchObject([
      { valor: 11, motivos: ["Resistência a fogo: 9 → 4."] },
      {
        valor: 5,
        motivos: ["Metade de fogo: 9 → 4.", "Resistência a fogo: 4 → 2.", "Metade de perfurante: 7 → 3."],
      },
    ]);
  });

  test("uma defesa que nem sempre vale não é descontada, e o aviso diz como ficaria", () => {
    expect(sugerir([{ valor: 11, tipo: "cortante" }, { valor: 3, tipo: "frio" }], alvo("Salamandra"))).toMatchObject([
      {
        valor: 17,
        motivos: ["Vulnerabilidade a frio: 3 → 6."],
        avisos: [`Resistência a cortante só ${NAO_MAGICOS}: não aplicada. Se valer, o total é 11.`],
      },
    ]);
  });

  test("sem tipo, nenhuma defesa entra na conta, e isso é dito", () => {
    expect(sugerir([{ valor: 10, tipo: null }], alvo("Salamandra", true), alvo("Ogro"))).toMatchObject([
      { valor: 5, avisos: ["Há dano sem tipo: as defesas deste alvo a certos tipos não foram consideradas nele."] },
      { valor: 10, avisos: [] },
    ]);
  });

  test("sem o Inimigo neste computador, avisa que as defesas dele não são conhecidas", async () => {
    await reabrir([]);
    expect(sugerir([{ valor: 10, tipo: "fogo" }], alvo("Salamandra"))).toMatchObject([
      { valor: 10, motivos: [], avisos: [expect.stringContaining("defesas")] },
    ]);
  });

  test("recusa o que não dá para calcular", () => {
    const pedir = (parcelas: ParcelaDeDano[], ...alvos: AlvoDoPedido[]) =>
      regras.consultas.sugestaoNoCombate({ tipo: "dano", parcelas, alvos });
    const fogo: ParcelaDeDano = { valor: 5, tipo: "fogo" };
    for (const valor of [-1, 1.5, NaN]) {
      expect(pedir([{ valor, tipo: "fogo" }], alvo("Ogro"))).toMatchObject(recusa("número inteiro"));
    }
    expect(pedir([], alvo("Ogro"))).toMatchObject(recusa("dano"));
    expect(pedir([fogo], { participante: "outro" })).toMatchObject(recusa("não está mais no Combate"));
    regras.acoes.encerrarCombate();
    expect(pedir([fogo])).toMatchObject(recusa("Não há um Combate"));
  });
});

describe("as defesas de um Personagem", () => {
  test("são as da Ficha em uso, também as que vêm de Efeitos, com a origem", () => {
    const aria = criarPc("Aria");
    const anel = idDe(regras.acoes.acrescentarAoInventario(aria, { item: "item-magico:ring" }));
    iniciar({ pcs: [aria], npcs: [{ npc: criarNpc("Zariel", "inimigo:tiefling"), aliado: true }] });
    const tipos: ParcelaDeDano[] = [
      { valor: 9, tipo: "frio" },
      { valor: 5, tipo: "veneno" },
      { valor: 8, tipo: "cortante" },
      { valor: 3, tipo: "fogo" },
    ];
    regras.acoes.alterarNoInventario(aria, anel, { equipado: true });
    expect(sugerir(tipos, alvo("Aria"), alvo("Zariel"))).toMatchObject([
      {
        valor: 15,
        motivos: ["Resistência a frio (Anel do Gelo): 9 → 4.", "Imunidade a veneno (Anel do Gelo): 5 → 0."],
        avisos: [`Resistência a cortante só ${NAO_MAGICOS} (Anel do Gelo): não aplicada. Se valer, o total é 11.`],
      },
      { valor: 23, motivos: ["Resistência a fogo: 3 → 1."], avisos: [] },
    ]);
  });

  test("quem está petrificado resiste a todo dano, também ao sem tipo", () => {
    const aria = criarPc("Aria");
    regras.acoes.alterarEstado(aria, { condicoes: ["petrificado"] });
    iniciar({ pcs: [aria] });
    expect(sugerir([{ valor: 9, tipo: "fogo" }], alvo("Aria"))).toMatchObject([
      { valor: 4, motivos: ["Resistência a todo dano (petrificado): 9 → 4."] },
    ]);
    expect(sugerir([{ valor: 9, tipo: null }], alvo("Aria"))).toMatchObject([{ valor: 4, avisos: [] }]);
  });

  test("com algo da Ficha ausente da Biblioteca, avisa que podem estar incompletas", async () => {
    const aria = criarPc("Aria");
    const anel = idDe(regras.acoes.acrescentarAoInventario(aria, { item: "item-magico:ring" }));
    regras.acoes.alterarNoInventario(aria, anel, { equipado: true });
    iniciar({ pcs: [aria] });
    await reabrir([]);
    expect(sugerir([{ valor: 9, tipo: "frio" }], alvo("Aria"))).toMatchObject([
      { valor: 9, avisos: [expect.stringContaining("Biblioteca")] },
    ]);
  });
});

describe("a sugestão de cura", () => {
  test("não tem tipo nem defesas, e também pode ser a metade", () => {
    iniciar({ inimigos: exemplares("ogre", "salamander") });
    const alvos = [alvo("Ogro"), alvo("Salamandra", true)];
    expect(regras.consultas.sugestaoNoCombate({ tipo: "cura", valor: 9, alvos })).toMatchObject({
      ok: true,
      alvos: [
        { nome: "Ogro", valor: 9, motivos: [] },
        { nome: "Salamandra", valor: 4, motivos: ["Metade: 9 → 4."], avisos: [] },
      ],
    });
  });
});

describe("aplicar", () => {
  let aria: string;
  let grak: string;

  beforeEach(() => {
    aria = criarPc("Aria");
    grak = criarNpc("Grak", "inimigo:tiefling");
    iniciar({ pcs: [aria], npcs: [{ npc: grak, aliado: false }], inimigos: exemplares("goblin", "ogre") });
  });

  test("o valor confirmado, que pode não ser o sugerido, muda o exemplar e a própria Ficha", () => {
    expect(sugerir([{ valor: 9, tipo: "fogo" }], alvo("Grak"))).toMatchObject([{ valor: 4 }]);
    expect(aplicar("dano", { Aria: 8, Grak: 5, Goblin: 3, Ogro: 0 })).toEqual(feito);
    expect(["Aria", "Grak", "Goblin", "Ogro"].map(pv)).toEqual([12, 25, 4, 59]);
    expect(estadoDaFicha(aria).pvAtuais).toBe(12);
    expect(estadoDaFicha(grak).pvAtuais).toBe(25);
    expect(aplicar("cura", { Aria: 5, Goblin: 50 })).toEqual(feito);
    expect(["Aria", "Goblin"].map(pv)).toEqual([17, 7]);
    expect(estadoDaFicha(aria).pvAtuais).toBe(17);
  });

  test("o dano sai antes dos PV temporários e não passa de 0; a cura levanta quem está em 0", () => {
    regras.acoes.alterarEstado(aria, { pvTemporarios: 5 });
    aplicar("dano", { Aria: 3 });
    expect(estadoDaFicha(aria)).toMatchObject({ pvAtuais: 20, pvTemporarios: 2 });
    aplicar("dano", { Aria: 40, Goblin: 40 });
    expect(estadoDaFicha(aria)).toMatchObject({ pvAtuais: 0, pvTemporarios: 0 });
    expect(pv("Goblin")).toBe(0);
    aplicar("cura", { Aria: 1, Goblin: 2 });
    expect(["Aria", "Goblin"].map(pv)).toEqual([1, 2]);
  });

  test("desfazer devolve os PV do exemplar e das duas Fichas, também depois de reabrir", async () => {
    regras.acoes.alterarEstado(aria, { pvTemporarios: 5 });
    aplicar("dano", { Aria: 8, Grak: 5, Goblin: 3 });
    aplicar("cura", { Aria: 1, Grak: 1, Goblin: 1 });
    await reabrir();
    expect(["Aria", "Grak", "Goblin"].map(pv)).toEqual([18, 26, 5]);
    expect(regras.acoes.desfazerNoCombate()).toEqual({ ok: true, aviso: null });
    expect(["Aria", "Grak", "Goblin"].map(pv)).toEqual([17, 25, 4]);
    await reabrir();
    expect(regras.acoes.desfazerNoCombate()).toEqual({ ok: true, aviso: null });
    expect(["Aria", "Grak", "Goblin"].map(pv)).toEqual([20, 30, 7]);
    expect(estadoDaFicha(aria)).toMatchObject({ pvAtuais: 20, pvTemporarios: 5 });
    await reabrir();
    expect(estadoDaFicha(aria)).toMatchObject({ pvAtuais: 20, pvTemporarios: 5 });
    // Com todos os PV de novo, e não com um número: acompanha o máximo.
    regras.acoes.alterarFichaCompleta(aria, { fixados: { pv: 30 } });
    expect(estadoDaFicha(aria).pvAtuais).toBe(30);
  });

  test("a Ficha editada fora do Combate, antes ou depois do dano, não se perde ao desfazer", () => {
    aplicar("dano", { Aria: 5, Grak: 5 });
    regras.acoes.alterarEstado(aria, { pvAtuais: 10 });
    regras.acoes.alterarPersonagem(grak, { nome: "Grak, o Velho" });
    aplicar("dano", { Aria: 4 });
    expect(estadoDaFicha(aria).pvAtuais).toBe(6);
    expect(regras.acoes.desfazerNoCombate()).toEqual({ ok: true, aviso: null });
    expect(estadoDaFicha(aria).pvAtuais).toBe(10);
    const aviso = expect.stringMatching(/Aria: ficou como está .* \(PV\)\.$/);
    expect(regras.acoes.desfazerNoCombate()).toEqual({ ok: true, aviso });
    expect(estadoDaFicha(aria).pvAtuais).toBe(10);
    expect(pv("Grak, o Velho")).toBe(30);
  });

  test("guarda o dano de cada alvo e o que passou de 0, também de quem já estava em 0", async () => {
    regras.acoes.alterarEstado(aria, { pvTemporarios: 5 });
    aplicar("dano", { Aria: 32, Goblin: 7, Ogro: 0 });
    aplicar("dano", { Aria: 6 });
    aplicar("cura", { Aria: 3, Goblin: 0, Ogro: 4 });
    await regras.acoes.salvarPendencias();
    const { versaoDoFormato, combate } = lerArquivo();
    expect(versaoDoFormato).toBe(6);
    const goblin = idNoCombate("Goblin");
    expect(combate.acoes).toEqual([
      {
        tipo: "dano",
        alvos: [
          { participante: aria, valor: 32, excedente: 7 },
          { participante: goblin, valor: 7, excedente: 0 },
        ],
        fichas: [
          {
            personagem: aria,
            ficha: "completa",
            antes: { pvAtuais: null, pvTemporarios: 5 },
            depois: { pvAtuais: 0, pvTemporarios: 0 },
          },
        ],
      },
      { tipo: "dano", alvos: [{ participante: aria, valor: 6, excedente: 6 }] },
      {
        tipo: "cura",
        // O Ogro já tinha todos.
        alvos: [{ participante: aria, valor: 3 }],
        fichas: [{ personagem: aria, ficha: "completa", antes: { pvAtuais: 0 }, depois: { pvAtuais: 3 } }],
      },
    ]);
  });

  test("o que não muda nada não é uma ação", () => {
    expect(aplicar("dano", { Aria: 0, Goblin: 0 })).toEqual(feito);
    expect(aplicar("cura", { Aria: 5, Goblin: 5 })).toEqual(feito);
    expect(combate().ultimaAcao).toBeNull();
  });

  test("diz o que será desfeito", () => {
    aplicar("dano", { Aria: 5 });
    expect(combate().ultimaAcao).toBe("dano de 5 em Aria");
    aplicar("dano", { Aria: 5, Goblin: 2, Ogro: 0 });
    expect(combate().ultimaAcao).toBe("dano em 2 Participantes");
    aplicar("cura", { Goblin: 1 });
    expect(combate().ultimaAcao).toBe("cura de 1 em Goblin");
  });

  test("ou vale para todos, ou para nenhum: diz de quem é o problema", () => {
    const semPv = idDe(regras.acoes.criarPersonagem({ tipo: "npc", nome: "Vulto" }));
    const excluido = criarNpc("Fugitivo", "inimigo:ogre");
    regras.acoes.encerrarCombate();
    iniciar({
      npcs: [semPv, excluido].map((npc) => ({ npc, aliado: false })),
      inimigos: exemplares("goblin"),
    });
    expect(aplicar("dano", { Goblin: 3, Vulto: 3 })).toMatchObject(recusa("Vulto: Anote antes os PV atuais"));
    regras.acoes.excluir(excluido);
    expect(aplicar("dano", { Goblin: 3, Fugitivo: 3 })).toMatchObject(recusa("Fugitivo"));
    const goblin = { participante: idNoCombate("Goblin"), valor: 3 };
    const recusados: [readonly (typeof goblin)[], string][] = [
      [[], "ao menos um"],
      [[goblin, goblin], "repetido"],
      [[goblin, { participante: "outro", valor: 1 }], "não está mais no Combate"],
      [[{ ...goblin, valor: -1 }], "número inteiro"],
      [[{ ...goblin, valor: 1.5 }], "número inteiro"],
      [[{ ...goblin, valor: NaN }], "número inteiro"],
    ];
    for (const tipo of ["dano", "cura"] as const) {
      for (const [alvos, mensagem] of recusados) {
        expect(regras.acoes.aplicarNoCombate({ tipo, alvos })).toMatchObject(recusa(mensagem));
      }
    }
    expect(pv("Goblin")).toBe(7);
    expect(combate().ultimaAcao).toBeNull();
    regras.acoes.encerrarCombate();
    expect(regras.acoes.aplicarNoCombate({ tipo: "dano", alvos: [goblin] })).toMatchObject(
      recusa("Não há um Combate"),
    );
  });
});

describe("rolar o dano", () => {
  test("traz os danos de um Inimigo ou de uma Ficha, com o tipo, para rolar ou digitar os dados", () => {
    const aria = criarPc("Aria");
    const grak = criarNpc("Grak", "inimigo:goblin");
    iniciar({ pcs: [aria], npcs: [{ npc: grak, aliado: false }], inimigos: exemplares("goblin", "ogre") });
    const mordida = [
      { chave: "dano:acoes:0:0", nome: "Mordida", escrito: "1d6+2 perfurante", tipo: "perfurante" },
      { chave: "dano:acoes:0:1", nome: "Mordida", escrito: "2d4 veneno", tipo: "veneno" },
    ];
    const danosDe = (nome: string) => regras.consultas.danosNoCombate(idNoCombate(nome));
    expect(danosDe("Goblin")).toEqual(mordida);
    expect(danosDe("Grak")).toEqual(mordida);
    expect(danosDe("Ogro")).toEqual([]);
    expect(danosDe("Aria")).toEqual([]);
    expect(regras.consultas.danosNoCombate("outro")).toEqual([]);

    const espada = idDe(regras.acoes.acrescentarAoInventario(aria, { item: "equipamento:longsword" }));
    regras.acoes.alterarNoInventario(aria, espada, { equipado: true });
    // Sem a Força, ainda não dá para rolar.
    expect(danosDe("Aria")).toEqual([]);
    regras.acoes.alterarFichaCompleta(aria, { atributos: { for: 16 } });
    expect(danosDe("Aria")).toEqual([
      { chave: `dano:${espada}`, nome: "Espada Longa (dano)", escrito: "1d8+3 cortante", tipo: "cortante" },
      {
        chave: `dano-duas-maos:${espada}`,
        nome: "Espada Longa (dano com duas mãos)",
        escrito: "1d10+3 cortante",
        tipo: "cortante",
      },
    ]);

    const de = idNoCombate("Goblin");
    dados.push(4);
    expect(regras.acoes.rolar({ de, chave: mordida[0]!.chave })).toMatchObject({ ok: true, rolagem: { total: 6 } });
    const digitada = regras.acoes.rolar({ de, chave: mordida[1]!.chave }, { digitados: [5] });
    expect(digitada).toMatchObject({ ok: true, rolagem: { total: 5 } });
    expect(sugerir([{ valor: 6, tipo: "perfurante" }, { valor: 5, tipo: "veneno" }], alvo("Ogro"))).toMatchObject([
      { valor: 11 },
    ]);
  });
});

describe("o arquivo", () => {
  test("os das versões anteriores abrem como estavam e recebem dano", async () => {
    iniciar({ inimigos: exemplares("goblin", "ogre") });
    regras.acoes.avancarTurno();
    await regras.acoes.salvarPendencias();
    const arquivo = lerArquivo();
    for (const versaoDoFormato of [1, 2, 3]) {
      disco.colocar(PASTA, ARQUIVO, JSON.stringify({ ...arquivo, versaoDoFormato }));
      await abrir();
      expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
      expect(combate().ultimaAcao).toBe("próximo turno");
      expect(aplicar("dano", { Goblin: 2 })).toEqual(feito);
      expect(pv("Goblin")).toBe(5);
      await regras.acoes.salvarPendencias();
    }
  });

  test("com um dano que não serve, é danificado", async () => {
    iniciar({ inimigos: exemplares("goblin") });
    await regras.acoes.salvarPendencias();
    const arquivo = lerArquivo();
    const certo = { participante: idNoCombate("Goblin"), valor: 2, excedente: 0 };
    const errados = [
      { tipo: "dano", alvos: [] },
      { tipo: "dano", alvos: [certo, certo] },
      { tipo: "dano", alvos: [{ ...certo, valor: 0 }] },
      { tipo: "dano", alvos: [{ ...certo, excedente: -1 }] },
      { tipo: "cura", alvos: [certo] },
    ];
    for (const errado of errados) {
      disco.colocar(PASTA, ARQUIVO, JSON.stringify({ ...arquivo, combate: { ...arquivo.combate, acoes: [errado] } }));
      await abrir();
      expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({ erro: { codigo: "arquivo-danificado" } });
    }
  });
});
