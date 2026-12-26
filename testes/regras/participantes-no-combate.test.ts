import { beforeEach, describe, expect, test } from "vitest";
import type {
  CombateDescrito,
  ModuloDeRegras,
  NovoCombate,
  Reforcos,
  ResultadoDaCriacao,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, paragrafo } from "./apoio-da-biblioteca";

const PASTA = "D:\\Mesas\\Barovia";
const ARQUIVO = "combate.json";
const GOBLIN = "inimigo:goblin";
const OGRO = "inimigo:ogre";

const inimigo = (chave: string, nome: string, pv: number, xp: number) =>
  item("inimigo", chave, nome, {
    tamanho: "medio",
    tipoDeCriatura: "humanoide",
    tendencia: "neutro",
    ca: { valor: 12 },
    pv: { media: pv },
    deslocamento: [{ modo: "caminhada", metros: 9 }],
    atributos: { for: 10, des: 14, con: 10, int: 10, sab: 10, car: 10 },
    nd: 1,
    xp,
    acoes: [
      {
        nome: "Mordida",
        texto: [paragrafo("Um texto.")],
        ataque: 4,
        danos: [{ formula: "1d6+2", tipo: "perfurante" }],
      },
    ],
  });

const monstros = pacote("monstros", "Livro dos Monstros", "2014-09-30", [
  inimigo("goblin", "Goblin", 7, 50),
  inimigo("ogre", "Ogro", 59, 450),
  item("equipamento", "longsword", "Espada Longa", {
    categoria: "arma",
    grupo: "marcial",
    alcance: "corpo-a-corpo",
    dano: { formula: "1d8", tipo: "cortante" },
    propriedades: ["versatil"],
    danoComDuasMaos: "1d10",
  }),
]);

const ninguem: NovoCombate = { encontro: null, pcs: [], npcs: [], inimigos: [] };
const feito = { ok: true };
const recusa = (parte: string) => ({ ok: false, erro: { mensagem: expect.stringContaining(parte) } });

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

async function abrir(pacotes: readonly object[] = [monstros]): Promise<void> {
  regras = montarApp(disco, undefined, pacotes.map((conteudo) => JSON.stringify(conteudo)));
  expect(await regras.acoes.iniciar()).toEqual(feito);
}

async function reabrir(pacotes?: readonly object[]): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual(feito);
  await abrir(pacotes);
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
}

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  await abrir();
  expect(
    await regras.acoes.criarCampanha({ nome: "Barovia", sistema: "dnd5e-2014", evolucao: "xp", pasta: PASTA }),
  ).toEqual(feito);
});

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

const criarNpc = (nome: string, origem = GOBLIN) =>
  idDe(regras.acoes.criarPersonagem({ tipo: "npc", nome, ficha: { tipo: "simples", inimigo: origem } }));

function combate(): CombateDescrito {
  const descrito = regras.consultas.combate();
  if (!descrito) throw new Error("Não há Combate.");
  return descrito;
}

const nomes = () => combate().participantes.map(({ nome }) => nome);

function idNoCombate(nome: string): string {
  const { participantes, sairam } = combate();
  const achado = [...participantes, ...sairam].find((quem) => quem.nome === nome);
  if (!achado) throw new Error(`${nome} não está no Combate.`);
  return achado.id;
}

const definir = (nome: string, iniciativa: number | null) =>
  expect(regras.acoes.definirIniciativa(idNoCombate(nome), iniciativa)).toEqual(feito);

/** A rodada e o nome de quem está no turno. */
function vez(): [number, string | null] {
  const { rodada, atual, participantes } = combate();
  return [rodada, participantes.find(({ id }) => id === atual)?.nome ?? null];
}

const entrar = (reforcos: Partial<Reforcos>) =>
  regras.acoes.entrarNoCombate({ pcs: [], npcs: [], inimigos: [], ...reforcos });

const avancar = (vezes = 1) => {
  for (let turno = 0; turno < vezes; turno++) expect(regras.acoes.avancarTurno()).toEqual(feito);
};

