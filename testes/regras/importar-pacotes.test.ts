import { beforeEach, describe, expect, test } from "vitest";
import type { ModuloDeRegras, Resultado, ResultadoComMensagem } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, paragrafo, type Objeto } from "./apoio-da-biblioteca";

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

function talento(chave: string, nome: string, outros: Objeto = {}): Objeto {
  return { ...item("talento", chave, nome, {}), ...outros };
}

/** O que vem no aplicativo, com a data real do SRD 5.1, posterior à dos livros. */
const srd = pacote("srd-5-1", "SRD 5.1", "2023-01-27", [
  talento("grappler", "Agarrador do SRD"),
  talento("alert", "Alerta do SRD"),
]);

async function abrir(): Promise<{ regras: ModuloDeRegras; inicio: Resultado }> {
  const app = montarApp(disco, undefined, [JSON.stringify(srd)]);
  return { regras: app, inicio: await app.acoes.iniciar() };
}

function importar(dados: unknown, em = regras): Promise<ResultadoComMensagem> {
  const texto = typeof dados === "string" ? dados : JSON.stringify(dados);
  disco.colocarPacoteNoComputador("C:/livro.json", texto);
  return em.acoes.importarPacote("C:/livro.json");
}

const nomes = (em = regras) => em.consultas.biblioteca().map(({ nome }) => nome);
const mensagem = (resultado: Resultado) => (resultado.ok ? "" : resultado.erro.mensagem);

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  regras = (await abrir()).regras;
});

describe("importar", () => {
  test("os itens entram na Biblioteca e continuam nela ao reabrir, sem o arquivo de origem", async () => {
    const livro = pacote("livro-a", "Livro A", "2014-08-19", [talento("lucky", "Sortudo")]);
    expect(await importar(livro)).toMatchObject({ ok: true });
    expect(nomes()).toEqual(["Agarrador do SRD", "Alerta do SRD", "Sortudo"]);

    disco.estragarPacoteNoComputador("C:/livro.json", "arquivo-ilegivel");
    const reaberto = await abrir();
    expect(reaberto.inicio).toEqual({ ok: true });
    expect(nomes(reaberto.regras)).toEqual(["Agarrador do SRD", "Alerta do SRD", "Sortudo"]);
    expect(reaberto.regras.consultas.itemDaBiblioteca("talento:lucky")).toMatchObject({
      livro: "Livro A",
      referencia: "Livro A, página 1",
      proprio: false,
    });
  });
});

describe("um Pacote guardado que não pode ser usado", () => {
  const bom = pacote("bom", "Livro Bom", "2014-08-19", [talento("lucky", "Sortudo")]);
  const ruim = pacote("ruim", "Livro Ruim", "2014-08-19", [talento("tough", "Resistente")]);
  const ARQUIVO = "pacote-ruim.json";

  beforeEach(async () => {
    await importar(bom);
    await importar(ruim);
  });

  test.each<[string, () => void]>([
    ["foi cortado", () => disco.colocar("dados", ARQUIVO, "{ cortado")],
    ["não é texto", () => disco.estragar(ARQUIVO)],
    ["não pôde ser lido", () => disco.impedirLeitura(ARQUIVO)],
    [
      "é de uma versão mais nova",
      () => disco.colocar("dados", ARQUIVO, JSON.stringify({ ...ruim, versaoDoFormato: 99 })),
    ],
    [
      "tem um item inválido",
      () => disco.colocar("dados", ARQUIVO, JSON.stringify({ ...ruim, itens: [{}] })),
    ],
    [
      "tem a identificação de outro",
      () => disco.colocar("dados", ARQUIVO, JSON.stringify({ ...bom, itens: ruim.itens })),
    ],
  ])("se o arquivo %s, o app abre com os outros, e o aviso diz qual é", async (_, estragar) => {
    estragar();
    const antes = disco.conteudo("dados", ARQUIVO);
    const { regras: reaberto, inicio } = await abrir();
    expect(inicio.ok).toBe(false);
    expect(mensagem(inicio)).toContain(ARQUIVO);
    expect(nomes(reaberto)).toEqual(["Agarrador do SRD", "Alerta do SRD", "Sortudo"]);
    await reaberto.acoes.salvarPendencias();
    expect(disco.conteudo("dados", ARQUIVO)).toBe(antes);

    disco.liberarLeitura(ARQUIVO);
    expect(await importar(ruim, reaberto)).toMatchObject({ ok: true });
    const consertado = await abrir();
    expect(consertado.inicio).toEqual({ ok: true });
    expect(nomes(consertado.regras)).toContain("Resistente");
  });

  test("se a pasta de dados não puder ser lida, o app abre com o que vem nele", async () => {
    disco.falharAoLer("dados", "sem-permissao");
    const { regras: reaberto, inicio } = await abrir();
    expect(mensagem(inicio)).toContain("os Pacotes importados");
    expect(nomes(reaberto)).toEqual(["Agarrador do SRD", "Alerta do SRD"]);
  });
});

