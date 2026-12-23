import { beforeEach, describe, expect, test } from "vitest";
import type {
  AchadoNaBusca,
  ModuloDeRegras,
  ResultadoDaCriacao,
  TextoFormatado,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, type Objeto } from "./apoio-da-biblioteca";
import { cadastrado, editar } from "./apoio-do-formulario";

const PASTA = "D:\\Mesas\\Barovia";
const VALE = "C:\\Imagens\\Vale.png";

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

const talento = (chave: string, nome: string, nomeOriginal = nome): Objeto => ({
  ...item("talento", chave, nome, {}),
  nomeOriginal,
});

const srd = pacote("srd-5-1", "SRD 5.1", "2023-01-27", [
  talento("grappler", "Agarrador", "Grappler"),
]);

/** Um novo uso do app, com o que estiver guardado no disco. */
async function abrir(): Promise<ModuloDeRegras> {
  const app = montarApp(disco, undefined, [JSON.stringify(srd)]);
  await app.acoes.iniciar();
  return app;
}

async function importar(dados: Objeto): Promise<void> {
  disco.colocarPacoteNoComputador("C:/livro.json", JSON.stringify(dados));
  expect(await regras.acoes.importarPacote("C:/livro.json")).toMatchObject({ ok: true });
}

const importarTalentos = (...itens: Objeto[]) =>
  importar(pacote("livro-a", "Livro A", "2014-08-19", itens));

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

const texto = (escrito: string): TextoFormatado => [
  { tipo: "paragrafo", trechos: [{ texto: escrito }] },
];

const criarNota = (titulo: string, escrito = "") =>
  idDe(regras.acoes.criarNota({ titulo, texto: escrito ? texto(escrito) : [] }));

const criarNpc = (nome: string) => idDe(regras.acoes.criarPersonagem({ tipo: "npc", nome }));

const criarMapa = async (nome: string) =>
  idDe(await regras.acoes.criarMapa({ nome, imagem: VALE }));

function criarMarcador(mapa: string, titulo: string, escrito = ""): string {
  const id = idDe(regras.acoes.criarMarcador(mapa, { x: 0.5, y: 0.5 }));
  regras.acoes.alterarMarcador(id, { titulo, anotacoes: escrito ? texto(escrito) : [] });
  return id;
}

const achar = (busca: string) => regras.consultas.buscaGeral(busca).achados;

/** O nome que o Mestre vê: o do Marcador, se o resultado for um. */
const nomeDe = (achado: AchadoNaBusca) =>
  ("marcador" in achado && achado.marcador?.titulo) || achado.nome;

const nomes = (busca: string) => achar(busca).map(nomeDe);

const distincoes = (busca: string) => achar(busca).map(({ distincao }) => distincao);

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  disco.colocarImagemNoComputador(VALE, "bytes do vale", { largura: 800, altura: 600 });
  regras = await abrir();
  await regras.acoes.criarCampanha({
    nome: "Barovia",
    sistema: "dnd5e-2014",
    evolucao: "marco",
    pasta: PASTA,
  });
});

describe("o que é encontrado", () => {
  test("uma Nota, um Personagem, um Mapa e um Encontro, com o tipo de cada um", async () => {
    const nota = criarNota("Torre velha");
    const personagem = criarNpc("Torreão");
    const mapa = await criarMapa("Torre do Mago");
    const encontro = idDe(regras.acoes.criarEncontro({ nome: "Torre em chamas" }));
    expect(achar("torre")).toHaveLength(4);
    expect(achar("torre")).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ tipo: "nota", id: nota, nome: "Torre velha" }),
        expect.objectContaining({ tipo: "personagem", id: personagem, nome: "Torreão" }),
        expect.objectContaining({ tipo: "mapa", id: mapa, nome: "Torre do Mago" }),
        expect.objectContaining({ tipo: "encontro", id: encontro, nome: "Torre em chamas" }),
      ]),
    );
  });

  test("um Marcador, com o Mapa a que pertence", async () => {
    const mapa = await criarMapa("Vale");
    const marcador = criarMarcador(mapa, "Ponte quebrada");
    expect(achar("ponte")).toMatchObject([
      { tipo: "mapa", id: mapa, nome: "Vale", marcador: { id: marcador, titulo: "Ponte quebrada" } },
    ]);
    expect(nomes("vale")).toEqual(["Vale"]);
  });

  test("um item da Biblioteca, pelo nome em português ou em inglês, sem diferenciar acentos", async () => {
    await importarTalentos(talento("lucky", "Sorte Mágica", "Lucky"));
    const achado = { tipo: "talento", id: "talento:lucky", nome: "Sorte Mágica", nomeOriginal: "Lucky" };
    for (const busca of ["magica", "MÁGICA", " sorte má", "luck"]) {
      expect(achar(busca)).toMatchObject([achado]);
    }
    criarNota("Ação no Pântano");
    expect(nomes("acao no pantano")).toEqual(["Ação no Pântano"]);
    expect(nomes("ação")).toEqual(["Ação no Pântano"]);
  });
});