/** Três Goblins, na ordem 1 (15), 2 (10) e 3 (5), antes do primeiro turno. */
function comTresGoblins(pcs: readonly string[] = []): void {
  const inimigos = [{ inimigo: GOBLIN, quantidade: 3 }];
  expect(regras.acoes.iniciarCombate({ ...ninguem, pcs, inimigos })).toEqual(feito);
  definir("Goblin 1", 15);
  definir("Goblin 2", 10);
  definir("Goblin 3", 5);
}

describe("entrar", () => {
  test("no meio da rodada, cada um fica no lugar da sua iniciativa, e o turno não muda", () => {
    comTresGoblins();
    avancar(2);
    expect(entrar({ inimigos: [{ inimigo: OGRO, quantidade: 1 }], iniciativas: { [OGRO]: 12 } })).toEqual(feito);
    expect(nomes()).toEqual(["Goblin 1", "Ogro", "Goblin 2", "Goblin 3"]);
    expect(vez()).toEqual([1, "Goblin 2"]);
  });

  test("no empate, fica depois de quem já luta; os outros não saem de onde o Mestre os pôs", () => {
    comTresGoblins();
    avancar();
    expect(regras.acoes.moverNoCombate(idNoCombate("Goblin 3"), 0)).toEqual(feito);
    expect(regras.acoes.moverNoCombate(idNoCombate("Goblin 1"), 2)).toEqual(feito);
    expect(nomes()).toEqual(["Goblin 3", "Goblin 2", "Goblin 1"]);
    expect(entrar({ inimigos: [{ inimigo: OGRO, quantidade: 2 }], iniciativas: { [OGRO]: 5 } })).toEqual(feito);
    expect(nomes()).toEqual(["Goblin 3", "Goblin 2", "Goblin 1", "Ogro 1", "Ogro 2"]);
    expect(vez()).toEqual([1, "Goblin 1"]);
    expect(combate().participantes.filter(({ empatado }) => empatado).map(({ nome }) => nome)).toEqual([
      "Goblin 3",
      "Ogro 1",
      "Ogro 2",
    ]);
  });

  test("sem iniciativa, entra no fim e depois a recebe, digitada ou rolada, como no início", () => {
    comTresGoblins();
    avancar(2);
    const bento = criarPc("Bento");
    expect(entrar({ pcs: [bento], inimigos: [{ inimigo: OGRO, quantidade: 1 }] })).toEqual(feito);
    expect(nomes().slice(3)).toEqual(["Bento", "Ogro"]);
    const alvo = { de: idNoCombate("Ogro"), chave: "iniciativa" };
    expect(regras.acoes.rolar(alvo, { digitados: [18] })).toMatchObject({ ok: true, rolagem: { de: "Ogro", total: 20 } });
    definir("Ogro", 20);
    definir("Bento", 7);
    expect(nomes()).toEqual(["Ogro", "Goblin 1", "Goblin 2", "Bento", "Goblin 3"]);
    expect(vez()).toEqual([1, "Goblin 2"]);
  });

  test("os exemplares novos não repetem um nome da luta, nem o que um Personagem passou a ter", () => {
    const grak = criarNpc("Grak");
    const [inimigos, npcs] = [[{ inimigo: GOBLIN, quantidade: 1 }], [{ npc: grak, aliado: false }]];
    expect(regras.acoes.iniciarCombate({ ...ninguem, npcs, inimigos })).toEqual(feito);
    regras.acoes.alterarPersonagem(grak, { nome: "Goblin 2" });
    expect(entrar({ inimigos: [{ inimigo: GOBLIN, quantidade: 2 }] })).toEqual(feito);
    expect(nomes()).toEqual(["Goblin 2", "Goblin", "Goblin 3", "Goblin 4"]);
  });

  test("recusa quem já está na luta e o que não serve, sem mudar nada", () => {
    const aria = criarPc("Aria");
    const grak = criarNpc("Grak");
    comTresGoblins([aria]);
    const antes = combate();
    const recusados: [Partial<Reforcos>, string][] = [
      [{}, "ao menos um"],
      [{ pcs: [aria] }, "“Aria” já está no Combate"],
      [{ pcs: [grak] }, "não é um PC"],
      [{ npcs: [{ npc: "outro", aliado: false }] }, "não existe mais"],
      [{ inimigos: [{ inimigo: GOBLIN, quantidade: 0 }] }, "de 1 a 100"],
      [{ inimigos: [{ inimigo: GOBLIN, quantidade: 1 }], iniciativas: { [GOBLIN]: 1.5 } }, "número inteiro"],
    ];
    for (const [reforcos, mensagem] of recusados) expect(entrar(reforcos)).toMatchObject(recusa(mensagem));
    expect(combate()).toEqual(antes);
    regras.acoes.encerrarCombate();
    expect(entrar({ pcs: [aria] })).toMatchObject(recusa("Não há um Combate"));
  });
});

