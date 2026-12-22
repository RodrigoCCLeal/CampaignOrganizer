import { beforeEach, describe, expect, test } from "vitest";
import type { ModuloDeRegras, ResultadoDaCriacao, TextoFormatado } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, paragrafo, type Objeto } from "./apoio-da-biblioteca";

const PASTA = "D:\\Mesas\\Barovia";
const VALE = "C:\\Imagens\\Vale.png";

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

const inimigo = (chave: string, nome: string, outros: Objeto = {}): Objeto =>
  item("inimigo", chave, nome, {
    tamanho: "pequeno",
    tipoDeCriatura: "humanoide",
    tendencia: "neutro e mau",
    ca: { valor: 15, descricao: "armadura de couro, escudo" },
    pv: { media: 7, formula: "2d6" },
    deslocamento: [{ modo: "caminhada", metros: 9 }],
    atributos: { for: 8, des: 14, con: 10, int: 10, sab: 8, car: 8 },
    nd: 0.25,
    xp: 50,
    tracos: [{ nome: "Fuga Ágil", texto: [paragrafo("Escapa.")] }],
    acoes: [{ nome: "Cimitarra", texto: [paragrafo("Corta.")] }],
    ...outros,
  });

const talento = (chave: string, nome: string, outros: Objeto = {}): Objeto => ({
  ...item("talento", chave, nome, {}),
  ...outros,
});

const srd = pacote("srd-5-1", "SRD 5.1", "2023-01-27", [talento("grappler", "Agarrador")]);
const monstros = pacote("monstros", "Livro dos Monstros", "2014-09-30", [
  inimigo("goblin", "Goblin"),
]);

/** Um novo uso do app, com os Pacotes que estiverem guardados no disco. */
async function abrir(): Promise<ModuloDeRegras> {
  const app = montarApp(disco, undefined, [JSON.stringify(srd)]);
  await app.acoes.iniciar();
  return app;
}

async function importar(dados: Objeto, em = regras): Promise<void> {
  disco.colocarPacoteNoComputador("C:/livro.json", JSON.stringify(dados));
  expect(await em.acoes.importarPacote("C:/livro.json")).toMatchObject({ ok: true });
}

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

const criarNota = (titulo: string, texto: TextoFormatado = []) =>
  idDe(regras.acoes.criarNota({ titulo, texto }));

const citando = (...ids: string[]): TextoFormatado => [
  { tipo: "paragrafo", trechos: ids.map((link) => ({ link })) },
];

const nomes = (busca: string) => regras.consultas.sugestoesDeLink(busca).map(({ nome }) => nome);

const aviso = (id: string) => regras.consultas.avisoDoLink(id)?.mensagem ?? null;

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  disco.colocarImagemNoComputador(VALE, "bytes do vale", { largura: 800, altura: 600 });
  regras = await abrir();
  await importar(monstros);
  await regras.acoes.criarCampanha({
    nome: "Barovia",
    sistema: "dnd5e-2014",
    evolucao: "marco",
    pasta: PASTA,
  });
});

