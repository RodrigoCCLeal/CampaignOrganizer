import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type {
  EscolhasDaImportacao,
  ExameDoExportado,
  ModuloDeRegras,
  MudancaNoInventario,
  NovoItemDoInventario,
  Resultado,
  ResultadoDaCriacao,
  TipoDaBiblioteca,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp, type EntradaDeTeste } from "./apoio";
import { item, pacote, paragrafo, type Objeto } from "./apoio-da-biblioteca";
import { fichaCompletaDe } from "./apoio-da-ficha";

const PASTA = "D:\\Mesas\\Barovia";
const NOVA = "E:\\Mesas\\Barovia";
const ZIP = "D:\\Barovia.zip";
const VALE = "C:\\Imagens\\Vale.png";
const RETRATO = "C:\\Imagens\\Retrato.png";
const PROPRIO = "conteudo-proprio-dnd5e-2014.json";

const talentos = pacote("talentos", "Livro dos Talentos", "2014-08-19", [
  item("talento", "atento", "Atento", {}),
]);

/** O computador em que a Campanha foi feita e exportada. */
let origem: ArmazenamentoEmMemoria;
/** O de quem importa: outro, ou o mesmo, conforme o teste. */
let disco: ArmazenamentoEmMemoria;

function novoDisco(): ArmazenamentoEmMemoria {
  const novo = new ArmazenamentoEmMemoria();
  novo.criarPasta(NOVA);
  novo.colocarImagemNoComputador(VALE, "bytes do vale", { largura: 800, altura: 600 });
  novo.colocarImagemNoComputador(RETRATO, "bytes do retrato");
  return novo;
}

async function abrir(em: ArmazenamentoEmMemoria, pacotes: readonly object[] = [srd]) {
  const regras = montarApp(em, undefined, pacotes.map((dados) => JSON.stringify(dados)));
  expect(await regras.acoes.iniciar()).toEqual({ ok: true });
  return regras;
}

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

type TipoCadastrado = Extract<
  TipoDaBiblioteca,
  "talento" | "classe" | "subclasse" | "caracteristica-opcional" | "equipamento" | "item-magico" | "magia"
>;

function preencher(regras: ModuloDeRegras, tipo: TipoCadastrado, nome: string, dados: Objeto) {
  const emBranco = regras.consultas.rascunhoDaBiblioteca(tipo);
  const texto = [paragrafo("Faz algo.")];
  return { ...emBranco, nome, texto, dados: { ...(emBranco.dados as Objeto), ...dados } };
}

const cadastrar = (regras: ModuloDeRegras, tipo: TipoCadastrado, nome: string, dados: Objeto = {}) =>
  idDe(regras.acoes.cadastrarNaBiblioteca(tipo, preencher(regras, tipo, nome, dados)));

const citando = (...ids: string[]) => [
  { tipo: "paragrafo" as const, trechos: ids.map((link) => ({ link })) },
];

const mensagem = (resultado: Resultado) => (resultado.ok ? "" : resultado.erro.mensagem);

async function examinar(regras: ModuloDeRegras, pasta?: string): Promise<ExameDoExportado> {
  const resultado = await regras.acoes.examinarExportado(ZIP, pasta);
  if (!resultado.ok) throw new Error(resultado.erro.mensagem);
  return resultado.exame;
}

const importar = (regras: ModuloDeRegras, escolhas: EscolhasDaImportacao) =>
  regras.acoes.importarCampanha(ZIP, escolhas);

const paraNova: EscolhasDaImportacao = { destino: { tipo: "nova", pasta: NOVA } };

/** Tudo o que está em disco, para conferir que nada mudou. */
const retrato = (de: ArmazenamentoEmMemoria, ...pastas: string[]) =>
  Object.fromEntries(
    ["dados", ...pastas].map((pasta) => [
      pasta,
      Object.fromEntries(de.arquivos(pasta).map((nome) => [nome, de.conteudo(pasta, nome)])),
    ]),
  );

/** Do que uma Campanha é feita, sem as cópias nem os pedaços, que são deste computador. */
const daCampanha = (de: ArmazenamentoEmMemoria, pasta: string) =>
  Object.fromEntries(
    de
      .arquivos(pasta)
      .filter((nome) => !nome.startsWith("copias/") && !nome.startsWith("pedaços"))
      .map((nome) => [nome, de.conteudo(pasta, nome)]),
  );

let feita: ModuloDeRegras;
/** Identificadores do que há na Campanha exportada. */
let ids: { nota: string; mapa: string; talento: string };

/** Com uma Nota, na qual há links, uma excluída, uma imagem em cada, um Mapa e um Personagem. */
beforeEach(async () => {
  origem = novoDisco();
  origem.criarPasta(PASTA);
  disco = novoDisco();
  feita = await abrir(origem, [srd, talentos]);
  await feita.acoes.criarCampanha({
    nome: "Barovia",
    sistema: "dnd5e-2014",
    evolucao: "marco",
    pasta: PASTA,
  });
  const talento = cadastrar(feita, "talento", "Laçador");
  const mapa = idDe(await feita.acoes.criarMapa({ nome: "Vale", imagem: VALE }));
  const texto = citando(mapa, talento, "talento:atento", "inimigo:goblin");
  const nota = idDe(feita.acoes.criarNota({ titulo: "Sessão 1", texto }));
  await feita.acoes.escolherImagemDaNota(nota, RETRATO);
  const excluida = idDe(feita.acoes.criarNota({ titulo: "Excluída" }));
  await feita.acoes.escolherImagemDaNota(excluida, RETRATO);
  feita.acoes.excluir(excluida);
  feita.acoes.criarPersonagem({ tipo: "pc", nome: "Ana" });
  await exportar();
  ids = { nota, mapa, talento };
});

async function exportar(): Promise<void> {
  expect(await feita.acoes.exportarCampanha(ZIP)).toMatchObject({ ok: true });
  levar(origem.exportado(ZIP)!);
}

/** O arquivo passa a existir no outro computador, talvez mexido no caminho. */
function levar(entradas: readonly EntradaDeTeste[]): void {
  disco.colocarExportado(ZIP, entradas);
}