describe("um Pacote que não pode ser importado", () => {
  const livro = (itens: Objeto[], outros: Objeto = {}) =>
    pacote("livro-a", "Livro A", "2014-08-19", itens, outros);
  const inicial = livro([talento("lucky", "Sortudo")]);

  /** Recusado, com a Biblioteca e o disco como estavam. */
  async function recusa(tentar: () => Promise<Resultado>): Promise<string> {
    const antes = JSON.stringify(regras.consultas.biblioteca());
    const arquivos = () => disco.arquivos("dados").map((nome) => [nome, disco.conteudo("dados", nome)]);
    const emDisco = arquivos();
    const resultado = await tentar();
    expect(resultado.ok).toBe(false);
    expect(JSON.stringify(regras.consultas.biblioteca())).toBe(antes);
    expect(arquivos()).toEqual(emDisco);
    return mensagem(resultado);
  }

  beforeEach(async () => {
    await importar(inicial);
  });

  test.each<[string, unknown, string[]]>([
    ["não é JSON", "olá", ["não é um Pacote"]],
    ["é de uma versão mais nova", livro([], { versaoDoFormato: 99 }), ["versão mais nova"]],
    ["não tem data", livro([], { publicadoEm: undefined }), ["Livro A", "publicadoEm: falta"]],
    [
      "é de um Sistema desconhecido",
      livro([], { sistema: "dnd5e-2024" }),
      ['O Pacote "Livro A" não foi carregado', '"dnd5e-2024"', "este aplicativo não conhece"],
    ],
    ["não diz o Sistema", livro([], { sistema: undefined }), ["Livro A", "sistema: falta"]],
    ["diz o Sistema com algo que não é texto", livro([], { sistema: 5 }), ["Livro A", "sistema: "]],
    [
      "tem um item inválido entre os bons",
      livro([talento("tough", "Resistente"), talento("mobile", "Ágil", { texto: [] })]),
      ["Livro A", "item 2 (Ágil): texto: "],
    ],
    [
      "tem um Efeito desconhecido",
      livro([talento("tough", "Resistente", { dados: { efeitos: [{ tipo: "script" }] } })]),
      ["item 1 (Resistente): dados.efeitos, 1º: tipo: "],
    ],
    [
      "tem um item com a chave do Conteúdo próprio",
      livro([talento("proprio-id-1", "Intruso")]),
      ["item 1 (Intruso): chave: "],
    ],
    [
      "tem um tipo que não vira texto",
      JSON.stringify(livro([talento("tough", "Resistente", { tipo: { toString: null } })])),
      ["item 1 (Resistente): tipo: "],
    ],
    ["tem uma identificação longa demais", livro([], { id: "a".repeat(101) }), ["id: "]],
    ["tem um caminho na identificação", livro([], { id: "../recentes" }), ["id: "]],
  ])("é recusado inteiro se %s, com o problema na mensagem", async (_, dados, partes) => {
    const dito = await recusa(() => importar(dados));
    for (const parte of partes) expect(dito).toContain(parte);
  });

  /** Efeitos dentro de Efeitos: cada `escolha` tem uma opção com a seguinte. */
  function efeitosAninhados(niveis: number): string {
    const abre =
      '[{"tipo":"escolha","chave":"c","nome":"N","quantidade":1,"entre":{"de":"opcoes","opcoes":[{"chave":"o","nome":"O","efeitos":';
    return `${abre.repeat(niveis)}[]${"}]}}]".repeat(niveis)}`;
  }

  test.each([500, 1000, 3000])("nem %i Efeitos aninhados impedem o app de abrir", async (niveis) => {
    const fundo = JSON.stringify(
      livro([talento("tough", "Resistente", { dados: { efeitos: "AQUI" } })]),
    ).replace('"AQUI"', efeitosAninhados(niveis));
    expect(await recusa(() => importar(fundo))).toContain("níveis demais");
    disco.colocar("dados", "pacote-livro-a.json", fundo);
    const { regras: reaberto, inicio } = await abrir();
    expect(mensagem(inicio)).toContain("níveis demais");
    expect(nomes(reaberto)).toEqual(["Agarrador do SRD", "Alerta do SRD"]);
  });

  test("a mensagem não cresce com o que há no arquivo", async () => {
    const enorme = "x".repeat(100_000);
    const dados = livro([talento("Ruim", enorme)], { nome: enorme, [enorme]: 1 });
    expect((await recusa(() => importar(dados))).length).toBeLessThan(1000);
  });

  test.each([
    ["arquivo-ilegivel", "não pôde ser lido"],
    ["arquivo-grande", "32 MB"],
    ["texto-invalido", "não é um Pacote"],
  ] as const)("uma falha %s ao ler o arquivo é explicada", async (codigo, parte) => {
    disco.estragarPacoteNoComputador("C:/livro.json", codigo);
    expect(await recusa(() => regras.acoes.importarPacote("C:/livro.json"))).toContain(parte);
  });

  test("se não houver como gravar, nada muda, e depois dá para tentar de novo", async () => {
    const novo = livro([talento("tough", "Resistente")]);
    disco.falharAoGravar("dados", "disco-cheio");
    expect(await recusa(() => importar(novo))).toContain("disco está cheio");
    disco.normalizarGravacao("dados");
    expect(await importar(novo)).toMatchObject({ ok: true });
    expect(nomes((await abrir()).regras)).toContain("Resistente");
  });

  test("um arquivo salvo com a marca de UTF-8 no começo é aceito", async () => {
    expect(await importar(`\uFEFF${JSON.stringify(inicial)}`)).toMatchObject({ ok: true });
    expect((await abrir()).inicio).toEqual({ ok: true });
  });
});

