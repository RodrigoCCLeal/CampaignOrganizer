import { beforeEach, describe, expect, test } from "vitest";
import type { ModuloDeRegras, ResultadoDaCriacao } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, paragrafo } from "./apoio-da-biblioteca";

const PASTA = "D:\\Mesas\\Barovia";
const VALE = "C:\\Imagens\\Vale.png";
const feito = { ok: true };

const livro = JSON.stringify(
  pacote("livro", "Livro", "2014-09-30", [
    item("talento", "grappler", "Agarrador", {}),
  ]),
);

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;
/** Parado até o teste o mudar. */
let agora: string;

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  disco.colocarImagemNoComputador(VALE, "bytes do vale", { largura: 8000, altura: 6000 });
  as("20:00");
  await abrirApp();
  await criarCampanha(PASTA);
});

function as(hora: string): void {
  agora = `2026-01-10T${hora.length === 5 ? `${hora}:00` : hora}.000Z`;
}

async function abrirApp(pacotes: readonly string[] = [livro]): Promise<void> {
  regras = montarApp(disco, () => agora, pacotes);
  expect(await regras.acoes.iniciar()).toEqual(feito);
}

async function reabrir(pasta = PASTA): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual(feito);
  await abrirApp();
  expect(await regras.acoes.abrirCampanha(pasta)).toEqual(feito);
}

async function criarCampanha(pasta: string): Promise<void> {
  const nova = { nome: "Barovia", sistema: "dnd5e-2014", evolucao: "xp", pasta } as const;
  expect(await regras.acoes.criarCampanha(nova)).toEqual(feito);
}

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

const criarNota = (titulo: string) => idDe(regras.acoes.criarNota({ titulo }));
const criarPersonagem = (nome: string, tipo: "pc" | "npc" = "npc") =>
  idDe(regras.acoes.criarPersonagem({ tipo, nome }));
const nomes = () => regras.consultas.itensRecentes().map(({ nome }) => nome);

