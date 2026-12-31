import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import {
  INVENTARIO_DO_GRUPO,
  type ModuloDeRegras,
  type MudancaNoInventario,
  type Resultado,
  type ResultadoDaCriacao,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, type Objeto } from "./apoio-da-biblioteca";

const PASTA = "D:\\Mesas\\Barovia";
const ARQUIVO = "inventario-do-grupo.json";

const SEM_MOEDAS = { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 };
const campanha = { nome: "Barovia", sistema: "dnd5e-2014", evolucao: "marco", pasta: PASTA } as const;

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

async function abrirApp(...pacotes: Objeto[]): Promise<void> {
  regras = montarApp(disco, undefined, [srd, ...pacotes].map((dados) => JSON.stringify(dados)));
  expect(await regras.acoes.iniciar()).toEqual({ ok: true });
}

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  await abrirApp();
  expect(await regras.acoes.criarCampanha(campanha)).toEqual({ ok: true });
});

/** Salva e reabre a Campanha em outro uso do app, com estes Pacotes além do SRD. */
async function reabrir(...pacotes: Objeto[]): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  await abrirApp(...pacotes);
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
}

const mensagem = (resultado: Resultado) => (resultado.ok ? "" : resultado.erro.mensagem);

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

const por = (qual: string) =>
  idDe(regras.acoes.acrescentarAoInventario(INVENTARIO_DO_GRUPO, { item: qual }));
const porTexto = (nome: string) =>
  idDe(regras.acoes.acrescentarAoInventario(INVENTARIO_DO_GRUPO, { nome }));
const alterar = (linha: string, mudanca: MudancaNoInventario) =>
  regras.acoes.alterarNoInventario(INVENTARIO_DO_GRUPO, linha, mudanca);
const retirar = (linha: string) => regras.acoes.retirarDoInventario(INVENTARIO_DO_GRUPO, linha);

const grupo = () => regras.consultas.inventarioDoGrupo();
const nomes = () => grupo().itens.map(({ nome }) => nome);
const moedas = () =>
  Object.fromEntries(grupo().moedas.map(({ moeda, quantidade }) => [moeda, quantidade]));