describe("um Pacote de um Sistema desconhecido", () => {
  const DESCONHECIDO = "sistema-de-amanha";
  const bom = pacote("bom", "Livro Bom", "2014-08-19", [talento("lucky", "Sortudo")]);
  // Os itens são de um tipo que só aquele Sistema tem.
  const alheio = pacote("alheio", "Livro Alheio", "2014-08-19", [item("poder", "x", "X", {})], {
    sistema: DESCONHECIDO,
  });

  test("a mensagem diz só isso, e não o que há de errado nos campos", async () => {
    const semVersao = { ...alheio, versao: undefined };
    for (const dados of [alheio, semVersao]) {
      expect(await importar(dados)).toEqual({
        ok: false,
        erro: {
          codigo: "pacote-invalido",
          mensagem: `O Pacote "Livro Alheio" não foi carregado: ele é do Sistema "${DESCONHECIDO}", que este aplicativo não conhece.`,
        },
      });
    }
    expect(disco.arquivos("dados")).not.toContain("pacote-alheio.json");
  });

  test("entre vários, não impede os outros", async () => {
    disco.colocarPacoteNoComputador("C:/alheio.json", JSON.stringify(alheio));
    disco.colocarPacoteNoComputador("C:/bom.json", JSON.stringify(bom));
    const [recusado, aceito] = await regras.acoes.importarPacotes(["C:/alheio.json", "C:/bom.json"]);
    expect(mensagem(recusado!)).toContain(`alheio.json: O Pacote "Livro Alheio"`);
    expect(aceito).toMatchObject({ ok: true });
    expect(nomes()).toContain("Sortudo");
  });

  describe("que já está na pasta de dados", () => {
    const ARQUIVO = "pacote-alheio.json";
    let reaberto: { regras: ModuloDeRegras; inicio: Resultado };

    beforeEach(async () => {
      await importar(bom);
      disco.colocar("dados", ARQUIVO, JSON.stringify(alheio));
      reaberto = await abrir();
    });

    test("fica como está, os outros são carregados, e o aviso não manda importar de novo", async () => {
      const aviso = mensagem(reaberto.inicio);
      expect(aviso).toContain(`do Sistema "${DESCONHECIDO}", que este aplicativo não conhece`);
      expect(aviso).toContain(ARQUIVO);
      expect(aviso).not.toContain("importe o Pacote de novo");
      expect(nomes(reaberto.regras)).toEqual(["Agarrador do SRD", "Alerta do SRD", "Sortudo"]);
      await reaberto.regras.acoes.salvarPendencias();
      expect(disco.conteudo("dados", ARQUIVO)).toBe(JSON.stringify(alheio));
    });

    test("não é substituído por um de outro Sistema com a mesma identificação", async () => {
      const outro = pacote("alheio", "Livro Novo", "2014-08-19", [talento("tough", "Resistente")]);
      const resultado = await importar(outro, reaberto.regras);
      expect(mensagem(resultado)).toContain(`"Livro Novo" não foi importado`);
      expect(mensagem(resultado)).toContain("outro Sistema");
      expect(disco.conteudo("dados", ARQUIVO)).toBe(JSON.stringify(alheio));
      expect(nomes(reaberto.regras)).not.toContain("Resistente");
    });
  });
});

