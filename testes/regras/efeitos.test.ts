import { describe, expect, test } from "vitest";
import { abrirItens, item, paragrafo, type Objeto } from "./apoio-da-biblioteca";

const talento = (...efeitos: unknown[]) => item("talento", "teste", "Teste", { efeitos });

/** O que a tela do talento diz de cada Efeito. */
async function descrever(efeitos: unknown[], ...outros: Objeto[]) {
  const { regras, inicio } = await abrirItens(talento(...efeitos), ...outros);
  expect(inicio).toEqual({ ok: true });
  const secao = regras.consultas
    .itemDaBiblioteca("talento:teste")
    ?.secoes.find(({ titulo }) => titulo === "Efeitos");
  return secao?.efeitos ?? [];
}

const escolha = (entre: Objeto, outros: Objeto = {}) => ({
  tipo: "escolha",
  chave: "estilo",
  nome: "Estilo",
  quantidade: 1,
  entre,
  ...outros,
});

describe("descrever cada tipo da lista fechada", () => {
  test.each<[string, Objeto, string]>([
    ["bônus em atributo", { tipo: "bonus", em: "atributo", atributo: "con", valor: 2 }, "+2 em Constituição"],
    [
      "bônus em atributo com outro máximo",
      { tipo: "bonus", em: "atributo", atributo: "for", valor: 4, maximo: 24 },
      "+4 em Força (máximo 24)",
    ],
    ["bônus na CA", { tipo: "bonus", em: "ca", valor: 1 }, "+1 na CA"],
    [
      "bônus na CA só com armadura",
      { tipo: "bonus", em: "ca", valor: 1, quando: "com-armadura" },
      "+1 na CA, usando armadura",
    ],
    ["bônus nos PV por nível", { tipo: "bonus", em: "pv", valor: { de: "nivel" } }, "+1 por nível nos PV máximos"],
    [
      "bônus no deslocamento",
      { tipo: "bonus", em: "deslocamento", modo: "caminhada", valor: 1.5, quando: "sem-armadura-pesada" },
      "+1,5 m no deslocamento de caminhada, sem armadura pesada",
    ],
    ["bônus na iniciativa", { tipo: "bonus", em: "iniciativa", valor: 5 }, "+5 na iniciativa"],
    [
      "bônus no limite de sintonização",
      { tipo: "bonus", em: "sintonizacao", valor: 1 },
      "+1 no limite de itens sintonizados",
    ],
    [
      "bônus no ataque",
      { tipo: "bonus", em: "ataque", com: "armas-a-distancia", valor: 2 },
      "+2 nas jogadas de ataque com armas à distância",
    ],
    [
      "bônus no dano",
      { tipo: "bonus", em: "dano", com: "esta-arma", valor: 1 },
      "+1 nas jogadas de dano com esta arma",
    ],
    [
      "bônus em perícia",
      { tipo: "bonus", em: "pericia", pericia: "percepcao", valor: -1 },
      "−1 em Percepção",
    ],
    [
      "bônus em salvaguarda",
      { tipo: "bonus", em: "salvaguarda", atributo: "todas", valor: { de: "car", minimo: 1 } },
      "+ modificador de Carisma (mínimo 1) em todos os testes de resistência",
    ],
    [
      "fórmula alternativa de CA",
      { tipo: "formula-de-ca", base: 10, atributos: ["des", "con"], escudo: true },
      "CA sem armadura: 10 + Destreza + Constituição; pode usar escudo",
    ],
    [
      "proficiência",
      {
        tipo: "proficiencia",
        pericias: ["intuicao"],
        salvaguardas: ["for"],
        armaduras: ["leve", "escudo"],
        categoriasDeArmas: ["simples"],
        armas: ["longsword", "sem-item"],
        ferramentas: ["smiths-tools"],
      },
      "Proficiência em Intuição, testes de resistência de Força, armaduras leves, escudos, armas simples, Espada Longa, sem-item, Ferramentas de Ferreiro",
    ],
    [
      "especialização",
      { tipo: "especializacao", pericias: ["furtividade"] },
      "Especialização (dobro do bônus de proficiência) em Furtividade",
    ],
    [
      "resistência",
      { tipo: "resistencia", danos: ["veneno", "fogo"], condicao: "de ataques não mágicos" },
      "Resistência a dano: veneno, fogo de ataques não mágicos",
    ],
    [
      "imunidade",
      { tipo: "imunidade", danos: ["frio"], condicoes: ["envenenado"] },
      "Imunidade a dano: frio; a condições: envenenado",
    ],
    ["vulnerabilidade", { tipo: "vulnerabilidade", danos: ["fogo"] }, "Vulnerabilidade a dano: fogo"],
    [
      "magia concedida",
      { tipo: "magia", magia: "light", atributo: "car", usos: "a-vontade" },
      "Magia concedida: Luz, à vontade, com Carisma",
    ],
    [
      "magia concedida sempre preparada e com usos",
      { tipo: "magia", magia: "light", usos: { quantidade: 1, recupera: "longo" }, preparada: true },
      "Magia concedida: Luz, 1 uso por descanso longo sem gastar espaço, sempre preparada",
    ],
    [
      "magias a mais na lista da classe",
      { tipo: "lista-de-magias", magias: ["light", "sem-item"] },
      "Magias acrescentadas à lista da classe: Luz, sem-item",
    ],
    [
      "recurso",
      { tipo: "recurso", chave: "surto", nome: "Surto de Ação", usos: 2, recupera: "curto" },
      "Recurso: Surto de Ação, 2 usos por descanso curto ou longo",
    ],
    [
      "recurso de usos variáveis",
      { tipo: "recurso", chave: "cura", nome: "Cura pelas Mãos", usos: { de: "nivel", vezes: 5 }, recupera: "longo" },
      "Recurso: Cura pelas Mãos, usos por descanso longo iguais a 5 × nível",
    ],
    [
      "recurso com um número somado ao que varia",
      { tipo: "recurso", chave: "faro", nome: "Faro", usos: { de: "car", mais: 1, minimo: 1 }, recupera: "longo" },
      "Recurso: Faro, usos por descanso longo iguais a 1 + modificador de Carisma (mínimo 1)",
    ],
    [
      "bônus que soma um número ao que vem do nível",
      { tipo: "bonus", em: "pv", valor: { de: "nivel", vezes: 2, mais: 3 } },
      "+ 3 + 2 × nível nos PV máximos",
    ],
  ])("%s", async (_caso, efeito, texto) => {
    const outros = [
      item("equipamento", "longsword", "Espada Longa", {
        categoria: "arma",
        grupo: "marcial",
        alcance: "corpo-a-corpo",
        propriedades: [],
      }),
      item("equipamento", "smiths-tools", "Ferramentas de Ferreiro", { categoria: "ferramenta" }),
      item("magia", "light", "Luz", {
        nivel: 0,
        escola: "evocacao",
        ritual: false,
        tempoDeConjuracao: "1 ação",
        alcance: "Toque",
        componentes: { verbal: true, somatico: false },
        concentracao: false,
        duracao: "1 hora",
        classes: ["wizard"],
      }),
    ];
    expect(await descrever([efeito], ...outros)).toEqual([{ texto, opcoes: [] }]);
  });

  test("escolha entre opções, com o texto e os Efeitos de cada uma", async () => {
    const texto = [paragrafo("Reage a um ataque.")];
    const efeitos = await descrever([
      escolha({
        de: "opcoes",
        opcoes: [
          {
            chave: "defesa",
            nome: "Defesa",
            efeitos: [{ tipo: "bonus", em: "ca", valor: 1, nivel: 3 }],
          },
          { chave: "protecao", nome: "Proteção", texto },
        ],
      }),
    ]);
    expect(efeitos).toEqual([
      {
        texto: "Estilo: escolha 1",
        opcoes: [
          {
            nome: "Defesa",
            texto: [],
            efeitos: [{ texto: "A partir do 3º nível: +1 na CA", opcoes: [] }],
          },
          { nome: "Proteção", texto, efeitos: [] },
        ],
      },
    ]);
  });

  test.each<[string, Objeto, string]>([
    [
      "perícias de uma lista",
      escolha({ de: "pericias", pericias: ["arcanismo", "historia"], efeito: "proficiencia" }, { quantidade: 2 }),
      "Estilo: escolha 2 entre Arcanismo, História (proficiência)",
    ],
    [
      "qualquer perícia, para especialização",
      escolha({ de: "pericias", efeito: "especializacao" }, { quantidade: 2 }),
      "Estilo: escolha 2 perícias quaisquer (especialização)",
    ],
    [
      "magias de uma classe",
      escolha({ de: "magias", classe: "wizard", nivelDaMagia: 0, atributo: "int", usos: "a-vontade" }),
      "Estilo: escolha 1 entre as magias de Mago (truque), à vontade, com Inteligência",
    ],
    ["talentos", escolha({ de: "talentos" }), "Estilo: escolha 1 entre os talentos"],
    [
      "as opções de outra escolha",
      escolha({ de: "escolha", escolha: "fighting-style" }),
      "Estilo: escolha mais 1, diferente das que já tem",
    ],
    [
      "com repetição",
      escolha({ de: "talentos" }, { quantidade: 2, repetir: true }),
      "Estilo: escolha 2 entre os talentos (pode repetir)",
    ],
  ])("escolha entre %s", async (_caso, efeito, texto) => {
    expect(await descrever([efeito])).toEqual([{ texto, opcoes: [] }]);
  });

  test("escolha entre as opções da escolha de uma classe ou subclasse, pelo nome", async () => {
    const mestre = item("subclasse", "blade-master", "Mestre das Lâminas", {
      classe: "fighter",
      caracteristicas: [
        {
          nome: "Golpes",
          nivel: 3,
          texto: [paragrafo("Um texto.")],
          efeitos: [
            { ...escolha({ de: "opcoes", opcoes: [{ chave: "a", nome: "A" }] }), chave: "strikes", nome: "Golpe" },
          ],
        },
      ],
    });
    const efeitos = [
      escolha({ de: "escolha", escolha: "strikes", subclasse: "blade-master" }),
      { ...escolha({ de: "escolha", escolha: "strikes", classe: "wizard" }), chave: "outro" },
    ];
    expect((await descrever(efeitos, mestre)).map(({ texto }) => texto)).toEqual([
      "Estilo: escolha 1 entre as opções de Golpe (Mestre das Lâminas)",
      "Estilo: escolha 1 entre as opções de uma escolha que não está na Biblioteca (Mago)",
    ]);
  });
});