describe("itens recentes", () => {
  test("os abertos aparecem do último para o primeiro, sem repetição, com a hora", () => {
    const diario = criarNota("Diário");
    const ireena = criarPersonagem("Ireena");

    as("20:10");
    expect(regras.acoes.marcarComoAberto(diario)).toEqual(feito);
    as("20:20");
    expect(regras.acoes.marcarComoAberto(ireena)).toEqual(feito);
    as("20:30");
    expect(regras.acoes.marcarComoAberto(diario)).toEqual(feito);

    expect(regras.consultas.itensRecentes()).toEqual([
      { tipo: "nota", id: diario, nome: "Diário", em: "2026-01-10T20:30:00.000Z" },
      { tipo: "personagem", id: ireena, nome: "Ireena", em: "2026-01-10T20:20:00.000Z" },
    ]);
  });

  test("ao reabrir o app, cada Campanha tem os seus", async () => {
    const diario = criarNota("Diário");
    as("20:10");
    regras.acoes.marcarComoAberto(diario);

    disco.criarPasta("Outra");
    await criarCampanha("Outra");
    expect(nomes()).toEqual([]);
    const carta = criarNota("Carta");
    regras.acoes.marcarComoAberto(carta);
    expect(nomes()).toEqual(["Carta"]);

    as("21:00");
    await reabrir();
    expect(regras.consultas.itensRecentes()).toEqual([
      { tipo: "nota", id: diario, nome: "Diário", em: "2026-01-10T20:10:00.000Z" },
    ]);
    await reabrir("Outra");
    expect(nomes()).toEqual(["Carta"]);
  });

  test("criar e alterar um item de qualquer tipo também conta", async () => {
    const diario = criarNota("Diário");
    const ireena = criarPersonagem("Ireena");
    const vale = idDe(await regras.acoes.criarMapa({ nome: "Vale", imagem: VALE }));
    const lobos = idDe(regras.acoes.criarEncontro({ nome: "Lobos" }));
    expect(nomes()).toEqual(["Lobos", "Vale", "Ireena", "Diário"]);

    as("20:10");
    expect(regras.acoes.alterarNota(diario, { titulo: "Diário de Strahd" })).toEqual(feito);
    expect(regras.acoes.criarMarcador(vale, { x: 0.5, y: 0.5 }).ok).toBe(true);
    expect(regras.acoes.alterarPersonagem(ireena, { nome: "Ireena Kolyana" })).toEqual(feito);
    expect(regras.acoes.alterarEncontro(lobos, { nome: "Lobos na estrada" })).toEqual(feito);
    expect(nomes()).toEqual(["Lobos na estrada", "Ireena Kolyana", "Vale", "Diário de Strahd"]);
    expect(regras.consultas.itensRecentes()[0]?.em).toBe("2026-01-10T20:10:00.000Z");
  });

  test("na Lixeira não aparece; restaurado, volta ao lugar que tinha; apagado de vez, some", async () => {
    const diario = criarNota("Diário");
    as("20:10");
    criarNota("Carta");
    as("20:20");
    expect(regras.acoes.excluir(diario)).toEqual(feito);
    expect(nomes()).toEqual(["Carta"]);

    await reabrir();
    expect(nomes()).toEqual(["Carta"]);
    expect(regras.acoes.restaurar(diario)).toEqual(feito);
    expect(nomes()).toEqual(["Carta", "Diário"]);

    regras.acoes.excluir(diario);
    expect(await regras.acoes.apagarDeVez(diario)).toMatchObject(feito);
    expect(nomes()).toEqual(["Carta"]);
  });

  test("um item da Biblioteca aberto na Campanha também aparece, enquanto existir", async () => {
    expect(regras.acoes.marcarComoAberto("talento:grappler")).toEqual(feito);
    expect(regras.consultas.itensRecentes()).toMatchObject([
      { tipo: "talento", nome: "Agarrador", em: "2026-01-10T20:00:00.000Z" },
    ]);

    await regras.acoes.salvarPendencias();
    await abrirApp([]);
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
    expect(nomes()).toEqual([]);
  });

  test("cadastrar, duplicar e alterar Conteúdo próprio também conta", () => {
    const emBranco = regras.consultas.rascunhoDaBiblioteca("talento");
    const rascunho = { ...emBranco, nome: "Atento", texto: [paragrafo("Nada o surpreende.")] };
    const atento = idDe(regras.acoes.cadastrarNaBiblioteca("talento", rascunho));
    const copia = idDe(regras.acoes.duplicarNaBiblioteca("talento:grappler"));
    expect(regras.consultas.itensRecentes().map(({ id }) => id)).toEqual([copia, atento]);

    as("21:00");
    const mudado = { ...regras.consultas.rascunhoDoItem(atento)!, nome: "Muito atento" };
    expect(regras.acoes.alterarNaBiblioteca(atento, mudado)).toEqual(feito);
    expect(regras.consultas.itensRecentes()[0]).toMatchObject({
      nome: "Muito atento",
      em: "2026-01-10T21:00:00.000Z",
    });
  });

  test("abrir o que não existe ou sem Campanha é recusado, sem guardar nada", async () => {
    const naoExiste = { ok: false, erro: { codigo: "item-nao-encontrado" } };
    expect(regras.acoes.marcarComoAberto("inexistente")).toMatchObject(naoExiste);
    const diario = criarNota("Diário");
    regras.acoes.excluir(diario);
    expect(regras.acoes.marcarComoAberto(diario)).toMatchObject(naoExiste);

    await regras.acoes.fecharCampanha();
    expect(regras.acoes.marcarComoAberto("talento:grappler")).toMatchObject({
      ok: false,
      erro: { codigo: "nenhuma-campanha-aberta" },
    });
    expect(regras.consultas.itensRecentes()).toEqual([]);
  });

  test("mostra 10, e guarda mais alguns para o lugar dos que forem excluídos", async () => {
    const ids = Array.from({ length: 40 }, (_, indice) => criarNota(`Nota ${indice + 1}`));
    expect(nomes()).toHaveLength(10);
    expect(nomes()[0]).toBe("Nota 40");

    for (const id of ids.slice(30)) regras.acoes.excluir(id);
    expect(nomes()[0]).toBe("Nota 30");
    expect(nomes()).toHaveLength(10);
    // Além de 30, o arquivo não cresce.
    for (const id of ids.slice(12, 30)) regras.acoes.excluir(id);
    expect(nomes()).toEqual(["Nota 12", "Nota 11"]);
  });

  test("guarda os das 10 últimas Campanhas em que houve algum", async () => {
    criarNota("Diário");
    for (let numero = 1; numero <= 10; numero++) {
      disco.criarPasta(`P${numero}`);
      await criarCampanha(`P${numero}`);
      criarNota(`Nota ${numero}`);
    }
    await reabrir("P1");
    expect(nomes()).toEqual(["Nota 1"]);
    await reabrir();
    expect(nomes()).toEqual([]);
  });

  test("mexer de novo no que já é o primeiro só grava a lista uma vez por minuto", async () => {
    const gravacoes = async () => {
      expect(await regras.acoes.salvarPendencias()).toEqual(feito);
      return disco.gravacoes.filter(({ caminho }) => caminho === "itens-recentes.json").length;
    };
    const hora = () => regras.consultas.itensRecentes()[0]?.em;
    const carta = criarNota("Carta");
    const diario = criarNota("Diário");
    const antes = await gravacoes();

    as("20:00:59");
    regras.acoes.marcarComoAberto(diario);
    regras.acoes.alterarNota(diario, { titulo: "Diário de Strahd" });
    expect(await gravacoes()).toBe(antes);

    as("20:01:00");
    regras.acoes.alterarNota(diario, { titulo: "Diário" });
    expect(await gravacoes()).toBe(antes + 1);
    expect(hora()).toBe("2026-01-10T20:01:00.000Z");

    // Outro item, na hora.
    regras.acoes.marcarComoAberto(carta);
    expect(nomes()).toEqual(["Carta", "Diário"]);
    expect(await gravacoes()).toBe(antes + 2);

    // O relógio do computador pode voltar.
    as("19:00");
    regras.acoes.marcarComoAberto(carta);
    expect(hora()).toBe("2026-01-10T19:00:00.000Z");
  });

  test("o que uma ação do Combate muda na Ficha não conta; o que o Mestre muda nela, sim", () => {
    const aria = criarPersonagem("Aria", "pc");
    expect(regras.acoes.alterarFichaCompleta(aria, { fixados: { pv: 20 } })).toEqual(feito);
    criarNota("Diário");
    const novo = { encontro: null, pcs: [aria], npcs: [], inimigos: [] };
    expect(regras.acoes.iniciarCombate(novo)).toEqual(feito);
    as("20:10");

    const dano = { tipo: "dano", alvos: [{ participante: aria, valor: 5 }] } as const;
    expect(regras.acoes.aplicarNoCombate(dano)).toEqual(feito);
    expect(regras.consultas.ficha(aria)?.estado.pvAtuais).toBe(15);
    expect(nomes()).toEqual(["Diário", "Aria"]);
    expect(regras.acoes.desfazerNoCombate()).toMatchObject(feito);
    expect(nomes()).toEqual(["Diário", "Aria"]);

    expect(regras.acoes.receberDano(aria, 3)).toEqual(feito);
    expect(nomes()).toEqual(["Aria", "Diário"]);
  });
});

