import { beforeEach, describe, expect, test } from "vitest";
import type { CopiaDeSeguranca, ModuloDeRegras, ResultadoDaCriacao } from "../../src/regras";
import { abrirApp, ArmazenamentoEmMemoria } from "./apoio";

const PASTA = "D:\\Mesas\\Barovia";
const OUTRA_PASTA = "D:\\Mesas\\Phlan";
const VALE = "C:\\Imagens\\Vale.png";
const ARQUIVOS = [
  "campanha.json",
  "notas.json",
  "personagens.json",
  "mapas.json",
  "encontros.json",
  "combate.json",
  "inventario-do-grupo.json",
];

const barovia = {
  nome: "Barovia",
  sistema: "dnd5e-2014",
  evolucao: "marco",
  pasta: PASTA,
} as const;

let disco: ArmazenamentoEmMemoria;

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  disco.criarPasta(OUTRA_PASTA);
  disco.colocarImagemNoComputador(VALE, "bytes do vale", { largura: 8000, altura: 6000 });
  const regras = await abrirApp(disco);
  await regras.acoes.criarCampanha(barovia);
  await regras.acoes.salvarPendencias();
});

/** Abre o app e a Campanha em um dia de janeiro de 2026. */
async function abrirNoDia(dia: number): Promise<ModuloDeRegras> {
  const regras = await abrirApp(disco, dataDo(dia));
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
  return regras;
}

function dataDo(dia: number): string {
  return `2026-01-${String(dia).padStart(2, "0")}T20:00:00.000Z`;
}

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

function criarNota(regras: ModuloDeRegras, titulo: string): string {
  return idDe(regras.acoes.criarNota({ titulo }));
}

/** Abre no dia, acrescenta uma Nota e fecha: a próxima abertura encontra uma mudança. */
async function sessao(dia: number, titulo: string): Promise<void> {
  const regras = await abrirNoDia(dia);
  criarNota(regras, titulo);
  expect(await regras.acoes.fecharCampanha()).toEqual({ ok: true });
}

async function listar(regras: ModuloDeRegras, pasta = PASTA): Promise<readonly CopiaDeSeguranca[]> {
  const resultado = await regras.acoes.listarCopias(pasta);
  if (!resultado.ok) throw new Error(resultado.erro.mensagem);
  return resultado.copias;
}

function dias(copias: readonly CopiaDeSeguranca[]): number[] {
  return copias.map((copia) =>
    copia.problema === null ? new Date(copia.feitaEm).getUTCDate() : NaN,
  );
}

async function copiaDoDia(regras: ModuloDeRegras, dia: number): Promise<string> {
  const copias = await listar(regras);
  const achada = copias[dias(copias).indexOf(dia)];
  if (!achada) throw new Error(`Não há cópia do dia ${dia}.`);
  return achada.id;
}

async function restaurarDoDia(regras: ModuloDeRegras, dia: number) {
  return regras.acoes.restaurarCopia(PASTA, await copiaDoDia(regras, dia));
}

/** Os arquivos da Campanha, sem as cópias nem as imagens. */
function emDisco(): Record<string, string | undefined> {
  return Object.fromEntries(ARQUIVOS.map((nome) => [nome, disco.conteudo(PASTA, nome)]));
}

function titulos(regras: ModuloDeRegras): string[] {
  return regras.consultas.notas().map(({ titulo }) => titulo);
}

function copiasEmDisco(): string[] {
  return disco.arquivos(PASTA).filter((nome) => nome.startsWith("copias/"));
}