describe("sair", () => {
  const sair = (nome: string) => regras.acoes.tirarDoCombate(idNoCombate(nome));

  test("quem está no turno: ele passa ao próximo, na mesma rodada", () => {
    comTresGoblins();
    avancar(2);
    expect(vez()).toEqual([1, "Goblin 2"]);
    expect(sair("Goblin 2")).toEqual(feito);
    expect(nomes()).toEqual(["Goblin 1", "Goblin 3"]);
    expect(vez()).toEqual([1, "Goblin 3"]);
  });

  test("o último da ordem, no turno dele: passa ao primeiro da rodada seguinte", () => {
    comTresGoblins();
    avancar(3);
    expect(vez()).toEqual([1, "Goblin 3"]);
    expect(sair("Goblin 3")).toEqual(feito);
    expect(vez()).toEqual([2, "Goblin 1"]);
    expect(combate().podeVoltar).toBe(true);
    expect(regras.acoes.voltarTurno()).toEqual(feito);
    expect(vez()).toEqual([1, "Goblin 2"]);
  });

  test.each([
    ["antes", "Goblin 1"],
    ["depois", "Goblin 3"],
  ])("quem está %s do atual: o turno e a rodada continuam", (_, nome) => {
    comTresGoblins();
    avancar(2);
    expect(sair(nome)).toEqual(feito);
    expect(nomes()).not.toContain(nome);
    expect(vez()).toEqual([1, "Goblin 2"]);
    avancar();
    expect(vez()).toEqual(nome === "Goblin 1" ? [1, "Goblin 3"] : [2, "Goblin 1"]);
  });

  test("antes do primeiro turno, ninguém passa a agir", () => {
    comTresGoblins();
    expect(sair("Goblin 1")).toEqual(feito);
    expect(vez()).toEqual([0, null]);
    avancar();
    expect(vez()).toEqual([1, "Goblin 2"]);
  });

  test("o único que resta não sai: encerra-se o Combate ou chega alguém antes", () => {
    comTresGoblins();
    avancar();
    expect(sair("Goblin 1")).toEqual(feito);
    expect(sair("Goblin 2")).toEqual(feito);
    expect(sair("Goblin 3")).toMatchObject(recusa("único Participante"));
    expect(vez()).toEqual([1, "Goblin 3"]);
    expect(entrar({ inimigos: [{ inimigo: OGRO, quantidade: 1 }] })).toEqual(feito);
    expect(sair("Goblin 3")).toEqual(feito);
    expect(vez()).toEqual([1, "Ogro"]);
  });

  test("quem saiu fica à parte, com os PV que tinha, e não recebe mais dano nem cura", () => {
    comTresGoblins();
    const goblin = idNoCombate("Goblin 2");
    const ferir = (tipo: "dano" | "cura") =>
      regras.acoes.aplicarNoCombate({ tipo, alvos: [{ participante: goblin, valor: 3 }] });
    expect(ferir("dano")).toEqual(feito);
    expect(sair("Goblin 2")).toEqual(feito);
    const fora = [{ id: goblin, nome: "Goblin 2", iniciativa: 10, estado: { pvAtuais: 4, pvMaximos: 7 } }];
    expect(combate().sairam).toMatchObject(fora);
    for (const tipo of ["dano", "cura"] as const) {
      expect(ferir(tipo)).toMatchObject(recusa("não está mais no Combate"));
    }
    const alvos = [{ participante: goblin }];
    expect(regras.consultas.sugestaoNoCombate({ tipo: "cura", valor: 1, alvos })).toMatchObject(
      recusa("não está mais no Combate"),
    );
    expect(sair("Goblin 2")).toMatchObject(recusa("não está mais no Combate"));
    expect(combate().sairam).toMatchObject(fora);
  });

  test("o nome de quem saiu não é dado a outro exemplar, e desfazer ainda diz de quem se trata", () => {
    comTresGoblins();
    expect(sair("Goblin 3")).toEqual(feito);
    expect(combate().ultimaAcao).toBe("saída de Goblin 3");
    expect(entrar({ inimigos: [{ inimigo: GOBLIN, quantidade: 1 }] })).toEqual(feito);
    expect(nomes()).toEqual(["Goblin 1", "Goblin 2", "Goblin 4"]);
    expect(combate().ultimaAcao).toBe("entrada de Goblin 4");
  });
});