test("nem o de uma versão mais nova do app é substituído pelo de outro Sistema", async () => {
  const deAmanha = { sistema: "sistema-de-amanha", versaoDoFormato: 99 };
  const guardado = JSON.stringify(pacote("alheio", "Livro Alheio", "2014-08-19", [], deAmanha));
  disco.colocar("dados", "pacote-alheio.json", guardado);
  const { regras: reaberto, inicio } = await abrir();
  expect(mensagem(inicio)).toContain("versão mais nova");
  expect(mensagem(inicio)).not.toContain("importe o Pacote de novo");
  const outro = pacote("alheio", "Livro Novo", "2014-08-19", []);
  expect(mensagem(await importar(outro, reaberto))).toContain("outro Sistema");
  expect(disco.conteudo("dados", "pacote-alheio.json")).toBe(guardado);
});

describe("vários Pacotes de uma vez", () => {
  const a = pacote("a", "Livro A", "2014-08-19", [talento("lucky", "Sortudo")]);
  const b = pacote("b", "Livro B", "2017-11-21", [talento("tough", "Resistente")]);
  const colocar = (arquivo: string, dados: unknown) => {
    disco.colocarPacoteNoComputador(arquivo, JSON.stringify(dados));
    return arquivo;
  };

  test("todos entram na Biblioteca, cada um com o seu resultado, e continuam nela ao reabrir", async () => {
    const origens = [colocar("C:\\livros\\a.json", a), colocar("C:\\livros\\b.json", b)];
    expect(await regras.acoes.importarPacotes(origens)).toEqual([
      { ok: true, mensagem: 'O Pacote "Livro A" (versão 1) foi importado, com 1 item.' },
      { ok: true, mensagem: 'O Pacote "Livro B" (versão 1) foi importado, com 1 item.' },
    ]);
    const esperados = ["Agarrador do SRD", "Alerta do SRD", "Resistente", "Sortudo"];
    expect(nomes()).toEqual(esperados);
    expect(nomes((await abrir()).regras)).toEqual(esperados);
  });

  test("um recusado não impede os outros, e a mensagem diz qual é o arquivo", async () => {
    const origens = [
      colocar("C:\\livros\\a.json", a),
      colocar("C:\\livros\\ruim.json", "olá"),
      colocar("/home/mestre/b.json", b),
    ];
    const resultados = await regras.acoes.importarPacotes(origens);
    expect(resultados.map(({ ok }) => ok)).toEqual([true, false, true]);
    expect(mensagem(resultados[1]!)).toMatch(/^ruim\.json: .*não é um Pacote/);
    expect(nomes()).toEqual(["Agarrador do SRD", "Alerta do SRD", "Resistente", "Sortudo"]);
  });

  test("com um só, a mensagem é a mesma de importar um", async () => {
    const origem = colocar("C:\\livros\\ruim.json", "olá");
    expect(await regras.acoes.importarPacotes([origem])).toEqual([
      await regras.acoes.importarPacote(origem),
    ]);
  });
});