describe("cópia ao abrir", () => {
  test("a primeira abertura guarda uma cópia, com a data e um resumo do que há nela", async () => {
    await sessao(11, "Diário");
    const regras = await abrirNoDia(12);
    expect(await listar(regras)).toEqual([
      {
        id: expect.any(String),
        problema: null,
        feitaEm: dataDo(12),
        nome: "Barovia",
        notas: 1,
        personagens: 0,
        mapas: 0,
        encontros: 0,
      },
      expect.objectContaining({ feitaEm: dataDo(11), notas: 0 }),
    ]);
  });

  test("sem mudança desde a última, nenhuma cópia nova é feita", async () => {
    await abrirNoDia(11);
    const antes = disco.gravacoes.length;
    const regras = await abrirNoDia(12);
    expect(dias(await listar(regras))).toEqual([11]);
    const novas = disco.gravacoes.slice(antes).map(({ caminho }) => caminho);
    expect(novas.filter((caminho) => caminho.startsWith("copias/"))).toEqual([]);
  });

  test("uma mudança que foi desfeita não conta, porque vale o conteúdo", async () => {
    const regras = await abrirNoDia(11);
    regras.acoes.alterarCampanha({ nome: "Outro" });
    regras.acoes.alterarCampanha({ nome: "Barovia" });
    await regras.acoes.fecharCampanha();
    expect(dias(await listar(await abrirNoDia(12)))).toEqual([11]);
  });

  test("as gravações da sessão não fazem cópias", async () => {
    const regras = await abrirNoDia(11);
    for (const titulo of ["A", "B", "C"]) {
      criarNota(regras, titulo);
      await regras.acoes.salvarPendencias();
    }
    expect(dias(await listar(regras))).toEqual([11]);
  });

  test("a quarta cópia elimina a mais antiga", async () => {
    for (const dia of [11, 12, 13]) await sessao(dia, `Sessão ${dia}`);
    expect(dias(await listar(await abrirApp(disco)))).toEqual([13, 12, 11]);
    expect(dias(await listar(await abrirNoDia(14)))).toEqual([14, 13, 12]);
    expect(copiasEmDisco()).toHaveLength(3);
  });

  test("pedir a lista logo ao abrir, como faz a tela, já a mostra sem a que saiu", async () => {
    for (const dia of [11, 12, 13]) await sessao(dia, `Sessão ${dia}`);
    const regras = await abrirApp(disco, dataDo(14));
    let lista: ReturnType<typeof listar> | null = null;
    regras.observar(() => {
      if (regras.consultas.campanhaAberta()) lista ??= listar(regras);
    });
    await regras.acoes.abrirCampanha(PASTA);
    expect(dias(await lista!)).toEqual([14, 13, 12]);
  });

  test("a última da lista é a primeira a sair, também depois de restaurar", async () => {
    for (const dia of [11, 12]) await sessao(dia, `Sessão ${dia}`);
    const regras = await abrirNoDia(13);
    await restaurarDoDia(regras, 11);
    const ultima = (await listar(regras)).at(-1)!.id;
    criarNota(regras, "Nova");
    await regras.acoes.fecharCampanha();
    const depois = await listar(await abrirNoDia(14));
    expect(dias(depois)).toEqual([14, 11, 13]);
    expect(depois.map(({ id }) => id)).not.toContain(ultima);
  });

  test("vale a ordem em que foram feitas, mesmo que o relógio do computador volte", async () => {
    for (const dia of [21, 22, 23]) await sessao(dia, `Sessão ${dia}`);
    expect(dias(await listar(await abrirNoDia(5)))).toEqual([5, 23, 22]);
  });

  test("guarda os arquivos como estavam, também os de um formato antigo", async () => {
    const antigo = '{"versaoDoFormato":1,"notas":[]}';
    disco.colocar(PASTA, "notas.json", antigo);
    const antes = emDisco();
    const regras = await abrirNoDia(11);
    criarNota(regras, "Nova");
    await regras.acoes.salvarPendencias();
    expect(disco.conteudo(PASTA, "notas.json")).not.toBe(antigo);

    expect(await restaurarDoDia(regras, 11)).toEqual({ ok: true });
    expect(emDisco()).toEqual(antes);
  });

  test("criar uma Campanha onde sobraram cópias de outra é recusado", async () => {
    await abrirNoDia(11);
    for (const arquivo of ARQUIVOS) disco.remover(PASTA, arquivo);
    const regras = await abrirApp(disco);
    expect(await regras.acoes.criarCampanha({ ...barovia, nome: "Outra" })).toMatchObject({
      ok: false,
      erro: { codigo: "campanha-ja-existe", mensagem: expect.stringContaining("cópias") },
    });
    expect(disco.conteudo(PASTA, "campanha.json")).toBeUndefined();
    expect(dias(await listar(regras))).toEqual([11]);
  });
});