describe("validar os Efeitos", () => {
  const ca = { tipo: "bonus", em: "ca", valor: 1 };
  const opcao = (chave: string, efeitos: unknown[] = []) => ({ chave, nome: chave, efeitos });

  test.each<[string, unknown, string]>([
    ["de tipo desconhecido", { tipo: "vantagem", em: "ataque" }, "dados.efeitos, 1º: tipo: deve ser um destes: bonus,"],
    ["sem tipo", { em: "ca", valor: 1 }, "dados.efeitos, 1º: tipo: falta"],
    ["que não é um objeto", "+1 na CA", "dados.efeitos, 1º: deve ser um objeto"],
    ["com bônus em algo desconhecido", { tipo: "bonus", em: "cd-de-magia", valor: 1 }, "em: deve ser um destes: atributo,"],
    ["com uma fórmula livre no valor", { ...ca, valor: "nivel / 2" }, "valor: "],
    ["com valor zero", { ...ca, valor: 0 }, "valor: "],
    ["com quantidade que depende de algo desconhecido", { ...ca, valor: { de: "ouro" } }, "valor.de: "],
    ["com um campo que não existe", { ...ca, script: "x" }, "script: este campo não existe"],
    ["com nível impossível", { ...ca, nivel: 21 }, "nivel: "],
    ["com atributo desconhecido", { tipo: "bonus", em: "atributo", atributo: "sorte", valor: 1 }, "atributo: "],
    ["com perícia desconhecida", { tipo: "bonus", em: "pericia", pericia: "voar", valor: 1 }, "pericia: "],
    ["com condição de armadura desconhecida", { ...ca, quando: "sempre" }, "quando: "],
    ["com proficiência em nada", { tipo: "proficiencia" }, "1º: não diz em quê"],
    ["com especialização em nada", { tipo: "especializacao", pericias: [] }, "pericias: não pode ser uma lista vazia"],
    ["com resistência a um dano desconhecido", { tipo: "resistencia", danos: ["arcano"] }, "danos, 1º: "],
    ["com imunidade a nada", { tipo: "imunidade" }, "1º: não diz a quê"],
    ["com magia concedida sem dizer como é conjurada", { tipo: "magia", magia: "light" }, "1º: não diz como é conjurada"],
    ["com uma lista sem magias", { tipo: "lista-de-magias", magias: [] }, "magias: não pode ser uma lista vazia"],
    [
      "com recurso que volta em um descanso desconhecido",
      { tipo: "recurso", chave: "x", nome: "X", usos: 1, recupera: "amanhecer" },
      "recupera: ",
    ],
    ["com recurso sem usos", { tipo: "recurso", chave: "x", nome: "X", usos: 0, recupera: "curto" }, "usos: "],
    ["com escolha entre algo desconhecido", escolha({ de: "racas" }), "entre.de: deve ser um destes: "],
    ["com escolha sem opções", escolha({ de: "opcoes", opcoes: [] }), "entre.opcoes: não pode ser uma lista vazia"],
    [
      "com as opções de uma classe e de uma subclasse",
      escolha({ de: "escolha", escolha: "x", classe: "wizard", subclasse: "y" }),
      "entre: a outra escolha é de uma classe ou de uma subclasse, e não das duas",
    ],
    [
      "com Efeito desconhecido dentro de uma opção",
      escolha({ de: "opcoes", opcoes: [opcao("a", [{ tipo: "teleporte" }])] }),
      "entre.opcoes, 1º: efeitos, 1º: tipo: ",
    ],
    [
      "com opções de mesma chave",
      escolha({ de: "opcoes", opcoes: [opcao("a"), opcao("a")] }),
      'a escolha “Estilo” tem duas opções com a chave "a"',
    ],
    [
      "com menos opções do que é preciso escolher",
      escolha({ de: "opcoes", opcoes: [opcao("a")] }, { quantidade: 2 }),
      'a escolha “Estilo” tem menos opções do que pede',
    ],
  ])("recusa um Pacote com Efeito %s", async (_caso, efeito, problema) => {
    const { regras, inicio } = await abrirItens(talento(efeito));
    expect(inicio).toMatchObject({ ok: false, erro: { codigo: "pacote-invalido" } });
    expect(inicio.ok || inicio.erro.mensagem).toContain(problema);
    expect(regras.consultas.biblioteca()).toEqual([]);
  });

  test("recusa duas escolhas de mesma chave no item, mesmo uma dentro da outra", async () => {
    const dentro = escolha({ de: "opcoes", opcoes: [opcao("a", [escolha({ de: "talentos" })])] });
    const { inicio } = await abrirItens(talento(dentro));
    expect(inicio.ok || inicio.erro.mensagem).toContain('duas escolhas com a chave "estilo"');
  });

  test("aceita repetir uma opção quando a escolha permite", async () => {
    const { inicio } = await abrirItens(
      talento(escolha({ de: "opcoes", opcoes: [opcao("a")] }, { quantidade: 2, repetir: true })),
    );
    expect(inicio).toEqual({ ok: true });
  });
});