describe("a ordem", () => {
  test("o nome igual, o começo do nome, o começo de uma palavra e, por fim, o meio dela", () => {
    for (const titulo of ["Bandoleiro", "Vila de Ando", "Andorinha", "Ando", "Meia-andorinha"]) {
      criarNota(titulo);
    }
    expect(nomes("ando")).toEqual([
      "Ando",
      "Andorinha",
      "Meia-andorinha",
      "Vila de Ando",
      "Bandoleiro",
    ]);
  });

  test("o que é da Campanha antes da Biblioteca só se os nomes estiverem igualmente perto", async () => {
    await importarTalentos(
      talento("sentinel", "Sentinela", "Sentinel"),
      talento("alert", "Alerta", "Sentinela do Norte"),
    );
    criarNota("Sentinela");
    criarNota("Sentinela da ponte");
    criarNota("A sentinela");
    expect(achar("sentinela").map(({ tipo, nome }) => `${tipo}: ${nome}`)).toEqual([
      "nota: Sentinela",
      "talento: Sentinela",
      "nota: Sentinela da ponte",
      "talento: Alerta",
      "nota: A sentinela",
    ]);
  });

  test("no resto, a alfabética, com os tipos da Campanha juntos", async () => {
    const mapa = await criarMapa("Porto Dourado");
    criarMarcador(mapa, "Porto Cinzento");
    criarNota("Porto 10");
    criarNota("Porto 9");
    criarNpc("Porto Álamo");
    regras.acoes.criarEncontro({ nome: "Porto Belo" });
    await importarTalentos(talento("b", "Porto B"), talento("a", "Porto A"));
    expect(nomes("porto")).toEqual([
      "Porto 9",
      "Porto 10",
      "Porto Álamo",
      "Porto Belo",
      "Porto Cinzento",
      "Porto Dourado",
      "Porto A",
      "Porto B",
    ]);
  });
});

describe("o que distingue um resultado", () => {
  test("cada tipo diz algo de seu, além do nome", async () => {
    await importar(pacote("livro-a", "Livro A", "2014-08-19", [talento("fog", "Bruma", "Fog")]));
    cadastrado(regras, "talento", { nome: "Bruma", texto: texto("Some na névoa.") });
    const mapa = await criarMapa("Bruma");
    criarMarcador(mapa, "Bruma");
    regras.acoes.criarNota({ titulo: "Bruma", etiquetas: ["lugar", "perigo"] });
    regras.acoes.criarPersonagem({ tipo: "pc", nome: "Bruma" });
    const lobo = criarNpc("Lobo");
    const encontro = idDe(regras.acoes.criarEncontro({ nome: "Bruma" }));
    regras.acoes.acrescentarAoEncontro(encontro, lobo);

    const vistos = achar("bruma").map((achado) => [
      "marcador" in achado ? `marcador em ${achado.nome}` : achado.tipo,
      achado.distincao,
    ]);
    expect(vistos).toHaveLength(7);
    expect(vistos).toEqual(
      expect.arrayContaining([
        ["nota", "lugar, perigo"],
        ["personagem", "PC"],
        ["mapa", "1 Marcador"],
        ["marcador em Bruma", ""],
        ["encontro", "Lobo"],
        ["talento", "Livro A"],
        ["talento", "Conteúdo próprio"],
      ]),
    );
  });
});

