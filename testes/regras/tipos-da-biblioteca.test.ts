import { describe, expect, test } from "vitest";
import { abrirItens, item, paragrafo } from "./apoio-da-biblioteca";

const bonusNaCA = { tipo: "bonus", em: "ca", valor: 1 };
const texto = [paragrafo("Faz algo.")];
const traco = { nome: "Traço", texto };

const anao = item("raca", "dwarf", "Anão", {
  tamanho: "medio",
  deslocamento: [{ modo: "caminhada", metros: 7.5 }],
  caracteristicas: [
    { ...traco, efeitos: [{ tipo: "bonus", em: "atributo", atributo: "con", valor: 2 }] },
    { ...traco, nome: "Sopro", nivel: 5, efeitos: [{ ...bonusNaCA, nivel: 11 }] },
  ],
});
const halfling = item("raca", "halfling", "Halfling", {
  tamanho: "pequeno",
  deslocamento: [{ modo: "caminhada", metros: 7.5 }],
  caracteristicas: [traco],
});
const anaoDaColina = item("sub-raca", "hill-dwarf", "Anão da Colina", {
  raca: "dwarf",
  caracteristicas: [traco],
});

const vinteVezes = <T>(valor: T): T[] => Array.from({ length: 20 }, () => valor);
const mago = item("classe", "wizard", "Mago", {
  dadoDeVida: 6,
  efeitos: [{ tipo: "proficiencia", salvaguardas: ["int", "sab"] }],
  equipamentoInicial: [
    { opcoes: [{ texto: "um bordão", itens: [{ equipamento: "quarterstaff" }] }, { texto: "uma adaga" }] },
    { opcoes: [{ texto: "um grimório", moedas: { quantidade: 5, moeda: "po" } }] },
  ],
  subclasse: { nome: "Tradição Arcana", niveis: [2, 6] },
  conjuracao: {
    atributo: "int",
    lista: "wizard",
    espacos: [[2], [3], ...vinteVezes([4, 2]).slice(2)],
    recupera: "longo",
    truques: vinteVezes(3),
    conhecidas: { nome: "Magias no grimório", quantidades: vinteVezes(6) },
    preparadas: "nivel",
  },
  caracteristicas: [
    { nome: "Conjuração", nivel: 1, texto },
    { nome: "Incremento", nivel: 4, tambemEm: [8, 12], texto },
    { nome: "Recurso", nivel: 1, texto, efeitos: [bonusNaCA, { ...bonusNaCA, nivel: 17 }] },
  ],
});
const guerreiro = item("classe", "fighter", "Guerreiro", {
  dadoDeVida: 10,
  caracteristicas: [{ nome: "Ataque Extra", nivel: 5, texto }],
});
const evocacao = item("subclasse", "evocation", "Escola de Evocação", {
  classe: "wizard",
  caracteristicas: [{ nome: "Esculpir Magias", nivel: 2, texto }],
});
const pactoSemClasse = item("subclasse", "fiend", "O Corruptor", {
  classe: "warlock",
  caracteristicas: [{ nome: "Bênção", nivel: 1, texto }],
});

const lutador = item("classe", "fighter", "Guerreiro", {
  dadoDeVida: 10,
  caracteristicas: [
    {
      nome: "Estilo",
      nivel: 1,
      texto,
      efeitos: [
        {
          tipo: "escolha",
          chave: "style",
          nome: "Estilo de Combate",
          quantidade: 1,
          entre: { de: "opcoes", opcoes: [{ chave: "calm", nome: "Calmo" }] },
        },
      ],
    },
  ],
});
const finta = item("caracteristica-opcional", "feint", "Finta", {
  classes: ["fighter", "warlock"],
  escolha: "style",
});
const firmeza = item("caracteristica-opcional", "grit", "Firmeza", {
  subclasses: ["evocation"],
  nivel: 6,
  substitui: ["Esculpir Magias"],
  efeitos: [bonusNaCA],
});