describe("em outro computador", () => {
  test("a Campanha chega inteira, aberta, com as imagens e o Conteúdo próprio", async () => {
    const regras = await abrir(disco, [srd, talentos]);
    expect(await examinar(regras)).toEqual({
      nome: "Barovia",
      existentes: [],
      conteudoDiferente: [],
      pacotesAusentes: [],
      imagensAusentes: 0,
      problemaDaPasta: null,
    });
    expect(await importar(regras, paraNova)).toEqual({ ok: true });

    expect(daCampanha(disco, NOVA)).toEqual(daCampanha(origem, PASTA));
    expect(regras.consultas.campanhaAberta()).toMatchObject({ nome: "Barovia", pasta: NOVA });
    expect(regras.consultas.nota(ids.nota)).toEqual(feita.consultas.nota(ids.nota));
    expect(regras.consultas.nomeDoLink(ids.talento)).toBe("Laçador");
    expect(regras.consultas.itemDaBiblioteca(ids.talento)).toEqual(
      feita.consultas.itemDaBiblioteca(ids.talento),
    );
    expect(regras.consultas.lixeira().map(({ nome }) => nome)).toEqual(["Excluída"]);
    expect(regras.consultas.campanhasRecentes()).toMatchObject([{ pasta: NOVA, nome: "Barovia" }]);

    // Tudo em disco, e não só na memória.
    const reaberto = await abrir(disco, [srd, talentos]);
    expect(await reaberto.acoes.abrirCampanha(NOVA)).toEqual({ ok: true });
    expect(reaberto.consultas.nomeDoLink(ids.talento)).toBe("Laçador");
  });

  test("os Pacotes ausentes são listados antes e depois, sem impedir a abertura", async () => {
    const regras = await abrir(disco, []);
    expect((await examinar(regras)).pacotesAusentes).toEqual(["Livro dos Talentos", srd.nome]);
    expect(await importar(regras, paraNova)).toEqual({ ok: true });
    const aviso = regras.consultas.avisoDaAbertura();
    expect(aviso?.mensagem).toContain("Livro dos Talentos");
    expect(aviso?.mensagem).toContain(srd.nome);
    expect(regras.consultas.nomeDoLink("talento:atento")).toContain("Atento");
  });

  test("uma imagem que não veio no arquivo não impede, mas o Mestre fica sabendo", async () => {
    const { imagem } = feita.consultas.nota(ids.nota)!;
    levar(origem.exportado(ZIP)!.filter(({ nome }) => nome !== imagem));
    const regras = await abrir(disco);
    expect((await examinar(regras)).imagensAusentes).toBe(1);
    expect(await importar(regras, paraNova)).toEqual({ ok: true });
    expect(regras.consultas.avisoDaAbertura()?.mensagem).toContain("1 imagem");
  });

  test("a pasta precisa estar livre de qualquer Campanha", async () => {
    const regras = await abrir(disco);
    disco.colocar(NOVA, "notas.json", "de outra");
    const antes = retrato(disco, NOVA);
    expect((await examinar(regras, NOVA)).problemaDaPasta).toContain("notas.json");
    expect(await importar(regras, paraNova)).toMatchObject({
      ok: false,
      erro: { codigo: "campanha-ja-existe" },
    });
    expect(retrato(disco, NOVA)).toEqual(antes);
  });
});

