import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type { ModuloDeRegras, MudancaDaFichaCompleta, XpDescrito } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { comInventarioNaFicha } from "./apoio-da-ficha";

const PASTA = "D:\\Mesas\\Barovia";

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

async function abrir(): Promise<void> {
  regras = montarApp(disco, undefined, [JSON.stringify(srd)]);
  expect(await regras.acoes.iniciar()).toEqual({ ok: true });
}

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  await abrir();
  const campanha = { nome: "Barovia", sistema: "dnd5e-2014", evolucao: "xp", pasta: PASTA } as const;
  expect(await regras.acoes.criarCampanha(campanha)).toEqual({ ok: true });
});

function criar(nome: string, nivel: number | null, mudanca: MudancaDaFichaCompleta = {}): string {
  const criacao = regras.acoes.criarPersonagem({ tipo: "pc", nome });
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  expect(
    regras.acoes.alterarFichaCompleta(criacao.id, { classe: "classe:fighter", nivel, ...mudanca }),
  ).toEqual({ ok: true });
  return criacao.id;
}

function xp(id: string): XpDescrito {
  const descrito = regras.consultas.xp(id);
  if (!descrito) throw new Error("Não tem XP para mostrar.");
  return descrito;
}

function anotar(id: string, valor: number | null): void {
  expect(regras.acoes.definirXp(id, valor)).toEqual({ ok: true });
}

describe("o aviso de novo nível", () => {
  test("vem com o XP exato do próximo nível, e não com um a menos", () => {
    const id = criar("Ireena", 1);
    anotar(id, 299);
    expect(xp(id)).toMatchObject({ xp: 299, podeSubirAte: null });
    anotar(id, 300);
    expect(xp(id)).toMatchObject({ xp: 300, podeSubirAte: 2 });
    anotar(id, 301);
    expect(xp(id)).toMatchObject({ xp: 301, podeSubirAte: 2 });
  });

  // A tabela "Evolução do personagem" das regras de 2014.
  test.each([
    [2, 300],
    [3, 900],
    [4, 2700],
    [5, 6500],
    [6, 14000],
    [7, 23000],
    [8, 34000],
    [9, 48000],
    [10, 64000],
    [11, 85000],
    [12, 100000],
    [13, 120000],
    [14, 140000],
    [15, 165000],
    [16, 195000],
    [17, 225000],
    [18, 265000],
    [19, 305000],
    [20, 355000],
  ])("o %iº nível pede %i de XP", (nivel, minimo) => {
    const id = criar("Ireena", nivel - 1);
    anotar(id, minimo - 1);
    expect(xp(id).podeSubirAte).toBeNull();
    anotar(id, minimo);
    expect(xp(id).podeSubirAte).toBe(nivel);
    anotar(id, minimo + 1);
    expect(xp(id).podeSubirAte).toBe(nivel);
  });

  test("diz quantos níveis dá para subir de uma vez, e some quando ele chega lá", () => {
    const id = criar("Ireena", 1);
    anotar(id, 2700);
    expect(xp(id)).toMatchObject({
      podeSubirAte: 4,
      aviso: "O XP já dá para o 4º nível. Suba um nível por vez: são 3.",
    });
    expect(regras.acoes.subirDeNivel(id)).toEqual({ ok: true });
    expect(regras.acoes.subirDeNivel(id)).toEqual({ ok: true });
    expect(xp(id)).toMatchObject({ xp: 2700, aviso: "O XP já dá para o 4º nível." });
    expect(regras.acoes.subirDeNivel(id)).toEqual({ ok: true });
    expect(xp(id)).toMatchObject({ xp: 2700, podeSubirAte: null, aviso: null });
  });

  test("o progresso diz quanto falta para o próximo nível, e nada disso há no 20º", () => {
    const id = criar("Ireena", 1);
    anotar(id, 100);
    expect(xp(id).progresso).toBe("Faltam 200 para o 2º nível.");
    anotar(id, 299);
    expect(xp(id).progresso).toBe("Falta 1 para o 2º nível.");
    anotar(id, 300);
    expect(xp(id).progresso).toBeNull();

    const veterana = criar("Ezmerelda", 20);
    anotar(veterana, 400_000);
    expect(xp(veterana)).toMatchObject({ xp: 400_000, podeSubirAte: null, aviso: null, progresso: null });
  });
});