describe("sugestões", () => {
  test("trazem itens da Biblioteca, com o que os distingue, e o link mostra o nome", () => {
    const goblin = {
      tipo: "inimigo",
      id: "inimigo:goblin",
      nome: "Goblin",
      detalhe: "Inimigo, ND 1/4",
    };
    expect(regras.consultas.sugestoesDeLink("gob")).toMatchObject([goblin]);
    expect(regras.consultas.item("inimigo:goblin")).toMatchObject(goblin);
    expect(regras.consultas.nomeDoLink("inimigo:goblin")).toBe("Goblin");
  });

  test("acham pelo nome em inglês, do mais próximo para o menos", async () => {
    await importar(
      pacote("livro-a", "Livro A", "2014-08-19", [
        talento("lucky", "Sortudo", { nomeOriginal: "Lucky" }),
        talento("unlucky", "Azarado", { nomeOriginal: "Unlucky" }),
        talento("very-lucky", "Bafejado", { nomeOriginal: "Very Lucky" }),
      ]),
    );
    expect(nomes("luck")).toEqual(["Sortudo", "Bafejado", "Azarado"]);
  });

  test("os itens da Campanha vêm antes, e nenhum dos dois esconde o outro", async () => {
    const muitos = Array.from({ length: 30 }, (_, n) => inimigo(`troll-${n}`, `Troll ${n}`));
    await importar(pacote("trolls", "Livro dos Trolls", "2015-01-01", muitos));
    criarNota("Ponte do Troll");
    expect(nomes("troll")).toEqual([
      "Ponte do Troll",
      "Troll 0",
      "Troll 1",
      "Troll 2",
      "Troll 3",
      "Troll 4",
      "Troll 5",
      "Troll 6",
    ]);

    for (let numero = 1; numero <= 9; numero++) criarNota(`Troll morto ${numero}`);
    expect(nomes("troll")).toEqual([
      "Troll morto 1",
      "Troll morto 2",
      "Troll morto 3",
      "Troll morto 4",
      "Troll morto 5",
      "Troll 0",
      "Troll 1",
      "Troll 2",
    ]);
    expect(nomes("troll morto")).toHaveLength(8);
  });

  test("sem nada digitado, a Biblioteca só preenche o lugar que a Campanha deixar", () => {
    criarNota("Vila");
    expect(nomes("")).toEqual(["Vila", "Agarrador", "Goblin"]);
    for (let numero = 1; numero <= 7; numero++) criarNota(`Sessão ${numero}`);
    expect(nomes("")).toHaveLength(8);
    expect(nomes("")).not.toContain("Goblin");
  });
});

async function criarMarcador(): Promise<{ mapa: string; marcador: string }> {
  const mapa = idDe(await regras.acoes.criarMapa({ nome: "Vale", imagem: VALE }));
  return { mapa, marcador: idDe(regras.acoes.criarMarcador(mapa, { x: 0.5, y: 0.5 })) };
}

describe("ligar e citar", () => {
  test("um Marcador se liga a um item da Biblioteca, que deixa de ser sugerido a ele", async () => {
    const { marcador } = await criarMarcador();
    const sugeridos = () =>
      regras.consultas.sugestoesParaMarcador(marcador, "gob").map(({ id }) => id);
    expect(sugeridos()).toEqual(["inimigo:goblin"]);
    expect(regras.acoes.ligarMarcador(marcador, "inimigo:goblin")).toEqual({ ok: true });
    expect(regras.consultas.marcador(marcador)?.marcador.links).toEqual(["inimigo:goblin"]);
    expect(sugeridos()).toEqual([]);

    expect(regras.acoes.desligarMarcador(marcador, "inimigo:goblin")).toEqual({ ok: true });
    expect(regras.consultas.marcador(marcador)?.marcador.links).toEqual([]);
    expect(regras.acoes.ligarMarcador(marcador, "inimigo:troll")).toMatchObject({
      ok: false,
      erro: { codigo: "item-nao-encontrado" },
    });
  });

  test("os textos e Marcadores que citam o item são citações dele", async () => {
    const vila = criarNota("Vila", citando("inimigo:goblin"));
    const { mapa, marcador } = await criarMarcador();
    regras.acoes.ligarMarcador(marcador, "inimigo:goblin");
    expect(regras.consultas.citacoes("inimigo:goblin")).toMatchObject([
      { tipo: "mapa", id: mapa, marcador: { id: marcador } },
      { tipo: "nota", id: vila },
    ]);

    regras.acoes.excluir(vila);
    expect(regras.consultas.citacoes("inimigo:goblin")).toHaveLength(1);
  });

  test("um item da Biblioteca não vai para a Lixeira", () => {
    criarNota("Vila", citando("inimigo:goblin"));
    expect(regras.acoes.excluir("inimigo:goblin")).toMatchObject({
      ok: false,
      erro: { codigo: "item-nao-encontrado" },
    });
    expect(regras.consultas.lixeira()).toEqual([]);
    expect(regras.consultas.itemDaBiblioteca("inimigo:goblin")).not.toBeNull();
  });
});