describe("se a Campanha já existe neste computador", () => {
  let regras: ModuloDeRegras;

  /** Importada antes e mudada desde então. */
  beforeEach(async () => {
    regras = await abrir(disco, [srd, talentos]);
    expect(await importar(regras, paraNova)).toEqual({ ok: true });
    regras.acoes.alterarNota(ids.nota, { titulo: "Mudada aqui" });
    regras.acoes.criarNota({ titulo: "Só daqui" });
    expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  });

  const titulos = () => regras.consultas.notas().map(({ titulo }) => titulo);
  const substituir: EscolhasDaImportacao = { destino: { tipo: "substituir", pasta: NOVA } };

  test("o Mestre fica sabendo de qual, e nada acontece sem a escolha dele", async () => {
    disco.criarPasta(PASTA);
    const antes = retrato(disco, NOVA, PASTA);
    expect((await examinar(regras)).existentes).toEqual([{ nome: "Barovia", pasta: NOVA }]);
    expect(await importar(regras, { destino: { tipo: "nova", pasta: PASTA } })).toMatchObject({
      ok: false,
      erro: { codigo: "campanha-ja-existe" },
    });
    expect(retrato(disco, NOVA, PASTA)).toEqual(antes);
  });

  test("é achada pela identidade, também fechada, com outro nome ou só na pasta escolhida", async () => {
    regras.acoes.alterarCampanha({ nome: "Outro nome" });
    await regras.acoes.fecharCampanha();
    const achada = [{ nome: "Outro nome", pasta: NOVA }];
    expect((await examinar(regras)).existentes).toEqual(achada);

    disco.remover("dados", "recentes.json");
    const esquecido = await abrir(disco, [srd, talentos]);
    expect((await examinar(esquecido)).existentes).toEqual([]);
    expect(await examinar(esquecido, NOVA)).toMatchObject({ existentes: achada, problemaDaPasta: null });
  });

  test("outra com o mesmo nome não é a mesma, e as pastas que sumiram não atrapalham", async () => {
    disco.criarPasta(PASTA);
    disco.removerPasta(NOVA);
    await regras.acoes.fecharCampanha();
    const outra = { nome: "Barovia", sistema: "dnd5e-2014", evolucao: "xp", pasta: PASTA } as const;
    expect(await regras.acoes.criarCampanha(outra)).toEqual({ ok: true });
    expect((await examinar(regras)).existentes).toEqual([]);
    expect(await importar(regras, substituir)).toMatchObject({ ok: false });
    expect(
      await importar(regras, { destino: { tipo: "substituir", pasta: PASTA } }),
    ).toMatchObject({ ok: false, erro: { codigo: "campanha-nao-encontrada" } });
    expect(regras.consultas.campanhaAberta()?.evolucao).toBe("xp");
  });

  test.each(["aberta", "fechada"])("substituir a que está %s guarda o estado de antes", async (como) => {
    if (como === "fechada") await regras.acoes.fecharCampanha();
    expect(await importar(regras, substituir)).toEqual({ ok: true });
    expect(titulos()).toEqual(["Sessão 1"]);
    expect(disco.conteudo(NOVA, "notas.json")).toBe(origem.conteudo(PASTA, "notas.json"));
    expect(regras.consultas.avisoDaAbertura()?.mensagem).toContain("cópias");

    const copias = await regras.acoes.listarCopias(NOVA);
    const anterior = copias.ok ? copias.copias.find((copia) => copia.problema === null && copia.notas === 2) : null;
    expect(await regras.acoes.restaurarCopia(NOVA, anterior!.id)).toEqual({ ok: true });
    expect(titulos()).toEqual(["Mudada aqui", "Só daqui"]);
  });

  test("as imagens de antes continuam na pasta, e uma diferente com o mesmo nome não as substitui", async () => {
    await regras.acoes.escolherImagemDaNota(ids.nota, VALE);
    const daqui = regras.consultas.nota(ids.nota)!.imagem!;
    const doMapa = regras.consultas.mapa(ids.mapa)!.imagem;
    disco.colocar(NOVA, doMapa, "outros bytes");
    expect(await importar(regras, substituir)).toEqual({ ok: true });
    expect(disco.conteudo(NOVA, daqui)).toBe("bytes do vale");
    expect(disco.conteudo(NOVA, doMapa)).toBe("outros bytes");
    const novo = regras.consultas.mapa(ids.mapa)!.imagem;
    expect(novo).not.toBe(doMapa);
    expect(disco.conteudo(NOVA, novo)).toBe("bytes do vale");
    const naNota = regras.consultas.nota(ids.nota)!.imagem!;
    expect(naNota).toBe(feita.consultas.nota(ids.nota)!.imagem);

    const reaberto = await abrir(disco, [srd, talentos]);
    expect(await reaberto.acoes.abrirCampanha(NOVA)).toEqual({ ok: true });
    expect(reaberto.consultas.mapa(ids.mapa)!.imagem).toBe(novo);
  });

  test("a cópia tem identidade e nome próprios, e uma não muda a outra", async () => {
    disco.criarPasta(PASTA);
    const original = daCampanha(disco, NOVA);
    const deAntes = regras.consultas.campanhaAberta()!.id;
    expect(await importar(regras, { destino: { tipo: "copia", pasta: PASTA } })).toEqual({ ok: true });
    const copia = regras.consultas.campanhaAberta()!;
    expect(copia).toMatchObject({ nome: "Barovia (cópia)", pasta: PASTA });
    expect(copia.id).not.toBe(deAntes);
    expect(titulos()).toEqual(["Sessão 1"]);
    regras.acoes.criarNota({ titulo: "Só da cópia" });
    await regras.acoes.salvarPendencias();
    expect(daCampanha(disco, NOVA)).toEqual(original);
    expect((await examinar(regras)).existentes).toEqual([{ nome: "Barovia", pasta: NOVA }]);
  });

  test("a cópia não pode ir para a pasta de nenhuma Campanha", async () => {
    const antes = retrato(disco, NOVA);
    expect(await importar(regras, { destino: { tipo: "copia", pasta: NOVA } })).toMatchObject({
      ok: false,
      erro: { codigo: "campanha-ja-existe" },
    });
    expect(retrato(disco, NOVA)).toEqual(antes);
  });

  test("o que o Mestre muda durante a importação também fica entre as cópias", async () => {
    const extrair = disco.extrairImagens.bind(disco);
    disco.extrairImagens = (...pedido) => {
      regras.acoes.criarNota({ titulo: "No último instante" });
      return extrair(...pedido);
    };
    expect(await importar(regras, substituir)).toEqual({ ok: true });
    const copias = await regras.acoes.listarCopias(NOVA);
    expect(copias.ok && copias.copias.some((copia) => copia.problema === null && copia.notas === 3)).toBe(true);
  });

  test("com mudanças que não puderam ser salvas na aberta, nada acontece", async () => {
    disco.falharAoGravar(NOVA, "disco-cheio");
    regras.acoes.criarNota({ titulo: "Não salva" });
    expect(await importar(regras, substituir)).toMatchObject({ ok: false });
    expect(titulos()).toContain("Não salva");
  });
});