describe("dar XP", () => {
  const dar = (valores: Record<string, number>) => regras.acoes.darXp(valores);

  test("soma a cada PC o valor dele, de uma vez", () => {
    const [ireena, ismark] = [criar("Ireena", 1), criar("Ismark", 1)];
    anotar(ireena, 250);
    expect(dar({ [ireena]: 50, [ismark]: 120 })).toEqual({ ok: true });
    expect(xp(ireena)).toMatchObject({ xp: 300, podeSubirAte: 2 });
    expect(xp(ismark)).toMatchObject({ xp: 120, podeSubirAte: null });
  });

  test("quem já começou em um nível alto, sem XP registrado, parte do mínimo do nível", () => {
    const id = criar("Rictavio", 5);
    expect(xp(id)).toEqual({
      xp: null,
      escrito: "não registrado",
      podeSubirAte: null,
      aviso: null,
      progresso: "Faltam 7.500 para o 6º nível.",
      observacao: "Sem XP registrado. A conta parte de 6.500, o mínimo do 5º nível.",
    });
    expect(dar({ [id]: 7499 })).toEqual({ ok: true });
    expect(xp(id)).toMatchObject({ xp: 13_999, podeSubirAte: null, observacao: null });
    expect(dar({ [id]: 1 })).toEqual({ ok: true });
    expect(xp(id)).toMatchObject({ xp: 14_000, podeSubirAte: 6 });
  });

  test("retira o que foi dado por engano, sem passar de zero para baixo", () => {
    const id = criar("Ireena", 1);
    anotar(id, 300);
    expect(dar({ [id]: -50 })).toEqual({ ok: true });
    expect(xp(id)).toMatchObject({ xp: 250, podeSubirAte: null });
    expect(dar({ [id]: -1000 })).toEqual({ ok: true });
    expect(xp(id).xp).toBe(0);
  });

  test("quem recebe zero fica como estava, também sem registro", () => {
    const [ireena, rictavio] = [criar("Ireena", 1), criar("Rictavio", 5)];
    expect(dar({ [ireena]: 100, [rictavio]: 0 })).toEqual({ ok: true });
    expect(xp(ireena).xp).toBe(100);
    expect(xp(rictavio).xp).toBeNull();
  });

  test("recusa a todos se algo estiver errado em um", () => {
    const [ireena, ismark] = [criar("Ireena", 1), criar("Ismark", 5)];
    const recusas: [Record<string, number>, string][] = [
      [{ [ireena]: 10, [ismark]: 1.5 }, "O XP de Ismark deve ser um número inteiro."],
      [{ [ireena]: 10, [ismark]: Number.NaN }, "O XP de Ismark deve ser um número inteiro."],
      [{ [ireena]: 9_999_999, [ismark]: 9_999_999 }, "O XP de Ismark não pode passar de 9.999.999."],
      [{ [ireena]: 10, [ismark]: -10 }, "Ismark ainda não tem XP registrado para retirar."],
      [{ [ireena]: 10, "outro": 10 }, "Este Personagem não existe mais."],
      [{}, "Escolha quem recebe o XP."],
    ];
    for (const [valores, mensagem] of recusas) {
      expect(dar(valores)).toMatchObject({ ok: false, erro: { mensagem } });
    }
    expect(xp(ireena).xp).toBeNull();
    expect(xp(ismark).xp).toBeNull();
  });
});

describe("corrigir o total", () => {
  test("troca o valor, aceita zero e o campo em branco, e recusa o que não serve", () => {
    const id = criar("Ireena", 5);
    anotar(id, 0);
    expect(xp(id).xp).toBe(0);
    for (const errado of [-1, 2.5, 10_000_000]) {
      expect(regras.acoes.definirXp(id, errado)).toMatchObject({
        ok: false,
        erro: { mensagem: "O XP deve ser um número inteiro de 0 a 9.999.999." },
      });
    }
    expect(xp(id).xp).toBe(0);
    anotar(id, null);
    expect(xp(id).xp).toBeNull();
  });

  test("um total menor que o do nível fica como está, e a tela diz", () => {
    const id = criar("Ireena", 5);
    anotar(id, 300);
    expect(xp(id)).toMatchObject({
      xp: 300,
      podeSubirAte: null,
      progresso: "Faltam 13.700 para o 6º nível.",
      observacao: "É menos que os 6.500 do 5º nível.",
    });
    anotar(id, 6500);
    expect(xp(id).observacao).toBeNull();
  });

  test("sem nível na Ficha, o XP se guarda sem aviso, até o Mestre escolher o nível", () => {
    const id = criar("Ireena", null);
    anotar(id, 1000);
    expect(xp(id)).toMatchObject({
      podeSubirAte: null,
      aviso: null,
      progresso: null,
      observacao: "Escolha o nível na Ficha para saber quando ele sobe.",
    });
    expect(regras.acoes.alterarFichaCompleta(id, { nivel: 1 })).toEqual({ ok: true });
    expect(xp(id)).toMatchObject({ xp: 1000, podeSubirAte: 3, observacao: null });
  });
});