describe("voltar à luta", () => {
  const sair = (nome: string) => expect(regras.acoes.tirarDoCombate(idNoCombate(nome))).toEqual(feito);
  const voltar = (nome: string) => regras.acoes.trazerDeVolta(idNoCombate(nome));

  test("quem saiu volta como estava, no lugar da sua iniciativa, sem mudar o turno", () => {
    const aria = criarPc("Aria");
    comTresGoblins([aria]);
    definir("Aria", 12);
    const alvos = ["Goblin 1", "Aria"].map((nome) => ({ participante: idNoCombate(nome), valor: 3 }));
    expect(regras.acoes.aplicarNoCombate({ tipo: "dano", alvos })).toEqual(feito);
    sair("Goblin 1");
    sair("Aria");
    avancar(2);
    expect(vez()).toEqual([1, "Goblin 3"]);
    expect(voltar("Aria")).toEqual(feito);
    expect(voltar("Goblin 1")).toEqual(feito);
    expect(combate().ultimaAcao).toBe("volta de Goblin 1");
    expect(nomes()).toEqual(["Goblin 1", "Aria", "Goblin 2", "Goblin 3"]);
    expect(combate().sairam).toEqual([]);
    expect(combate().participantes.map(({ estado }) => estado?.pvAtuais)).toEqual([4, 17, 7, 7]);
    expect(vez()).toEqual([1, "Goblin 3"]);
    expect(voltar("Aria")).toMatchObject(recusa("não saiu"));
  });

  test("um Personagem que saiu não entra de novo como outro: a recusa diz o que fazer", () => {
    const aria = criarPc("Aria");
    comTresGoblins([aria]);
    sair("Aria");
    expect(entrar({ pcs: [aria] })).toMatchObject(recusa("“Aria” saiu deste Combate. Use “Trazer de volta”"));
    expect(voltar("Aria")).toEqual(feito);
    expect(nomes()).toContain("Aria");
  });
});

describe("desfazer", () => {
  test("tira a entrada, a saída e a volta, uma por vez, e refaz o turno, a ordem e os PV", async () => {
    const [aria, bento] = [criarPc("Aria"), criarPc("Bento")];
    comTresGoblins([aria]);
    definir("Aria", 12);
    avancar(4);
    expect(vez()).toEqual([1, "Goblin 3"]);
    const [goblin, pvDeAria] = [idNoCombate("Goblin 3"), () => regras.consultas.ficha(aria)?.estado.pvAtuais];
    const passos = [
      () =>
        regras.acoes.aplicarNoCombate({
          tipo: "dano",
          alvos: [goblin, aria].map((participante) => ({ participante, valor: 4 })),
        }),
      () => regras.acoes.tirarDoCombate(aria),
      () => regras.acoes.tirarDoCombate(goblin),
      () => entrar({ pcs: [bento], inimigos: [{ inimigo: OGRO, quantidade: 2 }], iniciativas: { [OGRO]: 11 } }),
      () => regras.acoes.trazerDeVolta(goblin),
      () => regras.acoes.avancarTurno(),
    ];
    const antes = passos.map((passo) => {
      const como = [combate(), pvDeAria()];
      expect(passo()).toEqual(feito);
      return como;
    });
    await reabrir();
    for (const como of antes.reverse()) {
      expect(regras.acoes.desfazerNoCombate()).toEqual({ ok: true, aviso: null });
      expect([combate(), pvDeAria()]).toEqual(como);
    }
    expect(vez()).toEqual([1, "Goblin 3"]);
  });

  test("se a Ficha de quem entrou depois não pode voltar, o aviso diz o nome dele", async () => {
    comTresGoblins();
    const bento = criarPc("Bento");
    expect(entrar({ pcs: [bento] })).toEqual(feito);
    const alvos = [{ participante: bento, valor: 4 }];
    expect(regras.acoes.aplicarNoCombate({ tipo: "dano", alvos })).toEqual(feito);
    regras.acoes.excluir(bento);
    expect(await regras.acoes.apagarDeVez(bento)).toMatchObject(feito);
    const aviso = expect.stringMatching(/Bento: .*excluído/);
    expect(regras.acoes.desfazerNoCombate()).toEqual({ ok: true, aviso });
  });
});

