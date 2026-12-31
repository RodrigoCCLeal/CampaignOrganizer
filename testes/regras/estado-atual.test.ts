import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type { ModuloDeRegras, MudancaDaFichaCompleta, MudancaDoEstado, Resultado } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, paragrafo, type Objeto } from "./apoio-da-biblioteca";
import { comInventarioNaFicha, fichaCompletaDe } from "./apoio-da-ficha";
import { bruxo, clerigo } from "./conjuradores";

const PASTA = "D:\\Mesas\\Barovia";

/** Inventada: tem tantos usos quanto o modificador de Carisma. */
const sonhador = item("classe", "dreamer", "Sonhador", {
  dadoDeVida: 8,
  caracteristicas: [
    {
      nivel: 1,
      nome: "Sonho",
      texto: [paragrafo("Um texto.")],
      efeitos: [{ tipo: "recurso", chave: "dream", nome: "Sonho", usos: { de: "car" }, recupera: "longo" }],
    },
  ],
});
const itensDeTeste = [clerigo, bruxo, sonhador];

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

async function abrir(...itens: Objeto[]): Promise<void> {
  const pacotes = [srd, pacote("teste", "Pacote de Teste", "2014-08-19", itens)];
  regras = montarApp(disco, undefined, pacotes.map((pacote) => JSON.stringify(pacote)));
  expect(await regras.acoes.iniciar()).toEqual({ ok: true });
}

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  await abrir(...itensDeTeste);
  const campanha = { nome: "Barovia", sistema: "dnd5e-2014", evolucao: "marco", pasta: PASTA } as const;
  expect(await regras.acoes.criarCampanha(campanha)).toEqual({ ok: true });
});

/** Salva e reabre a Campanha em outro uso do app. */
async function reabrir(...itens: Objeto[]): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  await abrir(...itens);
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
}

const mudar = (id: string, mudanca: MudancaDaFichaCompleta): Resultado =>
  regras.acoes.alterarFichaCompleta(id, mudanca);
const mensagem = (resultado: Resultado) => (resultado.ok ? "" : resultado.erro.mensagem);
const ficha = (id: string) => fichaCompletaDe(regras, id);
const estado = (id: string) => regras.consultas.ficha(id)!.estado;

/** Com Constituição 10, um Guerreiro de 5º nível tem 10 + 4 × 6 = 34 PV. */
function criar(classe = "fighter", nivel: number | null = 5, mudanca: MudancaDaFichaCompleta = {}): string {
  const criacao = regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ireena" });
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  const atributos = { for: 13, des: 10, con: 10, int: 12, sab: 16, car: 14 };
  expect(mudar(criacao.id, { classe: `classe:${classe}`, nivel, atributos, ...mudanca })).toEqual({ ok: true });
  return criacao.id;
}