describe("resultados que pareceriam iguais", () => {
  test("mostram o começo do texto de cada um", async () => {
    criarNota("Taverna", "O dono é um espião.\nHá um porão.");
    criarNota("Taverna", "Fechada desde o inverno.");
    const mapa = await criarMapa("Vila");
    criarMarcador(mapa, "Porta", "Trancada.");
    criarMarcador(mapa, "Porta", "Emperrada.");
    expect(distincoes("taverna")).toEqual([
      "O dono é um espião. Há um porão.",
      "Fechada desde o inverno.",
    ]);
    expect(distincoes("porta")).toEqual(["Trancada.", "Emperrada."]);
  });

  test("um texto longo é cortado, e um link aparece com o nome do item", () => {
    const goblin = criarNpc("Gork");
    regras.acoes.criarNota({
      titulo: "Taverna",
      texto: [{ tipo: "paragrafo", trechos: [{ texto: "Aqui mora " }, { link: goblin }] }],
    });
    criarNota("Taverna", "palavra ".repeat(30));
    const [curta, longa] = distincoes("taverna");
    expect(curta).toBe("Aqui mora Gork");
    expect(longa).toMatch(/^palavra .*palavra…$/);
    expect(longa!.length).toBeLessThanOrEqual(80);
  });

  test("sem texto que os separe, dizem qual é qual", async () => {
    criarNpc("Guarda");
    criarNpc("Guarda");
    criarNota("Guarda");
    regras.acoes.criarPersonagem({ tipo: "pc", nome: "Guarda" });
    expect(achar("guarda").map(({ tipo, distincao }) => `${tipo}: ${distincao}`)).toEqual([
      "nota: ",
      "personagem: NPC · 1 de 2",
      "personagem: NPC · 2 de 2",
      "personagem: PC",
    ]);
  });

  test("Marcadores de Mapas diferentes já se distinguem pelo Mapa", async () => {
    criarMarcador(await criarMapa("Vila"), "Porta", "Trancada.");
    criarMarcador(await criarMapa("Torre"), "Porta", "Trancada.");
    expect(distincoes("porta")).toEqual(["", ""]);
    criarMarcador(await criarMapa("Torre"), "Porta", "Trancada.");
    expect(distincoes("porta").sort()).toEqual(["", "Trancada. · 1 de 2", "Trancada. · 2 de 2"]);
  });

  test("na Biblioteca, valem a descrição e o texto do item", () => {
    cadastrado(regras, "talento", { nome: "Bruma", texto: texto("Some na névoa.") });
    cadastrado(regras, "talento", { nome: "Bruma", texto: texto("Anda na névoa.") });
    expect(distincoes("bruma")).toEqual([
      "Conteúdo próprio · Some na névoa.",
      "Conteúdo próprio · Anda na névoa.",
    ]);
  });
});

describe("muitos resultados", () => {
  test("só os 50 primeiros aparecem, com o total", async () => {
    await importarTalentos(
      ...Array.from({ length: 60 }, (_, n) => talento(`troll-${n}`, `Troll ${n}`)),
    );
    criarNota("Ponte do Troll");
    const { achados, total } = regras.consultas.buscaGeral("troll");
    expect(total).toBe(61);
    expect(achados).toHaveLength(50);
    expect(achados.at(-1)).toMatchObject({ nome: "Troll 49" });
    expect(regras.consultas.buscaGeral("ponte do troll")).toMatchObject({ total: 1 });
  });

  test("a contagem dos que são iguais inclui os que não aparecem", () => {
    for (let numero = 1; numero <= 52; numero++) criarNpc("Guarda");
    expect(distincoes("guarda")[0]).toBe("NPC · 1 de 52");
    expect(distincoes("guarda").at(-1)).toBe("NPC · 50 de 52");
  });

  test("sem nada digitado, nenhum", () => {
    criarNota("Vila");
    for (const busca of ["", "   "]) {
      expect(regras.consultas.buscaGeral(busca)).toEqual({ achados: [], total: 0 });
    }
  });
});