describe("resumo", () => {
  test("de um Inimigo, traz CA, PV, deslocamento, o que ele faz em combate e o texto", () => {
    expect(regras.consultas.resumo("inimigo:goblin")).toMatchObject({
      nome: "Goblin",
      detalhe: "Inimigo, ND 1/4",
      dados: [
        { rotulo: "CA", valor: "15 (armadura de couro, escudo)" },
        { rotulo: "PV", valor: "7 (2d6)" },
        { rotulo: "Deslocamento", valor: "9 m" },
      ],
      imagem: null,
      secoes: [{ titulo: "Ações", itens: [{ nome: "Cimitarra", texto: [paragrafo("Corta.")] }] }],
      tituloDoTexto: "Descrição",
      texto: [paragrafo("Um texto.")],
    });
  });
  test("de uma magia, traz o mesmo que a tela dela, com a Referência e a licença", async () => {
    const magia = item("magia", "fire-bolt", "Raio de Fogo", {
      nivel: 0,
      escola: "evocacao",
      ritual: false,
      tempoDeConjuracao: "1 ação",
      alcance: "36 metros",
      componentes: { verbal: true, somatico: true },
      concentracao: false,
      duracao: "Instantânea",
      classes: ["wizard"],
    });
    const livro = pacote("magias", "Livro de Magias", "2014-08-19", [magia]);
    await importar({ ...livro, atribuicao: "Conteúdo sob CC-BY-4.0." });
    const { dados, descricao } = regras.consultas.itemDaBiblioteca("magia:fire-bolt")!;
    expect(regras.consultas.resumo("magia:fire-bolt")).toMatchObject({
      descricao: "Truque de evocação",
      dados: expect.arrayContaining([{ rotulo: "Alcance", valor: "36 metros" }]),
      secoes: [],
      texto: [paragrafo("Um texto.")],
      rodape: ["Referência: Livro de Magias, página 1", "Conteúdo sob CC-BY-4.0."],
    });
    expect(regras.consultas.resumo("magia:fire-bolt")).toMatchObject({ dados, descricao });
  });

  test("a linha abaixo do nome não repete o que o detalhe já diz", () => {
    expect(regras.consultas.resumo("talento:grappler")).toMatchObject({ detalhe: "Talento" });
    expect(regras.consultas.resumo("talento:grappler")).not.toHaveProperty("descricao");
  });

  test("de uma classe, lista as características pelo nome, sem o texto de cada uma", async () => {
    const caracteristica = (nome: string, nivel: number, outros: Objeto = {}) => ({
      nome,
      nivel,
      texto: [paragrafo("Um texto longo.")],
      ...outros,
    });
    const classe = item("classe", "barbarian", "Bárbaro", {
      dadoDeVida: 12,
      caracteristicas: [
        caracteristica("Fúria", 1),
        caracteristica("Aumento de Atributo", 4, { tambemEm: [8, 12] }),
      ],
    });
    const subclasse = item("subclasse", "berserker", "Berserker", {
      classe: "barbarian",
      caracteristicas: [caracteristica("Frenesi", 3)],
    });
    await importar(pacote("classes", "Livro de Classes", "2014-08-19", [classe, subclasse]));
    expect(regras.consultas.resumo("classe:barbarian")).toMatchObject({
      dados: expect.arrayContaining([
        { rotulo: "Dado de vida", valor: "1d12 por nível" },
        {
          rotulo: "Características",
          valor: "Fúria (1º nível), Aumento de Atributo (4º, 8º e 12º níveis)",
        },
      ]),
      secoes: [],
    });
    expect(regras.consultas.resumo("subclasse:berserker")).toMatchObject({
      dados: [
        { rotulo: "Classe", valor: "Bárbaro" },
        { rotulo: "Características", valor: "Frenesi (3º nível)" },
      ],
      secoes: [],
    });
  });
});

/** Como em outro computador, ao qual só a pasta da Campanha foi levada. */
async function abrirSemPacotes(): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  for (const arquivo of disco.arquivos("dados")) disco.remover("dados", arquivo);
  regras = await abrir();
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
}