describe("dano e cura", () => {
  test("o dano sai primeiro dos PV temporários, e só o que sobra dele sai dos atuais", () => {
    const id = criar();
    regras.acoes.alterarEstado(id, { pvTemporarios: 5 });
    expect(regras.acoes.receberDano(id, 3)).toEqual({ ok: true });
    expect(estado(id)).toMatchObject({ pvAtuais: 34, pvTemporarios: 2 });
    expect(regras.acoes.receberDano(id, 7)).toEqual({ ok: true });
    expect(estado(id)).toMatchObject({ pvAtuais: 29, pvTemporarios: 0 });
    regras.acoes.receberDano(id, 4);
    expect(estado(id)).toMatchObject({ pvAtuais: 25, pvTemporarios: 0 });
  });

  test("os PV atuais não ficam abaixo de 0, por maior que seja o dano", () => {
    const id = criar();
    expect(regras.acoes.receberDano(id, 90)).toEqual({ ok: true });
    expect(estado(id)).toMatchObject({ pvAtuais: 0 });
    regras.acoes.receberDano(id, 3);
    expect(estado(id)).toMatchObject({ pvAtuais: 0 });
  });

  test("a cura não passa do máximo nem devolve PV temporários", () => {
    const id = criar();
    regras.acoes.alterarEstado(id, { pvAtuais: 0, pvTemporarios: 4 });
    expect(regras.acoes.receberCura(id, 10)).toEqual({ ok: true });
    expect(estado(id)).toMatchObject({ pvAtuais: 10, pvTemporarios: 4 });
    regras.acoes.receberCura(id, 50);
    expect(estado(id)).toMatchObject({ pvAtuais: 34, pvTemporarios: 4 });
    // Curado de todo, ele acompanha o máximo do nível seguinte.
    mudar(id, { nivel: 6 });
    expect(estado(id)).toMatchObject({ pvAtuais: 40, pvMaximos: 40 });
  });

  test("curar quem não está ferido não esquece os PV anotados antes de o máximo diminuir", () => {
    const id = criar();
    regras.acoes.alterarEstado(id, { pvAtuais: 30 });
    mudar(id, { nivel: 1 });
    expect(estado(id)).toMatchObject({ pvAtuais: 10, pvMaximos: 10 });
    regras.acoes.receberCura(id, 5);
    mudar(id, { nivel: 5 });
    expect(estado(id)).toMatchObject({ pvAtuais: 30, pvMaximos: 34 });
  });

  test("com o máximo menor que os PV anotados, o dano sai do máximo", () => {
    const id = criar();
    regras.acoes.alterarEstado(id, { pvAtuais: 30 });
    mudar(id, { nivel: 1 });
    regras.acoes.receberDano(id, 4);
    expect(estado(id)).toMatchObject({ pvAtuais: 6, pvMaximos: 10 });
  });

  test("sem saber os PV atuais, só o que os temporários absorvem pode ser contado", () => {
    const id = criar("fighter", null);
    regras.acoes.alterarEstado(id, { pvTemporarios: 5 });
    expect(regras.acoes.receberDano(id, 2)).toEqual({ ok: true });
    const pedido = "Anote antes os PV atuais";
    expect(mensagem(regras.acoes.receberDano(id, 4))).toContain(pedido);
    expect(mensagem(regras.acoes.receberCura(id, 4))).toContain(pedido);
    expect(estado(id)).toMatchObject({ pvAtuais: null, pvTemporarios: 3 });
    regras.acoes.alterarEstado(id, { pvAtuais: 9 });
    regras.acoes.receberDano(id, 4);
    regras.acoes.receberCura(id, 6);
    expect(estado(id)).toMatchObject({ pvAtuais: 14, pvMaximos: null, pvTemporarios: 0 });
  });

  test.each([-1, 2.5, Number.NaN])("%s não serve como dano nem como cura, e nada muda", (quantidade) => {
    const id = criar();
    regras.acoes.alterarEstado(id, { pvAtuais: 20, pvTemporarios: 5 });
    const antes = estado(id);
    expect(mensagem(regras.acoes.receberDano(id, quantidade))).toContain("O dano deve ser");
    expect(mensagem(regras.acoes.receberCura(id, quantidade))).toContain("A cura deve ser");
    expect(estado(id)).toEqual(antes);
  });

  test("valem também para a Ficha simples de um NPC", () => {
    const criacao = regras.acoes.criarPersonagem({
      tipo: "npc",
      nome: "Grak",
      ficha: { tipo: "simples", inimigo: "inimigo:goblin" },
    });
    if (!criacao.ok) throw new Error(criacao.erro.mensagem);
    const { id } = criacao;
    regras.acoes.alterarEstado(id, { pvTemporarios: 2 });
    regras.acoes.receberDano(id, 6);
    expect(estado(id)).toMatchObject({ pvAtuais: 3, pvMaximos: 7, pvTemporarios: 0 });
    regras.acoes.receberCura(id, 1);
    expect(estado(id)).toMatchObject({ pvAtuais: 4 });
  });
});

/** Como "Espaços de 1º nível: 3 de 4, usados 1". */
const usos = (id: string) => {
  const { espacos, recursos } = ficha(id).usos;
  return [...espacos, ...recursos].map(
    ({ nome, disponiveis, total, gastos }) => `${nome}: ${disponiveis} de ${total}, usados ${gastos}`,
  );
};
const gastar = (id: string, gastos: Record<string, number>): Resultado =>
  regras.acoes.alterarEstado(id, { gastos });