describe("como é guardado", () => {
  const lerArquivo = () => JSON.parse(disco.conteudo(PASTA, ARQUIVO)!);

  test("o Inimigo que entrou depois também é citado, mesmo que tenha saído", async () => {
    comTresGoblins();
    expect(entrar({ inimigos: [{ inimigo: OGRO, quantidade: 1 }] })).toEqual(feito);
    expect(regras.acoes.tirarDoCombate(idNoCombate("Ogro"))).toEqual(feito);
    await regras.acoes.salvarPendencias();
    expect(lerArquivo().citados).toMatchObject([
      { id: GOBLIN, nome: "Goblin" },
      { id: OGRO, nome: "Ogro", pacote: { nome: "Livro dos Monstros" } },
    ]);
    await reabrir([]);
    expect(combate().sairam).toMatchObject([{ nome: "Ogro", aviso: expect.stringContaining("Livro dos Monstros") }]);
  });

  test("os arquivos das versões anteriores continuam abrindo, e o novo diz que é da 6", async () => {
    comTresGoblins();
    avancar();
    const antes = combate();
    await regras.acoes.salvarPendencias();
    const arquivo = lerArquivo();
    expect(arquivo.versaoDoFormato).toBe(6);
    for (const versaoDoFormato of [1, 2, 3]) {
      disco.colocar(PASTA, ARQUIVO, JSON.stringify({ ...arquivo, versaoDoFormato }));
      await abrir();
      expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
      expect(combate()).toEqual(antes);
    }
    expect(regras.acoes.tirarDoCombate(idNoCombate("Goblin 1"))).toEqual(feito);
    await reabrir();
    expect(vez()).toEqual([1, "Goblin 2"]);
  });

  test("um arquivo com o mesmo Participante duas vezes está danificado", async () => {
    comTresGoblins();
    expect(entrar({ inimigos: [{ inimigo: OGRO, quantidade: 1 }] })).toEqual(feito);
    await regras.acoes.salvarPendencias();
    const bom = lerArquivo();
    const entrada = bom.combate.acoes.at(-1);
    const comAcao = (acao: object) => ({ ...bom, combate: { ...bom.combate, acoes: [...bom.combate.acoes, acao] } });
    const errados = [
      comAcao(entrada),
      comAcao({ tipo: "entrar", quem: [{ participante: bom.combate.inicio[0], iniciativa: null }] }),
      comAcao({ tipo: "entrar", quem: [] }),
      comAcao({ tipo: "sair" }),
      comAcao({ tipo: "retornar", participante: 3 }),
    ];
    for (const errado of errados) {
      await abrir();
      disco.colocar(PASTA, ARQUIVO, JSON.stringify(errado));
      expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({ erro: { codigo: "arquivo-danificado" } });
    }
  });
});