describe("Conteúdo próprio que já está neste computador", () => {
  let regras: ModuloDeRegras;
  let classe: string;
  let subclasse: string;
  let pc: string;

  const chaveDe = (id: string) => id.split(":")[1]!;
  const descricao = (id: string) => regras.consultas.itemDaBiblioteca(id)?.texto;
  const proprios = () =>
    regras.consultas
      .biblioteca({ origem: "proprio" })
      .map(({ nome }) => nome)
      .sort();
  const alterar = (em: ModuloDeRegras, id: string, campos: Objeto) =>
    expect(
      em.acoes.alterarNaBiblioteca(id, { ...em.consultas.rascunhoDoItem(id)!, ...campos }),
    ).toEqual({ ok: true });

  /**
   * O outro computador já tem o Conteúdo próprio, igual, e uma Campanha que o cita. A do arquivo
   * tem também um PC com uma classe e a subclasse dela.
   */
  beforeEach(async () => {
    classe = cadastrar(feita, "classe", "Ferreiro", {
      dadoDeVida: 8,
      subclasse: { nome: "Oficina", niveis: [1] },
    });
    subclasse = cadastrar(feita, "subclasse", "Armeiro", { classe: chaveDe(classe) });
    pc = idDe(feita.acoes.criarPersonagem({ tipo: "pc", nome: "Bia" }));
    expect(feita.acoes.alterarFichaCompleta(pc, { classe, subclasse, nivel: 1 })).toEqual({ ok: true });
    await feita.acoes.salvarPendencias();
    await exportar();
    disco.colocar("dados", PROPRIO, origem.conteudo("dados", PROPRIO)!);
    disco.criarPasta(PASTA);
    regras = await abrir(disco, [srd, talentos]);
    const local = { nome: "Local", sistema: "dnd5e-2014", evolucao: "xp", pasta: PASTA } as const;
    expect(await regras.acoes.criarCampanha(local)).toEqual({ ok: true });
    regras.acoes.criarNota({ titulo: "Cita", texto: citando(ids.talento, classe) });
    await regras.acoes.salvarPendencias();
  });

  test("igual ao do arquivo, não há o que perguntar nem o que mudar", async () => {
    const antes = disco.conteudo("dados", PROPRIO);
    expect((await examinar(regras)).conteudoDiferente).toEqual([]);
    expect(await importar(regras, paraNova)).toEqual({ ok: true });
    expect(disco.conteudo("dados", PROPRIO)).toBe(antes);
  });

  describe("diferente do que está no arquivo", () => {
    beforeEach(() => {
      alterar(regras, ids.talento, { nome: "Laçador daqui", texto: [paragrafo("Mudou.")] });
      alterar(regras, classe, { texto: [paragrafo("Mudou.")] });
    });

    test("o Mestre fica sabendo de quais, e nada acontece sem a escolha dele", async () => {
      const antes = retrato(disco, NOVA, PASTA);
      expect((await examinar(regras)).conteudoDiferente).toEqual([
        { id: classe, nome: "Ferreiro", nomeAqui: "Ferreiro", detalhe: "Classe" },
        { id: ids.talento, nome: "Laçador", nomeAqui: "Laçador daqui", detalhe: "Talento" },
      ]);
      expect(await importar(regras, paraNova)).toMatchObject({
        ok: false,
        erro: { codigo: "dados-invalidos" },
      });
      await regras.acoes.salvarPendencias();
      expect(retrato(disco, NOVA, PASTA)).toEqual({ ...antes, dados: retrato(disco).dados });
      expect(regras.consultas.campanhaAberta()?.nome).toBe("Local");
    });

    test("manter o daqui não muda nada na Biblioteca, e os links levam a ele", async () => {
      expect(await importar(regras, { ...paraNova, conteudoDiferente: "manter" })).toEqual({ ok: true });
      expect(proprios()).toEqual(["Armeiro", "Ferreiro", "Laçador daqui"]);
      expect(descricao(ids.talento)).toEqual([paragrafo("Mudou.")]);
      expect(regras.consultas.nota(ids.nota)).toEqual(feita.consultas.nota(ids.nota));
    });

    test("usar o do arquivo vale para todas as Campanhas", async () => {
      expect(await importar(regras, { ...paraNova, conteudoDiferente: "substituir" })).toEqual({ ok: true });
      expect(proprios()).toEqual(["Armeiro", "Ferreiro", "Laçador"]);
      expect(descricao(ids.talento)).toEqual([paragrafo("Faz algo.")]);
      const reaberto = await abrir(disco, [srd, talentos]);
      expect(reaberto.consultas.nomeDoLink(ids.talento)).toBe("Laçador");
    });

    test("ficar com os dois leva os links da importada para o do arquivo", async () => {
      expect(await importar(regras, { ...paraNova, conteudoDiferente: "manter-os-dois" })).toEqual({ ok: true });
      // A subclasse era igual, mas cita a classe: sem outra, ela não serviria à classe nova.
      expect(proprios()).toEqual([
        "Armeiro",
        "Armeiro (cópia)",
        "Ferreiro",
        "Ferreiro (cópia)",
        "Laçador (cópia)",
        "Laçador daqui",
      ]);
      expect(descricao(ids.talento)).toEqual([paragrafo("Mudou.")]);
      const links = () =>
        regras.consultas.nota(ids.nota)!.texto.flatMap(({ trechos }) =>
          trechos.flatMap((trecho) => ("link" in trecho ? regras.consultas.nomeDoLink(trecho.link) : [])),
        );
      expect(links()).toEqual(["Vale", "Laçador (cópia)", "Atento", "Goblin"]);
      const novo = regras.consultas.sugestoesDeLink("Laçador (")[0]!;
      expect(descricao(novo.id)).toEqual([paragrafo("Faz algo.")]);

      const ficha = regras.consultas.personagem(pc)!.fichaCompleta!;
      expect(ficha.classe).not.toBe(classe);
      expect(regras.consultas.nomeDoLink(ficha.classe!)).toBe("Ferreiro (cópia)");
      const nova = ficha.subclasses[ficha.classe!]!;
      expect(regras.consultas.nomeDoLink(nova)).toBe("Armeiro (cópia)");
      expect(regras.consultas.rascunhoDoItem(nova)?.dados).toMatchObject({ classe: chaveDe(ficha.classe!) });

      // A Campanha que já estava aqui continua com o dela.
      expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
      const [cita] = regras.consultas.notas();
      expect(cita!.texto).toEqual(citando(ids.talento, classe));
      expect(regras.consultas.nomeDoLink(ids.talento)).toBe("Laçador daqui");
    });
  });

  test("com o Conteúdo próprio ilegível neste computador, nada muda", async () => {
    disco.colocar("dados", PROPRIO, JSON.stringify({ versaoDoFormato: 99 }));
    const app = montarApp(disco, undefined, [JSON.stringify(srd)]);
    await app.acoes.iniciar();
    const antes = retrato(disco, NOVA);
    const resultado = await app.acoes.importarCampanha(ZIP, paraNova);
    expect(mensagem(resultado)).toContain("versão mais nova");
    expect(retrato(disco, NOVA)).toEqual(antes);
  });
});