const acolito = item("antecedente", "acolyte", "Acólito", {
  efeitos: [{ tipo: "proficiencia", pericias: ["intuicao", "religiao"] }],
  idiomas: "dois à sua escolha",
  equipamentoInicial: [{ opcoes: [{ texto: "um símbolo sagrado" }] }],
  caracteristicas: [traco],
});
const imobilizador = item("talento", "grappler", "Imobilizador", { preRequisito: "Força 13 ou maior" });
const alerta = item("talento", "alert", "Alerta", {});

const adaga = item("equipamento", "dagger", "Adaga", {
  categoria: "arma",
  grupo: "simples",
  alcance: "corpo-a-corpo",
  dano: { formula: "1d4", tipo: "perfurante" },
  propriedades: ["acuidade", "leve", "arremesso"],
  distancia: { normal: 6, maxima: 18 },
  preco: { quantidade: 2, moeda: "po" },
  peso: 0.5,
});
const espadaLonga = item("equipamento", "longsword", "Espada Longa", {
  categoria: "arma",
  grupo: "marcial",
  alcance: "corpo-a-corpo",
  dano: { formula: "1d8", tipo: "cortante" },
  propriedades: ["versatil"],
  danoComDuasMaos: "1d10",
});
const armadura = (chave: string, tipo: string, ca: number, outros = {}) =>
  item("equipamento", chave, chave, { categoria: "armadura", armadura: tipo, ca, ...outros });
const anel = item("item-magico", "ring", "Anel", {
  tipoDeItem: "anel",
  raridade: "raro",
  sintonizacao: { requisito: "por um conjurador" },
  efeitos: [bonusNaCA],
});
const espadaMagica = item("item-magico", "sword", "Espada", {
  tipoDeItem: "arma",
  detalhe: "espada longa",
  raridade: "incomum",
  equipamento: "longsword",
  peso: 1.5,
});

async function consultar(alvo: Record<string, unknown>, ...outros: Record<string, unknown>[]) {
  const { regras, inicio } = await abrirItens(alvo, ...outros);
  expect(inicio).toEqual({ ok: true });
  return regras.consultas.itemDaBiblioteca(`${alvo.tipo}:${alvo.chave}`)!;
}