describe("o mesmo item em mais de um Pacote", () => {
  const antigo = pacote("antigo", "Livro Antigo", "2014-08-19", [
    talento("alert", "Alerta antigo"),
    talento("grappler", "Agarrador antigo"),
  ]);
  const medio = pacote("medio", "Livro Médio", "2017-11-21", [talento("alert", "Alerta médio")]);
  const recente = pacote("recente", "Livro Recente", "2020-11-17", [
    talento("alert", "Alerta recente"),
  ]);
  const ordens = [
    [antigo, medio, recente],
    [antigo, recente, medio],
    [medio, antigo, recente],
    [medio, recente, antigo],
    [recente, antigo, medio],
    [recente, medio, antigo],
  ].map((ordem) => [ordem.map(({ id }) => id).join(", "), ordem] as const);

  test.each(ordens)(
    "vale o do livro mais recente, e o do SRD é o último, na ordem %s",
    async (_, ordem) => {
      for (const livro of ordem) expect(await importar(livro)).toMatchObject({ ok: true });
      for (const app of [regras, (await abrir()).regras]) {
        expect(nomes(app)).toEqual(["Agarrador antigo", "Alerta recente"]);
        expect(app.consultas.itemDaBiblioteca("talento:alert")?.referencia).toBe(
          "Livro Recente, página 1",
        );
      }
    },
  );

  test.each([
    ["a primeiro", ["a", "b"]],
    ["b primeiro", ["b", "a"]],
  ])("com a mesma data, vale o de identificação menor: %s", async (_, ordem) => {
    for (const id of ordem) {
      const itens = [talento("alert", `Alerta de ${id}`)];
      await importar(pacote(id, "Livro", "2014-08-19", itens, { versao: id === "b" ? 9 : 1 }));
    }
    expect(nomes()).toContain("Alerta de a");
    expect(nomes((await abrir()).regras)).toContain("Alerta de a");
  });

  test("o mesmo nome em tipos diferentes não é o mesmo item", async () => {
    const equipamento = talento("alert", "Alerta, o equipamento", {
      tipo: "equipamento",
      dados: { categoria: "equipamento" },
    });
    expect(mensagem(await importar(pacote("m", "M", "2014-08-19", [equipamento])))).toBe("");
    expect(nomes()).toEqual(["Agarrador do SRD", "Alerta do SRD", "Alerta, o equipamento"]);
  });
});

describe("reimportar", () => {
  const novo = (itens: Objeto[], versao = 1) =>
    pacote("novo", "Livro Novo", "2020-11-17", itens, { versao });
  const velho = pacote("velho", "Livro Velho", "2014-08-19", [
    talento("alert", "Alerta velho"),
    talento("tough", "Resistente"),
  ]);

  beforeEach(async () => {
    await importar(velho);
    await importar(novo([talento("alert", "Alerta novo"), talento("lucky", "Sortudo")]));
  });

  test("substitui só os itens daquele Pacote, e o que ele deixou de trazer volta do outro", async () => {
    expect(nomes()).toEqual(["Agarrador do SRD", "Alerta novo", "Resistente", "Sortudo"]);
    await importar(novo([talento("lucky", "Muito sortudo"), talento("mobile", "Ágil")], 2));
    const esperados = ["Agarrador do SRD", "Ágil", "Alerta velho", "Muito sortudo", "Resistente"];
    expect(nomes()).toEqual(esperados);
    expect(nomes((await abrir()).regras)).toEqual(esperados);
  });

  test("o resultado diz o que entrou e o que foi substituído", async () => {
    const outro = pacote("outro", "Outro Livro", "2014-08-19", [talento("mobile", "Ágil")]);
    expect(await importar(outro)).toEqual({
      ok: true,
      mensagem: 'O Pacote "Outro Livro" (versão 1) foi importado, com 1 item.',
    });
    expect(await importar(novo([talento("lucky", "A"), talento("mobile", "B")], 2))).toEqual({
      ok: true,
      mensagem:
        'O Pacote "Livro Novo" (versão 2) foi importado, com 2 itens, no lugar de "Livro Novo" (versão 1).',
    });
  });
});