describe("um arquivo que não serve é recusado sem mudar nada", () => {
  const MB = 1024 * 1024;
  let regras: ModuloDeRegras;

  beforeEach(async () => {
    regras = await abrir(disco, [srd, talentos]);
  });

  /** As duas ações recusam, e a mensagem tem o trecho dado. */
  async function recusa(entradas: readonly EntradaDeTeste[], trecho: string): Promise<void> {
    levar(entradas);
    const antes = retrato(disco, NOVA);
    const exame = await regras.acoes.examinarExportado(ZIP);
    expect(exame).toMatchObject({ ok: false });
    expect(exame.ok ? "" : exame.erro.mensagem).toContain(trecho);
    expect(mensagem(await importar(regras, paraNova))).toContain(trecho);
    expect(retrato(disco, NOVA)).toEqual(antes);
    expect(regras.consultas.campanhaAberta()).toBeNull();
  }

  const boas = () => origem.exportado(ZIP)!;
  const mais = (nome: string, outros: Partial<EntradaDeTeste> = {}) => [
    ...boas(),
    { nome, conteudo: "x", ...outros },
  ];
  /** Com o JSON de uma entrada mudado. */
  const mexendo = (nome: string, mudar: (dados: Objeto) => unknown) =>
    boas().map((entrada) =>
      entrada.nome === nome
        ? { ...entrada, conteudo: JSON.stringify(mudar(JSON.parse(entrada.conteudo))) }
        : entrada,
    );
  const doExportado = () => boas().find(({ nome }) => nome.startsWith("imagens/"))!.nome;

  test("um que não é .zip, ou não é de uma Campanha", async () => {
    expect(await regras.acoes.examinarExportado("D:\\foto.zip")).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado" },
    });
    await recusa([], "não é uma Campanha exportada");
    await recusa([{ nome: "leia-me.txt", conteudo: "oi" }], "não é uma Campanha exportada");
    await recusa(boas().filter(({ nome }) => nome !== "campanha.json"), "campanha.json");
  });

  test.each([
    "../fora.png",
    "imagens/../../fora.png",
    "..\\fora.png",
    "imagens\\..\\fora.png",
    "/etc/passwd",
    "\\\\servidor\\pasta\\a.png",
    "C:\\Windows\\a.png",
    "C:a.png",
    "imagens/a.png:oculto",
    "imagens/con.png",
    "NUL",
    "aux.json",
    "imagens/a.png\u0000.exe",
  ])("com o caminho %j", async (nome) => {
    await recusa(mais(nome), "caminho que não é permitido");
  });

  test.each(["virus.exe", "imagens/a.svg", "imagens/sub/a.png", "copias/1.json", "Notas.JSON", "./campanha.json"])(
    "com o arquivo %s, que não faz parte de uma Campanha",
    async (nome) => {
      await recusa(mais(nome), "não faz parte");
    },
  );

  test("com uma imagem que a Campanha não usa", async () => {
    await recusa(mais("imagens/sobrando.png"), "não faz parte");
  });

  test("com um atalho ou uma entrada cifrada", async () => {
    await recusa(mais("imagens/atalho.png", { tipo: "outro" }), "não faz parte");
  });

  test("com um nome repetido, mesmo que só mudem as maiúsculas", async () => {
    await recusa(mais("campanha.json"), "mais de uma vez");
    await recusa(mais(doExportado().replace("imagens/id", "imagens/ID")), "mais de uma vez");
    // Os pedaços de um Mapa ficam em uma pasta com o nome da imagem sem a extensão.
    await recusa(mais(doExportado().replace(".png", ".jpg")), "mais de uma vez");
  });

  test("grande demais, comprimido demais ou com arquivos demais", async () => {
    const imagem = doExportado();
    const comTamanho = (tamanho: number, comprimido: number) =>
      boas().map((entrada) => (entrada.nome === imagem ? { ...entrada, tamanho, comprimido } : entrada));
    await recusa(comTamanho(500 * MB, MB), "comprimido demais");
    await recusa(comTamanho(30_000 * MB, 30_000 * MB), "grande demais");
    await recusa(
      boas().map((entrada) =>
        entrada.nome === "notas.json" ? { ...entrada, tamanho: 65 * MB, comprimido: 65 * MB } : entrada,
      ),
      "grande demais",
    );
    await recusa(
      [...boas(), ...Array.from({ length: 20_000 }, (_, n) => ({ nome: `imagens/${n}.png`, conteudo: "x" }))],
      "arquivos demais",
    );
  });

  test("muitas entradas pequenas não escondem a compressão exagerada do conjunto", async () => {
    const pequenas = Array.from({ length: 3000 }, (_, n) => ({
      nome: `imagens/${n}.png`,
      conteudo: "x",
      tamanho: MB,
      comprimido: 1000,
    }));
    await recusa([...boas(), ...pequenas], "comprimido demais");
  });

  test("com um JSON danificado, em qualquer parte", async () => {
    for (const nome of ["exportacao.json", "campanha.json", "notas.json", "mapas.json"]) {
      const cortadas = boas().map((entrada) =>
        entrada.nome === nome ? { ...entrada, conteudo: entrada.conteudo.slice(0, -20) } : entrada,
      );
      await recusa(cortadas, "danificado");
    }
    await recusa(mexendo("notas.json", (dados) => ({ ...dados, notas: [{ id: 1 }] })), "notas.json");
    await recusa(mexendo("exportacao.json", (dados) => ({ ...dados, pacotes: [{ id: 1 }] })), "danificado");
  });

  test("com níveis demais, uns dentro dos outros", async () => {
    const funda = (niveis: number) => `${"[".repeat(niveis)}${"]".repeat(niveis)}`;
    for (const nome of ["exportacao.json", "notas.json"]) {
      const fundas = boas().map((entrada) =>
        entrada.nome === nome
          ? { ...entrada, conteudo: entrada.conteudo.replace("{", `{"extra": ${funda(5000)},`) }
          : entrada,
      );
      await recusa(fundas, "danificado");
    }
  });

  test("com Conteúdo próprio que não serve, que se repete ou que se passa por Conteúdo base", async () => {
    const comItens = (mudar: (itens: Objeto[]) => unknown[]) =>
      mexendo("exportacao.json", (dados) => ({
        ...dados,
        conteudoProprio: mudar(dados.conteudoProprio as Objeto[]),
      }));
    await recusa(comItens(([um]) => [{ ...um, dados: { inventado: 1 } }]), "danificado");
    await recusa(comItens(([um]) => [{ ...um, tipo: { toString: null } }]), "danificado");
    await recusa(comItens(([um]) => [um, um]), "danificado");
    await recusa(comItens(([um]) => [{ ...um, chave: "atento" }]), "danificado");
  });

  test("de uma versão mais nova, com o aviso para atualizar", async () => {
    const nova = (dados: Objeto) => ({ ...dados, versaoDoFormato: 99 });
    // Mesmo que ela traga arquivos que esta não conhece.
    await recusa([...mexendo("exportacao.json", nova), { nome: "combates.json", conteudo: "{}" }], "versão mais nova");
    await recusa(mexendo("notas.json", nova), "versão mais nova");
    await recusa(mexendo("campanha.json", nova), "versão mais nova");
  });

  test("com um arquivo que não é imagem no lugar de uma", async () => {
    levar(
      boas().map((entrada) =>
        entrada.nome === doExportado() ? { ...entrada, conteudo: "não é imagem" } : entrada,
      ),
    );
    const antes = retrato(disco, NOVA);
    expect(mensagem(await importar(regras, paraNova))).toContain("imagem");
    expect(retrato(disco, NOVA)).toEqual(antes);
  });
});