describe("consultar cada tipo", () => {
  test("raça, com o nível em que cada traço e cada Efeito passa a valer", async () => {
    expect(await consultar(anao)).toMatchObject({
      detalhe: "Raça",
      descricao: "Raça",
      dados: [
        { rotulo: "Tamanho", valor: "Médio" },
        { rotulo: "Deslocamento", valor: "7,5 m" },
      ],
      secoes: [
        {
          titulo: "Traços raciais",
          itens: [
            { nome: "Traço", texto, efeitos: [{ texto: "+2 em Constituição", opcoes: [] }] },
            {
              nome: "Sopro (5º nível)",
              efeitos: [{ texto: "A partir do 11º nível: +1 na CA", opcoes: [] }],
            },
          ],
        },
      ],
    });
  });

  test("sub-raça, com o nome da raça", async () => {
    expect(await consultar(anaoDaColina, anao)).toMatchObject({
      detalhe: "Sub-raça de Anão",
      dados: [{ rotulo: "Raça", valor: "Anão" }],
    });
  });

  test("classe conjuradora, com a tabela dos 20 níveis", async () => {
    const classe = await consultar(mago);
    expect(classe).toMatchObject({ detalhe: "Classe, d6", descricao: "Classe conjuradora" });
    expect(classe.dados).toEqual([
      { rotulo: "Dado de vida", valor: "1d6 por nível" },
      { rotulo: "PV no 1º nível", valor: "6 + modificador de Constituição" },
      { rotulo: "PV nos níveis seguintes", valor: "1d6 (ou 4) + modificador de Constituição" },
      { rotulo: "Tradição Arcana", valor: "2º e 6º níveis" },
      { rotulo: "Habilidade de conjuração", valor: "Inteligência" },
      { rotulo: "Lista de magias", valor: "Mago" },
      { rotulo: "Espaços de magia", valor: "voltam no descanso longo" },
      {
        rotulo: "Magias preparadas",
        valor: "modificador de Inteligência + nível da classe (mínimo 1)",
      },
    ]);
    expect(classe.tabela?.titulo).toBe("Níveis e espaços de magia");
    expect(classe.tabela?.colunas).toEqual([
      "Nível", "Bônus de proficiência", "Características", "Truques", "Magias no grimório", "1º", "2º",
    ]);
    expect(classe.tabela?.linhas).toHaveLength(20);
    expect(classe.tabela?.linhas[0]).toEqual(["1º", "+2", "Conjuração, Recurso", "3", "6", "2", "—"]);
    expect(classe.tabela?.linhas[1]).toEqual(["2º", "+2", "Tradição Arcana", "3", "6", "3", "—"]);
    expect(classe.tabela?.linhas[4]).toEqual(["5º", "+3", "—", "3", "6", "4", "2"]);
    expect(classe.tabela?.linhas[5]?.[2]).toBe("Característica de Tradição Arcana");
    expect(classe.tabela?.linhas[7]?.[2]).toBe("Incremento");
    expect(classe.tabela?.linhas[19]?.[1]).toBe("+6");
    expect(classe.secoes).toMatchObject([
      { titulo: "Proficiências", efeitos: [{ texto: expect.stringContaining("Inteligência") }] },
      {
        titulo: "Equipamento inicial",
        texto: [
          { tipo: "lista", trechos: [{ texto: "(a) um bordão ou (b) uma adaga" }] },
          { tipo: "lista", trechos: [{ texto: "um grimório" }] },
        ],
      },
      {
        titulo: "Características",
        itens: [
          { nome: "Conjuração (1º nível)" },
          { nome: "Incremento (4º, 8º e 12º níveis)" },
          {
            nome: "Recurso (1º nível)",
            efeitos: [{ texto: "+1 na CA" }, { texto: "A partir do 17º nível: +1 na CA" }],
          },
        ],
      },
    ]);
  });

  test("classe sem conjuração", async () => {
    const classe = await consultar(guerreiro);
    expect(classe.descricao).toBe("Classe");
    expect(classe.tabela?.titulo).toBe("Níveis");
    expect(classe.tabela?.colunas).toEqual(["Nível", "Bônus de proficiência", "Características"]);
    expect(classe.tabela?.linhas[4]).toEqual(["5º", "+3", "Ataque Extra"]);
  });

  test("subclasse, mesmo que a classe não esteja na Biblioteca", async () => {
    expect((await consultar(evocacao, mago)).detalhe).toBe("Subclasse de Mago");
    const outra = await consultar(pactoSemClasse);
    expect(outra).toMatchObject({
      detalhe: "Subclasse de Bruxo",
      dados: [{ rotulo: "Classe", valor: "Bruxo" }],
    });
    expect(outra.tabela).toBeUndefined();
  });

  test("característica opcional: a opção de uma escolha e a que o Mestre liga", async () => {
    expect(await consultar(finta, lutador)).toMatchObject({
      detalhe: "Opção de Estilo de Combate (Guerreiro, Bruxo)",
      descricao: "Opção de Estilo de Combate (Guerreiro, Bruxo)",
      dados: [
        { rotulo: "Classes", valor: "Guerreiro, Bruxo" },
        { rotulo: "Mais uma opção de", valor: "Estilo de Combate" },
      ],
      secoes: [],
    });
    expect(await consultar(firmeza, evocacao)).toMatchObject({
      detalhe: "Característica opcional de Escola de Evocação, 6º nível",
      dados: [
        { rotulo: "Subclasse", valor: "Escola de Evocação" },
        { rotulo: "Pode ser ligada", valor: "a partir do 6º nível" },
        { rotulo: "No lugar de", valor: "Esculpir Magias" },
      ],
      secoes: [{ titulo: "Efeitos", efeitos: [{ texto: "+1 na CA" }] }],
    });
  });

  test("a opção de uma escolha que não está na Biblioteca não mostra a chave dela", async () => {
    const opcao = await consultar({ ...finta, dados: { classes: ["warlock"], escolha: "style" } });
    expect(opcao).toMatchObject({
      detalhe: "Opção de uma escolha que não está na Biblioteca (Bruxo)",
      dados: [
        { rotulo: "Classe", valor: "Bruxo" },
        { rotulo: "Mais uma opção de", valor: "uma escolha que não está na Biblioteca" },
      ],
    });
  });

  test("antecedente e talento", async () => {
    expect(await consultar(acolito)).toMatchObject({
      detalhe: "Antecedente",
      dados: [{ rotulo: "Idiomas", valor: "dois à sua escolha" }],
      secoes: [
        { titulo: "Proficiências", efeitos: [{ texto: "Proficiência em Intuição, Religião" }] },
        { titulo: "Equipamento inicial" },
        { titulo: "Características" },
      ],
    });
    expect(await consultar(imobilizador)).toMatchObject({
      detalhe: "Talento",
      dados: [{ rotulo: "Pré-requisito", valor: "Força 13 ou maior" }],
      secoes: [],
    });
  });

  test("armas", async () => {
    expect(await consultar(adaga)).toMatchObject({
      detalhe: "Arma simples corpo a corpo",
      dados: [
        { rotulo: "Dano", valor: "1d4 perfurante" },
        { rotulo: "Propriedades", valor: "acuidade, leve, arremesso (distância 6/18 m)" },
        { rotulo: "Preço", valor: "2 po" },
        { rotulo: "Peso", valor: "0,5 kg" },
      ],
    });
    expect((await consultar({ ...espadaLonga, texto: [] })).dados).toContainEqual({
      rotulo: "Propriedades",
      valor: "versátil (1d10)",
    });
  });

  test.each([
    ["leve", 11, "11 + modificador de Destreza"],
    ["media", 14, "14 + modificador de Destreza (máximo 2)"],
    ["pesada", 16, "16"],
    ["escudo", 2, "+2"],
  ])("a CA de armadura do tipo %s", async (tipo, ca, valor) => {
    expect((await consultar(armadura("a", tipo, ca))).dados).toEqual([{ rotulo: "CA", valor }]);
  });

  test("armadura com Força mínima e desvantagem em Furtividade", async () => {
    const cota = armadura("cota", "pesada", 16, { forcaMinima: 13, desvantagemEmFurtividade: true });
    expect((await consultar(cota)).dados).toEqual([
      { rotulo: "CA", valor: "16" },
      { rotulo: "Força mínima", valor: "13" },
      { rotulo: "Furtividade", valor: "desvantagem" },
    ]);
  });

  test("itens mágicos", async () => {
    expect(await consultar(anel)).toMatchObject({
      detalhe: "Anel, raro",
      descricao: "Anel, raro",
      dados: [{ rotulo: "Sintonização", valor: "necessária, por um conjurador" }],
      secoes: [{ titulo: "Efeitos", efeitos: [{ texto: "+1 na CA", opcoes: [] }] }],
    });
    expect(await consultar(espadaMagica, espadaLonga)).toMatchObject({
      descricao: "Arma (espada longa), incomum",
      dados: [
        { rotulo: "Sintonização", valor: "não precisa" },
        { rotulo: "Equipamento", valor: "Espada Longa" },
        { rotulo: "Peso", valor: "1,5 kg" },
      ],
      secoes: [],
    });
  });
});

