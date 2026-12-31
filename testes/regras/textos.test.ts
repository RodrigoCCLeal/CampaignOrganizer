import { beforeEach, describe, expect, test } from "vitest";
import { textoSimples, type ModuloDeRegras, type TextoFormatado } from "../../src/regras";
import { abrirApp, ArmazenamentoEmMemoria } from "./apoio";

const PASTA = "D:\\Mesas\\Barovia";

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  regras = await abrirApp(disco);
  await regras.acoes.criarCampanha({
    nome: "Barovia",
    sistema: "dnd5e-2014",
    evolucao: "marco",
    pasta: PASTA,
  });
});

function criarNota(titulo: string, texto: TextoFormatado = []): string {
  const criacao = regras.acoes.criarNota({ titulo, texto });
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

function criarPersonagem(nome: string, anotacoes: TextoFormatado = []): string {
  const criacao = regras.acoes.criarPersonagem({ tipo: "npc", nome, anotacoes });
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

/** Um parágrafo com um link no meio. */
function citando(...ids: string[]): TextoFormatado {
  return [{ tipo: "paragrafo", trechos: [{ texto: "Ver " }, ...ids.map((link) => ({ link }))] }];
}

async function reabrir(): Promise<ModuloDeRegras> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  const outroUso = await abrirApp(disco);
  expect(await outroUso.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
  return outroUso;
}

describe("guardar o texto formatado", () => {
  test("títulos, listas, negrito e links são os mesmos ao reabrir", async () => {
    const ireena = criarPersonagem("Ireena");
    const texto: TextoFormatado = [
      { tipo: "titulo", trechos: [{ texto: "Vila de Barovia" }] },
      { tipo: "paragrafo", trechos: [{ texto: "Aqui mora " }, { link: ireena, negrito: true }] },
      { tipo: "paragrafo", trechos: [] },
      { tipo: "lista", trechos: [{ texto: "Taverna", negrito: true }, { texto: " <b>**cara**</b>" }] },
    ];
    const nota = criarNota("Vila", texto);
    const personagem = criarPersonagem("Ismark", texto);

    const { consultas } = await reabrir();
    expect(consultas.nota(nota)?.texto).toEqual(texto);
    expect(consultas.personagem(personagem)?.anotacoes).toEqual(texto);
  });

  test("texto escrito antes da formatação abre com cada linha e cada caractere", async () => {
    const antigo = "# Vila\n\n  - **não** é @lista\t<b>x</b> \\ \"y\" \r\nfim\n";
    const esperado: TextoFormatado = [
      { tipo: "paragrafo", trechos: [{ texto: "# Vila" }] },
      { tipo: "paragrafo", trechos: [] },
      { tipo: "paragrafo", trechos: [{ texto: '  - **não** é @lista\t<b>x</b> \\ "y" ' }] },
      { tipo: "paragrafo", trechos: [{ texto: "fim" }] },
      { tipo: "paragrafo", trechos: [] },
    ];
    const nota = { id: "n", titulo: "Vila", texto: antigo, etiquetas: ["local"], imagem: "imagens/a.png" };
    const vazia = { ...nota, id: "v", titulo: "Vazia", texto: "" };
    const personagem = { id: "p", tipo: "pc", nome: "Ezmo", anotacoes: antigo, imagem: null };
    disco.colocar(PASTA, "notas.json", JSON.stringify({ versaoDoFormato: 1, notas: [nota, vazia] }));
    disco.colocar(
      PASTA,
      "personagens.json",
      JSON.stringify({ versaoDoFormato: 1, personagens: [personagem] }),
    );

    regras = await reabrir();
    expect(regras.consultas.nota("n")).toEqual({ ...nota, texto: esperado });
    expect(regras.consultas.nota("v")?.texto).toEqual([]);
    expect(regras.consultas.personagem("p")).toEqual({
      ...personagem,
      anotacoes: esperado,
      tipoDeFicha: "completa",
      fichaSimples: null,
      fichaCompleta: null,
      inventario: { itens: [], moedas: { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 } },
      ajusteDePrecos: 0,
      xp: null,
    });

    // Depois de uma mudança, o arquivo passa ao formato novo e continua abrindo igual.
    regras.acoes.alterarNota("n", { titulo: "Barovia" });
    regras.acoes.alterarPersonagem("p", { nome: "Ezmo II" });
    const { consultas } = await reabrir();
    expect(consultas.nota("n")).toEqual({ ...nota, titulo: "Barovia", texto: esperado });
    expect(consultas.personagem("p")?.anotacoes).toEqual(esperado);
  });

  test.each([
    ["que não é uma lista", "texto"],
    ["com um bloco desconhecido", [{ tipo: "tabela", trechos: [] }]],
    ["com um trecho sem texto nem link", [{ tipo: "paragrafo", trechos: [{}] }]],
    ["com um link que não é identificador", [{ tipo: "paragrafo", trechos: [{ link: 1 }] }]],
  ])("um arquivo com um texto %s é dado como danificado", async (_caso, texto) => {
    const nota = { id: "n", titulo: "Vila", texto, etiquetas: [], imagem: null };
    disco.colocar(PASTA, "notas.json", JSON.stringify({ versaoDoFormato: 2, notas: [nota] }));
    const outroUso = await abrirApp(disco);
    expect(await outroUso.acoes.abrirCampanha(PASTA)).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado", mensagem: expect.stringContaining("notas.json") },
    });
  });

  test("texto simples vira um parágrafo por linha", () => {
    expect(textoSimples("a\r\nb")).toEqual([
      { tipo: "paragrafo", trechos: [{ texto: "a" }] },
      { tipo: "paragrafo", trechos: [{ texto: "b" }] },
    ]);
  });
});