describe("a busca acompanha as mudanças", () => {
  test("criar, mudar o nome, excluir, restaurar e apagar de vez", async () => {
    expect(nomes("torre")).toEqual([]);
    const nota = criarNota("Torre");
    const mapa = await criarMapa("Vila");
    const marcador = criarMarcador(mapa, "Torre norte");
    const npc = criarNpc("Torreão");
    expect(nomes("torre")).toEqual(["Torre", "Torre norte", "Torreão"]);

    regras.acoes.alterarNota(nota, { titulo: "Farol" });
    regras.acoes.alterarPersonagem(npc, { nome: "Faroleiro" });
    regras.acoes.alterarMarcador(marcador, { titulo: "Farol velho" });
    expect(nomes("torre")).toEqual([]);
    expect(nomes("farol")).toEqual(["Farol", "Farol velho", "Faroleiro"]);

    regras.acoes.excluir(npc);
    regras.acoes.excluir(mapa);
    expect(nomes("farol")).toEqual(["Farol"]);
    expect(nomes("vila")).toEqual([]);
    regras.acoes.restaurar(mapa);
    expect(nomes("farol")).toEqual(["Farol", "Farol velho"]);
    regras.acoes.excluirMarcador(marcador);
    regras.acoes.excluir(nota);
    await regras.acoes.apagarDeVez(nota);
    expect(nomes("farol")).toEqual([]);
  });

  test("um item em dois livros aparece uma vez, na versão em vigor", async () => {
    await importarTalentos(talento("lucky", "Sortudo", "Lucky"));
    expect(achar("sortudo")).toMatchObject([{ id: "talento:lucky", distincao: "Livro A" }]);
    await importar(
      pacote("livro-b", "Livro B", "2020-11-17", [talento("lucky", "Afortunado", "Lucky")]),
    );
    expect(nomes("sortudo")).toEqual([]);
    expect(achar("lucky")).toMatchObject([{ nome: "Afortunado", distincao: "Livro B" }]);
    // Reimportar sem o item o tira daquele livro.
    await importar(pacote("livro-b", "Livro B", "2020-11-17", [talento("alert", "Alerta")]));
    expect(achar("lucky")).toMatchObject([{ nome: "Sortudo", distincao: "Livro A" }]);
  });

  test("Conteúdo próprio novo ou com outro nome", () => {
    const { id } = cadastrado(regras, "talento", { nome: "Bruma", texto: texto("Névoa.") });
    expect(achar("bruma")).toMatchObject([{ id }]);
    editar(regras, id, (rascunho) => ({ ...rascunho, nome: "Neblina" }));
    expect(nomes("bruma")).toEqual([]);
    expect(achar("neblina")).toMatchObject([{ id }]);
  });

  test("reaberto o aplicativo, sem Campanha só há a Biblioteca; com ela, tudo volta", async () => {
    criarNota("Agarra-pé");
    expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
    regras = await abrir();
    expect(nomes("agarra")).toEqual(["Agarrador"]);
    await regras.acoes.abrirCampanha(PASTA);
    expect(nomes("agarra")).toEqual(["Agarra-pé", "Agarrador"]);
    await regras.acoes.fecharCampanha();
    expect(nomes("agarra")).toEqual(["Agarrador"]);
  });

  test("o que distingue um resultado acompanha os itens que ele cita", () => {
    const lobo = criarNpc("Lobo");
    for (const comeco of ["Fugiu de ", "Caçou "]) {
      const nota = criarNota("Rastro");
      regras.acoes.alterarNota(nota, {
        texto: [{ tipo: "paragrafo", trechos: [{ texto: comeco }, { link: lobo }] }],
      });
    }
    const encontro = idDe(regras.acoes.criarEncontro({ nome: "Covil" }));
    regras.acoes.acrescentarAoEncontro(encontro, lobo);
    expect(distincoes("rastro")).toEqual(["Fugiu de Lobo", "Caçou Lobo"]);
    expect(distincoes("covil")).toEqual(["Lobo"]);

    regras.acoes.alterarPersonagem(lobo, { nome: "Raposa" });
    expect(distincoes("rastro")).toEqual(["Fugiu de Raposa", "Caçou Raposa"]);
    expect(distincoes("covil")).toEqual(["Raposa"]);

    // Quem virou PC não é mais adversário.
    regras.acoes.alterarPersonagem(lobo, { tipo: "pc" });
    expect(distincoes("covil")).toEqual([""]);
  });
});
