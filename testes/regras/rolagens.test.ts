import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type {
  AlvoDaRolagem,
  DetalhesDoItem,
  FichaSimplesDescrita,
  ModoDaRolagem,
  ModuloDeRegras,
  MudancaDaFichaCompleta,
  OpcoesDaRolagem,
  Rascunho,
  ResultadoDaCriacao,
  Rolagem,
  RolagemDisponivel,
  RolagemPreparada,
  SecaoDoItem,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";

const PASTA = "D:\\Mesas\\Barovia";

let regras: ModuloDeRegras;
/** O que os próximos dados darão. */
let dados: number[];

beforeEach(async () => {
  const disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  dados = [];
  regras = montarApp(disco, undefined, [JSON.stringify(srd)], dados);
  expect(await regras.acoes.iniciar()).toEqual({ ok: true });
  const campanha = { nome: "Barovia", sistema: "dnd5e-2014", evolucao: "marco", pasta: PASTA } as const;
  expect(await regras.acoes.criarCampanha(campanha)).toEqual({ ok: true });
});

function rolar(alvo: AlvoDaRolagem, opcoes?: OpcoesDaRolagem): Rolagem {
  const resultado = regras.acoes.rolar(alvo, opcoes);
  if (!resultado.ok) throw new Error(resultado.erro.mensagem);
  return resultado.rolagem;
}

/** A mensagem da recusa. */
function recusar(alvo: AlvoDaRolagem, opcoes?: OpcoesDaRolagem): string {
  const resultado = regras.acoes.rolar(alvo, opcoes);
  if (resultado.ok) throw new Error("Não foi recusada.");
  return resultado.erro.mensagem;
}

function preparar(alvo: AlvoDaRolagem, modo?: ModoDaRolagem): RolagemPreparada {
  const resultado = regras.consultas.rolagemPreparada(alvo, modo);
  if (!resultado.ok) throw new Error(resultado.erro.mensagem);
  return resultado.preparada;
}

describe("rolagem livre", () => {
  test("no app, mostra cada dado, o bônus e o total", () => {
    dados.push(4, 6);
    expect(regras.acoes.rolar({ formula: "2d6+3" })).toEqual({
      ok: true,
      rolagem: {
        de: null,
        rotulo: "2d6+3",
        origem: "aplicativo",
        modo: "normal",
        dados: [
          {
            dado: "2d6",
            valores: [
              { valor: 4, vale: true },
              { valor: 6, vale: true },
            ],
          },
        ],
        bonus: 3,
        bonusEscrito: "+3",
        total: 13,
        aviso: null,
      },
    });
  });

  test("com o valor digitado, o app só soma o bônus", () => {
    expect(rolar({ formula: "2d6+3" }, { digitados: [9] })).toMatchObject({
      origem: "digitada",
      dados: [{ dado: "2d6", valores: [{ valor: 9, vale: true }] }],
      bonusEscrito: "+3",
      total: 12,
    });
  });

  test("pede um valor para cada tipo de dado, com o mínimo e o máximo de cada um", () => {
    const alvo = { formula: "1d8+2d6-1d4-2" };
    expect(preparar(alvo).campos).toEqual([
      { rotulo: "1d8", minimo: 1, maximo: 8 },
      { rotulo: "Soma de 2d6", minimo: 2, maximo: 12 },
      { rotulo: "1d4", minimo: 1, maximo: 4 },
    ]);
    const { dados, total, bonusEscrito } = rolar(alvo, { digitados: [8, 7, 4] });
    expect(dados.map(({ dado }) => dado)).toEqual(["1d8", "2d6", "−1d4"]);
    expect({ total, bonusEscrito }).toEqual({ total: 9, bonusEscrito: "−2" });
  });

  test.each([
    ["nenhum valor", []],
    ["valores demais", [3, 4]],
    ["abaixo do mínimo", [1]],
    ["acima do máximo", [13]],
    ["um número quebrado", [7.5]],
  ])("recusa %s", (_, digitados) => {
    expect(recusar({ formula: "2d6+3" }, { digitados })).toMatch(/de 2 a 12/);
  });

  test.each([
    ["d20", "1d20", 0],
    [" 2D6 + 3 ", "2d6", 3],
    ["2d6 – 1", "2d6", -1],
    ["2d6−1", "2d6", -1],
    ["3+2d6+1", "2d6", 4],
  ])("aceita “%s”", (formula, dado, bonus) => {
    dados.push(1, 1);
    expect(rolar({ formula })).toMatchObject({ dados: [{ dado }], bonus });
  });

  test.each(["", "abc", "2d", "7", "2d6+", "2d6++1", "0d6", "1d1", "101d6", "1d1001", "2d6+1000000", "1d6*2"])(
    "recusa “%s” e diz o que se pode escrever",
    (formula) => {
      expect(recusar({ formula })).toContain("2d6+3");
    },
  );
});

describe("vantagem e desvantagem", () => {
  test.each([
    ["vantagem", [true, false], 22],
    ["desvantagem", [false, true], 9],
  ] as const)("com %s, rola dois d20 e diz qual vale", (modo, valem, total) => {
    dados.push(17, 4);
    const rolagem = rolar({ formula: "1d20+5" }, { modo });
    expect(rolagem).toMatchObject({ modo, total, bonus: 5 });
    expect(rolagem.dados).toEqual([
      { dado: "1d20", valores: [17, 4].map((valor, indice) => ({ valor, vale: valem[indice] })) },
    ]);
  });

  test("com dados iguais, só um vale", () => {
    dados.push(11, 11);
    const rolagem = rolar({ formula: "1d20" }, { modo: "vantagem" });
    expect(rolagem.dados[0]!.valores.map(({ vale }) => vale)).toEqual([true, false]);
    expect(rolagem.total).toBe(11);
  });

  test("digitados, o app pede os dois e escolhe", () => {
    const alvo = { formula: "1d20+5" };
    expect(preparar(alvo, "desvantagem").campos).toEqual([
      { rotulo: "1º d20", minimo: 1, maximo: 20 },
      { rotulo: "2º d20", minimo: 1, maximo: 20 },
    ]);
    expect(rolar(alvo, { modo: "desvantagem", digitados: [12, 3] })).toMatchObject({
      origem: "digitada",
      total: 8,
    });
    expect(recusar(alvo, { modo: "desvantagem", digitados: [12] })).toContain("2º d20");
  });

  test.each(["2d6+3", "2d20", "1d20+1d4+1d20"])("não valem para %s", (formula) => {
    expect(preparar({ formula }).aceitaVantagem).toBe(false);
    expect(recusar({ formula }, { modo: "vantagem" })).toContain("um só d20");
  });

  test("valem para um d20 com outros dados somados", () => {
    dados.push(3, 15, 2);
    expect(rolar({ formula: "1d20+1d4+5" }, { modo: "vantagem" }).total).toBe(22);
  });
});

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

describe("Ficha completa", () => {
  /** Anão da Colina: Constituição 16 e Sabedoria 13. */
  const guerreiro: MudancaDaFichaCompleta = {
    raca: "raca:dwarf",
    subRaca: "sub-raca:hill-dwarf",
    classe: "classe:fighter",
    antecedente: "antecedente:acolyte",
    nivel: 1,
    atributos: { for: 15, des: 14, con: 14, int: 10, sab: 12, car: 8 },
  };
  let id: string;

  const mudar = (mudanca: MudancaDaFichaCompleta) =>
    expect(regras.acoes.alterarFichaCompleta(id, mudanca)).toEqual({ ok: true });

  function equipar(item: string): string {
    const linha = idDe(regras.acoes.acrescentarAoInventario(id, { item }));
    expect(regras.acoes.alterarNoInventario(id, linha, { equipado: true })).toEqual({ ok: true });
    return linha;
  }

  beforeEach(() => {
    id = idDe(regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ismark" }));
    mudar(guerreiro);
  });

  test.each([
    ["pericia:intuicao", "Intuição", 13],
    ["pericia:furtividade", "Furtividade", 12],
    ["salvaguarda:con", "Salvaguarda de Constituição", 15],
    ["ataque:desarmado", "Ataque desarmado", 14],
  ])("rola %s com o bônus da Ficha", (chave, rotulo, total) => {
    dados.push(10);
    expect(rolar({ de: id, chave })).toMatchObject({
      de: "Ismark",
      rotulo,
      dados: [{ dado: "1d20", valores: [{ valor: 10, vale: true }] }],
      total,
    });
    expect(rolar({ de: id, chave }, { digitados: [10] }).total).toBe(total);
  });

  test("rola o ataque e os danos de uma arma equipada", () => {
    const espada = equipar("equipamento:longsword");
    dados.push(12, 5, 9);
    expect(rolar({ de: id, chave: `ataque:${espada}` })).toMatchObject({
      rotulo: "Ataque com Espada Longa",
      total: 16,
    });
    expect(rolar({ de: id, chave: `dano:${espada}` })).toMatchObject({
      rotulo: "Dano com Espada Longa (cortante)",
      dados: [{ dado: "1d8", valores: [{ valor: 5 }] }],
      bonusEscrito: "+2",
      total: 7,
    });
    expect(rolar({ de: id, chave: `dano-duas-maos:${espada}` })).toMatchObject({
      dados: [{ dado: "1d10" }],
      total: 11,
    });
  });

  test("rola o ataque de magia", () => {
    mudar({ classe: "classe:wizard", atributos: { int: 16 } });
    expect(rolar({ de: id, chave: "ataque-de-magia:int" }, { digitados: [10] }).total).toBe(15);
  });

  test("usa o Valor fixado no lugar do calculado", () => {
    const espada = equipar("equipamento:longsword");
    mudar({ fixados: { "pericia:intuicao": 9, "modificador:for": 5, [`dano:${espada}`]: -3 } });
    expect(rolar({ de: id, chave: "pericia:intuicao" }, { digitados: [10] }).total).toBe(19);
    expect(rolar({ de: id, chave: "salvaguarda:for" }, { digitados: [10] }).total).toBe(17);
    expect(preparar({ de: id, chave: `dano:${espada}` }).formula).toBe("1d8−3");
  });

  test("soma o que vem de um Efeito", () => {
    const manto = equipar("item-magico:cloak-of-protection");
    expect(rolar({ de: id, chave: "salvaguarda:con" }, { digitados: [10] }).total).toBe(15);
    regras.acoes.alterarNoInventario(id, manto, { sintonizado: true });
    expect(rolar({ de: id, chave: "salvaguarda:con" }, { digitados: [10] }).total).toBe(16);
  });

  test("o dano nunca fica abaixo de 0", () => {
    const espada = equipar("equipamento:longsword");
    mudar({ fixados: { [`dano:${espada}`]: -3 } });
    const rolagem = rolar({ de: id, chave: `dano:${espada}` }, { digitados: [1] });
    expect(rolagem).toMatchObject({ total: 0, bonus: -3 });
    expect(rolagem.aviso).toContain("abaixo de 0");
  });

  test("avisa do que não está na conta", () => {
    expect(preparar({ de: id, chave: "pericia:furtividade" }).avisos).toEqual([]);
    equipar("equipamento:chain-mail");
    expect(preparar({ de: id, chave: "pericia:furtividade" }).avisos).toEqual([
      "À parte: desvantagem, por Cota de Malha.",
    ]);
  });

  test("não rola o que ainda não dá para calcular, e diz o que falta", () => {
    mudar({ nivel: null });
    expect(recusar({ de: id, chave: "pericia:intuicao" })).toContain("o nível");
  });

  test.each(["ca", "pv", "dano:desarmado", "dano:outra", "pericia:voar"])("não há rolagem de %s", (chave) => {
    expect(recusar({ de: id, chave })).toContain("não tem mais esta rolagem");
  });

  test("não há rolagem de quem não existe", () => {
    expect(recusar({ de: "ninguem", chave: "pericia:intuicao" })).toContain("não existe mais");
  });

  test("rolar não muda o Personagem", () => {
    const antes = regras.consultas.personagem(id);
    rolar({ de: id, chave: "pericia:intuicao" }, { digitados: [10] });
    expect(regras.consultas.personagem(id)).toEqual(antes);
  });
});

describe("Inimigo e Ficha simples", () => {
  const conteudo = (id: string): DetalhesDoItem => {
    const item = regras.consultas.itemDaBiblioteca(id);
    if (!item) throw new Error("Não está na Biblioteca.");
    return item;
  };
  const criarGrak = (): string =>
    idDe(
      regras.acoes.criarPersonagem({
        tipo: "npc",
        nome: "Grak",
        ficha: { tipo: "simples", inimigo: "inimigo:goblin" },
      }),
    );
  function fichaSimples(id: string): FichaSimplesDescrita {
    const ficha = regras.consultas.ficha(id);
    if (ficha?.tipo !== "simples") throw new Error("Não usa a Ficha simples.");
    return ficha;
  }
  /** As de cada ação, pelo nome dela. */
  const dasAcoes = ({ secoes }: { readonly secoes: readonly SecaoDoItem[] }) =>
    Object.fromEntries(
      secoes.flatMap(({ itens }) => itens.flatMap(({ nome, rolagens }) => (rolagens ? [[nome, rolagens] as const] : []))),
    );
  const escrever = (rolagens: readonly RolagemDisponivel[]) =>
    rolagens.map(({ nome, escrito }) => `${nome} ${escrito}`);

  test("oferece todas as salvaguardas e perícias, com ou sem proficiência", () => {
    const [salvaguardas, pericias] = conteudo("inimigo:mage").rolagens!;
    expect(salvaguardas!.titulo).toBe("Salvaguardas");
    expect(escrever(salvaguardas!.itens)).toEqual([
      "Força −1",
      "Destreza +2",
      "Constituição +0",
      "Inteligência +6",
      "Sabedoria +4",
      "Carisma +0",
    ]);
    expect(pericias!.titulo).toBe("Perícias");
    expect(pericias!.itens).toHaveLength(18);
    expect(escrever(pericias!.itens)).toEqual(
      expect.arrayContaining(["Arcanismo +6", "Investigação +3", "Atletismo −1"]),
    );
  });

  test("oferece o ataque e cada dano de uma ação, também na barra lateral", () => {
    const { Mordida, "Sopro de Fogo (recarga 5–6)": sopro, "Ataques Múltiplos": multiplos } = dasAcoes(
      conteudo("inimigo:adult-red-dragon"),
    );
    expect(escrever(Mordida!)).toEqual(["Ataque +14", "Dano 2d10+8 perfurante", "Dano 2d6 fogo"]);
    expect(escrever(sopro!)).toEqual(["Dano 18d6 fogo"]);
    expect(multiplos).toBeUndefined();
    expect(dasAcoes({ secoes: regras.consultas.resumo("inimigo:adult-red-dragon")!.secoes! }).Mordida).toEqual(
      Mordida,
    );
  });

  test("oferece o dano de uma ação lendária", () => {
    const secoes = conteudo("inimigo:adult-red-dragon").secoes.filter(({ titulo }) => titulo === "Ações lendárias");
    const [asas] = Object.values(dasAcoes({ secoes }));
    expect(escrever(asas!)).toEqual(["Dano 2d6+8 concussão"]);
    expect(preparar({ de: "inimigo:adult-red-dragon", chave: asas![0]!.chave }).formula).toBe("2d6+8");
  });

  type Caso = [string, () => string, string, (id: string) => DetalhesDoItem | FichaSimplesDescrita];
  test.each<Caso>([
    ["o Inimigo", () => "inimigo:goblin", "Goblin", conteudo],
    ["a Ficha simples", criarGrak, "Grak", fichaSimples],
  ])("rola %s, no app ou com o valor digitado", (_, obterId, de, descrever) => {
    const id = obterId();
    const ficha = descrever(id);
    const [ataque, dano] = dasAcoes(ficha).Cimitarra!;
    dados.push(11, 5);
    expect(rolar({ de: id, chave: ataque!.chave })).toMatchObject({ de, rotulo: "Cimitarra, ataque", total: 15 });
    expect(rolar({ de: id, chave: dano!.chave })).toMatchObject({
      de,
      rotulo: "Cimitarra, dano (cortante)",
      dados: [{ dado: "1d6", valores: [{ valor: 5 }] }],
      bonusEscrito: "+2",
      total: 7,
    });
    const furtividade = ficha.rolagens![1]!.itens.find(({ nome }) => nome === "Furtividade")!;
    expect(rolar({ de: id, chave: furtividade.chave }, { modo: "vantagem", digitados: [3, 12] })).toMatchObject({
      rotulo: "Furtividade",
      origem: "digitada",
      total: 18,
    });
    expect(rolar({ de: id, chave: ficha.rolagens![0]!.itens[0]!.chave }, { digitados: [10] })).toMatchObject({
      rotulo: "Salvaguarda de Força",
      total: 9,
    });
  });

  test("a Ficha simples rola com o que o Mestre mudou nela", () => {
    const id = criarGrak();
    const rascunho = regras.consultas.rascunhoDaFicha(id)!;
    const dadosDaFicha = rascunho.dados as Rascunho;
    const mudado = {
      ...rascunho,
      dados: {
        ...dadosDaFicha,
        atributos: { ...(dadosDaFicha.atributos as Rascunho), for: 18 },
        salvaguardas: [{ atributo: "con", bonus: 7 }],
      },
    };
    expect(regras.acoes.alterarFichaSimples(id, mudado)).toEqual({ ok: true });
    const [salvaguardas, pericias] = fichaSimples(id).rolagens!;
    expect(escrever(salvaguardas!.itens)).toEqual(expect.arrayContaining(["Força +4", "Constituição +7"]));
    expect(escrever(pericias!.itens)).toContain("Atletismo +4");
  });

  test("um item que não é Inimigo não tem rolagens", () => {
    expect(conteudo("magia:fire-bolt").rolagens).toBeUndefined();
    expect(recusar({ de: "magia:fire-bolt", chave: "pericia:furtividade" })).toContain("não tem mais");
    expect(recusar({ de: "inimigo:goblin", chave: "ataque:acoes:9" })).toContain("não tem mais");
  });
});