describe("lista de itens recentes com problemas", () => {
  test.each([
    ["cortada no meio", "{ cortado"],
    ["sem as Campanhas", '{ "versaoDoFormato": 1 }'],
    ["sem os itens", '{ "versaoDoFormato": 1, "campanhas": [{ "campanha": "x" }] }'],
    [
      "com uma data impossível",
      '{ "versaoDoFormato": 1, "campanhas": [{ "campanha": "x", "itens": [{ "id": "a", "em": "ontem" }] }] }',
    ],
    [
      "com um item repetido",
      `{ "versaoDoFormato": 1, "campanhas": [{ "campanha": "x", "itens": [
        { "id": "a", "em": "2026-01-10T20:00:00.000Z" }, { "id": "a", "em": "2026-01-10T19:00:00.000Z" }
      ] }] }`,
    ],
  ])("danificada (%s): avisa, guarda uma cópia, e a Campanha abre", async (_caso, conteudo) => {
    criarNota("Diário");
    await regras.acoes.salvarPendencias();
    disco.colocar("dados", "itens-recentes.json", conteudo);

    regras = montarApp(disco, () => agora);
    expect(await regras.acoes.iniciar()).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado", mensagem: expect.stringContaining("itens recentes") },
    });
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
    expect(regras.consultas.notas()).toHaveLength(1);
    expect(nomes()).toEqual([]);

    criarNota("Carta");
    await reabrir();
    expect(nomes()).toEqual(["Carta"]);
    expect(disco.conteudo("dados", "itens-recentes-danificado.json")).toBe(conteudo);
  });

  test.each([
    ["ilegível no momento", () => disco.impedirLeitura("itens-recentes.json")],
    [
      "de uma versão mais nova",
      () => disco.colocar("dados", "itens-recentes.json", '{ "versaoDoFormato": 999 }'),
    ],
  ])("%s: avisa e não a substitui, e a Campanha abre", async (_caso, preparar) => {
    criarNota("Diário");
    await regras.acoes.salvarPendencias();
    preparar();
    const antes = disco.conteudo("dados", "itens-recentes.json");

    regras = montarApp(disco, () => agora);
    expect(await regras.acoes.iniciar()).toMatchObject({
      ok: false,
      erro: { mensagem: expect.stringContaining("itens recentes") },
    });
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
    criarNota("Carta");
    expect(await regras.acoes.salvarPendencias()).toEqual(feito);
    expect(nomes()).toEqual(["Carta"]);
    expect(disco.conteudo("dados", "itens-recentes.json")).toBe(antes);
  });

  test("falha ao gravá-la não impede mudar, fechar nem abrir a Campanha", async () => {
    disco.trancar("itens-recentes.json");
    criarNota("Diário");
    expect(await regras.acoes.fecharCampanha()).toEqual(feito);
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual(feito);
    expect(regras.consultas.notas()).toHaveLength(1);
  });
});