describe("links", () => {
  test("o link mostra o nome atual do item, sem mudar o texto", () => {
    const ireena = criarPersonagem("Ireena");
    const vila = criarNota("Vila");
    const texto = citando(ireena, vila);
    const diario = criarNota("Diário", texto);
    expect(regras.consultas.item(ireena)).toEqual({
      tipo: "personagem",
      id: ireena,
      nome: "Ireena",
    });

    regras.acoes.alterarPersonagem(ireena, { nome: "Ireena Kolyana" });
    regras.acoes.alterarNota(vila, { titulo: "Vila de Barovia" });
    expect(regras.consultas.nomeDoLink(ireena)).toBe("Ireena Kolyana");
    expect(regras.consultas.item(vila)).toEqual({ tipo: "nota", id: vila, nome: "Vila de Barovia" });
    expect(regras.consultas.nota(diario)?.texto).toEqual(texto);
  });

  test("um link para um item que não existe continua no texto", async () => {
    const texto = citando("sumiu");
    const diario = criarNota("Diário", texto);
    expect(regras.consultas.item("sumiu")).toBeNull();
    expect(regras.consultas.nomeDoLink("sumiu")).toBe("item excluído");

    const { consultas } = await reabrir();
    expect(consultas.nota(diario)?.texto).toEqual(texto);
    expect(consultas.item("sumiu")).toBeNull();
  });
});

describe("sugestões de link", () => {
  const nomes = (busca: string) =>
    regras.consultas.sugestoesDeLink(busca).map(({ nome }) => nome);

  test("acham itens de qualquer tipo por uma parte do nome, sem maiúsculas nem acentos", () => {
    const erica = criarPersonagem("Érica");
    const ameRica = criarNota("Américas");
    criarNota("Vila");
    expect(regras.consultas.sugestoesDeLink("ERIC")).toEqual([
      { tipo: "personagem", id: erica, nome: "Érica" },
      { tipo: "nota", id: ameRica, nome: "Américas" },
    ]);
    expect(nomes("nada disso")).toEqual([]);
  });

  test("trazem primeiro o nome que começa pelo procurado, depois as palavras que começam por ele", () => {
    criarNota("A tormenta");
    criarNota("Aldeia do Mentor");
    criarPersonagem("Mentor");
    criarNota("Mensagem");
    expect(nomes("men")).toEqual(["Mensagem", "Mentor", "Aldeia do Mentor", "A tormenta"]);
  });

  test("sem nada digitado, vêm em ordem alfabética, e são poucas de cada vez", () => {
    expect(nomes("")).toEqual([]);
    for (let numero = 12; numero > 0; numero--) criarNota(`Sessão ${numero}`);
    criarPersonagem("Arabelle");
    expect(nomes("")).toEqual([
      "Arabelle",
      "Sessão 1",
      "Sessão 2",
      "Sessão 3",
      "Sessão 4",
      "Sessão 5",
      "Sessão 6",
      "Sessão 7",
    ]);
  });
});

