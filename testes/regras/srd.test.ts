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
  const opcoes = (tipo: string) =>
    filtrosDaBiblioteca()
      .tipos.find(({ valor }) => valor === tipo)
      ?.filtros[0]?.opcoes.map(({ rotulo }) => rotulo);
  expect(opcoes("magia")).toEqual(["Truque", ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `${n}º nível`)]);
  expect(opcoes("inimigo")).toEqual(["1/4", "1", "2", "6", "17"]);
});

test("nenhum item fica sem texto na tela", () => {
  const itens = regras.consultas.biblioteca();
  expect(itens.length).toBeGreaterThan(0);
  for (const { id, tipo } of itens) {
    // Do livro, armas e munição só têm a linha da tabela, que está nos dados.
    if (tipo === "equipamento") continue;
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

test("tem exemplos de todos os tipos da Biblioteca", () => {
  expect(regras.consultas.filtrosDaBiblioteca().tipos.map(({ rotulo }) => rotulo)).toEqual([
    "Inimigos", "Raças", "Sub-raças", "Classes", "Subclasses", "Antecedentes", "Talentos",
    "Magias", "Equipamentos", "Itens mágicos",
  ]);
});

test("tudo o que um item cita pela chave está no recorte", () => {
  const existentes = new Set(srd.itens.map(({ tipo, chave }) => `${tipo}:${chave}`));
  const tipoDoCampo: Record<string, string> = {
    armas: "equipamento", ferramentas: "equipamento", equipamento: "equipamento",
    raca: "raca", classe: "classe", lista: "classe", magia: "magia",
  };
  const citados: string[] = [];
  const percorrer = (valor: unknown): void => {
    if (typeof valor !== "object" || valor === null) return;
    for (const [campo, dentro] of Object.entries(valor)) {
      const tipo = tipoDoCampo[campo];
      if (tipo) citados.push(...[dentro].flat().map((chave) => `${tipo}:${String(chave)}`));
      percorrer(dentro);
    }
  };
  srd.itens.filter(({ tipo }) => tipo !== "magia").forEach(({ dados }) => percorrer(dados));
  expect(citados.length).toBeGreaterThan(20);
  expect(citados.filter((id) => !existentes.has(id))).toEqual([]);
});

/** As características de um item, com o nível, e os Efeitos de cada uma. */
function caracteristicasDe(id: string): [string, ...string[]][] {
  const item = regras.consultas.itemDaBiblioteca(id)!;
  return (item.secoes.find(({ titulo }) => titulo.startsWith("Característ"))?.itens ?? []).map(
    ({ nome, efeitos = [] }) => [nome, ...efeitos.map(({ texto }) => texto)],
  );
}

describe("Guerreiro, páginas 24 e 25", () => {
  test("dados e proficiências", () => {
    const guerreiro = regras.consultas.itemDaBiblioteca("classe:fighter")!;
    expect(guerreiro).toMatchObject({ referencia: "SRD 5.1, página 24", descricao: "Classe" });
    expect(dadosDe("classe:fighter")).toEqual({
      "Dado de vida": "1d10 por nível",
      "PV no 1º nível": "10 + modificador de Constituição",
      "PV nos níveis seguintes": "1d10 (ou 6) + modificador de Constituição",
      "Arquétipo Marcial": "3º, 7º, 10º, 15º e 18º níveis",
    });
    expect(guerreiro.secoes[0]!.efeitos!.map(({ texto }) => texto)).toEqual([
      "Proficiência em armaduras leves, armaduras médias, armaduras pesadas, escudos, armas simples, armas marciais",
      "Proficiência em testes de resistência de Força, testes de resistência de Constituição",
      "Perícias: escolha 2 entre Acrobacia, Adestrar Animais, Atletismo, História, Intuição, Intimidação, Percepção, Sobrevivência (proficiência)",
    ]);
  });

  test("a tabela, nível a nível", () => {
    const doArquetipo = "Característica de Arquétipo Marcial";
    const incremento = "Incremento no Valor de Habilidade";
    expect(regras.consultas.itemDaBiblioteca("classe:fighter")!.tabela!.linhas).toEqual([
      ["1º", "+2", "Estilo de Luta, Retomar o Fôlego"],
      ["2º", "+2", "Surto de Ação"],
      ["3º", "+2", "Arquétipo Marcial"],
      ["4º", "+2", incremento],
      ["5º", "+3", "Ataque Extra"],
      ["6º", "+3", incremento],
      ["7º", "+3", doArquetipo],
      ["8º", "+3", incremento],
      ["9º", "+4", "Indomável"],
      ["10º", "+4", doArquetipo],
      ["11º", "+4", "Ataque Extra: três ataques"],
      ["12º", "+4", incremento],
      ["13º", "+5", "Indomável: dois usos"],
      ["14º", "+5", incremento],
      ["15º", "+5", doArquetipo],
      ["16º", "+5", incremento],
      ["17º", "+6", "Surto de Ação: dois usos, Indomável: três usos"],
      ["18º", "+6", doArquetipo],
      ["19º", "+6", incremento],
      ["20º", "+6", "Ataque Extra: quatro ataques"],
    ]);
  });

  test("os Efeitos de cada característica", () => {
    expect(caracteristicasDe("classe:fighter").filter((c) => c.length > 1)).toEqual([
      ["Estilo de Luta (1º nível)", "Estilo de Luta: escolha 1"],
      ["Retomar o Fôlego (1º nível)", "Recurso: Retomar o Fôlego, 1 uso por descanso curto ou longo"],
      ["Surto de Ação (2º nível)", "Recurso: Surto de Ação, 1 uso por descanso curto ou longo"],
      [
        "Incremento no Valor de Habilidade (4º, 6º, 8º, 12º, 14º, 16º e 19º níveis)",
        "Incremento ou talento: escolha 1 (pode repetir)",
      ],
      ["Indomável (9º nível)", "Recurso: Indomável, 1 uso por descanso longo"],
      ["Indomável: dois usos (13º nível)", "Recurso: Indomável, 2 usos por descanso longo"],
      ["Surto de Ação: dois usos (17º nível)", "Recurso: Surto de Ação, 2 usos por descanso curto ou longo"],
      ["Indomável: três usos (17º nível)", "Recurso: Indomável, 3 usos por descanso longo"],
    ]);
    const [estilo] = regras.consultas.itemDaBiblioteca("classe:fighter")!.secoes[2]!.itens;
    expect(
      estilo!.efeitos![0]!.opcoes.map(({ nome, efeitos }) => [nome, ...efeitos.map((e) => e.texto)]),
    ).toEqual([
      ["Arquearia", "+2 nas jogadas de ataque com armas à distância"],
      ["Defesa", "+1 na CA, usando armadura"],
      ["Duelismo", "+2 nas jogadas de dano com uma arma corpo a corpo em uma das mãos e nenhuma outra arma"],
      ["Combate com Armas Grandes"],
      ["Proteção"],
      ["Combate com Duas Armas"],
    ]);
  });

  test("Campeão", () => {
    expect(regras.consultas.itemDaBiblioteca("subclasse:champion")).toMatchObject({
      referencia: "SRD 5.1, página 25",
      detalhe: "Subclasse de Guerreiro",
    });
    expect(caracteristicasDe("subclasse:champion")).toEqual([
      ["Crítico Aprimorado (3º nível)"],
      ["Atletismo Extraordinário (7º nível)"],
      [
        "Estilo de Luta Adicional (10º nível)",
        "Estilo de Luta: escolha mais 1, diferente das que já tem",
      ],
      ["Crítico Superior (15º nível)"],
      ["Sobrevivente (18º nível)"],
    ]);
  });
});

describe("Mago, páginas 52 a 54", () => {
  test("dados e proficiências", () => {
    const mago = regras.consultas.itemDaBiblioteca("classe:wizard")!;
    expect(mago.referencia).toBe("SRD 5.1, página 52");
    expect(dadosDe("classe:wizard")).toMatchObject({
      "Dado de vida": "1d6 por nível",
      "PV nos níveis seguintes": "1d6 (ou 4) + modificador de Constituição",
      "Tradição Arcana": "2º, 6º, 10º e 14º níveis",
      "Habilidade de conjuração": "Inteligência",
      "Espaços de magia": "voltam no descanso longo",
      "Magias preparadas": "modificador de Inteligência + nível da classe (mínimo 1)",
    });
    expect(mago.secoes[0]!.efeitos!.map(({ texto }) => texto)).toEqual([
      "Proficiência em Adaga, Dardo, Funda, Bordão, Besta Leve",
      "Proficiência em testes de resistência de Inteligência, testes de resistência de Sabedoria",
      "Perícias: escolha 2 entre Arcanismo, História, Intuição, Investigação, Medicina, Religião (proficiência)",
    ]);
  });

  // Truques e, depois, espaços de 1º a 9º nível. O grimório começa com 6 magias e ganha 2 por nível.
  test.each([
    [1, "+2", "Conjuração, Recuperação Arcana", "3", "6", "2 — — — — — — — —"],
    [2, "+2", "Tradição Arcana", "3", "8", "3 — — — — — — — —"],
    [3, "+2", "—", "3", "10", "4 2 — — — — — — —"],
    [4, "+2", "Incremento no Valor de Habilidade", "4", "12", "4 3 — — — — — — —"],
    [5, "+3", "—", "4", "14", "4 3 2 — — — — — —"],
    [6, "+3", "Característica de Tradição Arcana", "4", "16", "4 3 3 — — — — — —"],
    [7, "+3", "—", "4", "18", "4 3 3 1 — — — — —"],
    [8, "+3", "Incremento no Valor de Habilidade", "4", "20", "4 3 3 2 — — — — —"],
    [9, "+4", "—", "4", "22", "4 3 3 3 1 — — — —"],
    [10, "+4", "Característica de Tradição Arcana", "5", "24", "4 3 3 3 2 — — — —"],
    [11, "+4", "—", "5", "26", "4 3 3 3 2 1 — — —"],
    [12, "+4", "Incremento no Valor de Habilidade", "5", "28", "4 3 3 3 2 1 — — —"],
    [13, "+5", "—", "5", "30", "4 3 3 3 2 1 1 — —"],
    [14, "+5", "Característica de Tradição Arcana", "5", "32", "4 3 3 3 2 1 1 — —"],
    [15, "+5", "—", "5", "34", "4 3 3 3 2 1 1 1 —"],
    [16, "+5", "Incremento no Valor de Habilidade", "5", "36", "4 3 3 3 2 1 1 1 —"],
    [17, "+6", "—", "5", "38", "4 3 3 3 2 1 1 1 1"],
    [18, "+6", "Dominar Magia", "5", "40", "4 3 3 3 3 1 1 1 1"],
    [19, "+6", "Incremento no Valor de Habilidade", "5", "42", "4 3 3 3 3 2 1 1 1"],
    [20, "+6", "Assinatura Mágica", "5", "44", "4 3 3 3 3 2 2 1 1"],
  ])("nível %i", (nivel, proficiencia, caracteristicas, truques, grimorio, espacos) => {
    expect(regras.consultas.itemDaBiblioteca("classe:wizard")!.tabela!.linhas[nivel - 1]).toEqual([
      `${nivel}º`, proficiencia, caracteristicas, truques, grimorio, ...espacos.split(" "),
    ]);
  });

  test("os Efeitos de cada característica", () => {
    expect(caracteristicasDe("classe:wizard").filter((c) => c.length > 1)).toEqual([
      ["Recuperação Arcana (1º nível)", "Recurso: Recuperação Arcana, 1 uso por descanso longo"],
      [
        "Incremento no Valor de Habilidade (4º, 8º, 12º, 16º e 19º níveis)",
        "Incremento ou talento: escolha 1 (pode repetir)",
      ],
      [
        "Dominar Magia (18º nível)",
        "Magia dominada de 1º nível: escolha 1 entre as magias de Mago (1º nível), à vontade",
        "Magia dominada de 2º nível: escolha 1 entre as magias de Mago (2º nível), à vontade",
      ],
      [
        "Assinatura Mágica (20º nível)",
        "Assinatura Mágica: escolha 2 entre as magias de Mago (3º nível), 1 uso por descanso curto ou longo sem gastar espaço, sempre preparada",
      ],
    ]);
  });

  test("Escola de Evocação", () => {
    expect(regras.consultas.itemDaBiblioteca("subclasse:school-of-evocation")).toMatchObject({
      referencia: "SRD 5.1, página 54",
      detalhe: "Subclasse de Mago",
    });
    expect(caracteristicasDe("subclasse:school-of-evocation")).toEqual([
      ["Evocação Instruída (2º nível)"],
      ["Esculpir Magias (2º nível)"],
      ["Truque Potente (6º nível)"],
      ["Evocação Potencializada (10º nível)"],
      ["Sobrecarga (14º nível)"],
    ]);
  });
});

test.each([
  ["raca:dwarf", 3, "7,5 m", ["+2 em Constituição", "Resistência a dano: veneno"]],
  ["raca:elf", 4, "9 m", ["+2 em Destreza", "Proficiência em Percepção"]],
  ["raca:dragonborn", 5, "9 m", ["+2 em Força", "+1 em Carisma"]],
  ["sub-raca:hill-dwarf", 4, undefined, ["+1 em Sabedoria", "+1 por nível nos PV máximos"]],
  [
    "sub-raca:high-elf", 4, undefined,
    [
      "+1 em Inteligência",
      "Proficiência em Espada Longa, Espada Curta, Arco Curto, Arco Longo",
      "Truque: escolha 1 entre as magias de Mago (truque), à vontade, com Inteligência",
    ],
  ],
])("%s", (id, pagina, deslocamento, efeitos) => {
  const item = regras.consultas.itemDaBiblioteca(id)!;
  expect(item.referencia).toBe(`SRD 5.1, página ${pagina}`);
  expect(dadosDe(id).Deslocamento).toBe(deslocamento);
  const escritos = item.secoes.flatMap(({ itens }) =>
    itens.flatMap((traco) => (traco.efeitos ?? []).map(({ texto }) => texto)),
  );
  expect(escritos).toEqual(expect.arrayContaining(efeitos));
});

test("o Ancestral Dracônico dá a resistência do dragão escolhido", () => {
  const tracos = regras.consultas.itemDaBiblioteca("raca:dragonborn")!.secoes[0]!.itens;
  const { opcoes } = tracos.find(({ nome }) => nome === "Ancestral Dracônico")!.efeitos![0]!;
  expect(opcoes.map(({ nome, efeitos }) => `${nome}: ${efeitos[0]!.texto.split(": ")[1]}`)).toEqual([
    "Negro: ácido", "Azul: elétrico", "Latão: fogo", "Bronze: elétrico", "Cobre: ácido",
    "Ouro: fogo", "Verde: veneno", "Vermelho: fogo", "Prata: frio", "Branco: frio",
  ]);
});

// Preço e peso do SRD, com 1 libra = 0,5 kg, como no Livro do Jogador em português.
test.each([
  ["dagger", "1d4 perfurante", "acuidade, leve, arremesso (distância 6/18 m)", "2 po", "0,5 kg"],
  ["handaxe", "1d6 cortante", "leve, arremesso (distância 6/18 m)", "5 po", "1 kg"],
  ["light-hammer", "1d4 concussão", "leve, arremesso (distância 6/18 m)", "2 po", "1 kg"],
  ["quarterstaff", "1d6 concussão", "versátil (1d8)", "2 pp", "2 kg"],
  ["crossbow-light", "1d8 perfurante", "munição (distância 24/96 m), recarga, duas mãos", "25 po", "2,5 kg"],
  ["dart", "1d4 perfurante", "acuidade, arremesso (distância 6/18 m)", "5 pc", "0,125 kg"],
  ["shortbow", "1d6 perfurante", "munição (distância 24/96 m), duas mãos", "25 po", "1 kg"],
  ["sling", "1d4 concussão", "munição (distância 9/36 m)", "1 pp", undefined],
  ["battleaxe", "1d8 cortante", "versátil (1d10)", "10 po", "2 kg"],
  ["longsword", "1d8 cortante", "versátil (1d10)", "15 po", "1,5 kg"],
  ["greatsword", "2d6 cortante", "pesada, duas mãos", "50 po", "3 kg"],
  ["shortsword", "1d6 perfurante", "acuidade, leve", "10 po", "1 kg"],
  ["warhammer", "1d8 concussão", "versátil (1d10)", "15 po", "1 kg"],
  ["longbow", "1d8 perfurante", "munição (distância 45/180 m), pesada, duas mãos", "50 po", "1 kg"],
])("arma %s", (chave, dano, propriedades, preco, peso) => {
  expect(dadosDe(`equipamento:${chave}`)).toEqual({
    Dano: dano, Propriedades: propriedades, Preço: preco, ...(peso && { Peso: peso }),
  });
});

test("armaduras e outros equipamentos", () => {
  expect(dadosDe("equipamento:leather")).toEqual({
    CA: "11 + modificador de Destreza", Preço: "10 po", Peso: "5 kg",
  });
  expect(dadosDe("equipamento:chain-shirt")).toEqual({
    CA: "13 + modificador de Destreza (máximo 2)", Preço: "50 po", Peso: "10 kg",
  });
  expect(dadosDe("equipamento:chain-mail")).toEqual({
    CA: "16", "Força mínima": "13", Furtividade: "desvantagem", Preço: "75 po", Peso: "27,5 kg",
  });
  expect(dadosDe("equipamento:shield")).toEqual({ CA: "+2", Preço: "10 po", Peso: "3 kg" });
  expect(dadosDe("equipamento:brewers-supplies")).toEqual({ Preço: "20 po", Peso: "4,5 kg" });
  expect(dadosDe("equipamento:crossbow-bolts")).toEqual({ Preço: "1 po", Peso: "0,75 kg" });
  expect(dadosDe("equipamento:scholars-pack")).toEqual({ Preço: "40 po" });
});

test.each([
  ["cloak-of-protection", 214, "Item maravilhoso, incomum", "necessária", ["+1 na CA", "+1 em todos os testes de resistência"]],
  ["bracers-of-defense", 212, "Item maravilhoso, raro", "necessária", ["+2 na CA, sem armadura nem escudo"]],
  ["belt-of-dwarvenkind", 211, "Item maravilhoso, raro", "necessária", ["+2 em Constituição (máximo 20)"]],
  ["gauntlets-of-ogre-power", 223, "Item maravilhoso, incomum", "necessária", []],
  ["wand-of-fireballs", 248, "Varinha, raro", "necessária, por um conjurador", []],
  ["bag-of-holding", 210, "Item maravilhoso, incomum", "não precisa", []],
  ["ring-of-resistance", 237, "Anel, raro", "necessária", ["Tipo de dano e gema: escolha 1"]],
  ["weapon-1-2-or-3", 250, "Arma (qualquer), raridade variável", "não precisa", ["Bônus da arma: escolha 1"]],
  ["potion-of-healing", 234, "Poção, raridade variável", "não precisa", []],
])("item mágico %s", (chave, pagina, descricao, sintonizacao, efeitos) => {
  const item = regras.consultas.itemDaBiblioteca(`item-magico:${chave}`)!;
  expect(item).toMatchObject({ referencia: `SRD 5.1, página ${pagina}`, descricao });
  expect(dadosDe(item.id).Sintonização).toBe(sintonizacao);
  expect(item.secoes.flatMap((secao) => (secao.efeitos ?? []).map(({ texto }) => texto))).toEqual(efeitos);
});

test("antecedente e talento", () => {
  expect(regras.consultas.itemDaBiblioteca("antecedente:acolyte")).toMatchObject({
    referencia: "SRD 5.1, página 60",
    secoes: [{ efeitos: [{ texto: "Proficiência em Intuição, Religião" }] }, {}, {}],
  });
  expect(regras.consultas.itemDaBiblioteca("talento:grappler")?.referencia).toBe("SRD 5.1, página 75");
  expect(dadosDe("talento:grappler")).toEqual({ "Pré-requisito": "Força 13 ou maior" });
});
