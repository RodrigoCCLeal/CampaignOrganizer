import { beforeEach, describe, expect, test } from "vitest";
import type { CombateDescrito, ModuloDeRegras, NovoCombate, ResultadoDaCriacao } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, paragrafo, type Objeto } from "./apoio-da-biblioteca";

const PASTA = "D:\\Mesas\\Barovia";
const ARQUIVO = "combate.json";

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

const opcao = (nome: string, custo: number) => ({ nome, custo, texto: [paragrafo("Um texto.")] });
const monstros = pacote("monstros", "Livro dos Monstros", "2014-09-30", [
  inimigo("ogre", "Ogro", 59),
  inimigo("goblin", "Goblin", 7),
  inimigo("dragon", "Dragão", 200, {
    acoesLendarias: {
      quantidade: 3,
      texto: [paragrafo("Um texto.")],
      opcoes: [opcao("Detectar", 1), opcao("Ataque de Asa", 2)],
    },
  }),
  item("item-magico", "ring", "Anel da Proteção", {
    tipoDeItem: "anel",
    raridade: "raro",
    efeitos: [{ tipo: "bonus", em: "salvaguarda", atributo: "todas", valor: 1 }],
  }),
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

const criarNpc = (nome: string, origem: string) =>
  idDe(regras.acoes.criarPersonagem({ tipo: "npc", nome, ficha: { tipo: "simples", inimigo: `inimigo:${origem}` } }));

const exemplares = (...chaves: string[]) =>
  chaves.map((chave) => ({ inimigo: `inimigo:${chave}`, quantidade: 1 }));

function iniciar(novo: Partial<NovoCombate>): void {
  expect(regras.acoes.iniciarCombate({ ...ninguem, ...novo })).toEqual(feito);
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
const pv = (nome: string) => participante(nome).estado?.pvAtuais;
const morte = (nome: string) => participante(nome).morte?.texto;
const lembretes = () => combate().lembretes.map(({ nome, texto }) => `${nome}: ${texto}`);

function avancar(vezes = 1): void {
  for (let vez = 0; vez < vezes; vez++) expect(regras.acoes.avancarTurno()).toEqual(feito);
}

const desfazer = () => expect(regras.acoes.desfazerNoCombate()).toEqual({ ok: true, aviso: null });
const ferir = (nome: string, valor: number, critico = false) =>
  expect(
    regras.acoes.aplicarNoCombate({ tipo: "dano", alvos: [{ participante: idNoCombate(nome), valor, critico }] }),
  ).toEqual(feito);
const curar = (nome: string, valor: number) =>
  expect(
    regras.acoes.aplicarNoCombate({ tipo: "cura", alvos: [{ participante: idNoCombate(nome), valor }] }),
  ).toEqual(feito);

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  await abrir();
  expect(
    await regras.acoes.criarCampanha({ nome: "Barovia", sistema: "dnd5e-2014", evolucao: "xp", pasta: PASTA }),
  ).toEqual(feito);
});

describe("os testes contra a morte", () => {
  type Resultado = Parameters<ModuloDeRegras["acoes"]["registrarTesteContraAMorte"]>[1];
  const testar = (nome: string, resultado: Resultado) =>
    regras.acoes.registrarTesteContraAMorte(idNoCombate(nome), resultado);
  let aria: string;

  /** Aria age primeiro, e o Ogro depois. */
  beforeEach(() => {
    aria = criarPc("Aria");
    iniciar({ pcs: [aria], inimigos: exemplares("ogre") });
  });

  test("um PC com 0 PV é lembrado do teste ao começar o turno dele, até o Mestre registrar o resultado", async () => {
    avancar();
    expect(participante("Aria").morte).toBeNull();
    ferir("Aria", 20);
    expect(participante("Aria").morte?.rolagem).toEqual({ de: aria, chave: "salvaguarda:morte" });
    expect(morte("Aria")).toBe("Caído: 0 sucessos, 0 falhas");
    // Caiu no próprio turno, que já tinha começado.
    expect(lembretes()).toEqual([]);
    avancar();
    expect(lembretes()).toEqual([]);
    avancar();
    expect(combate().lembretes).toMatchObject([{ tipo: "teste-contra-a-morte", participante: aria, nome: "Aria" }]);
    await reabrir();
    expect(testar("Aria", "falha")).toEqual(feito);
    expect(lembretes()).toEqual([]);
    expect(morte("Aria")).toBe("Caído: 0 sucessos, 1 falha");
    desfazer();
    expect(lembretes()).toHaveLength(1);
    expect(morte("Aria")).toBe("Caído: 0 sucessos, 0 falhas");
  });

  test("3 sucessos o estabilizam e 3 falhas o matam, sem precisarem ser seguidos; o 1 natural são duas falhas", () => {
    ferir("Aria", 20);
    for (const resultado of ["sucesso", "falha", "sucesso", "falha"] as const) testar("Aria", resultado);
    expect(morte("Aria")).toBe("Caído: 2 sucessos, 2 falhas");
    testar("Aria", "sucesso");
    expect(participante("Aria").morte).toMatchObject({ situacao: "estavel", texto: "Estável", sucessos: 0, falhas: 0 });
    // Estável, não faz mais testes.
    avancar(3);
    expect(lembretes()).toEqual([]);
    expect(testar("Aria", "sucesso")).toMatchObject(recusa("não precisa"));
    for (let vez = 0; vez < 4; vez++) desfazer();
    expect(morte("Aria")).toBe("Caído: 2 sucessos, 2 falhas");
    testar("Aria", "falha-dupla");
    expect(participante("Aria").morte).toMatchObject({ situacao: "morto", texto: "Morto" });
    expect(testar("Aria", "falha")).toMatchObject(recusa("não precisa"));
    desfazer();
    desfazer();
    testar("Aria", "falha-dupla");
    expect(morte("Aria")).toBe("Morto");
  });

  test("o 20 natural o traz de volta com 1 PV na Ficha, e desfazer o derruba de novo", async () => {
    ferir("Aria", 20);
    testar("Aria", "falha");
    expect(testar("Aria", "volta")).toEqual(feito);
    expect(regras.consultas.ficha(aria)?.estado.pvAtuais).toBe(1);
    expect(participante("Aria").morte).toBeNull();
    // Quem está de pé não faz testes.
    expect(testar("Aria", "falha")).toMatchObject(recusa("não precisa"));
    expect(regras.acoes.registrarTesteContraAMorte(idNoCombate("Ogro"), "falha")).toMatchObject(recusa("não precisa"));
    expect(regras.acoes.registrarTesteContraAMorte("outro", "falha")).toMatchObject(recusa("não está mais"));
    await reabrir();
    desfazer();
    expect(regras.consultas.ficha(aria)?.estado.pvAtuais).toBe(0);
    expect(morte("Aria")).toBe("Caído: 0 sucessos, 1 falha");
  });

  test("o dano com 0 PV é uma falha, ou duas se de acerto crítico, e não vale como o teste do turno", async () => {
    ferir("Aria", 20, true);
    // A queda não é uma falha, nem com um crítico.
    expect(morte("Aria")).toBe("Caído: 0 sucessos, 0 falhas");
    avancar();
    testar("Aria", "sucesso");
    avancar(2);
    ferir("Aria", 3);
    expect(morte("Aria")).toBe("Caído: 1 sucesso, 1 falha");
    expect(lembretes()).toHaveLength(1);
    ferir("Aria", 3, true);
    expect(morte("Aria")).toBe("Morto");
    expect(lembretes()).toEqual([]);
    await reabrir();
    expect(morte("Aria")).toBe("Morto");
    desfazer();
    expect(morte("Aria")).toBe("Caído: 1 sucesso, 1 falha");
    ferir("Aria", 3);
    expect(morte("Aria")).toBe("Caído: 1 sucesso, 2 falhas");
  });

  test("estável que sofre dano volta aos testes, no próximo turno dele", () => {
    ferir("Aria", 20);
    for (let vez = 0; vez < 3; vez++) testar("Aria", "sucesso");
    avancar(3);
    ferir("Aria", 1);
    expect(morte("Aria")).toBe("Caído: 0 sucessos, 1 falha");
    expect(lembretes()).toEqual([]);
    avancar(2);
    expect(lembretes()).toHaveLength(1);
  });

  test("o dano que os PV temporários absorvem por inteiro não é uma falha", () => {
    ferir("Aria", 20);
    regras.acoes.alterarEstado(aria, { pvTemporarios: 5 });
    ferir("Aria", 5);
    expect(morte("Aria")).toBe("Caído: 0 sucessos, 0 falhas");
    expect(regras.consultas.ficha(aria)?.estado.pvTemporarios).toBe(0);
  });

  test("sobrar dano igual aos PV máximos é morte instantânea, na queda ou já com 0 PV", async () => {
    ferir("Aria", 39);
    expect(morte("Aria")).toBe("Caído: 0 sucessos, 0 falhas");
    ferir("Aria", 20);
    expect(morte("Aria")).toBe("Morto");
    // Uma mudança posterior na Ficha não muda o que já aconteceu.
    regras.acoes.alterarFichaCompleta(aria, { fixados: { pv: 90 } });
    await reabrir();
    expect(morte("Aria")).toBe("Morto");
    regras.acoes.alterarFichaCompleta(aria, { fixados: { pv: 20 } });
    desfazer();
    expect(morte("Aria")).toBe("Caído: 0 sucessos, 0 falhas");
    desfazer();
    ferir("Aria", 40);
    expect(morte("Aria")).toBe("Morto");
  });

  test("a cura o levanta e zera os testes; estabilizar é um clique, e desfazer volta aos testes", () => {
    ferir("Aria", 20);
    testar("Aria", "falha-dupla");
    curar("Aria", 4);
    expect(participante("Aria").morte).toBeNull();
    ferir("Aria", 4);
    expect(morte("Aria")).toBe("Caído: 0 sucessos, 0 falhas");
    testar("Aria", "falha");
    expect(regras.acoes.estabilizarNoCombate(aria)).toEqual(feito);
    expect(morte("Aria")).toBe("Estável");
    expect(regras.acoes.estabilizarNoCombate(aria)).toMatchObject(recusa("não precisa"));
    expect(regras.acoes.estabilizarNoCombate("outro")).toMatchObject(recusa("não está mais"));
    desfazer();
    expect(morte("Aria")).toBe("Caído: 0 sucessos, 1 falha");
  });

  test("a rolagem sai na Bandeja sem modificador, com os Efeitos que valem em toda salvaguarda, e o dado diz o resultado", () => {
    ferir("Aria", 20);
    avancar();
    const [lembrete] = combate().lembretes;
    if (lembrete?.tipo !== "teste-contra-a-morte") throw new Error("Falta o teste.");
    const rolar = (dado: number) => {
      const rolada = regras.acoes.rolar(lembrete.rolagem, { digitados: [dado] });
      if (!rolada.ok) throw new Error(rolada.erro.mensagem);
      const { total, de, rotulo } = rolada.rolagem;
      expect([de, rotulo]).toEqual(["Aria", "Teste contra a morte"]);
      return [total, regras.consultas.testeContraAMorte(rolada.rolagem)];
    };
    expect([1, 2, 9, 10, 19, 20].map(rolar)).toEqual([
      [1, "falha-dupla"],
      [2, "falha"],
      [9, "falha"],
      [10, "sucesso"],
      [19, "sucesso"],
      [20, "volta"],
    ]);
    // Com vantagem, vale o dado que ficou.
    const comVantagem = regras.acoes.rolar(lembrete.rolagem, { modo: "vantagem", digitados: [1, 12] });
    expect(comVantagem.ok && regras.consultas.testeContraAMorte(comVantagem.rolagem)).toBe("sucesso");

    const anel = idDe(regras.acoes.acrescentarAoInventario(aria, { item: "item-magico:ring" }));
    expect(regras.acoes.alterarNoInventario(aria, anel, { equipado: true })).toEqual(feito);
    expect(rolar(9)).toEqual([10, "sucesso"]);
    expect(rolar(1)).toEqual([2, "falha-dupla"]);
  });

  test("um NPC só faz testes se o Mestre quiser, e um Inimigo nunca", () => {
    regras.acoes.encerrarCombate();
    const grak = criarNpc("Grak", "goblin");
    iniciar({ npcs: [{ npc: grak, aliado: true }], inimigos: exemplares("ogre") });
    ferir("Grak", 20);
    ferir("Ogro", 80);
    avancar();
    expect(participante("Grak").morte).toMatchObject({ situacao: "sem-testes" });
    expect(participante("Ogro").morte).toBeNull();
    expect(lembretes()).toEqual([]);
    expect(testar("Grak", "falha")).toMatchObject(recusa("não precisa"));
    expect(regras.acoes.usarTestesContraAMorte(idNoCombate("Ogro"))).toMatchObject(recusa("Só um Personagem"));
    expect(regras.acoes.usarTestesContraAMorte(grak)).toEqual(feito);
    expect(morte("Grak")).toBe("Caído: 0 sucessos, 0 falhas");
    expect(lembretes()).toHaveLength(1);
    expect(testar("Grak", "falha")).toEqual(feito);
    ferir("Grak", 1);
    expect(morte("Grak")).toBe("Caído: 0 sucessos, 2 falhas");
    // Vale até o fim do Combate.
    curar("Grak", 7);
    ferir("Grak", 7);
    expect(morte("Grak")).toBe("Caído: 0 sucessos, 0 falhas");
    for (let vez = 0; vez < 5; vez++) desfazer();
    expect(participante("Grak").morte).toMatchObject({ situacao: "sem-testes" });
  });

  test("o teste que o Mestre deixou passar continua à espera, um por turno", () => {
    ferir("Aria", 20);
    avancar(3);
    expect(lembretes()).toEqual(["Aria: 2 testes contra a morte. Caído: 0 sucessos, 0 falhas."]);
    testar("Aria", "sucesso");
    expect(lembretes()).toEqual(["Aria: Teste contra a morte. Caído: 1 sucesso, 0 falhas."]);
    testar("Aria", "sucesso");
    expect(lembretes()).toEqual([]);
  });

  test("“Turno anterior”, sair, voltar e mudar a ordem pedem o teste certo", () => {
    ferir("Aria", 20);
    avancar();
    testar("Aria", "falha");
    avancar();
    // O Ogro sai no próprio turno: começa o de Aria, sem uma ação "próximo turno".
    regras.acoes.tirarDoCombate(idNoCombate("Ogro"));
    expect(combate()).toMatchObject({ rodada: 2, atual: aria });
    expect(lembretes()).toHaveLength(1);
    regras.acoes.trazerDeVolta(idNoCombate("Ogro"));
    expect(lembretes()).toHaveLength(1);
    regras.acoes.voltarTurno();
    expect(combate()).toMatchObject({ rodada: 1, atual: idNoCombate("Ogro") });
    expect(lembretes()).toEqual([]);
    avancar();
    testar("Aria", "sucesso");
    regras.acoes.voltarTurno();
    avancar();
    // O deste turno já foi feito.
    expect(lembretes()).toEqual([]);
    regras.acoes.moverNoCombate(aria, 1);
    expect(lembretes()).toEqual([]);
    avancar();
    expect(combate()).toMatchObject({ rodada: 3, atual: idNoCombate("Ogro") });
    avancar();
    expect(lembretes()).toHaveLength(1);
    // Quem saiu não tem lembretes, mas continua caído.
    regras.acoes.tirarDoCombate(aria);
    expect(lembretes()).toEqual([]);
    expect(morte("Aria")).toBe("Caído: 1 sucesso, 1 falha");
    avancar(2);
    regras.acoes.trazerDeVolta(aria);
    // Os turnos que passaram fora da luta não contam.
    expect(lembretes()).toHaveLength(1);
    expect(lembretes()[0]).toContain("Teste contra a morte.");
  });

  test("os PV mudados direto na Ficha também contam", () => {
    regras.acoes.alterarEstado(aria, { pvAtuais: 0 });
    expect(morte("Aria")).toBe("Caído: 0 sucessos, 0 falhas");
    expect(lembretes()).toEqual([]);
    avancar();
    expect(lembretes()).toHaveLength(1);
    expect(testar("Aria", "falha")).toEqual(feito);
    expect(lembretes()).toEqual([]);
    regras.acoes.alterarEstado(aria, { pvAtuais: 8 });
    expect(participante("Aria").morte).toBeNull();
    // Levantado na Ficha e ferido no Combate, uma nova queda começa do zero.
    ferir("Aria", 2);
    regras.acoes.alterarEstado(aria, { pvAtuais: 0 });
    expect(morte("Aria")).toBe("Caído: 0 sucessos, 0 falhas");
  });

  test("a sugestão avisa das falhas, da morte instantânea e da cura em quem está morto, sem impedir", () => {
    const sugerir = (tipo: "dano" | "cura", valor: number) => {
      const alvos = [{ participante: aria }, { participante: idNoCombate("Ogro") }];
      const sugestao = regras.consultas.sugestaoNoCombate(
        tipo === "dano" ? { tipo, alvos, parcelas: [{ valor, tipo: null }] } : { tipo, alvos, valor },
      );
      if (!sugestao.ok) throw new Error(sugestao.erro.mensagem);
      expect(sugestao.alvos[1]!.avisos).toEqual([]);
      return sugestao.alvos[0]!.avisos;
    };
    expect(sugerir("dano", 39)).toEqual([]);
    const instantanea = "Com 40 de dano, sobram 20, e os PV máximos são 20: é morte instantânea.";
    expect(sugerir("dano", 40)).toEqual([instantanea]);
    ferir("Aria", 20);
    expect(sugerir("dano", 0)).toEqual([]);
    expect(sugerir("dano", 1)).toEqual(["Já está com 0 PV: é uma falha contra a morte, ou duas se for acerto crítico. A até 1,5 m, todo ataque que acerta é crítico."]);
    expect(sugerir("dano", 20)).toEqual(["Com 20 de dano, sobram 20, e os PV máximos são 20: é morte instantânea."]);
    expect(sugerir("cura", 5)).toEqual([]);
    ferir("Aria", 20);
    expect(sugerir("dano", 5)).toEqual([]);
    expect(sugerir("cura", 5)).toEqual(["Está morto: uma cura comum não o levanta. Aplique só se algo o trouxe de volta à vida."]);
    curar("Aria", 5);
    expect(pv("Aria")).toBe(5);
    expect(participante("Aria").morte).toBeNull();
  });
});

describe("a reação", () => {
  const marcar = (nome: string, usada: boolean) => regras.acoes.marcarReacao(idNoCombate(nome), usada);
  const usada = (nome: string) => participante(nome).reacaoUsada;

  test("uma vez usada, só volta no começo do próximo turno dele", async () => {
    iniciar({ inimigos: exemplares("ogre", "goblin") });
    avancar();
    expect(marcar("Ogro", true)).toEqual(feito);
    expect(marcar("Goblin", true)).toEqual(feito);
    expect(combate().ultimaAcao).toBe("reação de Goblin");
    expect(["Ogro", "Goblin"].map(usada)).toEqual([true, true]);
    // De novo a mesma coisa não é uma ação.
    expect(marcar("Goblin", true)).toEqual(feito);
    avancar();
    expect(["Ogro", "Goblin"].map(usada)).toEqual([true, false]);
    await reabrir();
    desfazer();
    expect(usada("Goblin")).toBe(true);
    desfazer();
    expect(usada("Goblin")).toBe(false);
    avancar(2);
    expect(usada("Ogro")).toBe(false);
    marcar("Ogro", true);
    expect(marcar("Ogro", false)).toEqual(feito);
    expect(combate().ultimaAcao).toBe("reação de volta para Ogro");
    expect(usada("Ogro")).toBe(false);
    expect(regras.acoes.marcarReacao("outro", true)).toMatchObject(recusa("não está mais"));
  });

  test("“Turno anterior” a deixa como estava, e sair, mover ou receber reforços não a devolve antes da hora", () => {
    iniciar({ inimigos: exemplares("ogre", "goblin", "dragon") });
    avancar();
    marcar("Goblin", true);
    marcar("Dragão", true);
    // O Ogro sai no próprio turno: começa o do Goblin, sem uma ação "próximo turno".
    regras.acoes.tirarDoCombate(idNoCombate("Ogro"));
    expect(["Goblin", "Dragão"].map(usada)).toEqual([false, true]);
    desfazer();
    expect(usada("Goblin")).toBe(true);
    avancar();
    expect(regras.acoes.voltarTurno()).toEqual(feito);
    expect(usada("Goblin")).toBe(true);
    avancar();
    marcar("Goblin", true);
    regras.acoes.voltarTurno();
    avancar();
    // Usada neste mesmo turno, continua usada.
    expect(usada("Goblin")).toBe(true);
    const iniciativas = { "inimigo:ogre": 20 };
    regras.acoes.entrarNoCombate({ ...ninguem, inimigos: exemplares("ogre"), iniciativas });
    regras.acoes.moverNoCombate(idNoCombate("Goblin"), 3);
    regras.acoes.moverNoCombate(idNoCombate("Dragão"), 0);
    expect(["Goblin", "Dragão"].map(usada)).toEqual([true, true]);
    avancar();
    expect(combate()).toMatchObject({ rodada: 2, atual: idNoCombate("Dragão") });
    expect(["Goblin", "Dragão"].map(usada)).toEqual([true, false]);
  });

  test("volta também para quem passou uma rodada fora da luta", () => {
    iniciar({ inimigos: exemplares("ogre", "goblin") });
    avancar();
    marcar("Goblin", true);
    regras.acoes.tirarDoCombate(idNoCombate("Goblin"));
    regras.acoes.trazerDeVolta(idNoCombate("Goblin"));
    expect(usada("Goblin")).toBe(true);
    regras.acoes.tirarDoCombate(idNoCombate("Goblin"));
    avancar();
    expect(combate().rodada).toBe(2);
    regras.acoes.trazerDeVolta(idNoCombate("Goblin"));
    expect(usada("Goblin")).toBe(false);
    desfazer();
    regras.acoes.voltarTurno();
    regras.acoes.trazerDeVolta(idNoCombate("Goblin"));
    expect(usada("Goblin")).toBe(true);
  });

  test("conta a rodada fora da luta também se ela vira porque o último saiu no próprio turno", () => {
    iniciar({ inimigos: exemplares("ogre", "goblin", "dragon") });
    avancar();
    marcar("Goblin", true);
    regras.acoes.tirarDoCombate(idNoCombate("Goblin"));
    avancar();
    regras.acoes.tirarDoCombate(idNoCombate("Dragão"));
    expect(combate()).toMatchObject({ rodada: 2, atual: idNoCombate("Ogro") });
    regras.acoes.trazerDeVolta(idNoCombate("Goblin"));
    expect(usada("Goblin")).toBe(false);
  });

  test("“Turno anterior” para quem perdeu a vez na ordem começa o turno dele", () => {
    iniciar({ inimigos: exemplares("ogre", "goblin", "dragon") });
    avancar();
    marcar("Dragão", true);
    regras.acoes.moverNoCombate(idNoCombate("Dragão"), 0);
    regras.acoes.voltarTurno();
    expect(combate()).toMatchObject({ rodada: 1, atual: idNoCombate("Dragão") });
    expect(usada("Dragão")).toBe(false);
  });
});

describe("as ações lendárias", () => {
  const marcar = (nome: string, usadas: number) => regras.acoes.marcarAcoesLendarias(idNoCombate(nome), usadas);
  const lendarias = (nome: string) => participante(nome).lendarias;

  test("quantas e quais vêm do Inimigo ou da Ficha simples, com o custo de cada uma", () => {
    iniciar({
      pcs: [criarPc("Aria")],
      npcs: [{ npc: criarNpc("Argyn", "dragon"), aliado: false }],
      inimigos: exemplares("dragon", "ogre"),
    });
    const doDragao = {
      quantidade: 3,
      usadas: 0,
      opcoes: [
        { nome: "Detectar", custo: 1 },
        { nome: "Ataque de Asa", custo: 2 },
      ],
    };
    expect(["Aria", "Argyn", "Dragão", "Ogro"].map(lendarias)).toEqual([null, doDragao, doDragao, null]);
  });

  test("as usadas somam-se até o começo do próximo turno dele, e nada impede de passar do limite", async () => {
    iniciar({ inimigos: exemplares("ogre", "dragon", "goblin") });
    const usadas = () => lendarias("Dragão")?.usadas;
    avancar();
    expect(marcar("Dragão", 1)).toEqual(feito);
    expect(combate().ultimaAcao).toBe("ações lendárias de Dragão: 1 usada");
    expect(marcar("Dragão", 3)).toEqual(feito);
    expect(combate().ultimaAcao).toBe("ações lendárias de Dragão: 3 usadas");
    expect(usadas()).toBe(3);
    desfazer();
    expect(usadas()).toBe(1);
    avancar();
    expect(usadas()).toBe(0);
    regras.acoes.voltarTurno();
    expect(usadas()).toBe(1);
    avancar(2);
    marcar("Dragão", 4);
    await reabrir();
    expect(usadas()).toBe(4);
    marcar("Dragão", 0);
    expect(usadas()).toBe(0);
    expect(marcar("Dragão", 0)).toEqual(feito);
    desfazer();
    expect(usadas()).toBe(4);
    // O Ogro sai no próprio turno, e o do Dragão começa.
    avancar();
    regras.acoes.tirarDoCombate(idNoCombate("Ogro"));
    expect(usadas()).toBe(0);
    for (const erradas of [-1, 1.5, NaN, 100]) expect(marcar("Dragão", erradas)).toMatchObject(recusa("de 0 a 99"));
    expect(regras.acoes.marcarAcoesLendarias("outro", 1)).toMatchObject(recusa("não está mais"));
    expect(marcar("Goblin", 1)).toMatchObject(recusa("não tem ações lendárias"));
  });
});

describe("o arquivo", () => {
  const lerArquivo = () => JSON.parse(disco.conteudo(PASTA, ARQUIVO)!);
  const abrirCom = async (arquivo: object) => {
    disco.colocar(PASTA, ARQUIVO, JSON.stringify(arquivo));
    await abrir();
    return regras.acoes.abrirCampanha(PASTA);
  };

  test("o da versão 5 abre, com os danos sem acerto crítico, e quem já estava caído segue nos testes", async () => {
    const aria = criarPc("Aria");
    iniciar({ pcs: [aria], inimigos: exemplares("ogre") });
    avancar();
    ferir("Aria", 20);
    ferir("Aria", 4);
    await regras.acoes.salvarPendencias();
    const arquivo = lerArquivo();
    expect(arquivo.versaoDoFormato).toBe(6);
    expect(arquivo.combate.acoes.slice(1)).toMatchObject([
      { alvos: [{ participante: aria, valor: 20, excedente: 0 }] },
      { alvos: [{ participante: aria, valor: 4, excedente: 4 }] },
    ]);
    expect(await abrirCom({ ...arquivo, versaoDoFormato: 5 })).toEqual(feito);
    expect(pv("Aria")).toBe(0);
    expect(morte("Aria")).toBe("Caído: 0 sucessos, 1 falha");
    ferir("Aria", 1, true);
    expect(morte("Aria")).toBe("Morto");
    await reabrir();
    expect(morte("Aria")).toBe("Morto");
  });

  test("com um teste, uma reação ou ações lendárias que não servem, é danificado", async () => {
    iniciar({ inimigos: exemplares("dragon") });
    await regras.acoes.salvarPendencias();
    const arquivo = lerArquivo();
    const participante = idNoCombate("Dragão");
    const comAcao = (acao: object) => abrirCom({ ...arquivo, combate: { ...arquivo.combate, acoes: [acao] } });
    expect(await comAcao({ tipo: "lendarias", participante, usadas: 2 })).toEqual(feito);
    for (const errada of [
      { tipo: "lendarias", participante, usadas: -1 },
      { tipo: "reacao", participante },
      { tipo: "teste-contra-a-morte", participante, resultado: "talvez" },
      { tipo: "estabilizar" },
      { tipo: "dano", alvos: [{ participante, valor: 1, excedente: 0, critico: "sim" }] },
    ]) {
      expect(await comAcao(errada)).toMatchObject({ erro: { codigo: "arquivo-danificado" } });
    }
  });
});