describe("espaços de magia e recursos", () => {
  test("mostram os usados e os disponíveis, e quando voltam", () => {
    const id = criar("cleric", 3);
    expect(usos(id)).toEqual([
      "Espaços de 1º nível: 4 de 4, usados 0",
      "Espaços de 2º nível: 2 de 2, usados 0",
    ]);
    expect(gastar(id, { "espacos:1": 3 })).toEqual({ ok: true });
    expect(gastar(id, { "espacos:2": 2 })).toEqual({ ok: true });
    expect(usos(id)).toEqual([
      "Espaços de 1º nível: 1 de 4, usados 3",
      "Espaços de 2º nível: 0 de 2, usados 2",
    ]);
    expect(ficha(id).usos.espacos[0]).toMatchObject({ chave: "espacos:1", recupera: "descanso longo" });
    gastar(id, { "espacos:1": 0 });
    expect(usos(id)[0]).toBe("Espaços de 1º nível: 4 de 4, usados 0");
  });

  test("os recursos de cada fonte entram, com o descanso em que voltam", () => {
    const id = criar("fighter", 17, { raca: "raca:dragonborn" });
    expect(usos(id)).toEqual([
      "Arma de Sopro: 1 de 1, usados 0",
      "Retomar o Fôlego: 1 de 1, usados 0",
      "Surto de Ação: 2 de 2, usados 0",
      "Indomável: 3 de 3, usados 0",
    ]);
    expect(gastar(id, { "recurso:indomitable": 2, "recurso:second-wind": 1 })).toEqual({ ok: true });
    expect(ficha(id).usos.recursos).toEqual([
      expect.objectContaining({ gastos: 0, recupera: "descanso curto ou longo" }),
      expect.objectContaining({ nome: "Retomar o Fôlego", gastos: 1, disponiveis: 0 }),
      expect.objectContaining({ nome: "Surto de Ação", gastos: 0, disponiveis: 2 }),
      expect.objectContaining({ nome: "Indomável", gastos: 2, disponiveis: 1, recupera: "descanso longo" }),
    ]);
  });

  test("não se gasta mais do que há, nem o que o Personagem não tem, e nada muda", () => {
    const id = criar("cleric", 3);
    gastar(id, { "espacos:1": 2 });
    const antes = ficha(id);
    const recusas: [MudancaDoEstado, string][] = [
      [{ gastos: { "espacos:1": 5 } }, "“Espaços de 1º nível”, usados: deve ser um número inteiro de 0 a 4."],
      [{ gastos: { "espacos:1": -1 } }, "de 0 a 4"],
      [{ gastos: { "espacos:1": 1.5 } }, "de 0 a 4"],
      [{ gastos: { "espacos:3": 1 } }, "não tem estes espaços"],
      [{ gastos: { "recurso:indomitable": 1 } }, "não tem estes espaços ou este recurso"],
      [{ gastos: { ca: 1 } }, "não tem estes espaços"],
      [{ pvAtuais: 1, gastos: { "espacos:1": 5 } }, "de 0 a 4"],
      [{ pvAtuais: -1, gastos: { "espacos:1": 3 } }, "PV atuais"],
    ];
    for (const [mudanca, trecho] of recusas) {
      expect(mensagem(regras.acoes.alterarEstado(id, mudanca))).toContain(trecho);
      expect(ficha(id)).toEqual(antes);
    }
  });

  test("o total alterado à mão é o que vale", () => {
    const id = criar("cleric", 3, { fixados: { "espacos:1": 6 } });
    expect(gastar(id, { "espacos:1": 5 })).toEqual({ ok: true });
    expect(usos(id)[0]).toBe("Espaços de 1º nível: 1 de 6, usados 5");
    mudar(id, { fixados: { "espacos:1": null } });
    expect(usos(id)[0]).toBe("Espaços de 1º nível: 0 de 4, usados 4");
  });

  test("o que ele deixa de ter não aparece, e volta como estava", () => {
    const id = criar("cleric", 3);
    gastar(id, { "espacos:1": 3, "espacos:2": 1 });
    mudar(id, { classe: "classe:fighter" });
    expect(ficha(id).usos.espacos).toEqual([]);
    gastar(id, { "recurso:second-wind": 1 });
    mudar(id, { classe: "classe:cleric", nivel: 1 });
    expect(usos(id)).toEqual(["Espaços de 1º nível: 0 de 2, usados 2"]);
    mudar(id, { nivel: 3 });
    expect(usos(id)).toEqual([
      "Espaços de 1º nível: 1 de 4, usados 3",
      "Espaços de 2º nível: 1 de 2, usados 1",
    ]);
  });

  test("sem saber o total, os usados podem ser anotados", () => {
    const id = criar("dreamer", 1, { atributos: { car: null } });
    expect(ficha(id).usos.recursos).toMatchObject([{ nome: "Sonho", total: null, gastos: 0, disponiveis: null }]);
    expect(gastar(id, { "recurso:dream": 3 })).toEqual({ ok: true });
    expect(ficha(id).usos.recursos).toMatchObject([{ total: null, gastos: 3, disponiveis: null }]);
    mudar(id, { atributos: { car: 18 } });
    expect(usos(id)).toEqual(["Sonho: 1 de 4, usados 3"]);
  });

  test("uma Ficha simples não os tem", () => {
    const criacao = regras.acoes.criarPersonagem({ tipo: "npc", nome: "Grak", ficha: { tipo: "simples" } });
    if (!criacao.ok) throw new Error(criacao.erro.mensagem);
    expect(mensagem(gastar(criacao.id, { "espacos:1": 1 }))).toContain("não usa uma Ficha completa");
  });

  test("dano, cura e condições não mudam o que foi gasto, nem o contrário", () => {
    const id = criar();
    gastar(id, { "recurso:second-wind": 1 });
    regras.acoes.receberDano(id, 10);
    regras.acoes.receberCura(id, 2);
    regras.acoes.alterarEstado(id, { condicoes: ["cego"] });
    gastar(id, { "recurso:action-surge": 1 });
    expect(estado(id)).toEqual({ pvAtuais: 26, pvMaximos: 34, pvTemporarios: 0, condicoes: ["cego"], exaustao: 0 });
    expect(ficha(id).usos.recursos.map(({ gastos }) => gastos)).toEqual([1, 1]);
  });
});