describe("filtrar cada tipo", () => {
  const todos = [
    anao, halfling, anaoDaColina, mago, guerreiro, evocacao, pactoSemClasse, finta, firmeza, acolito,
    imobilizador, alerta, adaga, armadura("cota", "pesada", 16), anel, espadaMagica,
  ];

  test("os tipos e os filtros próprios de cada um, só com opções que levam a algo", async () => {
    const { regras } = await abrirItens(...todos);
    const { tipos } = regras.consultas.filtrosDaBiblioteca();
    const escritos = tipos.map(({ rotulo, filtros }) => [
      rotulo,
      ...filtros.map((filtro) => `${filtro.rotulo}: ${filtro.opcoes.map((o) => o.rotulo).join(", ")}`),
    ]);
    expect(escritos).toEqual([
      ["Raças", "Tamanho: Pequeno, Médio"],
      ["Sub-raças", "Raça: Anão"],
      ["Classes", "Conjuração: Conjura magias, Não conjura magias"],
      ["Subclasses", "Classe: Bruxo, Mago"],
      [
        "Características opcionais",
        "Classe ou subclasse: Bruxo, Escola de Evocação, Guerreiro",
        "Na Ficha: Opção de uma escolha, Ligada pelo Mestre",
      ],
      ["Antecedentes", "Perícia: Intuição, Religião"],
      ["Talentos", "Pré-requisito: Tem, Não tem"],
      ["Equipamentos", "Categoria: Arma, Armadura e escudo"],
      [
        "Itens mágicos",
        "Tipo de item: Anel, Arma",
        "Raridade: Incomum, Raro",
        "Sintonização: Necessária, Não precisa",
      ],
    ]);
  });

  test("cada opção deixa só os itens dela", async () => {
    const { regras } = await abrirItens(...todos);
    const { biblioteca, filtrosDaBiblioteca } = regras.consultas;
    const achados = filtrosDaBiblioteca().tipos.flatMap(({ valor: tipo, filtros }) =>
      filtros.flatMap(({ chave, opcoes }) =>
        opcoes.map(({ valor, rotulo }) => [
          rotulo,
          biblioteca({ tipo, proprios: { [chave]: valor } }).map(({ nome }) => nome).join(", "),
        ]),
      ),
    );
    expect(achados).toEqual([
      ["Pequeno", "Halfling"],
      ["Médio", "Anão"],
      ["Anão", "Anão da Colina"],
      ["Conjura magias", "Mago"],
      ["Não conjura magias", "Guerreiro"],
      ["Bruxo", "O Corruptor"],
      ["Mago", "Escola de Evocação"],
      ["Bruxo", "Finta"],
      ["Escola de Evocação", "Firmeza"],
      ["Guerreiro", "Finta"],
      ["Opção de uma escolha", "Finta"],
      ["Ligada pelo Mestre", "Firmeza"],
      ["Intuição", "Acólito"],
      ["Religião", "Acólito"],
      ["Tem", "Imobilizador"],
      ["Não tem", "Alerta"],
      ["Arma", "Adaga"],
      ["Armadura e escudo", "cota"],
      ["Anel", "Anel"],
      ["Arma", "Espada"],
      ["Incomum", "Espada"],
      ["Raro", "Anel"],
      ["Necessária", "Anel"],
      ["Não precisa", "Espada"],
    ]);
  });

  test("junta filtros próprios do mesmo tipo", async () => {
    const { regras } = await abrirItens(...todos);
    const proprios = { raridade: "raro", sintonizacao: "nao" };
    expect(regras.consultas.biblioteca({ tipo: "item-magico", proprios })).toEqual([]);
  });
});