test("a pasta das imagens pode vir como entrada, como nos arquivos de outros programas", async () => {
  levar([{ nome: "imagens/", conteudo: "", tipo: "pasta" }, ...origem.exportado(ZIP)!]);
  expect(await importar(await abrir(disco), paraNova)).toEqual({ ok: true });
});

test("um arquivo de uma versão anterior é migrado ao abrir", async () => {
  const antigas = JSON.stringify({
    versaoDoFormato: 1,
    notas: [{ id: "n-1", titulo: "Antiga", texto: "Uma linha.", etiquetas: [], imagem: null }],
  });
  levar(
    origem
      .exportado(ZIP)!
      .filter(({ nome }) => ["exportacao.json", "campanha.json"].includes(nome))
      .concat({ nome: "notas.json", conteudo: antigas }),
  );
  const regras = await abrir(disco);
  expect(await importar(regras, paraNova)).toEqual({ ok: true });
  expect(regras.consultas.nota("n-1")).toMatchObject({ titulo: "Antiga", texto: [paragrafo("Uma linha.")] });
});

describe("uma falha no meio", () => {
  /** Cada mudança em disco, uma de cada vez, até uma importação passar sem falhar. */
  async function emCadaMudanca(
    preparar: () => Promise<ModuloDeRegras>,
    escolhas: EscolhasDaImportacao,
    conferir: (resultado: Resultado, regras: ModuloDeRegras) => Promise<void>,
  ): Promise<number> {
    for (let posicao = 0; ; posicao++) {
      const regras = await preparar();
      disco.falharNaMudanca(posicao, "uma vez");
      const resultado = await importar(regras, escolhas);
      if (!disco.normalizarMudancas()) return posicao;
      await conferir(resultado, regras);
    }
  }

  test("em uma pasta nova não deixa meia Campanha nem Conteúdo próprio", async () => {
    let antes: unknown;
    const vezes = await emCadaMudanca(
      async () => {
        disco = novoDisco();
        levar(origem.exportado(ZIP)!);
        const regras = await abrir(disco, [srd, talentos]);
        cadastrar(regras, "talento", "Daqui");
        await regras.acoes.salvarPendencias();
        antes = retrato(disco, NOVA);
        return regras;
      },
      paraNova,
      async (resultado, regras) => {
        await regras.acoes.salvarPendencias();
        // Depois que ela está inteira na pasta, só falham a cópia de segurança e as recentes.
        if (resultado.ok) return expect(daCampanha(disco, NOVA)).toEqual(daCampanha(origem, PASTA));
        expect(retrato(disco, NOVA)).toEqual(antes);
        expect(regras.consultas.campanhaAberta()).toBeNull();
        expect(await importar(regras, paraNova)).toEqual({ ok: true });
      },
    );
    expect(vezes).toBeGreaterThan(5);
  });

  test("se já está inteira na pasta e só não abriu, o Mestre fica sabendo", async () => {
    const regras = await abrir(disco, [srd, talentos]);
    const gravar = disco.gravarTexto.bind(disco);
    disco.gravarTexto = async (pasta, arquivo, texto) => {
      await gravar(pasta, arquivo, texto);
      if (arquivo === "campanha.json") disco.removerPasta(NOVA);
    };
    const resultado = await importar(regras, paraNova);
    expect(mensagem(resultado)).toContain("foi importada");
    expect(mensagem(resultado)).toContain("não abriu");
  });

  test("ao substituir, ou nada mudou ou abrir de novo termina", async () => {
    let antes: unknown;
    const substituir: EscolhasDaImportacao = { destino: { tipo: "substituir", pasta: NOVA } };
    await emCadaMudanca(
      async () => {
        disco = novoDisco();
        levar(origem.exportado(ZIP)!);
        const regras = await abrir(disco, [srd, talentos]);
        expect(await importar(regras, paraNova)).toEqual({ ok: true });
        regras.acoes.alterarNota(ids.nota, { titulo: "Mudada aqui" });
        await regras.acoes.salvarPendencias();
        antes = daCampanha(disco, NOVA);
        return regras;
      },
      substituir,
      async (resultado) => {
        const reaberto = await abrir(disco, [srd, talentos]);
        const pendente = disco.arquivos(NOVA).includes("copias/restauracao.json");
        expect(await reaberto.acoes.abrirCampanha(NOVA)).toEqual({ ok: true });
        await reaberto.acoes.salvarPendencias();
        const depois = daCampanha(disco, NOVA);
        if (resultado.ok || pendente) expect(depois).toEqual(daCampanha(origem, PASTA));
        else expect(depois).toEqual(antes);
      },
    );
  });
});