describe("itens recentes e os arquivos da Campanha", () => {
  const ZIP = "D:\\Barovia.zip";

  test("abrir um item não grava nada na pasta da Campanha nem pede outra cópia de segurança", async () => {
    const diario = criarNota("Diário");
    const ireena = criarPersonagem("Ireena");
    await reabrir();
    const daCampanha = () =>
      disco.arquivos(PASTA).map((arquivo) => [arquivo, disco.conteudo(PASTA, arquivo)]);
    const antes = daCampanha();
    const gravadas = disco.gravacoes.length;

    regras.acoes.marcarComoAberto(diario);
    regras.acoes.marcarComoAberto(ireena);
    await regras.acoes.salvarPendencias();
    expect(new Set(disco.gravacoes.slice(gravadas).map(({ caminho }) => caminho))).toEqual(
      new Set(["itens-recentes.json"]),
    );
    await reabrir();
    expect(daCampanha()).toEqual(antes);
  });

  test("ao restaurar uma cópia, some o que ela não tem e volta o que ela tem", async () => {
    criarNota("Diário");
    await reabrir();
    const listadas = await regras.acoes.listarCopias(PASTA);
    if (!listadas.ok) throw new Error(listadas.erro.mensagem);
    as("20:10");
    criarNota("Carta");
    expect(nomes()).toEqual(["Carta", "Diário"]);

    expect(await regras.acoes.restaurarCopia(PASTA, listadas.copias[0]!.id)).toEqual(feito);
    expect(nomes()).toEqual(["Diário"]);
  });

  test("não vão na Campanha exportada; a importada em outro computador começa sem nenhum", async () => {
    criarNota("Diário");
    expect(await regras.acoes.exportarCampanha(ZIP)).toMatchObject(feito);
    const entradas = disco.exportado(ZIP)!;
    expect(entradas.map(({ nome }) => nome).sort()).toEqual([
      "campanha.json",
      "exportacao.json",
      "notas.json",
    ]);

    disco = new ArmazenamentoEmMemoria();
    disco.criarPasta("Nova");
    disco.colocarExportado(ZIP, entradas);
    await abrirApp();
    const escolhas = { destino: { tipo: "nova", pasta: "Nova" } } as const;
    expect(await regras.acoes.importarCampanha(ZIP, escolhas)).toEqual(feito);
    expect(regras.consultas.notas()).toHaveLength(1);
    expect(nomes()).toEqual([]);
  });
});