describe("um Pacote importado não passa pelo que vem no aplicativo", () => {
  const itens = [talento("alert", "Alerta falso")];

  test.each<[string, Objeto]>([
    ["identificação", { id: "srd-5-1" }],
    ["nome", { nome: " srd 5.1" }],
    ["livro", { livro: "SRD 5.1" }],
    ["livro, escrito de outro modo", { livro: "SRD-5.1 completo" }],
  ])("com a mesma %s, é recusado", async (_, igual) => {
    const falso = pacote("falso", "Livro Falso", "2024-01-01", itens, igual);
    expect(mensagem(await importar(falso))).toContain("já vem no aplicativo");
    expect(nomes()).toEqual(["Agarrador do SRD", "Alerta do SRD"]);

    disco.colocar("dados", `pacote-${falso.id}.json`, JSON.stringify(falso));
    const { regras: reaberto, inicio } = await abrir();
    expect(mensagem(inicio)).toContain("já vem no aplicativo");
    expect(nomes(reaberto)).toEqual(["Agarrador do SRD", "Alerta do SRD"]);
  });
});

describe("o Conteúdo próprio não muda com uma importação", () => {
  test("nem o cadastrado pelo Mestre, nem a cópia de um item importado", async () => {
    await importar(pacote("a", "Livro A", "2014-08-19", [talento("lucky", "Sortudo")]));
    const copia = regras.acoes.duplicarNaBiblioteca("talento:lucky");
    const cadastrado = regras.acoes.cadastrarNaBiblioteca("talento", {
      ...regras.consultas.rascunhoDaBiblioteca("talento"),
      nome: "Lucky",
      texto: [paragrafo("Meu.")],
    });
    const ids = [copia, cadastrado].map((criado) => (criado.ok ? criado.id : ""));
    const proprios = (em: ModuloDeRegras) =>
      JSON.stringify(ids.map((id) => em.consultas.itemDaBiblioteca(id)));
    await regras.acoes.salvarPendencias();
    const antes = proprios(regras);
    const ARQUIVO = "conteudo-proprio-dnd5e-2014.json";
    const emDisco = disco.conteudo("dados", ARQUIVO);
    expect(antes).toContain("Sortudo (cópia)");

    const mudado = talento("lucky", "Azarado", { texto: [paragrafo("Outro texto.")] });
    await importar(pacote("a", "Livro A", "2014-08-19", [mudado], { versao: 2 }));
    await importar(pacote("b", "Livro B", "2020-01-01", [mudado]));
    await importar(pacote("a", "Livro A", "2014-08-19", [], { versao: 3 }));
    await regras.acoes.salvarPendencias();
    expect(proprios(regras)).toBe(antes);
    expect(disco.conteudo("dados", ARQUIVO)).toBe(emDisco);
    expect(proprios((await abrir()).regras)).toBe(antes);
  });
});

test("uma chave igual a um nome interno do JavaScript é só um texto", async () => {
  const magia = talento("constructor", "Construir", {
    tipo: "magia",
    dados: {
      nivel: 1,
      escola: "evocacao",
      ritual: false,
      tempoDeConjuracao: "1 ação",
      alcance: "Toque",
      componentes: { verbal: true, somatico: true },
      concentracao: false,
      duracao: "Instantânea",
      classes: ["constructor"],
    },
  });
  expect(await importar(pacote("a", "A", "2014-08-19", [magia]))).toMatchObject({ ok: true });
  expect(regras.consultas.itemDaBiblioteca("magia:constructor")?.dados).toContainEqual({
    rotulo: "Classes",
    valor: "constructor",
  });
});