describe("o que é do grupo", () => {
  test("itens da Biblioteca, itens só com nome e dinheiro entram, mudam, saem e continuam ao reabrir", async () => {
    const flechas = por("equipamento:arrows");
    const carta = porTexto("  Carta de Strahd ");
    expect(alterar(flechas, { quantidade: 3 })).toEqual({ ok: true });
    expect(alterar(carta, { nome: "Carta queimada", peso: 0.5 })).toEqual({ ok: true });
    expect(regras.acoes.alterarMoedas(INVENTARIO_DO_GRUPO, { po: 150, pp: 20 })).toEqual({ ok: true });
    const conferir = () => {
      expect(grupo().itens).toMatchObject([
        { id: flechas, item: "equipamento:arrows", nome: "Flechas (20)", quantidade: 3, avisos: [] },
        { id: carta, item: null, nome: "Carta queimada", quantidade: 1, peso: "0,5 kg", avisos: [] },
      ]);
      expect(moedas()).toEqual({ ...SEM_MOEDAS, po: 150, pp: 20 });
    };
    conferir();
    await reabrir();
    conferir();

    expect(retirar(flechas)).toEqual({ ok: true });
    expect(regras.acoes.alterarMoedas(INVENTARIO_DO_GRUPO, { po: 0 })).toEqual({ ok: true });
    await reabrir();
    expect(nomes()).toEqual(["Carta queimada"]);
    expect(moedas()).toEqual({ ...SEM_MOEDAS, pp: 20 });
  });

  test("o que não serve é recusado, e nada muda", () => {
    const manto = por("item-magico:cloak-of-protection");
    const antes = grupo();
    const { acrescentarAoInventario, alterarMoedas } = regras.acoes;
    expect(mensagem(acrescentarAoInventario(INVENTARIO_DO_GRUPO, { item: "magia:fireball" }))).toContain(
      "não pode ir para o inventário",
    );
    expect(mensagem(acrescentarAoInventario(INVENTARIO_DO_GRUPO, { nome: " " }))).toBe("Dê um nome ao item.");
    expect(mensagem(alterar(manto, { quantidade: 0 }))).toContain("A quantidade deve ser");
    expect(mensagem(alterarMoedas(INVENTARIO_DO_GRUPO, { po: -1 }))).toContain("número inteiro a partir de 0");
    expect(mensagem(retirar("outra"))).toBe("Este item não está mais no inventário.");
    // Equipar e se sintonizar são de quem usa o item, e o grupo não tem Ficha.
    for (const mudanca of [{ equipado: true }, { sintonizado: true }]) {
      expect(mensagem(alterar(manto, mudanca))).toBe(
        "Só um Personagem pode equipar um item ou se sintonizar com ele.",
      );
    }
    expect(grupo()).toEqual(antes);
  });

  test("não se mistura com o Inventário de um Personagem", () => {
    const ana = idDe(regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ana" }));
    regras.acoes.acrescentarAoInventario(ana, { nome: "Diário" });
    porTexto("Coroa");
    expect(nomes()).toEqual(["Coroa"]);
    expect(regras.consultas.ficha(ana)!.inventario.itens.map(({ nome }) => nome)).toEqual(["Diário"]);
  });

  test("é de cada Campanha, e sem nenhuma aberta não há o que mudar", async () => {
    const OUTRA = "D:\\Mesas\\Phlan";
    disco.criarPasta(OUTRA);
    porTexto("Coroa");
    expect(await regras.acoes.criarCampanha({ ...campanha, pasta: OUTRA })).toEqual({ ok: true });
    expect(nomes()).toEqual([]);
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
    expect(nomes()).toEqual(["Coroa"]);
    await regras.acoes.fecharCampanha();
    expect(nomes()).toEqual([]);
    expect(regras.acoes.acrescentarAoInventario(INVENTARIO_DO_GRUPO, { nome: "Coroa" })).toMatchObject({
      ok: false,
      erro: { codigo: "nenhuma-campanha-aberta" },
    });
  });

  test("não é um Personagem nem um item da Campanha: não aparece em listas, links, buscas, Encontros nem Combate", () => {
    porTexto("Coroa");
    const { consultas, acoes } = regras;
    const encontro = idDe(acoes.criarEncontro({ nome: "Emboscada" }));
    const busca = "Inventário do grupo";
    expect(consultas.personagens()).toEqual([]);
    expect(consultas.personagem(INVENTARIO_DO_GRUPO)).toBeNull();
    expect(consultas.ficha(INVENTARIO_DO_GRUPO)).toBeNull();
    expect(consultas.item(INVENTARIO_DO_GRUPO)).toBeNull();
    expect(consultas.sugestoesDeLink(busca)).toEqual([]);
    expect(consultas.sugestoesParaEncontro(encontro, busca)).toEqual([]);
    expect(consultas.sugestoesParaCombate(busca)).toEqual([]);
    expect(consultas.buscaGeral(busca)).toEqual(consultas.buscaGeral("não há nada com este nome"));
    expect(acoes.acrescentarAoEncontro(encontro, INVENTARIO_DO_GRUPO)).toMatchObject({ ok: false });
    expect(acoes.marcarComoAberto(INVENTARIO_DO_GRUPO)).toMatchObject({ ok: false });
    expect(acoes.excluir(INVENTARIO_DO_GRUPO)).toMatchObject({ ok: false });
  });
});

describe("onde é citado", () => {
  const doGrupo = { tipo: INVENTARIO_DO_GRUPO, id: INVENTARIO_DO_GRUPO, nome: "Inventário do grupo" };

  test("um item que está com o grupo o mostra uma vez só, junto dos Personagens que o têm", async () => {
    const zelda = idDe(regras.acoes.criarPersonagem({ tipo: "npc", nome: "Zelda" }));
    const ana = idDe(regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ana" }));
    for (const id of [zelda, ana]) regras.acoes.acrescentarAoInventario(id, { item: "equipamento:dagger" });
    const adaga = por("equipamento:dagger");
    const outra = por("equipamento:dagger");
    const citacoes = () => regras.consultas.citacoes("equipamento:dagger");
    const todos = [
      { tipo: "personagem", id: ana, nome: "Ana" },
      doGrupo,
      { tipo: "personagem", id: zelda, nome: "Zelda" },
    ];
    expect(citacoes()).toEqual(todos);
    await reabrir();
    expect(citacoes()).toEqual(todos);
    retirar(adaga);
    expect(citacoes()).toEqual(todos);
    retirar(outra);
    expect(citacoes().map(({ nome }) => nome)).toEqual(["Ana", "Zelda"]);
  });

  test("o equipamento escolhido para uma arma mágica também conta", () => {
    const arma = por("item-magico:weapon-1-2-or-3");
    const bases = regras.consultas.basesDoInventario(INVENTARIO_DO_GRUPO)[arma]!;
    expect(bases.map(({ valor }) => valor)).toContain("equipamento:longsword");
    expect(alterar(arma, { base: "equipamento:longsword" })).toEqual({ ok: true });
    expect(grupo().itens[0]).toMatchObject({ base: "equipamento:longsword", peso: "1,5 kg" });
    expect(regras.consultas.citacoes("equipamento:longsword")).toEqual([doGrupo]);
  });
});

describe("o que não está mais na Biblioteca", () => {
  const livro = (...itens: Objeto[]) => pacote("tesouros", "Livro dos Tesouros", "2014-08-19", itens);
  const bastao = item("equipamento", "relic", "Bastão Antigo", { categoria: "equipamento", peso: 2 });

  test("continua com o grupo, com o nome e o Pacote dele, e volta a valer", async () => {
    await reabrir(livro(bastao));
    por("equipamento:relic");
    await reabrir();
    expect(grupo().itens).toMatchObject([
      {
        nome: "Bastão Antigo (ausente: Pacote “Livro dos Tesouros”)",
        peso: null,
        avisos: [expect.stringContaining("Não está na Biblioteca")],
      },
    ]);
    await reabrir(livro(bastao));
    expect(grupo().itens).toMatchObject([{ nome: "Bastão Antigo", peso: "2 kg", avisos: [] }]);
  });

  test("o nome guardado acompanha o da Biblioteca, sem mexer no que o grupo tem", async () => {
    await reabrir(livro(bastao));
    por("equipamento:relic");
    await reabrir(livro({ ...bastao, nome: "Cajado Antigo" }));
    await reabrir();
    expect(nomes()).toEqual(["Cajado Antigo (ausente: Pacote “Livro dos Tesouros”)"]);
  });
});

describe("em disco", () => {
  test("uma Campanha de antes dele abre com ele vazio, sem aviso, e nada é gravado até mudar", async () => {
    await reabrir();
    expect(grupo().itens).toEqual([]);
    expect(moedas()).toEqual(SEM_MOEDAS);
    expect(regras.consultas.avisoDaAbertura()).toBeNull();
    await regras.acoes.salvarPendencias();
    expect(disco.conteudo(PASTA, ARQUIVO)).toBeUndefined();
  });

  test("um arquivo danificado, ou de uma versão mais nova, impede abrir a Campanha e não é alterado", async () => {
    porTexto("Coroa");
    await regras.acoes.salvarPendencias();
    const guardado = JSON.parse(disco.conteudo(PASTA, ARQUIVO)!);
    const [linha] = guardado.inventario.itens;
    const comLinha = (mudanca: Objeto) => ({
      ...guardado,
      inventario: { ...guardado.inventario, itens: [{ ...linha, ...mudanca }] },
    });
    const casos: [string, string][] = [
      ["{", "arquivo-danificado"],
      [JSON.stringify({ versaoDoFormato: 1 }), "arquivo-danificado"],
      [JSON.stringify({ ...guardado, citados: [1] }), "arquivo-danificado"],
      [JSON.stringify(comLinha({ quantidade: 0 })), "arquivo-danificado"],
      [JSON.stringify({ ...guardado, versaoDoFormato: 99 }), "versao-mais-nova"],
    ];
    for (const [conteudo, codigo] of casos) {
      disco.colocar(PASTA, ARQUIVO, conteudo);
      await abrirApp();
      expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({ ok: false, erro: { codigo } });
      expect(disco.conteudo(PASTA, ARQUIVO)).toBe(conteudo);
    }
  });

  test("uma pasta em que só ele sobrou não recebe outra Campanha", async () => {
    porTexto("Coroa");
    await regras.acoes.salvarPendencias();
    await abrirApp();
    disco.remover(PASTA, "campanha.json");
    expect(mensagem(await regras.acoes.criarCampanha(campanha))).toContain(ARQUIVO);
  });
});

describe("nas cópias de segurança", () => {
  const restaurar = async (posicao: number) => {
    const lista = await regras.acoes.listarCopias(PASTA);
    if (!lista.ok) throw new Error(lista.erro.mensagem);
    expect(await regras.acoes.restaurarCopia(PASTA, lista.copias[posicao]!.id)).toEqual({ ok: true });
  };

  test("restaurar uma cópia de antes dele o esvazia, e a de depois o traz de volta", async () => {
    await reabrir();
    porTexto("Coroa");
    await restaurar(0);
    expect(nomes()).toEqual([]);
    expect(disco.conteudo(PASTA, ARQUIVO)).toBeUndefined();
    await reabrir();
    expect(nomes()).toEqual([]);
    // A última é a restaurada; a seguinte, o estado de antes dela.
    await restaurar(1);
    expect(nomes()).toEqual(["Coroa"]);
    await reabrir();
    expect(nomes()).toEqual(["Coroa"]);
  });
});

describe("ao exportar e importar", () => {
  const ZIP = "D:\\Barovia.zip";
  const NOVA = "E:\\Mesas\\Barovia";
  const importacao = { destino: { tipo: "nova", pasta: NOVA } } as const;
  const livro = pacote("tesouros", "Livro dos Tesouros", "2014-08-19", [
    item("equipamento", "relic", "Bastão Antigo", { categoria: "equipamento", peso: 2 }),
  ]);

  const manifesto = () =>
    JSON.parse(disco.exportado(ZIP)!.find(({ nome }) => nome === "exportacao.json")!.conteudo);
  const exportar = async () =>
    expect(await regras.acoes.exportarCampanha(ZIP)).toMatchObject({ ok: true });

  /** O arquivo passa a existir em outro computador, que tem estes Pacotes além do SRD. */
  async function levar(...pacotes: Objeto[]): Promise<void> {
    const entradas = disco.exportado(ZIP)!;
    disco = new ArmazenamentoEmMemoria();
    disco.criarPasta(NOVA);
    disco.colocarExportado(ZIP, entradas);
    await abrirApp(...pacotes);
  }

  function cadastrar(nome: string): string {
    const emBranco = regras.consultas.rascunhoDaBiblioteca("equipamento");
    const dados = { ...(emBranco.dados as Objeto), categoria: "equipamento", peso: 2 };
    return idDe(regras.acoes.cadastrarNaBiblioteca("equipamento", { ...emBranco, nome, dados }));
  }

  test("chega inteiro ao outro computador, com o Conteúdo próprio que só ele cita", async () => {
    const proprio = cadastrar("Sino de Prata");
    por(proprio);
    porTexto("Coroa");
    regras.acoes.alterarMoedas(INVENTARIO_DO_GRUPO, { po: 150 });
    const antes = grupo();
    await exportar();
    await levar();
    expect(await regras.acoes.importarCampanha(ZIP, importacao)).toEqual({ ok: true });
    expect(grupo()).toEqual(antes);
    expect(nomes()).toEqual(["Sino de Prata", "Coroa"]);
    await abrirApp();
    expect(await regras.acoes.abrirCampanha(NOVA)).toEqual({ ok: true });
    expect(grupo()).toEqual(antes);
  });

  test("o Pacote de um item que só ele cita é dos necessários, mesmo ausente dos dois lados", async () => {
    await reabrir(livro);
    por("equipamento:relic");
    const necessario = [{ id: "tesouros", nome: "Livro dos Tesouros" }];
    await exportar();
    expect(manifesto().pacotes).toEqual(necessario);
    await reabrir();
    await exportar();
    expect(manifesto().pacotes).toEqual(necessario);

    // Quem faz o arquivo por fora pode esquecer a lista: o que ele cita também conta.
    const semLista = disco.exportado(ZIP)!.map((entrada) =>
      entrada.nome === "exportacao.json"
        ? { ...entrada, conteudo: JSON.stringify({ ...manifesto(), pacotes: [] }) }
        : entrada,
    );
    disco.colocarExportado(ZIP, semLista);
    await levar();
    expect(await regras.acoes.examinarExportado(ZIP)).toMatchObject({
      ok: true,
      exame: { pacotesAusentes: ["Livro dos Tesouros"] },
    });
    expect(await regras.acoes.importarCampanha(ZIP, importacao)).toEqual({ ok: true });
    expect(nomes()).toEqual(["Bastão Antigo (ausente: Pacote “Livro dos Tesouros”)"]);
  });

  test("ao ficar com os dois Conteúdos próprios, ele passa a citar o que veio", async () => {
    const proprio = cadastrar("Sino de Prata");
    por(proprio);
    await exportar();
    const rascunho = regras.consultas.rascunhoDoItem(proprio)!;
    expect(regras.acoes.alterarNaBiblioteca(proprio, { ...rascunho, nome: "Sino de Ouro" })).toEqual({ ok: true });
    disco.criarPasta(NOVA);
    expect(
      await regras.acoes.importarCampanha(ZIP, {
        destino: { tipo: "copia", pasta: NOVA },
        conteudoDiferente: "manter-os-dois",
      }),
    ).toEqual({ ok: true });
    expect(nomes()).toEqual(["Sino de Prata (cópia)"]);
    expect(grupo().itens[0]!.item).not.toBe(proprio);
    expect(regras.consultas.citacoes(proprio)).toEqual([]);
  });

  test("substituir a Campanha troca o dele pelo do arquivo, e o de antes volta pela cópia de segurança", async () => {
    porTexto("Coroa");
    await exportar();
    porTexto("Cetro");
    expect(
      await regras.acoes.importarCampanha(ZIP, { destino: { tipo: "substituir", pasta: PASTA } }),
    ).toEqual({ ok: true });
    expect(nomes()).toEqual(["Coroa"]);
    const lista = await regras.acoes.listarCopias(PASTA);
    if (!lista.ok) throw new Error(lista.erro.mensagem);
    // A primeira é a do arquivo; a seguinte, o estado de antes.
    expect(await regras.acoes.restaurarCopia(PASTA, lista.copias[1]!.id)).toEqual({ ok: true });
    expect(nomes()).toEqual(["Coroa", "Cetro"]);
  });

  test("um arquivo exportado antes dele é importado com ele vazio", async () => {
    await exportar();
    const antigo = disco.exportado(ZIP)!.map((entrada) =>
      entrada.nome === "exportacao.json"
        ? { ...entrada, conteudo: JSON.stringify({ ...manifesto(), versaoDoFormato: 1 }) }
        : entrada,
    );
    expect(antigo.map(({ nome }) => nome)).not.toContain(ARQUIVO);
    disco.colocarExportado(ZIP, antigo);
    await levar();
    expect(await regras.acoes.importarCampanha(ZIP, importacao)).toEqual({ ok: true });
    expect(grupo().itens).toEqual([]);
    expect(moedas()).toEqual(SEM_MOEDAS);
  });

  test("a versão do arquivo exportado subiu: uma anterior do app diz para se atualizar, e não que ele foi mexido", async () => {
    await exportar();
    expect(manifesto().versaoDoFormato).toBe(2);
  });
});