describe("item ausente", () => {
  test("a Campanha abre, e o link diz o nome e o Pacote, até ele ser importado", async () => {
    const texto = citando("inimigo:goblin");
    const vila = criarNota("Vila", texto);
    await abrirSemPacotes();

    expect(regras.consultas.nota(vila)?.texto).toEqual(texto);
    expect(regras.consultas.item("inimigo:goblin")).toBeNull();
    expect(regras.consultas.resumo("inimigo:goblin")).toBeNull();
    expect(regras.consultas.nomeDoLink("inimigo:goblin")).toBe(
      "Goblin (ausente: Pacote “Livro dos Monstros”)",
    );
    expect(regras.consultas.avisoDoLink("inimigo:goblin")?.situacao).toBe("ausente");
    expect(aviso("inimigo:goblin")).toBe(
      "“Goblin” não está na Biblioteca deste computador. Ele vem do Pacote “Livro dos Monstros”: importe-o, e o link volta a funcionar.",
    );

    await importar(monstros);
    expect(regras.consultas.nomeDoLink("inimigo:goblin")).toBe("Goblin");
    expect(aviso("inimigo:goblin")).toBeNull();
    expect(regras.consultas.resumo("inimigo:goblin")).toMatchObject({ nome: "Goblin" });
  });
  test("de Conteúdo próprio diz isso, no lugar do Pacote", async () => {
    const id = idDe(regras.acoes.duplicarNaBiblioteca("inimigo:goblin"));
    criarNota("Vila", citando(id));
    await abrirSemPacotes();
    expect(regras.consultas.nomeDoLink(id)).toBe("Goblin (cópia) (ausente: Conteúdo próprio)");
    expect(aviso(id)).toBe(
      "“Goblin (cópia)” é Conteúdo próprio e não está na Biblioteca deste computador. Se ele voltar, o link volta a funcionar.",
    );
  });

  test("no texto copiado para fora, fica só o nome", async () => {
    criarNota("Vila", citando("inimigo:goblin"));
    await abrirSemPacotes();
    expect(regras.consultas.textoPuro(citando("inimigo:goblin"))).toBe("Goblin");
    expect(regras.consultas.textoSemLinks(citando("inimigo:goblin"))).toEqual([paragrafo("Goblin")]);
  });

  test("se nada foi gravado sobre ele, aparece a chave, e não que foi excluído", () => {
    const [magia, proprio] = ["magia:wish", "magia:proprio-x"];
    expect(regras.consultas.nomeDoLink(magia!)).toBe("wish (ausente da Biblioteca)");
    expect(aviso(magia!)).toBe(
      "“wish” não está na Biblioteca deste computador. Se ele voltar, o link volta a funcionar.",
    );
    expect(regras.consultas.nomeDoLink(proprio!)).toBe("proprio-x (ausente: Conteúdo próprio)");
    for (const id of ["sumiu", "magia:", "tesouro:x", ""]) {
      expect(regras.consultas.nomeDoLink(id)).toBe("item excluído");
      expect(regras.consultas.avisoDoLink(id)?.situacao).toBe("excluido");
      expect(aviso(id)).toContain("Lixeira");
    }
  });

  test("se o Pacote está aqui, mas não traz mais o item, o aviso não manda importá-lo", async () => {
    criarNota("Vila", citando("inimigo:goblin"));
    await importar({ ...monstros, itens: [inimigo("orc", "Orc")] });
    expect(regras.consultas.nomeDoLink("inimigo:goblin")).toBe(
      "Goblin (ausente: Pacote “Livro dos Monstros”)",
    );
    expect(aviso("inimigo:goblin")).toBe(
      "“Goblin” não está na Biblioteca deste computador. O Pacote “Livro dos Monstros” importado aqui não traz este item. Se ele voltar, o link volta a funcionar.",
    );
  });

  test("continua citado, e sair da Lixeira ou mudar a Nota não faz esquecer o nome", async () => {
    const vila = criarNota("Vila", citando("inimigo:goblin"));
    const poco = criarNota("Poço", citando("inimigo:goblin"));
    regras.acoes.excluir(vila);
    regras.acoes.alterarNota(poco, { texto: [] });
    await abrirSemPacotes();
    regras.acoes.restaurar(vila);
    regras.acoes.alterarNota(vila, { titulo: "Vila de Barovia" });
    await abrirSemPacotes();
    expect(regras.consultas.nomeDoLink("inimigo:goblin")).toContain("Livro dos Monstros");
    expect(regras.consultas.citacoes("inimigo:goblin")).toMatchObject([{ id: vila }]);
  });

  test("um link ausente levado de uma Nota a um Marcador continua com o nome", async () => {
    const vila = criarNota("Vila", citando("inimigo:goblin"));
    const { marcador } = await criarMarcador();
    await abrirSemPacotes();
    regras.acoes.alterarNota(vila, { texto: [] });
    await regras.acoes.salvarPendencias();
    regras.acoes.alterarMarcador(marcador, { anotacoes: citando("inimigo:goblin") });
    await abrirSemPacotes();
    expect(regras.consultas.nomeDoLink("inimigo:goblin")).toContain("Livro dos Monstros");
  });

  test("pode ser retirado de um Marcador", async () => {
    const { marcador } = await criarMarcador();
    regras.acoes.ligarMarcador(marcador, "inimigo:goblin");
    await abrirSemPacotes();
    expect(regras.consultas.nomeDoLink("inimigo:goblin")).toContain("Livro dos Monstros");
    expect(regras.acoes.desligarMarcador(marcador, "inimigo:goblin")).toEqual({ ok: true });
    expect(regras.consultas.marcador(marcador)?.marcador.links).toEqual([]);
  });
});