describe("cópia com problemas", () => {
  test("sem poder copiar, a Campanha abre e o Mestre é avisado", async () => {
    disco.falharAoGravar(PASTA, "disco-cheio");
    const regras = await abrirNoDia(11);
    expect(regras.consultas.campanhaAberta()?.nome).toBe("Barovia");
    expect(regras.consultas.avisoDaAbertura()).toMatchObject({
      tipo: "problema",
      mensagem: expect.stringContaining("cheio"),
    });
    await regras.acoes.fecharCampanha();
    expect(regras.consultas.avisoDaAbertura()).toBeNull();
  });

  test("a mais antiga só sai depois que a nova está completa", async () => {
    for (const dia of [11, 12, 13]) await sessao(dia, `Sessão ${dia}`);
    disco.falharNaMudanca(0, "uma vez");
    const regras = await abrirNoDia(14);
    disco.normalizarMudancas();
    expect(dias(await listar(regras))).toEqual([13, 12, 11]);
  });

  test("se a última cópia não puder ser lida, a Campanha abre com aviso e nenhuma sai", async () => {
    for (const dia of [11, 12, 13]) await sessao(dia, `Sessão ${dia}`);
    const ultima = `copias/${await copiaDoDia(await abrirApp(disco), 13)}.json`;
    disco.impedirLeitura(ultima);
    const regras = await abrirNoDia(14);
    expect(regras.consultas.avisoDaAbertura()).toMatchObject({ tipo: "problema" });
    expect((await listar(regras)).map(({ problema }) => problema !== null)).toContain(true);
    disco.liberarLeitura(ultima);
    expect(dias(await listar(regras))).toEqual([13, 12, 11]);
  });

  test("se a mais antiga não puder sair agora, sai na próxima abertura", async () => {
    for (const dia of [11, 12, 13]) await sessao(dia, `Sessão ${dia}`);
    disco.falharAoApagar(PASTA, "sem-permissao");
    await abrirNoDia(14);
    disco.normalizarApagar(PASTA);
    expect(dias(await listar(await abrirNoDia(15)))).toEqual([14, 13, 12]);
  });

  test("uma cópia danificada sai antes das boas e não conta como a última", async () => {
    for (const dia of [11, 12, 13]) await sessao(dia, `Sessão ${dia}`);
    const regras = await abrirApp(disco);
    const doMeio = await copiaDoDia(regras, 12);
    disco.colocar(PASTA, `copias/${doMeio}.json`, '{"versaoDoFormato":1,"feitaEm":');
    expect((await listar(regras)).map(({ problema }) => problema !== null)).toEqual([false, false, true]);
    expect(dias(await listar(await abrirNoDia(14)))).toEqual([14, 13, 11]);
  });

  test("com a última danificada, compara com a boa anterior", async () => {
    await sessao(11, "A");
    await abrirNoDia(12);
    disco.estragar(`copias/${await copiaDoDia(await abrirApp(disco), 12)}.json`);
    expect(dias(await listar(await abrirNoDia(13)))).toEqual([13, 11, NaN]);
  });

  test("uma Campanha que não abre não gera cópia", async () => {
    await sessao(11, "A");
    disco.colocar(PASTA, "notas.json", "{ cortado");
    const antes = copiasEmDisco();
    const regras = await abrirApp(disco);
    expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado", mensagem: expect.stringContaining("notas.json") },
    });
    expect(copiasEmDisco()).toEqual(antes);
  });
});