describe("citações", () => {
  test("cada item lista uma vez quem o cita, em ordem alfabética, com o nome atual", () => {
    const strahd = criarPersonagem("Strahd");
    const vila = criarNota("Vila", citando(strahd, strahd));
    const ismark = criarPersonagem("Ismark", citando(strahd, vila));
    criarNota("Moinho");
    expect(regras.consultas.citacoes(strahd)).toEqual([
      { tipo: "personagem", id: ismark, nome: "Ismark" },
      { tipo: "nota", id: vila, nome: "Vila" },
    ]);
    expect(regras.consultas.citacoes(vila)).toEqual([
      { tipo: "personagem", id: ismark, nome: "Ismark" },
    ]);
    expect(regras.consultas.citacoes(ismark)).toEqual([]);

    regras.acoes.alterarPersonagem(ismark, { nome: "Zé" });
    expect(regras.consultas.citacoes(strahd).map(({ nome }) => nome)).toEqual(["Vila", "Zé"]);
  });

  test("acompanham os links: some um, some a citação", async () => {
    const strahd = criarPersonagem("Strahd");
    const vila = criarNota("Vila", citando(strahd));
    expect((await reabrir()).consultas.citacoes(strahd)).toMatchObject([{ id: vila }]);

    regras.acoes.alterarNota(vila, { texto: textoSimples("Strahd") });
    expect(regras.consultas.citacoes(strahd)).toEqual([]);
  });

  test("um item que cita a si mesmo não conta", () => {
    const vila = criarNota("Vila");
    regras.acoes.alterarNota(vila, { texto: citando(vila) });
    expect(regras.consultas.citacoes(vila)).toEqual([]);
  });

  test("a cópia de um Personagem cita os mesmos itens", () => {
    const strahd = criarPersonagem("Strahd");
    regras.acoes.duplicarPersonagem(criarPersonagem("Guarda", citando(strahd)));
    expect(regras.consultas.citacoes(strahd).map(({ nome }) => nome)).toEqual([
      "Guarda",
      "Guarda (cópia)",
    ]);
  });

  test("um item que não existe também tem quem o cite", () => {
    const vila = criarNota("Vila", citando("sumiu"));
    expect(regras.consultas.citacoes("sumiu")).toMatchObject([{ id: vila }]);
  });
});

describe("copiar para a área de transferência", () => {
  test("volta igual na mesma Campanha, mesmo com um link sem item", () => {
    const texto = citando(criarPersonagem("Strahd"), "sumiu");
    expect(regras.consultas.textoDaCopia(regras.consultas.copia(texto))).toEqual(texto);
  });

  test("não serve em outra Campanha, onde os links não existem", async () => {
    const copia = regras.consultas.copia(citando("a"));
    disco.criarPasta("D:\\Outra");
    await regras.acoes.criarCampanha({
      nome: "Phlan",
      sistema: "dnd5e-2014",
      evolucao: "xp",
      pasta: "D:\\Outra",
    });
    expect(regras.consultas.textoDaCopia(copia)).toBeNull();
  });

  test.each(["", "<b>x</b>", "{}", '{ "versaoDoFormato": 1, "texto": [{ "tipo": "x" }] }'])(
    "o que não é uma cópia do app é recusado: %s",
    (conteudo) => {
      expect(regras.consultas.textoDaCopia(conteudo)).toBeNull();
    },
  );
});

test("o texto puro tem uma linha por bloco e o nome atual dos itens", () => {
  const strahd = criarPersonagem("Strahd");
  const texto: TextoFormatado = [
    { tipo: "titulo", trechos: [{ texto: "Castelo" }] },
    { tipo: "lista", trechos: [{ texto: "Dono: ", negrito: true }, { link: strahd }] },
    { tipo: "paragrafo", trechos: [{ link: "sumiu" }, { texto: "fim" }] },
  ];
  expect(regras.consultas.textoPuro(texto)).toBe("Castelo\nDono: Strahd\nitem excluídofim");
});

test("sem os links, para um texto da Biblioteca, fica o nome de cada item e a formatação", () => {
  const strahd = criarPersonagem("Strahd");
  const texto: TextoFormatado = [
    { tipo: "lista", trechos: [{ texto: "Dono: " }, { link: strahd, negrito: true }] },
  ];
  expect(regras.consultas.textoSemLinks(texto)).toEqual([
    { tipo: "lista", trechos: [{ texto: "Dono: " }, { texto: "Strahd", negrito: true }] },
  ]);
});