test("o arquivo guarda cada item citado uma vez, só enquanto há um link para ele", async () => {
  const citados = async () => {
    await regras.acoes.salvarPendencias();
    return JSON.parse(disco.conteudo(PASTA, "notas.json")!).citados;
  };
  const vila = criarNota("Vila", citando("inimigo:goblin", "talento:grappler", "inimigo:goblin"));
  criarNota("Poço", citando("inimigo:goblin", vila));
  expect(await citados()).toEqual([
    {
      id: "inimigo:goblin",
      nome: "Goblin",
      pacote: { id: "monstros", nome: "Livro dos Monstros" },
    },
    { id: "talento:grappler", nome: "Agarrador", pacote: { id: "srd-5-1", nome: "SRD 5.1" } },
  ]);
  regras.acoes.alterarNota(vila, { texto: [] });
  expect((await citados()).map(({ id }: Objeto) => id)).toEqual(["inimigo:goblin"]);
});

test("se outro livro passa a prevalecer, o link leva à versão dele", async () => {
  const vila = criarNota("Vila", citando("inimigo:goblin"));
  const novo = inimigo("goblin", "Goblin revisto", { ca: { valor: 13 } });
  await importar(pacote("novo", "Livro Novo", "2016-11-15", [novo]));
  expect(regras.consultas.nomeDoLink("inimigo:goblin")).toBe("Goblin revisto");
  expect(regras.consultas.resumo("inimigo:goblin")).toMatchObject({
    dados: expect.arrayContaining([{ rotulo: "CA", valor: "13" }]),
    rodape: ["Referência: Livro Novo, página 1"],
  });

  regras.acoes.alterarNota(vila, { titulo: "Vila de Barovia" });
  await abrirSemPacotes();
  expect(regras.consultas.nomeDoLink("inimigo:goblin")).toBe(
    "Goblin revisto (ausente: Pacote “Livro Novo”)",
  );
});