describe("restaurar", () => {
  test("a Campanha volta ao estado da cópia, na tela e em disco, e depois ao de antes", async () => {
    await sessao(11, "Primeira");
    const regras = await abrirNoDia(12);
    const antes = emDisco();
    criarNota(regras, "Segunda");
    regras.acoes.alterarCampanha({ nome: "Strahd" });

    expect(await restaurarDoDia(regras, 12)).toEqual({ ok: true });
    expect(titulos(regras)).toEqual(["Primeira"]);
    expect(regras.consultas.campanhaAberta()?.nome).toBe("Barovia");
    expect(regras.consultas.campanhasRecentes()[0]?.nome).toBe("Barovia");
    expect(emDisco()).toEqual(antes);
    expect(regras.consultas.avisoDaAbertura()).toMatchObject({ tipo: "informacao" });

    const guardada = (await listar(regras)).find(
      (copia) => copia.problema === null && copia.nome === "Strahd",
    );
    expect(guardada).toMatchObject({ notas: 2 });
    expect(await regras.acoes.restaurarCopia(PASTA, guardada!.id)).toEqual({ ok: true });
    expect(titulos(regras)).toEqual(["Primeira", "Segunda"]);
    expect(regras.consultas.campanhaAberta()?.nome).toBe("Strahd");
  });

  test("com três cópias, ficam a restaurada, o estado de antes e a mais recente das outras", async () => {
    for (const dia of [11, 12]) await sessao(dia, `Sessão ${dia}`);
    const regras = await abrirNoDia(13);
    criarNota(regras, "Só agora");
    expect(await restaurarDoDia(regras, 11)).toEqual({ ok: true });

    const copias = await listar(regras);
    expect(copias.map((copia) => (copia.problema === null ? copia.notas : -1))).toEqual([0, 3, 2]);
    // Reabrir sem mexer em nada não gasta outra vaga.
    expect(await listar(await abrirNoDia(14))).toEqual(copias);
  });

  test("ir e voltar entre dois estados não gasta as outras cópias", async () => {
    for (const dia of [11, 12]) await sessao(dia, `Sessão ${dia}`);
    const regras = await abrirNoDia(13);
    for (const [dia, ordem] of [
      [11, [11, 13, 12]],
      [13, [13, 11, 12]],
      [11, [11, 13, 12]],
      [13, [13, 11, 12]],
    ] as const) {
      expect(await restaurarDoDia(regras, dia)).toEqual({ ok: true });
      expect(dias(await listar(regras))).toEqual(ordem);
    }
    expect(titulos(regras)).toEqual(["Sessão 11", "Sessão 12"]);
  });

  test("um arquivo que a cópia não tem sai do disco", async () => {
    const regras = await abrirNoDia(11);
    criarNota(regras, "Nova");
    idDe(await regras.acoes.criarMapa({ nome: "Vale", imagem: VALE }));
    expect(await restaurarDoDia(regras, 11)).toEqual({ ok: true });
    expect(disco.conteudo(PASTA, "notas.json")).toBeUndefined();
    expect(disco.conteudo(PASTA, "mapas.json")).toBeUndefined();
    expect(regras.consultas.mapas()).toEqual([]);
  });

  test("cada abertura e cada restauração é outra vez, para a tela recomeçar", async () => {
    const regras = await abrirNoDia(11);
    const antes = regras.consultas.abertura();
    regras.acoes.alterarCampanha({ nome: "Strahd" });
    expect(regras.consultas.abertura()).toBe(antes);
    await restaurarDoDia(regras, 11);
    expect(regras.consultas.abertura()).not.toBe(antes);
  });

  test("a preparação de um Mapa que deixa de existir é cancelada", async () => {
    const regras = await abrirNoDia(11);
    disco.segurarPreparacoes();
    const mapa = idDe(await regras.acoes.criarMapa({ nome: "Vale", imagem: VALE }));
    expect(await restaurarDoDia(regras, 11)).toEqual({ ok: true });
    expect(disco.preparacoes[0]?.cancelada).toBe(true);
    expect(regras.consultas.preparoDoMapa(mapa)).toEqual({ situacao: "pendente" });
  });

  test("a imagem apagada de vez não volta, mas o item que a usava volta", async () => {
    const primeira = await abrirNoDia(11);
    const mapa = idDe(await primeira.acoes.criarMapa({ nome: "Vale", imagem: VALE }));
    await primeira.acoes.fecharCampanha();
    const regras = await abrirNoDia(12);
    const imagem = regras.consultas.mapa(mapa)!.imagem;
    regras.acoes.excluir(mapa);
    expect(await regras.acoes.apagarDeVez(mapa)).toMatchObject({ ok: true });

    expect(await restaurarDoDia(regras, 12)).toEqual({ ok: true });
    expect(regras.consultas.mapa(mapa)?.imagem).toBe(imagem);
    expect(disco.conteudo(PASTA, imagem)).toBeUndefined();
    regras.acoes.prepararMapa(mapa);
    await expect.poll(() => regras.consultas.preparoDoMapa(mapa).situacao).toBe("falhou");
  });

  test.each([0, 1, 2, 3, 4, 5, 6, 7])(
    "uma mudança feita durante o passo %i da restauração não vai para o disco",
    async (passo) => {
      const regras = await abrirNoDia(11);
      const antes = emDisco();
      criarNota(regras, "Antes");
      await regras.acoes.salvarPendencias();
      const copia = await copiaDoDia(regras, 11);
      let mudancas = 0;
      disco.antesDeMudar = () => {
        if (mudancas++ === passo) criarNota(regras, "Durante");
      };
      expect(await regras.acoes.restaurarCopia(PASTA, copia)).toEqual({ ok: true });
      expect(mudancas).toBeGreaterThan(passo);
      await regras.acoes.salvarPendencias();
      expect(titulos(regras)).toEqual([]);
      expect(emDisco()).toEqual(antes);
    },
  );

  test("se as mudanças não puderem ser salvas, nada é restaurado", async () => {
    const regras = await abrirNoDia(11);
    const copia = await copiaDoDia(regras, 11);
    disco.falharAoGravar(PASTA, "disco-cheio");
    criarNota(regras, "Nova");
    expect(await regras.acoes.restaurarCopia(PASTA, copia)).toMatchObject({
      ok: false,
      erro: { codigo: "falha-de-gravacao", mensagem: expect.stringContaining("cheio") },
    });
    expect(titulos(regras)).toEqual(["Nova"]);
    disco.normalizarGravacao(PASTA);
    expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  });

  test("uma cópia que já não existe é recusada", async () => {
    const regras = await abrirNoDia(11);
    for (const id of ["99", "restauracao", "../campanha"]) {
      expect(await regras.acoes.restaurarCopia(PASTA, id)).toMatchObject({
        ok: false,
        erro: { codigo: "item-nao-encontrado" },
      });
    }
  });

  test.each([
    ["danificada", (texto: string) => texto.slice(0, 200), "arquivo-danificado"],
    [
      "com um arquivo danificado dentro",
      (texto: string) => trocarNaCopia(texto, "campanha.json", "{ cortado"),
      "arquivo-danificado",
    ],
    [
      "sem a Campanha",
      (texto: string) => trocarNaCopia(texto, "campanha.json", undefined),
      "arquivo-danificado",
    ],
    [
      "de uma versão mais nova",
      (texto: string) => JSON.stringify({ ...JSON.parse(texto), versaoDoFormato: 999 }),
      "versao-mais-nova",
    ],
    [
      "com um arquivo de uma versão mais nova",
      (texto: string) => trocarNaCopia(texto, "notas.json", '{"versaoDoFormato":999}'),
      "versao-mais-nova",
    ],
    [
      "com um arquivo que esta versão não conhece",
      (texto: string) => trocarNaCopia(texto, "combates.json", '{"versaoDoFormato":1}'),
      "versao-mais-nova",
    ],
  ])("uma cópia %s é recusada sem tocar no estado atual", async (_caso, mudar, codigo) => {
    const regras = await abrirNoDia(11);
    criarNota(regras, "Nova");
    await regras.acoes.salvarPendencias();
    const id = await copiaDoDia(regras, 11);
    disco.colocar(PASTA, `copias/${id}.json`, mudar(disco.conteudo(PASTA, `copias/${id}.json`)!));
    const antes = disco.arquivos(PASTA).map((nome) => [nome, disco.conteudo(PASTA, nome)]);

    const resultado = await regras.acoes.restaurarCopia(PASTA, id);
    expect(resultado).toMatchObject({ ok: false, erro: { codigo } });
    const mensagem = resultado.ok ? "" : resultado.erro.mensagem;
    expect((await listar(regras))[0]).toEqual({ id, problema: mensagem });
    expect(disco.arquivos(PASTA).map((nome) => [nome, disco.conteudo(PASTA, nome)])).toEqual(antes);
    expect(titulos(regras)).toEqual(["Nova"]);
  });
});

