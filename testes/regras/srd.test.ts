import { beforeAll, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type { ModuloDeRegras, Resultado } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";

// Os valores esperados foram copiados do SRD 5.1 em inglês, com as distâncias em metros
// (5 pés = 1,5 m). As páginas são as do PDF publicado sob CC-BY-4.0.

let regras: ModuloDeRegras;
let inicio: Resultado;

beforeAll(async () => {
  regras = montarApp(new ArmazenamentoEmMemoria(), undefined, [JSON.stringify(srd)]);
  inicio = await regras.acoes.iniciar();
});

function dadosDe(id: string): Record<string, string> {
  const item = regras.consultas.itemDaBiblioteca(id);
  return Object.fromEntries(item?.dados.map(({ rotulo, valor }) => [rotulo, valor]) ?? []);
}

test("passa na validação e traz a atribuição exigida pela licença", () => {
  expect(inicio).toEqual({ ok: true });
  const [atribuicao, ...outras] = regras.consultas.atribuicoesDaBiblioteca();
  expect(outras).toEqual([]);
  expect(atribuicao?.texto).toContain(
    "This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.",
  );
});

test("tem Inimigos variados e magias de todos os níveis", () => {
  const { biblioteca, filtrosDaBiblioteca } = regras.consultas;
  expect(biblioteca({ tipo: "inimigo" }).length).toBeGreaterThanOrEqual(6);
  expect(biblioteca({ tipo: "magia" }).length).toBeGreaterThanOrEqual(10);
  expect(filtrosDaBiblioteca().niveis.map(({ valor }) => valor)).toEqual([
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
  ]);
  expect(filtrosDaBiblioteca().niveisDeDesafio.map(({ rotulo }) => rotulo)).toEqual([
    "1/4", "1", "2", "6", "17",
  ]);
});

test("nenhum item fica sem texto na tela", () => {
  const itens = regras.consultas.biblioteca();
  expect(itens).toHaveLength(19);
  for (const { id } of itens) {
    const item = regras.consultas.itemDaBiblioteca(id)!;
    const textos = [item.texto, ...item.secoes.flatMap(({ itens }) => itens.map((i) => i.texto))];
    expect(textos.map((texto) => regras.consultas.textoPuro(texto)).join("").trim(), id).not.toBe("");
  }
});

describe("Inimigos", () => {
  test.each([
    ["goblin", 315, "15 (armadura de couro, escudo)", "7 (2d6)", "9 m", 9, "1/4 (50 XP)"],
    ["wolf", 393, "13 (armadura natural)", "11 (2d8+2)", "12 m", 13, "1/4 (50 XP)"],
    ["skeleton", 346, "13 (restos de armadura)", "13 (2d8+4)", "9 m", 9, "1/4 (50 XP)"],
    ["specter", 346, "12", "22 (5d8)", "0 m, voo 15 m (planar)", 10, "1 (200 XP)"],
    ["ogre", 336, "11 (gibão de peles)", "59 (7d10+21)", "12 m", 8, "2 (450 XP)"],
    ["mage", 400, "12 (15 com armadura arcana)", "40 (9d8)", "9 m", 11, "6 (2.300 XP)"],
    [
      "adult-red-dragon", 287, "19 (armadura natural)", "256 (19d12+133)",
      "12 m, escalada 12 m, voo 24 m", 23, "17 (18.000 XP)",
    ],
  ])("%s", (chave, pagina, ca, pv, deslocamento, passiva, desafio) => {
    const dados = dadosDe(`inimigo:${chave}`);
    expect(regras.consultas.itemDaBiblioteca(`inimigo:${chave}`)?.referencia).toBe(
      `SRD 5.1, página ${pagina}`,
    );
    expect(dados).toMatchObject({
      CA: ca,
      PV: pv,
      Deslocamento: deslocamento,
      "Nível de desafio": desafio,
    });
    expect(dados.Sentidos).toMatch(new RegExp(`Percepção passiva ${passiva}$`));
  });

  test("bônus de perícias e de testes de resistência iguais aos publicados", () => {
    expect(dadosDe("inimigo:goblin").Perícias).toBe("Furtividade +6");
    expect(dadosDe("inimigo:wolf").Perícias).toBe("Furtividade +4, Percepção +3");
    expect(dadosDe("inimigo:mage")).toMatchObject({
      "Testes de resistência": "Inteligência +6, Sabedoria +4",
      Perícias: "Arcanismo +6, História +6",
    });
    expect(dadosDe("inimigo:adult-red-dragon")).toMatchObject({
      "Testes de resistência": "Destreza +6, Constituição +13, Sabedoria +7, Carisma +11",
      Perícias: "Furtividade +6, Percepção +13",
    });
  });

  test("há um conjurador e um com ações lendárias", () => {
    const mago = regras.consultas.itemDaBiblioteca("inimigo:mage")!;
    expect(mago.secoes[0]!.itens.map(({ nome }) => nome)).toEqual(["Conjuração"]);
    const dragao = regras.consultas.itemDaBiblioteca("inimigo:adult-red-dragon")!;
    expect(dragao.secoes.at(-1)).toMatchObject({
      titulo: "Ações lendárias",
      itens: [
        { nome: "Detectar" },
        { nome: "Ataque de Cauda" },
        { nome: "Ataque de Asas (custa 2 ações)" },
      ],
    });
  });
});

test.each([
  ["fire-bolt", 144, "Truque de evocação", "36 metros", "V, S", "Instantânea", "Feiticeiro, Mago"],
  [
    "cure-wounds", 132, "1º nível de evocação", "Toque", "V, S", "Instantânea",
    "Bardo, Clérigo, Druida, Paladino, Patrulheiro",
  ],
  [
    "detect-magic", 134, "1º nível de adivinhação (ritual)", "Pessoal", "V, S",
    "Concentração, até 10 minutos",
    "Bardo, Clérigo, Druida, Feiticeiro, Mago, Paladino, Patrulheiro",
  ],
  ["magic-missile", 161, "1º nível de evocação", "36 metros", "V, S", "Instantânea", "Feiticeiro, Mago"],
  ["misty-step", 165, "2º nível de conjuração", "Pessoal", "V", "Instantânea", "Bruxo, Feiticeiro, Mago"],
  [
    "fireball", 144, "3º nível de evocação", "45 metros",
    "V, S, M (uma bolinha de guano de morcego e enxofre)", "Instantânea", "Feiticeiro, Mago",
  ],
  [
    "greater-invisibility", 150, "4º nível de ilusão", "Toque", "V, S",
    "Concentração, até 1 minuto", "Bardo, Feiticeiro, Mago",
  ],
  [
    "cone-of-cold", 127, "5º nível de evocação", "Pessoal (cone de 18 metros)",
    "V, S, M (um pequeno cone de cristal ou de vidro)", "Instantânea", "Feiticeiro, Mago",
  ],
  [
    "disintegrate", 135, "6º nível de transmutação", "18 metros",
    "V, S, M (uma magnetita e uma pitada de pó)", "Instantânea", "Feiticeiro, Mago",
  ],
  [
    "finger-of-death", 144, "7º nível de necromancia", "18 metros", "V, S", "Instantânea",
    "Bruxo, Feiticeiro, Mago",
  ],
  [
    "power-word-stun", 170, "8º nível de encantamento", "18 metros", "V", "Instantânea",
    "Bardo, Bruxo, Feiticeiro, Mago",
  ],
  [
    "power-word-kill", 170, "9º nível de encantamento", "18 metros", "V", "Instantânea",
    "Bardo, Bruxo, Feiticeiro, Mago",
  ],
])("magia %s", (chave, pagina, descricao, alcance, componentes, duracao, classes) => {
  const magia = regras.consultas.itemDaBiblioteca(`magia:${chave}`);
  expect(magia).toMatchObject({ referencia: `SRD 5.1, página ${pagina}`, descricao });
  expect(dadosDe(`magia:${chave}`)).toEqual({
    "Tempo de conjuração": chave === "misty-step" ? "1 ação bônus" : "1 ação",
    Alcance: alcance,
    Componentes: componentes,
    Duração: duracao,
    Classes: classes,
  });
});