describe("o inventário de um Personagem", () => {
  let pc: string;
  /** De Conteúdo próprio: uma arma, uma armadura mágica que não diz qual é e a armadura que ela é. */
  let proprios: { martelo: string; couraca: string; escama: string };

  beforeEach(async () => {
    const escama = cadastrar(feita, "equipamento", "Escama Negra", {
      categoria: "armadura",
      armadura: "media",
      ca: 14,
      peso: 20,
    });
    const martelo = cadastrar(feita, "equipamento", "Martelo da Forja", {
      categoria: "arma",
      grupo: "marcial",
      alcance: "corpo-a-corpo",
      dano: { formula: "1d10", tipo: "concussao" },
      propriedades: [],
      peso: 5,
    });
    const couraca = cadastrar(feita, "item-magico", "Couraça Viva", {
      tipoDeItem: "armadura",
      raridade: "raro",
      sintonizacao: { requisito: "" },
    });
    proprios = { martelo, couraca, escama };
    pc = idDe(feita.acoes.criarPersonagem({ tipo: "pc", nome: "Bia" }));
    const { alterarFichaCompleta, acrescentarAoInventario, alterarNoInventario, alterarMoedas } = feita.acoes;
    const mudanca = {
      classe: "classe:fighter",
      nivel: 1,
      atributos: { for: 16, des: 14, con: 12, int: 10, sab: 10, car: 10 },
    };
    expect(alterarFichaCompleta(pc, mudanca)).toEqual({ ok: true });
    expect(alterarMoedas(pc, { pc: 7, po: 120 })).toEqual({ ok: true });
    const por = (novo: NovoItemDoInventario, como: MudancaNoInventario) => {
      const linha = idDe(acrescentarAoInventario(pc, novo));
      expect(alterarNoInventario(pc, linha, como)).toEqual({ ok: true });
      return linha;
    };
    const magica = por(
      { item: "item-magico:weapon-1-2-or-3" },
      { equipado: true, base: "equipamento:longsword" },
    );
    const { alvo } = fichaCompletaDe(feita, pc).decisoes.find(({ alvo }) => alvo.linha === magica)!;
    expect(alterarFichaCompleta(pc, { decisoes: [{ ...alvo, opcoes: ["plus-2"] }] })).toEqual({ ok: true });
    por({ item: "item-magico:cloak-of-protection" }, { equipado: true, sintonizado: true });
    const doMartelo = por({ item: martelo }, { equipado: true });
    por({ item: couraca }, { equipado: true, sintonizado: true, base: escama });
    por({ nome: "Carta de Strahd" }, { quantidade: 3, peso: 0.1 });
    expect(alterarFichaCompleta(pc, { fixados: { [`ataque:${doMartelo}`]: 9 } })).toEqual({ ok: true });
    await exportar();
  });

  /** O que a tela mostra e depende do inventário. */
  function conferir(regras: ModuloDeRegras, copia = ""): void {
    const { inventario, ca, ataques } = fichaCompletaDe(regras, pc);
    const { itens, sintonizacao, moedas, peso } = inventario;
    expect(
      itens.map(({ nome, quantidade, equipado, sintonizado }) => [nome, quantidade, equipado, sintonizado]),
    ).toEqual([
      ["Espada Longa (Arma +1, +2 ou +3)", 1, true, false],
      ["Manto de Proteção", 1, true, true],
      [`Martelo da Forja${copia}`, 1, true, false],
      [`Escama Negra${copia} (Couraça Viva${copia})`, 1, true, true],
      ["Carta de Strahd", 3, false, false],
    ]);
    expect(sintonizacao.usados).toBe(2);
    expect(moedas.map(({ quantidade }) => quantidade)).toEqual([7, 0, 0, 120, 0]);
    expect(peso.total).toBe("28,07 kg"); // 1,5 + 5 + 20 + 0,3 + 1,27
    expect(ca.escrito).toBe("17"); // 14 + 2 + 1
    expect(ataques.map(({ ataque, danos }) => [ataque.escrito, danos[0]!.valor.escrito])).toEqual([
      ["+7", "1d8+5"],
      ["+9", "1d10+3"],
      ["+5", "4"],
    ]);
  }

  test("chega inteiro a outro computador, com o Conteúdo próprio que ele usa e a base dele", async () => {
    conferir(feita);
    const levado = origem.exportado(ZIP)!.map(({ conteudo }) => conteudo).join();
    for (const id of Object.values(proprios)) expect(levado).toContain(id.split(":")[1]);

    const regras = await abrir(disco, [srd, talentos]);
    expect(await importar(regras, paraNova)).toEqual({ ok: true });
    conferir(regras);
    expect(regras.consultas.personagem(pc)).toEqual(feita.consultas.personagem(pc));
    for (const id of Object.values(proprios)) {
      expect(regras.consultas.itemDaBiblioteca(id)).toEqual(feita.consultas.itemDaBiblioteca(id));
    }
    const reaberto = await abrir(disco, [srd, talentos]);
    expect(await reaberto.acoes.abrirCampanha(NOVA)).toEqual({ ok: true });
    conferir(reaberto);
  });

  test("ao ficar com os dois Conteúdos próprios, o inventário e a base levam aos do arquivo", async () => {
    disco.colocar("dados", PROPRIO, origem.conteudo("dados", PROPRIO)!);
    const regras = await abrir(disco, [srd, talentos]);
    for (const id of Object.values(proprios)) {
      const rascunho = { ...regras.consultas.rascunhoDoItem(id)!, texto: [paragrafo("Mudou.")] };
      expect(regras.acoes.alterarNaBiblioteca(id, rascunho)).toEqual({ ok: true });
    }
    expect(await importar(regras, { ...paraNova, conteudoDiferente: "manter-os-dois" })).toEqual({ ok: true });
    conferir(regras, " (cópia)");
    const { inventario } = regras.consultas.personagem(pc)!;
    const citados = inventario.itens.flatMap(({ item, base }) => [item, base]);
    for (const id of Object.values(proprios)) expect(citados).not.toContain(id);
  });
});