function trocarNaCopia(texto: string, arquivo: string, conteudo: string | undefined): string {
  const copia = JSON.parse(texto);
  return JSON.stringify({ ...copia, arquivos: { ...copia.arquivos, [arquivo]: conteudo } });
}

describe("restaurar uma Campanha que não abre", () => {
  beforeEach(async () => {
    for (const dia of [11, 12]) await sessao(dia, `Sessão ${dia}`);
    await (await abrirNoDia(13)).acoes.fecharCampanha();
  });

  test.each([
    ["cortado", () => disco.colocar(PASTA, "notas.json", "{ cortado")],
    ["que não é texto", () => disco.estragar("notas.json")],
    ["de uma versão mais nova", () => disco.colocar(PASTA, "notas.json", '{"versaoDoFormato":999}')],
  ])("com um arquivo %s, guarda os arquivos à parte e nenhuma cópia boa sai", async (_caso, estragar) => {
    estragar();
    const notas = disco.conteudo(PASTA, "notas.json");
    const regras = await abrirApp(disco, dataDo(14));
    expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({ ok: false });
    expect(await restaurarDoDia(regras, 13)).toEqual({ ok: true });

    expect(titulos(regras)).toEqual(["Sessão 11", "Sessão 12"]);
    expect(dias(await listar(regras))).toEqual([13, 12, 11]);
    expect(regras.consultas.avisoDaAbertura()?.mensagem).toContain("copias/anterior-1");
    expect(disco.conteudo(PASTA, "copias/anterior-1/notas.json")).toBe(notas);
    expect(disco.conteudo(PASTA, "copias/anterior-1/campanha.json")).toBeDefined();
  });

  test("se um arquivo não puder ser lido, nada muda, e o Mestre sabe como seguir", async () => {
    disco.impedirLeitura("notas.json");
    const antes = emDisco();
    const regras = await abrirApp(disco);
    expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({ ok: false });
    expect(await restaurarDoDia(regras, 13)).toMatchObject({
      ok: false,
      erro: { mensagem: expect.stringContaining("mova-o para fora da pasta") },
    });
    expect(emDisco()).toEqual(antes);
    disco.remover(PASTA, "notas.json");
    disco.liberarLeitura("notas.json");
    expect(await restaurarDoDia(regras, 13)).toEqual({ ok: true });
  });

  test("outro defeito não substitui o que foi guardado à parte", async () => {
    for (const conteudo of ["{ um", "{ dois"]) {
      disco.colocar(PASTA, "notas.json", conteudo);
      expect(await restaurarDoDia(await abrirApp(disco), 13)).toEqual({ ok: true });
    }
    expect(disco.conteudo(PASTA, "copias/anterior-1/notas.json")).toBe("{ um");
    expect(disco.conteudo(PASTA, "copias/anterior-2/notas.json")).toBe("{ dois");
  });

  test("com os arquivos da Campanha apagados, a cópia os traz de volta", async () => {
    for (const arquivo of ARQUIVOS) disco.remover(PASTA, arquivo);
    const regras = await abrirApp(disco);
    expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({
      ok: false,
      erro: { codigo: "campanha-nao-encontrada" },
    });
    expect(await restaurarDoDia(regras, 13)).toEqual({ ok: true });
    expect(titulos(regras)).toEqual(["Sessão 11", "Sessão 12"]);
  });

  test("se não der para guardar os arquivos, nada muda", async () => {
    disco.colocar(PASTA, "notas.json", "{ cortado");
    const antes = emDisco();
    const regras = await abrirApp(disco);
    disco.falharNaMudanca(0, "uma vez");
    expect(await restaurarDoDia(regras, 13)).toMatchObject({ ok: false });
    expect(emDisco()).toEqual(antes);
  });
});