describe("o XP de quem saiu", () => {
  const sair = (nome: string) => expect(regras.acoes.tirarDoCombate(idNoCombate(nome))).toEqual(feito);

  test("o Inimigo derrotado ainda conta, o fugitivo aparece desmarcado, e o PC ainda recebe", () => {
    const [aria, bento] = [criarPc("Aria"), criarPc("Bento")];
    comTresGoblins([aria, bento]);
    const derrotado = [{ participante: idNoCombate("Goblin 1"), valor: 7 }];
    expect(regras.acoes.aplicarNoCombate({ tipo: "dano", alvos: derrotado })).toEqual(feito);
    for (const nome of ["Goblin 1", "Goblin 2", "Bento"]) sair(nome);
    const xp = regras.consultas.xpDoCombate()!;
    expect(xp).toMatchObject({
      adversarios: [
        { nome: "Goblin 3", conta: false, saiu: false },
        { nome: "Goblin 1", derrotado: true, conta: true, saiu: true },
        { nome: "Goblin 2", derrotado: false, conta: false, saiu: true },
      ],
      pcs: [
        { nome: "Aria", recebe: true, saiu: false },
        { nome: "Bento", recebe: true, saiu: true },
      ],
      total: 50,
      valores: { [aria]: 25, [bento]: 25 },
    });
    const marcados = { [idNoCombate("Goblin 2")]: true, [bento]: false };
    expect(regras.consultas.xpDoCombate({ marcados })).toMatchObject({ total: 100, valores: { [aria]: 100 } });
    expect(regras.acoes.encerrarCombate(xp.valores)).toEqual(feito);
    expect(regras.consultas.xp(bento)?.xp).toBe(25);
  });
});