describe("as magias de um Personagem", () => {
  let pc: string;
  let propria: string;

  beforeEach(async () => {
    propria = cadastrar(feita, "magia", "Névoa de Barovia", {
      nivel: 1,
      escola: "evocacao",
      tempoDeConjuracao: "1 ação",
      alcance: "Toque",
      duracao: "Instantânea",
      componentes: { verbal: true, somatico: false, material: "" },
      classes: ["wizard"],
    });
    pc = idDe(feita.acoes.criarPersonagem({ tipo: "pc", nome: "Ezmerelda" }));
    const mudanca = {
      classe: "classe:wizard",
      nivel: 1,
      atributos: { for: 8, des: 14, con: 12, int: 16, sab: 10, car: 10 },
      magias: {
        [propria]: { preparada: true },
        "magia:magic-missile": {},
        "magia:fire-bolt": {},
      },
      fixados: { "cd-de-magia:int": 15, "espacos:1": 3 },
    };
    expect(feita.acoes.alterarFichaCompleta(pc, mudanca)).toEqual({ ok: true });
    await exportar();
  });

  /** O que a tela mostra e depende das magias. */
  function conferir(regras: ModuloDeRegras, copia = ""): void {
    const { magias, conjuracao } = fichaCompletaDe(regras, pc);
    expect(
      magias.grupos.map(({ titulo, itens }) => [titulo, itens.map(({ nome, preparada }) => [nome, preparada])]),
    ).toEqual([
      ["Truques", [["Raio de Fogo", null]]],
      ["1º nível", [["Mísseis Mágicos", false], [`Névoa de Barovia${copia}`, true]]],
    ]);
    expect(magias.limites.map(({ usadas }) => usadas)).toEqual([1, 2, 1]);
    expect(conjuracao.habilidades[0]!.cd.escrito).toBe("15");
    expect(conjuracao.espacos[0]!.total.escrito).toBe("3");
  }

  test("chegam inteiras a outro computador, com a de Conteúdo próprio", async () => {
    conferir(feita);
    const regras = await abrir(disco, [srd, talentos]);
    expect(await importar(regras, paraNova)).toEqual({ ok: true });
    conferir(regras);
    expect(regras.consultas.personagem(pc)).toEqual(feita.consultas.personagem(pc));
    expect(regras.consultas.itemDaBiblioteca(propria)).toEqual(feita.consultas.itemDaBiblioteca(propria));
    const reaberto = await abrir(disco, [srd, talentos]);
    expect(await reaberto.acoes.abrirCampanha(NOVA)).toEqual({ ok: true });
    conferir(reaberto);
  });

  test("ao ficar com os dois Conteúdos próprios, a magia leva à do arquivo", async () => {
    disco.colocar("dados", PROPRIO, origem.conteudo("dados", PROPRIO)!);
    const regras = await abrir(disco, [srd, talentos]);
    const rascunho = { ...regras.consultas.rascunhoDoItem(propria)!, texto: [paragrafo("Mudou.")] };
    expect(regras.acoes.alterarNaBiblioteca(propria, rascunho)).toEqual({ ok: true });
    expect(await importar(regras, { ...paraNova, conteudoDiferente: "manter-os-dois" })).toEqual({ ok: true });
    conferir(regras, " (cópia)");
  });
});

describe("as características opcionais de um Personagem", () => {
  const iniciativa = (numero: number) => [{ tipo: "bonus", em: "iniciativa", valor: { de: "fixo", numero } }];
  let pc: string;
  let proprias: { estilo: string; ligada: string };

  beforeEach(async () => {
    const [estilo, ligada] = [
      { nome: "Olho Vivo", dados: { escolha: "fighting-style", efeitos: iniciativa(3) } },
      { nome: "Passo Leve", dados: { efeitos: iniciativa(5) } },
    ].map(({ nome, dados }) =>
      cadastrar(feita, "caracteristica-opcional", nome, { classes: ["fighter"], ...dados }),
    ) as [string, string];
    proprias = { estilo, ligada };
    pc = idDe(feita.acoes.criarPersonagem({ tipo: "pc", nome: "Ismark" }));
    const { alterarFichaCompleta } = feita.acoes;
    const mudanca = { classe: "classe:fighter", nivel: 1, caracteristicasOpcionais: { [ligada]: true } };
    expect(alterarFichaCompleta(pc, { ...mudanca, atributos: { des: 10 } })).toEqual({ ok: true });
    const { alvo } = fichaCompletaDe(feita, pc).decisoes.find(({ alvo }) => alvo.chave === "fighting-style")!;
    expect(alterarFichaCompleta(pc, { decisoes: [{ ...alvo, opcoes: [estilo] }] })).toEqual({ ok: true });
    await exportar();
  });

  /** O que a tela mostra e depende delas. */
  function conferir(regras: ModuloDeRegras, copia = ""): void {
    const { iniciativa, caracteristicasOpcionais, decisoes } = fichaCompletaDe(regras, pc);
    expect(iniciativa.escrito).toBe("+8");
    expect(caracteristicasOpcionais.filter(({ ligada }) => ligada).map(({ nome }) => nome)).toEqual([
      `Passo Leve${copia}`,
    ]);
    const estilo = decisoes.find(({ alvo }) => alvo.chave === "fighting-style")!;
    expect(estilo.lugares.map(({ nome }) => nome)).toEqual([`Olho Vivo${copia}`]);
  }

  test("chegam a outro computador, a ligada e a escolhida, com o Conteúdo próprio", async () => {
    conferir(feita);
    const regras = await abrir(disco, [srd, talentos]);
    expect(await importar(regras, paraNova)).toEqual({ ok: true });
    conferir(regras);
    expect(regras.consultas.personagem(pc)).toEqual(feita.consultas.personagem(pc));
  });

  test("ao ficar com os dois Conteúdos próprios, a Ficha leva às do arquivo", async () => {
    disco.colocar("dados", PROPRIO, origem.conteudo("dados", PROPRIO)!);
    const regras = await abrir(disco, [srd, talentos]);
    for (const id of Object.values(proprias)) {
      const rascunho = { ...regras.consultas.rascunhoDoItem(id)!, texto: [paragrafo("Mudou.")] };
      expect(regras.acoes.alterarNaBiblioteca(id, rascunho)).toEqual({ ok: true });
    }
    expect(await importar(regras, { ...paraNova, conteudoDiferente: "manter-os-dois" })).toEqual({ ok: true });
    conferir(regras, " (cópia)");
  });
});