/** Tudo o que o Mestre pode recuperar: o estado atual e o de cada cópia. */
async function estadosGuardados(regras: ModuloDeRegras): Promise<number[]> {
  const copias = await listar(regras);
  return copias.map((copia) => (copia.problema === null ? copia.notas : -1));
}

describe("restauração interrompida", () => {
  /** Três cópias, com 0, 1 e 2 Notas, e um estado atual com 3. */
  async function preparar(): Promise<ModuloDeRegras> {
    for (const dia of [11, 12]) await sessao(dia, `Sessão ${dia}`);
    const regras = await abrirNoDia(13);
    criarNota(regras, "Só agora");
    await regras.acoes.salvarPendencias();
    return regras;
  }

  const PONTOS = Array.from({ length: 15 }, (_, ponto) => ponto);

  test.each(PONTOS)("encerrada na mudança %i, a próxima abertura mostra um estado inteiro", async (ponto) => {
    const regras = await preparar();
    const antes = emDisco();
    const copia = await copiaDoDia(regras, 11);
    disco.falharNaMudanca(ponto, "sempre");
    await regras.acoes.restaurarCopia(PASTA, copia);
    disco.normalizarMudancas();
    // Em nenhum ponto a restauração elimina a cópia escolhida.
    expect(await estadosGuardados(await abrirApp(disco))).toContain(0);

    const depois = await abrirNoDia(14);
    const notas = titulos(depois).length;
    expect([0, 3]).toContain(notas);
    if (notas === 3) expect(emDisco()).toEqual(antes);
    else expect(disco.conteudo(PASTA, "notas.json")).toBeUndefined();
    expect(await estadosGuardados(depois)).toEqual(expect.arrayContaining([notas, 3]));
    expect(copiasEmDisco()).toHaveLength(3);
  });

  test.each(PONTOS)("uma falha só na mudança %i termina ou não muda nada, e avisa", async (ponto) => {
    const regras = await preparar();
    const copia = await copiaDoDia(regras, 11);
    disco.falharNaMudanca(ponto, "uma vez");
    const resultado = await regras.acoes.restaurarCopia(PASTA, copia);
    disco.normalizarMudancas();
    if (resultado.ok) expect(titulos(regras)).toEqual([]);
    else if (regras.consultas.campanhaAberta()) expect(titulos(regras)).toHaveLength(3);
    // Fechada porque ficou pela metade: o motivo continua na tela.
    else expect(regras.consultas.avisoDaAbertura()).toMatchObject({ tipo: "problema" });

    await regras.acoes.abrirCampanha(PASTA);
    const naTela = titulos(regras);
    const reaberta = await abrirNoDia(14);
    expect(titulos(reaberta)).toEqual(naTela);
    expect(await estadosGuardados(reaberta)).toEqual(expect.arrayContaining([naTela.length, 3]));
  });

  test("os pontos acima passam do fim da restauração", async () => {
    const regras = await preparar();
    disco.falharNaMudanca(PONTOS.length - 1, "uma vez");
    expect(await restaurarDoDia(regras, 11)).toEqual({ ok: true });
    expect(disco.normalizarMudancas()).toBe(false);
  });

  test.each([1, 2])(
    "se a cópia de número %i não couber, a restauração é desfeita, sem sobras",
    async (ponto) => {
      const regras = await preparar();
      const antes = disco.arquivos(PASTA).map((nome) => [nome, disco.conteudo(PASTA, nome)]);
      const copia = await copiaDoDia(regras, 11);
      disco.falharNaMudanca(ponto, "uma vez");
      expect(await regras.acoes.restaurarCopia(PASTA, copia)).toMatchObject({ ok: false });
      expect(disco.normalizarMudancas()).toBe(true);
      expect(titulos(regras)).toHaveLength(3);
      expect(disco.arquivos(PASTA).map((nome) => [nome, disco.conteudo(PASTA, nome)])).toEqual(antes);
    },
  );

  test("encerrada antes de mexer na Campanha e sem espaço depois, ela abre como estava", async () => {
    const regras = await preparar();
    const antes = emDisco();
    const copia = await copiaDoDia(regras, 11);
    disco.falharNaMudanca(1, "sempre");
    await regras.acoes.restaurarCopia(PASTA, copia);
    disco.normalizarMudancas();
    expect(disco.conteudo(PASTA, "copias/restauracao.json")).toBeDefined();

    disco.falharAoGravar(PASTA, "disco-cheio");
    const depois = await abrirNoDia(14);
    expect(depois.consultas.avisoDaAbertura()).toMatchObject({
      tipo: "problema",
      mensagem: expect.stringContaining("continua como estava"),
    });
    expect(emDisco()).toEqual(antes);
    expect(disco.conteudo(PASTA, "copias/restauracao.json")).toBeUndefined();
  });

  test("sem poder ler o registro, a Campanha não abre", async () => {
    const regras = await preparar();
    const copia = await copiaDoDia(regras, 11);
    disco.trancar("notas.json");
    await regras.acoes.restaurarCopia(PASTA, copia);
    disco.destrancar("notas.json");
    disco.impedirLeitura("copias/restauracao.json");
    expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({
      ok: false,
      erro: { codigo: "falha-de-leitura" },
    });
    disco.liberarLeitura("copias/restauracao.json");
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
    expect(titulos(regras)).toEqual([]);
  });

  test("com um arquivo em uso, a Campanha fecha, não abre misturada e termina depois", async () => {
    const regras = await preparar();
    const copia = await copiaDoDia(regras, 11);
    disco.trancar("notas.json");
    expect(await regras.acoes.restaurarCopia(PASTA, copia)).toMatchObject({ ok: false });
    expect(regras.consultas.campanhaAberta()).toBeNull();
    expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({
      ok: false,
      erro: { codigo: "falha-de-gravacao" },
    });

    disco.destrancar("notas.json");
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
    expect(titulos(regras)).toEqual([]);
    expect(regras.consultas.avisoDaAbertura()).toMatchObject({ tipo: "informacao" });
  });

  test("com o registro da restauração danificado, a Campanha não abre, mas dá para restaurar", async () => {
    const regras = await preparar();
    await regras.acoes.fecharCampanha();
    disco.colocar(PASTA, "copias/restauracao.json", "{ cortado");
    expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado", mensagem: expect.stringContaining("Restaure") },
    });
    expect(await restaurarDoDia(regras, 13)).toEqual({ ok: true });
    expect(titulos(regras)).toEqual(["Sessão 11", "Sessão 12"]);
    expect(disco.conteudo(PASTA, "copias/anterior-1/notas.json")).toContain("Só agora");
    expect(titulos(await abrirNoDia(15))).toEqual(["Sessão 11", "Sessão 12"]);
  });

  test("uma restauração começada por uma versão mais nova não é mexida", async () => {
    const regras = await preparar();
    await regras.acoes.fecharCampanha();
    disco.colocar(PASTA, "copias/restauracao.json", '{"versaoDoFormato":999}');
    const antes = copiasEmDisco();
    const recusa = { ok: false, erro: { codigo: "versao-mais-nova" } };
    expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject(recusa);
    expect(await restaurarDoDia(regras, 13)).toMatchObject(recusa);
    expect(copiasEmDisco()).toEqual(antes);
  });
});