describe("o que está gravado sobre o item acompanha a Biblioteca, sem ninguém mexer no texto", () => {
  const novo = pacote("novo", "Livro Novo", "2016-11-15", [inimigo("goblin", "Goblin revisto")]);

  test("com a Campanha aberta, ao importar um Pacote ou mudar o Conteúdo próprio", async () => {
    const proprio = idDe(regras.acoes.duplicarNaBiblioteca("inimigo:goblin"));
    criarNota("Vila", citando("inimigo:goblin", proprio));
    await importar(novo);
    const rascunho = regras.consultas.rascunhoDoItem(proprio)!;
    regras.acoes.alterarNaBiblioteca(proprio, { ...rascunho, nome: "Chefe" });
    await abrirSemPacotes();
    expect(regras.consultas.nomeDoLink("inimigo:goblin")).toBe(
      "Goblin revisto (ausente: Pacote “Livro Novo”)",
    );
    expect(regras.consultas.nomeDoLink(proprio)).toBe("Chefe (ausente: Conteúdo próprio)");
  });

  test("com a Campanha fechada, ao abri-la", async () => {
    const vila = criarNota("Vila", citando("inimigo:goblin"));
    regras.acoes.excluir(vila);
    await regras.acoes.fecharCampanha();
    await importar(novo);
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
    await abrirSemPacotes();
    expect(regras.consultas.nomeDoLink("inimigo:goblin")).toContain("Livro Novo");
  });

  test("sem mudança no que está gravado, abrir a Campanha não grava nada", async () => {
    criarNota("Vila", citando("inimigo:goblin"));
    await abrirSemPacotes();
    const antes = disco.conteudo(PASTA, "notas.json");
    const gravadas = () => disco.gravacoes.filter(({ caminho }) => caminho === "notas.json").length;
    const quantas = gravadas();
    await importar(monstros);
    await regras.acoes.salvarPendencias();
    expect(gravadas()).toBe(quantas);
    expect(disco.conteudo(PASTA, "notas.json")).toBe(antes);
  });
});

test.each([[{}], [[null]], [[{ id: "inimigo:goblin" }]], [[{ id: "a", nome: "b", pacote: "c" }]]])(
  "um arquivo com a lista de itens citados inválida (%j) é dado como danificado",
  async (citados) => {
    await regras.acoes.fecharCampanha();
    const notas = JSON.stringify({ versaoDoFormato: 4, notas: [], lixeira: [], citados });
    disco.colocar(PASTA, "notas.json", notas);
    expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado" },
    });
  },
);

describe("arquivos de antes dos links para a Biblioteca", () => {
  const texto = [paragrafo("Antigo.")];
  const antigo = (versaoDoFormato: number, campo: string, itens: unknown[], excluidos: unknown[] = []) =>
    JSON.stringify({
      versaoDoFormato,
      [campo]: itens,
      lixeira: excluidos.map((item) => ({ excluidoEm: "2026-01-02T10:00:00.000Z", item })),
    });

  test("abrem sem perder nada, também a Ficha simples de um NPC", async () => {
    const npc = idDe(
      regras.acoes.criarPersonagem({
        tipo: "npc",
        nome: "Grak",
        ficha: { tipo: "simples", inimigo: "inimigo:goblin" },
      }),
    );
    regras.acoes.alterarEstado(npc, { pvAtuais: 3 });
    const personagem = regras.consultas.personagem(npc)!;
    const excluido = { ...personagem, id: "izek", nome: "Izek" };
    const { mapa: idDoMapa, marcador } = await criarMarcador();
    regras.acoes.ligarMarcador(marcador, npc);
    const mapa = regras.consultas.mapa(idDoMapa)!;
    const nota = { id: "n", titulo: "Vila", texto, etiquetas: ["local"], imagem: null };
    await regras.acoes.fecharCampanha();
    disco.colocar(PASTA, "notas.json", antigo(3, "notas", [nota]));
    disco.colocar(PASTA, "personagens.json", antigo(4, "personagens", [personagem], [excluido]));
    disco.colocar(PASTA, "mapas.json", antigo(4, "mapas", [mapa]));

    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
    expect(regras.consultas.notas()).toEqual([nota]);
    expect(regras.consultas.personagens()).toEqual([personagem]);
    expect(regras.consultas.mapas()).toEqual([mapa]);
    expect(regras.acoes.restaurar("izek")).toEqual({ ok: true });
    expect(regras.consultas.personagem("izek")).toEqual(excluido);
  });
});