describe("guardar o estado", () => {
  const arquivo = () => JSON.parse(disco.conteudo(PASTA, "personagens.json")!);
  async function abrirCom(conteudo: object): Promise<Resultado> {
    disco.colocar(PASTA, "personagens.json", JSON.stringify(conteudo));
    await abrir(...itensDeTeste);
    return regras.acoes.abrirCampanha(PASTA);
  }

  test("PV, espaços, recursos e condições continuam ao fechar e reabrir", async () => {
    const id = criar("cleric", 3, { raca: "raca:dragonborn" });
    regras.acoes.alterarEstado(id, { pvTemporarios: 5, condicoes: ["cego", "caido"] });
    regras.acoes.receberDano(id, 9);
    gastar(id, { "espacos:1": 3, "espacos:2": 1, "recurso:breath-weapon": 1 });
    gastar(id, { "espacos:2": 0 });
    const antes = ficha(id);
    await reabrir(...itensDeTeste);
    expect(ficha(id)).toEqual(antes);
    // Clérigo de 3º nível com Constituição 10: 8 + 2 × 5 = 18 PV.
    expect(estado(id)).toEqual({ pvAtuais: 14, pvMaximos: 18, pvTemporarios: 0, condicoes: ["cego", "caido"], exaustao: 0 });
    expect(arquivo().personagens[0].fichaCompleta.estado).toEqual({
      pvAtuais: 14,
      pvTemporarios: 0,
      condicoes: ["cego", "caido"],
      exaustao: 0,
      gastos: { "espacos:1": 3, "recurso:breath-weapon": 1 },
    });
  });

  test("a cópia de um Personagem leva o que foi gasto, e mudar uma não muda a outra", () => {
    const id = criar("cleric", 1);
    gastar(id, { "espacos:1": 1 });
    const copia = regras.acoes.duplicarPersonagem(id);
    if (!copia.ok) throw new Error(copia.erro.mensagem);
    expect(usos(copia.id)).toEqual(usos(id));
    gastar(copia.id, { "espacos:1": 2 });
    expect(usos(id)).toEqual(["Espaços de 1º nível: 1 de 2, usados 1"]);
  });

  test("uma Ficha da versão 10 abre com o estado que tinha e nada gasto, também na Lixeira", async () => {
    const id = criar("cleric", 3, { magias: { "magia:cure-wounds": {} } });
    regras.acoes.alterarEstado(id, { pvAtuais: 7, pvTemporarios: 2, condicoes: ["cego"] });
    const antes = ficha(id);
    await regras.acoes.salvarPendencias();
    const versao10 = comInventarioNaFicha(arquivo());
    versao10.versaoDoFormato = 10;
    const [personagem] = versao10.personagens;
    delete personagem.fichaCompleta.estado.gastos;
    versao10.personagens.push({ ...personagem, id: "s", fichaCompleta: null });
    versao10.lixeira = [
      { excluidoEm: "2026-01-02T10:00:00.000Z", item: { ...personagem, id: "x", nome: "Izek" } },
    ];
    expect(await abrirCom(versao10)).toEqual({ ok: true });
    expect(ficha(id)).toEqual(antes);
    expect(regras.consultas.personagem("s")!.fichaCompleta).toBeNull();
    expect(regras.acoes.restaurar("x")).toEqual({ ok: true });
    expect(ficha("x")).toEqual(antes);
    gastar("x", { "espacos:1": 1 });
    await reabrir(...itensDeTeste);
    expect(usos("x")[0]).toBe("Espaços de 1º nível: 3 de 4, usados 1");
    expect(arquivo().versaoDoFormato).toBe(18);
  });

  test.each<[string, unknown]>([
    ["sem dizer o que foi gasto", undefined],
    ["com um gasto negativo", { "espacos:1": -1 }],
    ["com um gasto de algo que não se gasta", { ca: 1 }],
    ["com espaços de um nível que não existe", { "espacos:10": 1 }],
  ])("uma Ficha %s é dada como danificada, e o arquivo não muda", async (_caso, gastos) => {
    criar("cleric", 1);
    await regras.acoes.salvarPendencias();
    const conteudo = arquivo();
    conteudo.personagens[0].fichaCompleta.estado.gastos = gastos;
    expect(await abrirCom(conteudo)).toMatchObject({ ok: false, erro: { codigo: "arquivo-danificado" } });
    expect(disco.conteudo(PASTA, "personagens.json")).toBe(JSON.stringify(conteudo));
  });
});