describe("quem não usa XP", () => {
  const evoluir = (evolucao: "xp" | "marco") =>
    expect(regras.acoes.alterarCampanha({ evolucao })).toEqual({ ok: true });

  test("em uma Campanha por marco, nada aparece nem muda, e o que havia volta com o XP", () => {
    const id = criar("Ireena", 1);
    anotar(id, 300);
    evoluir("marco");
    expect(regras.consultas.xp(id)).toBeNull();
    const recusa = { ok: false, erro: { mensagem: "Esta Campanha evolui por marco, sem XP." } };
    expect(regras.acoes.darXp({ [id]: 10 })).toMatchObject(recusa);
    expect(regras.acoes.definirXp(id, 10)).toMatchObject(recusa);
    evoluir("xp");
    expect(xp(id)).toMatchObject({ xp: 300, podeSubirAte: 2 });
  });

  test("um NPC não tem XP, e o de um PC volta com ele", () => {
    const id = criar("Ireena", 1);
    anotar(id, 300);
    expect(regras.acoes.alterarPersonagem(id, { tipo: "npc" })).toEqual({ ok: true });
    expect(regras.consultas.xp(id)).toBeNull();
    expect(regras.acoes.darXp({ [id]: 10 })).toMatchObject({
      ok: false,
      erro: { mensagem: "Só um PC recebe XP, e Ireena é NPC." },
    });
    expect(regras.acoes.alterarPersonagem(id, { tipo: "pc" })).toEqual({ ok: true });
    expect(xp(id).xp).toBe(300);
  });
});

describe("dividir no grupo", () => {
  const dividir = (total: number, pcs: readonly string[]) => regras.consultas.divisaoDeXp(total, pcs);

  test("arredonda para baixo, diz o que sobra e o que muda em cada um, sem gravar", () => {
    const [ireena, ismark, rictavio] = [criar("Ireena", 1), criar("Ismark", 1), criar("Rictavio", 5)];
    anotar(ireena, 200);
    expect(dividir(1000, [ireena, ismark, rictavio])).toEqual({
      ok: true,
      cada: 333,
      sobra: 1,
      valores: { [ireena]: 333, [ismark]: 333, [rictavio]: 333 },
      mudancas: [
        { id: ireena, nome: "Ireena", antes: 200, depois: 533, aviso: "O XP já dá para o 2º nível." },
        { id: ismark, nome: "Ismark", antes: 0, depois: 333, aviso: "O XP já dá para o 2º nível." },
        { id: rictavio, nome: "Rictavio", antes: 6500, depois: 6833, aviso: null },
      ],
    });
    expect(xp(ireena).xp).toBe(200);
  });

  test("recusa um total que não dá para dividir", () => {
    const [ireena, ismark] = [criar("Ireena", 1), criar("Ismark", 1)];
    const recusas: [number, string[], string][] = [
      [100, [], "Escolha quem recebe o XP."],
      [0, [ireena], "O XP a dividir deve ser um número inteiro, de pelo menos 1."],
      [-10, [ireena], "O XP a dividir deve ser um número inteiro, de pelo menos 1."],
      [10.5, [ireena, ismark], "O XP a dividir deve ser um número inteiro, de pelo menos 1."],
      [1, [ireena, ismark], "Não dá nem 1 de XP para cada um."],
    ];
    for (const [total, pcs, mensagem] of recusas) {
      expect(dividir(total, pcs)).toMatchObject({ ok: false, erro: { mensagem } });
    }
    expect(dividir(100, [ireena, ireena])).toMatchObject({ ok: true, cada: 100, sobra: 0 });
  });
});