describe("o resumo de um Participante", () => {
  const resumo = (nome: string) => regras.consultas.resumoNoCombate(idNoCombate(nome));
  const dadosDe = (nome: string) =>
    Object.fromEntries(resumo(nome)!.conteudo.dados.map(({ rotulo, valor }) => [rotulo, valor]));

  test("o de um exemplar é o do Inimigo, com o nome e os PV dele, e as rolagens saem em seu nome", () => {
    comTresGoblins();
    const goblin = idNoCombate("Goblin 2");
    const alvos = [{ participante: goblin, valor: 3 }];
    expect(regras.acoes.aplicarNoCombate({ tipo: "dano", alvos })).toEqual(feito);
    expect(resumo("Goblin 2")).toMatchObject({
      id: goblin,
      nome: "Goblin 2",
      detalhe: "Inimigo",
      item: GOBLIN,
      saiu: false,
      aviso: null,
      conteudo: {
        rolagens: [{ titulo: "Salvaguardas" }, { titulo: "Perícias" }],
        secoes: [{ titulo: "Ações", itens: [{ nome: "Mordida" }] }],
      },
    });
    expect(dadosDe("Goblin 2")).toEqual({ CA: "12", PV: "4 de 7", Deslocamento: "9 m" });
    expect(dadosDe("Goblin 1")).toMatchObject({ PV: "7 de 7" });

    const { rolagens = [], secoes = [] } = resumo("Goblin 2")!.conteudo;
    const daMordida = secoes[0]!.itens[0]!.rolagens!;
    expect(daMordida.map(({ escrito }) => escrito)).toEqual(["+4", "1d6+2 perfurante"]);
    for (const { chave } of [...daMordida, ...rolagens.flatMap(({ itens }) => itens)]) {
      const preparada = regras.consultas.rolagemPreparada({ de: goblin, chave });
      expect(preparada).toMatchObject({ ok: true, preparada: { de: "Goblin 2" } });
    }
  });

  test("o de um PC é o da Ficha completa, com ataques, salvaguardas e perícias para rolar", () => {
    const aria = criarPc("Aria");
    regras.acoes.alterarFichaCompleta(aria, { nivel: 1, atributos: { for: 16, des: 12, con: 10, int: 10, sab: 10, car: 10 } });
    expect(regras.acoes.acrescentarAoInventario(aria, { item: "equipamento:longsword" })).toMatchObject(feito);
    const [espada] = regras.consultas.personagem(aria)!.fichaCompleta!.inventario;
    expect(regras.acoes.alterarNoInventario(aria, espada!.id, { equipado: true })).toMatchObject(feito);
    comTresGoblins([aria]);
    expect(regras.acoes.receberDano(aria, 6)).toEqual(feito);

    expect(resumo("Aria")).toMatchObject({ nome: "Aria", detalhe: "PC", item: aria, aviso: null });
    expect(dadosDe("Aria")).toMatchObject({ PV: expect.stringContaining("14 de 20") });
    // O ataque está entre as rolagens: por escrito também, apareceria duas vezes.
    expect(dadosDe("Aria")).not.toHaveProperty("Espada Longa");
    const { rolagens = [], secoes = [] } = resumo("Aria")!.conteudo;
    expect(rolagens.map(({ titulo, itens }) => [titulo, itens.length])).toEqual([
      ["Salvaguardas", 6],
      ["Perícias", 18],
    ]);
    expect(secoes).toMatchObject([{ titulo: "Ataques", itens: [{ nome: "Espada Longa" }, { nome: "Ataque desarmado" }] }]);
    const daEspada = secoes[0]!.itens[0]!.rolagens!;
    // Sem raça nem classe, a Ficha ainda não sabe tudo o que muda estes valores.
    expect(daEspada.map(({ nome, escrito }) => [nome, escrito])).toEqual([
      ["Ataque", "+3 (parcial)"],
      ["Dano", "1d8+3 cortante (parcial)"],
      ["Dano com duas mãos", "1d10+3 cortante (parcial)"],
    ]);
    const todas = [...rolagens.flatMap(({ itens }) => itens), ...secoes[0]!.itens.flatMap((ataque) => ataque.rolagens!)];
    for (const { chave } of todas) {
      expect(regras.consultas.rolagemPreparada({ de: aria, chave })).toMatchObject({ ok: true, preparada: { de: "Aria" } });
    }
  });

  test("o de um NPC de Ficha simples tem os PV da Ficha e as rolagens de um Inimigo", () => {
    const grak = criarNpc("Grak");
    expect(regras.acoes.iniciarCombate({ ...ninguem, npcs: [{ npc: grak, aliado: true }] })).toEqual(feito);
    expect(regras.acoes.receberDano(grak, 2)).toEqual(feito);
    expect(resumo("Grak")).toMatchObject({
      detalhe: "NPC, aliado",
      conteudo: {
        rolagens: [{ titulo: "Salvaguardas" }, { titulo: "Perícias" }],
        secoes: [{ titulo: "Ações", itens: [{ nome: "Mordida", rolagens: [{}, {}] }] }],
      },
    });
    expect(dadosDe("Grak")).toMatchObject({ PV: "5 de 7" });
    // Fora do Combate, o resumo continua como era.
    expect(regras.consultas.resumo(grak)).not.toHaveProperty("rolagens");
  });

  test("sem o Inimigo na Biblioteca ou com o Personagem excluído, resta o que o Combate guarda, com o motivo", async () => {
    const aria = criarPc("Aria");
    comTresGoblins([aria]);
    const alvos = [{ participante: idNoCombate("Goblin 1"), valor: 5 }];
    expect(regras.acoes.aplicarNoCombate({ tipo: "dano", alvos })).toEqual(feito);
    regras.acoes.excluir(aria);
    await reabrir([]);
    expect(resumo("Goblin 1")).toMatchObject({
      nome: "Goblin 1",
      aviso: expect.stringContaining("Livro dos Monstros"),
      conteudo: { dados: [{ rotulo: "PV", valor: "2 de 7" }], texto: [], imagem: null },
    });
    expect(resumo("Aria")).toMatchObject({
      nome: "Aria",
      aviso: expect.stringContaining("Lixeira"),
      conteudo: { dados: [], texto: [] },
    });
  });

  test("o de quem saiu continua, e diz isso; o de quem nunca entrou não existe", () => {
    comTresGoblins();
    expect(regras.acoes.tirarDoCombate(idNoCombate("Goblin 2"))).toEqual(feito);
    expect(resumo("Goblin 2")).toMatchObject({ nome: "Goblin 2", saiu: true });
    expect(resumo("Goblin 1")).toMatchObject({ saiu: false });
    const alvo = { de: idNoCombate("Goblin 2"), chave: "ataque:acoes:0" };
    expect(regras.consultas.rolagemPreparada(alvo)).toMatchObject({ ok: true, preparada: { de: "Goblin 2" } });
    expect(regras.consultas.resumoNoCombate("outro")).toBeNull();
    regras.acoes.encerrarCombate();
    expect(regras.consultas.resumoNoCombate(alvo.de)).toBeNull();
  });
});