describe("condições", () => {
  const condicoes = () => regras.consultas.condicoes();
  const linhasDe = (valor: string) =>
    condicoes()
      .find((condicao) => condicao.valor === valor)!
      .texto.map(({ trechos }) => trechos.map((trecho) => ("texto" in trecho ? trecho.texto : "")).join(""));

  test("cada uma tem nome e texto", () => {
    expect(condicoes()).toHaveLength(15);
    for (const { valor, rotulo, texto } of condicoes()) {
      expect(rotulo, valor).not.toBe("");
      expect(texto.length, valor).toBeGreaterThan(0);
    }
    expect(linhasDe("cego")).toEqual([
      "Uma criatura cega não enxerga e falha automaticamente em qualquer teste de habilidade que dependa da visão.",
      "As jogadas de ataque contra a criatura têm vantagem, e as jogadas de ataque dela têm desvantagem.",
    ]);
  });

  test("a exaustão traz os seis níveis", () => {
    const niveis = linhasDe("exausto").filter((linha) => /^\dº nível:/.test(linha));
    expect(niveis).toHaveLength(6);
    expect(niveis.at(-1)).toBe("6º nível: morte.");
  });
});

describe("resumo na barra lateral", () => {
  const dados = (id: string) =>
    regras.consultas.resumo(id)!.dados.map(({ rotulo, valor }) => `${rotulo}: ${valor}`);

  test("dos espaços e recursos, diz os disponíveis só onde algo foi gasto", () => {
    const id = criar("cleric", 3, { raca: "raca:dragonborn", antecedente: "antecedente:acolyte" });
    expect(dados(id)).toContain("Espaços de magia: 1º nível, 4; 2º nível, 2");
    expect(dados(id).join()).not.toContain("Arma de Sopro");
    gastar(id, { "espacos:1": 3, "recurso:breath-weapon": 1 });
    expect(dados(id)).toContain("Espaços de magia: 1º nível, 1 de 4; 2º nível, 2");
    expect(dados(id)).toContain("Arma de Sopro: 0 de 1");
    mudar(id, { fixados: { "recurso:breath-weapon": 3 } });
    expect(dados(id)).toContain("Arma de Sopro: 2 de 3 (alterado à mão)");
  });
});