describe("no arquivo", () => {
  const arquivo = () => JSON.parse(disco.conteudo(PASTA, "personagens.json")!);
  const semXp = ({ xp: _, ...personagem }: Record<string, unknown>) => personagem;

  /** Fecha o app e abre a Campanha de novo, com o arquivo como `mudar` o deixar. */
  async function reabrir(mudar: (conteudo: ReturnType<typeof arquivo>) => object): Promise<object> {
    expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
    disco.colocar(PASTA, "personagens.json", JSON.stringify(mudar(arquivo())));
    await abrir();
    return regras.acoes.abrirCampanha(PASTA);
  }

  test("o XP volta ao reabrir, também o que uma Campanha por marco não mostra", async () => {
    const id = criar("Ireena", 1);
    anotar(id, 300);
    expect(regras.acoes.alterarCampanha({ evolucao: "marco" })).toEqual({ ok: true });
    expect(await reabrir((conteudo) => conteudo)).toEqual({ ok: true });
    expect(regras.consultas.xp(id)).toBeNull();
    expect(regras.acoes.alterarCampanha({ evolucao: "xp" })).toEqual({ ok: true });
    expect(xp(id).xp).toBe(300);
  });

  test("os da versão 15 abrem sem XP registrado, também os da Lixeira", async () => {
    const [id, excluido] = [criar("Ireena", 5), criar("Ismark", 2)];
    expect(regras.acoes.excluir(excluido)).toEqual({ ok: true });
    const aberta = await reabrir((atual) => {
      const conteudo = comInventarioNaFicha(atual);
      return {
        ...conteudo,
        versaoDoFormato: 15,
        personagens: conteudo.personagens.map(semXp),
        lixeira: conteudo.lixeira.map((outro: { item: Record<string, unknown> }) => ({ ...outro, item: semXp(outro.item) })),
      };
    });
    expect(aberta).toEqual({ ok: true });
    expect(xp(id)).toMatchObject({ xp: null, podeSubirAte: null });
    expect(regras.acoes.restaurar(excluido)).toEqual({ ok: true });
    expect(xp(excluido).xp).toBeNull();
    expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
    expect(arquivo().versaoDoFormato).toBe(17);
  });

  test.each([[-1], [1.5], ["300"], [undefined]])("um XP que não serve (%j) impede a abertura", async (errado) => {
    criar("Ireena", 1);
    const aberta = await reabrir((conteudo) => ({
      ...conteudo,
      personagens: conteudo.personagens.map((personagem: object) => ({ ...personagem, xp: errado })),
    }));
    expect(aberta).toMatchObject({ ok: false, erro: { codigo: "arquivo-danificado" } });
  });
});

describe("no resumo", () => {
  const linha = (id: string) => regras.consultas.resumo(id)?.dados.find(({ rotulo }) => rotulo === "XP")?.valor;

  test("aparece com o aviso, só para PCs e só em uma Campanha por XP", () => {
    const id = criar("Ireena", 1);
    expect(linha(id)).toBe("não registrado");
    anotar(id, 2700);
    expect(linha(id)).toBe("2.700 (já dá para o 4º nível)");
    anotar(id, 150);
    expect(linha(id)).toBe("150");
    expect(regras.acoes.alterarPersonagem(id, { tipo: "npc" })).toEqual({ ok: true });
    expect(linha(id)).toBeUndefined();
    expect(regras.acoes.alterarPersonagem(id, { tipo: "pc" })).toEqual({ ok: true });
    expect(regras.acoes.alterarCampanha({ evolucao: "marco" })).toEqual({ ok: true });
    expect(linha(id)).toBeUndefined();
  });
});

test("desfazer uma ação do Combate não mexe no XP dado durante ele", () => {
  const id = criar("Ireena", 1, { atributos: { con: 14 } });
  const novo = { encontro: null, pcs: [id], npcs: [], inimigos: [] };
  expect(regras.acoes.iniciarCombate(novo)).toEqual({ ok: true });
  const participante = regras.consultas.combate()!.participantes[0]!.id;
  expect(regras.acoes.aplicarNoCombate({ tipo: "dano", alvos: [{ participante, valor: 5 }] })).toEqual({ ok: true });
  expect(regras.consultas.ficha(id)?.estado.pvAtuais).toBe(7);
  expect(regras.acoes.darXp({ [id]: 50 })).toEqual({ ok: true });
  expect(regras.acoes.desfazerNoCombate()).toMatchObject({ ok: true });
  expect(xp(id).xp).toBe(50);
  expect(regras.consultas.ficha(id)?.estado.pvAtuais).toBe(12);
});