describe("validar cada tipo", () => {
  type Dados = Record<string, unknown>;
  const com = (alvo: Dados, dados: Dados) => ({ ...alvo, dados: { ...(alvo.dados as Dados), ...dados } });
  const conjuracao = (mago.dados as { conjuracao: Dados }).conjuracao;

  test.each<[string, Dados, string]>([
    ["raça sem deslocamento", com(anao, { deslocamento: undefined }), "dados.deslocamento: falta"],
    ["raça sem nenhum texto", { ...com(anao, { caracteristicas: [] }), texto: [] }, "não tem nenhum texto"],
    ["sub-raça sem raça", com(anaoDaColina, { raca: undefined }), "dados.raca: falta"],
    ["classe com dado de vida impossível", com(mago, { dadoDeVida: 7 }), "dados.dadoDeVida: "],
    [
      "classe com característica sem nível",
      com(guerreiro, { caracteristicas: [traco] }),
      "caracteristicas, 1º: nivel: falta",
    ],
    [
      "característica com Efeito desconhecido",
      com(guerreiro, { caracteristicas: [{ ...traco, nivel: 1, efeitos: [{ tipo: "critico" }] }] }),
      "caracteristicas, 1º: efeitos, 1º: tipo: deve ser um destes",
    ],
    [
      "característica com Efeito anterior a ela",
      com(guerreiro, { caracteristicas: [{ ...traco, nivel: 5, efeitos: [{ ...bonusNaCA, nivel: 2 }] }] }),
      "caracteristicas, 1º: efeitos, 1º: nivel: é antes do nível da característica",
    ],
    [
      "característica repetida antes do primeiro nível dela",
      com(guerreiro, { caracteristicas: [{ ...traco, nivel: 5, tambemEm: [4] }] }),
      "(tambemEm) devem vir depois do primeiro",
    ],
    [
      "níveis de subclasse fora de ordem",
      com(mago, { subclasse: { nome: "X", niveis: [6, 2] } }),
      "dados.subclasse.niveis: os níveis devem estar em ordem",
    ],
    [
      "conjuração sem os 20 níveis",
      com(mago, { conjuracao: { ...conjuracao, truques: [3, 3] } }),
      "dados.conjuracao.truques: ",
    ],
    [
      "conjuração com nível a mais",
      com(mago, { conjuracao: { ...conjuracao, espacos: [...vinteVezes([1]), [1]] } }),
      "dados.conjuracao.espacos: não pode ter mais de 20",
    ],
    ["subclasse sem classe", com(evocacao, { classe: undefined }), "dados.classe: falta"],
    [
      "escolhas de mesma chave em características diferentes",
      com(anao, {
        caracteristicas: [1, 2].map(() => ({
          ...traco,
          efeitos: [
            { tipo: "escolha", chave: "x", nome: "X", quantidade: 1, entre: { de: "talentos" } },
          ],
        })),
      }),
      'duas escolhas com a chave "x"',
    ],
    ["característica opcional de ninguém", com(finta, { classes: undefined }), "dados.classes: deve ser de ao menos uma"],
    ["opção de uma escolha com nível", com(finta, { nivel: 3 }), "dados.nivel: só vale para a que o Mestre liga"],
    ["opção que substitui outra", com(finta, { substitui: ["X"] }), "dados.substitui: só vale para a que o Mestre liga"],
    [
      "característica opcional com Efeito anterior a ela",
      com(firmeza, { efeitos: [{ ...bonusNaCA, nivel: 5 }] }),
      "dados.efeitos, 1º: nivel: é antes do nível da característica",
    ],
    ["antecedente com campo desconhecido", com(acolito, { pericias: ["religiao"] }), "dados.pericias: este campo não existe"],
    ["talento sem texto", { ...alerta, texto: [] }, "não tem nenhum texto"],
    ["equipamento de categoria desconhecida", com(adaga, { categoria: "veneno" }), "dados.categoria: deve ser um destes"],
    ["arma versátil sem o outro dano", com(espadaLonga, { danoComDuasMaos: undefined }), "versatil e danoComDuasMaos"],
    ["arma de arremesso sem distância", com(adaga, { distancia: undefined }), "distancia precisa vir"],
    ["equipamento com preço em moeda desconhecida", com(adaga, { preco: { quantidade: 1, moeda: "real" } }), "dados.preco.moeda: "],
    ["ferramenta com dano", com(adaga, { categoria: "ferramenta" }), "dados.dano: este campo não existe"],
    ["item mágico de raridade desconhecida", com(anel, { raridade: "épico" }), "dados.raridade: "],
  ])("recusa um Pacote com %s", async (_caso, alvo, problema) => {
    const { regras, inicio } = await abrirItens(alvo);
    expect(inicio).toMatchObject({ ok: false, erro: { codigo: "pacote-invalido" } });
    expect(inicio.ok || inicio.erro.mensagem).toContain(problema);
    expect(regras.consultas.biblioteca()).toEqual([]);
  });

  test("mudar os Efeitos que a consulta devolve não muda o Conteúdo base", async () => {
    const { regras } = await abrirItens(anao);
    const consultarEfeito = () =>
      regras.consultas.itemDaBiblioteca("raca:dwarf")!.secoes[0]!.itens[0]!.efeitos![0]!;
    Object.assign(consultarEfeito(), { texto: "+9 em Constituição" });
    expect(consultarEfeito().texto).toBe("+2 em Constituição");
  });
});
