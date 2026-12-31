import { beforeEach, describe, expect, test } from "vitest";
import type {
  Mapa,
  ModuloDeRegras,
  Nota,
  Personagem,
  Resultado,
  ResultadoDaCriacao,
  TextoFormatado,
} from "../../src/regras";
import { abrirApp, ArmazenamentoEmMemoria, pedacosDe } from "./apoio";

const PASTA = "D:\\Mesas\\Barovia";
const RETRATO = "C:\\Imagens\\retrato.png";
const VALE = "C:\\Imagens\\Vale.png";
const EXCLUSAO = "2026-01-10T20:00:00.000Z";

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  disco.colocarImagemNoComputador(RETRATO, "bytes do retrato");
  disco.colocarImagemNoComputador(VALE, "bytes do vale", { largura: 8000, altura: 6000 });
  regras = await abrirApp(disco);
  await regras.acoes.criarCampanha({
    nome: "Barovia",
    sistema: "dnd5e-2014",
    evolucao: "marco",
    pasta: PASTA,
  });
});

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

function criarNota(titulo: string, texto: TextoFormatado = []): string {
  return idDe(regras.acoes.criarNota({ titulo, texto }));
}

function criarPersonagem(nome: string, anotacoes: TextoFormatado = []): string {
  return idDe(regras.acoes.criarPersonagem({ tipo: "npc", nome, anotacoes }));
}

async function criarMapa(nome: string): Promise<string> {
  return idDe(await regras.acoes.criarMapa({ nome, imagem: VALE }));
}

function citando(...ids: string[]): TextoFormatado {
  return [{ tipo: "paragrafo", trechos: ids.map((link) => ({ link })) }];
}

/** Um item de cada tipo, com o que cada um tem de próprio, todos citando `alvo`. */
async function umDeCada(alvo: string): Promise<{ nota: string; personagem: string; mapa: string }> {
  const nota = criarNota("Diário", citando(alvo));
  const personagem = criarPersonagem("Ireena", citando(alvo));
  await regras.acoes.escolherImagemDoPersonagem(personagem, RETRATO);
  const mapa = await criarMapa("Vale");
  const marcador = idDe(regras.acoes.criarMarcador(mapa, { x: 0.25, y: 0.75 }));
  regras.acoes.ligarMarcador(marcador, alvo);
  return { nota, personagem, mapa };
}

function itens(): { nota: Nota; personagem: Personagem; mapa: Mapa } {
  const { consultas } = regras;
  return {
    nota: consultas.notas()[0]!,
    personagem: consultas.personagens()[0]!,
    mapa: consultas.mapas()[0]!,
  };
}

function nomesNaLixeira(): string[] {
  return regras.consultas.lixeira().map(({ nome }) => nome);
}

/** Fecha o app e o abre de novo, um pouco mais tarde. */
async function reabrir(agora?: string): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  await cair(agora);
}

/** O app fecha sem salvar o que falta. */
async function cair(agora?: string): Promise<void> {
  regras = await abrirApp(disco, agora);
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
}

describe("excluir", () => {
  test("leva o item de qualquer tipo para a Lixeira e o tira de todo o resto", async () => {
    const alvo = criarNota("Alvo");
    const { nota, personagem, mapa } = await umDeCada(alvo);
    const marcador = regras.consultas.marcadores(mapa)[0]!.id;
    expect(regras.consultas.citacoes(alvo)).toHaveLength(3);

    for (const id of [nota, personagem, mapa]) {
      expect(regras.acoes.excluir(id)).toEqual({ ok: true });
      expect(regras.consultas.item(id)).toBeNull();
      expect(regras.consultas.resumo(id)).toBeNull();
    }
    expect(regras.consultas.personagens()).toEqual([]);
    expect(regras.consultas.mapas()).toEqual([]);
    expect(regras.consultas.notas()).toMatchObject([{ id: alvo }]);
    expect(regras.consultas.marcador(marcador)).toBeNull();
    expect(regras.consultas.sugestoesDeLink("")).toMatchObject([{ id: alvo }]);
    expect(regras.consultas.citacoes(alvo)).toEqual([]);
    expect(regras.consultas.lixeira()).toEqual([
      { tipo: "nota", id: nota, nome: "Diário", excluidoEm: EXCLUSAO },
      { tipo: "personagem", id: personagem, nome: "Ireena", excluidoEm: EXCLUSAO },
      { tipo: "mapa", id: mapa, nome: "Vale", excluidoEm: EXCLUSAO },
    ]);
  });

  test("os links para ele continuam onde estão e aparecem como item excluído", async () => {
    const ireena = criarPersonagem("Ireena");
    const diario = criarNota("Diário", citando(ireena));
    const mapa = await criarMapa("Vale");
    const marcador = idDe(regras.acoes.criarMarcador(mapa, { x: 0, y: 0 }));
    regras.acoes.ligarMarcador(marcador, ireena);

    regras.acoes.excluir(ireena);
    expect(regras.consultas.nomeDoLink(ireena)).toBe("item excluído");
    expect(regras.consultas.textoPuro(citando(ireena))).toBe("item excluído");
    expect(regras.consultas.nota(diario)?.texto).toEqual(citando(ireena));
    expect(regras.consultas.marcador(marcador)?.marcador.links).toEqual([ireena]);
    expect(regras.acoes.ligarMarcador(marcador, ireena)).toMatchObject({
      ok: false,
      erro: { codigo: "item-nao-encontrado" },
    });
  });

  test("um item na Lixeira não pode ser alterado nem excluído de novo", () => {
    const nota = criarNota("Diário");
    regras.acoes.excluir(nota);
    const recusa = { ok: false, erro: { codigo: "item-nao-encontrado" } };
    expect(regras.acoes.alterarNota(nota, { titulo: "X" })).toMatchObject(recusa);
    expect(regras.acoes.excluir(nota)).toMatchObject(recusa);
    expect(regras.acoes.excluir("nenhum")).toMatchObject(recusa);
    expect(nomesNaLixeira()).toEqual(["Diário"]);
  });

  test("a etiqueta que só ele usava deixa de ser oferecida", () => {
    regras.acoes.excluir(idDe(regras.acoes.criarNota({ titulo: "Vila", etiquetas: ["local"] })));
    expect(regras.consultas.etiquetasDasNotas()).toEqual([]);
  });

  test("a Lixeira continua ao reabrir, com o excluído por último primeiro", async () => {
    const [a, b] = [criarNota("A"), criarPersonagem("B")];
    regras.acoes.excluir(b);
    await reabrir("2026-01-11T09:00:00.000Z");
    regras.acoes.excluir(a);
    await reabrir();
    expect(regras.consultas.lixeira()).toEqual([
      { tipo: "nota", id: a, nome: "A", excluidoEm: "2026-01-11T09:00:00.000Z" },
      { tipo: "personagem", id: b, nome: "B", excluidoEm: EXCLUSAO },
    ]);
  });

  test("sem Campanha aberta não há Lixeira", async () => {
    const nota = criarNota("Diário");
    regras.acoes.excluir(nota);
    await regras.acoes.fecharCampanha();
    expect(regras.consultas.lixeira()).toEqual([]);
    const recusa = { ok: false, erro: { codigo: "nenhuma-campanha-aberta" } };
    expect(regras.acoes.excluir(nota)).toMatchObject(recusa);
    expect(regras.acoes.restaurar(nota)).toMatchObject(recusa);
  });

  test("uma imagem que ainda estava sendo copiada volta com o item", async () => {
    const ireena = criarPersonagem("Ireena");
    disco.segurarGravacoes();
    const copia = regras.acoes.escolherImagemDoPersonagem(ireena, RETRATO);
    await expect.poll(() => disco.seguradas).toBeGreaterThan(0);
    regras.acoes.excluir(ireena);
    disco.soltarGravacoes();
    expect(await copia).toEqual({ ok: true });
    regras.acoes.restaurar(ireena);
    const { imagem } = regras.consultas.personagem(ireena)!;
    expect(disco.conteudo(PASTA, imagem!)).toBe("bytes do retrato");
  });
});

describe("restaurar", () => {
  test("traz tudo de volta, com os links dele e para ele, mesmo depois de reabrir", async () => {
    const alvo = criarNota("Zzz");
    const { nota, personagem, mapa } = await umDeCada(alvo);
    regras.acoes.alterarNota(alvo, { texto: citando(nota, personagem, mapa) });
    const antes = itens();
    const citacoes = regras.consultas.citacoes(alvo);
    for (const id of [nota, personagem, mapa]) regras.acoes.excluir(id);
    await reabrir();

    for (const id of [nota, personagem, mapa]) {
      expect(regras.acoes.restaurar(id)).toEqual({ ok: true });
      expect(regras.consultas.citacoes(id)).toMatchObject([{ id: alvo }]);
    }
    expect(regras.consultas.textoPuro(citando(nota, personagem, mapa))).toBe("DiárioIreenaVale");
    expect(regras.consultas.citacoes(alvo)).toEqual(citacoes);
    expect(regras.consultas.lixeira()).toEqual([]);
    expect(itens()).toEqual(antes);
    await reabrir();
    expect(itens()).toEqual(antes);
    expect(regras.consultas.lixeira()).toEqual([]);
  });

  test("só vale para o que está na Lixeira", () => {
    const recusa = { ok: false, erro: { codigo: "item-nao-encontrado" } };
    expect(regras.acoes.restaurar(criarNota("Diário"))).toMatchObject(recusa);
    expect(regras.acoes.restaurar("nenhum")).toMatchObject(recusa);
    expect(regras.consultas.notas()).toHaveLength(1);
  });
});

describe("fechar ou falhar no meio", () => {
  function ondeEsta(id: string): string[] {
    const { item, lixeira } = regras.consultas;
    return [
      ...(item(id) ? ["Campanha"] : []),
      ...(lixeira().some((excluido) => excluido.id === id) ? ["Lixeira"] : []),
    ];
  }

  test.each([
    ["excluir", "Campanha", "Lixeira"],
    ["restaurar", "Lixeira", "Campanha"],
  ] as const)("ao %s, o item está sempre em um lugar, e em um só", async (acao, antes, depois) => {
    const { nota, personagem, mapa } = await umDeCada("x");
    const todos = [nota, personagem, mapa];
    if (acao === "restaurar") for (const id of todos) regras.acoes.excluir(id);
    await reabrir();

    const agir = (): Resultado[] => todos.map((id) => regras.acoes[acao](id));
    disco.falharAoGravar(PASTA, "disco-cheio");
    agir();
    expect(await regras.acoes.salvarPendencias()).toMatchObject({ ok: false });
    expect(todos.map(ondeEsta)).toEqual(todos.map(() => [depois]));
    await cair();
    expect(todos.map(ondeEsta)).toEqual(todos.map(() => [antes]));

    // Uma gravação de cada vez: o app pode cair depois de qualquer uma delas.
    disco.normalizarGravacao(PASTA);
    const jaFeitas = disco.gravacoes.length;
    const inicial = new Map(disco.arquivos(PASTA).map((nome) => [nome, disco.conteudo(PASTA, nome)!]));
    agir();
    await regras.acoes.salvarPendencias();
    const passos = disco.gravacoes.slice(jaFeitas);
    expect(passos.length).toBeGreaterThan(0);
    for (const [nome, conteudo] of inicial) disco.colocar(PASTA, nome, conteudo);
    for (const { caminho, conteudo } of passos) {
      disco.colocar(PASTA, caminho, conteudo);
      await cair();
      for (const id of todos) expect(ondeEsta(id)).toHaveLength(1);
    }
    expect(todos.map(ondeEsta)).toEqual(todos.map(() => [depois]));
  });
});

describe("apagar de vez", () => {
  const recusa = { ok: false, erro: { codigo: "item-nao-encontrado" } };
  const semAviso = { ok: true, aviso: null };

  async function comRetrato(nome: string): Promise<{ id: string; imagem: string }> {
    const id = criarPersonagem(nome);
    await regras.acoes.escolherImagemDoPersonagem(id, RETRATO);
    return { id, imagem: regras.consultas.personagem(id)!.imagem! };
  }

  test("o item sai da Lixeira para sempre, com a imagem, e os links dizem item excluído", async () => {
    const { id, imagem } = await comRetrato("Ireena");
    const diario = criarNota("Diário", citando(id));
    regras.acoes.excluir(id);
    expect(disco.arquivos(PASTA)).toContain(imagem);
    expect(await regras.acoes.apagarDeVez(id)).toEqual(semAviso);
    await reabrir();
    expect(regras.consultas.lixeira()).toEqual([]);
    expect(regras.consultas.personagens()).toEqual([]);
    expect(disco.arquivos(PASTA)).not.toContain(imagem);
    expect(regras.consultas.nota(diario)?.texto).toEqual(citando(id));
    expect(regras.consultas.nomeDoLink(id)).toBe("item excluído");
    expect(regras.acoes.restaurar(id)).toMatchObject(recusa);
  });

  test("só vale para o que está na Lixeira", async () => {
    const nota = criarNota("Diário");
    expect(await regras.acoes.apagarDeVez(nota)).toMatchObject(recusa);
    expect(await regras.acoes.apagarDeVez("nenhum")).toMatchObject(recusa);
    expect(regras.consultas.nota(nota)).not.toBeNull();
    await regras.acoes.fecharCampanha();
    expect(await regras.acoes.apagarDeVez(nota)).toMatchObject({
      ok: false,
      erro: { codigo: "nenhuma-campanha-aberta" },
    });
  });

  test("a imagem fica enquanto outro item a usar, mesmo que ele também esteja na Lixeira", async () => {
    const { id: original, imagem } = await comRetrato("Guarda");
    const copia = idDe(regras.acoes.duplicarPersonagem(original));
    const outra = idDe(regras.acoes.duplicarPersonagem(original));
    for (const id of [original, copia]) regras.acoes.excluir(id);
    expect(await regras.acoes.apagarDeVez(original)).toEqual(semAviso);
    expect(disco.arquivos(PASTA)).toContain(imagem);

    regras.acoes.alterarPersonagem(outra, { imagem: null });
    regras.acoes.restaurar(copia);
    expect(regras.consultas.personagem(copia)?.imagem).toBe(imagem);
    regras.acoes.excluir(copia);
    expect(await regras.acoes.apagarDeVez(copia)).toEqual(semAviso);
    expect(disco.arquivos(PASTA)).not.toContain(imagem);
  });

  test("de um Mapa, apaga também a imagem dividida em pedaços", async () => {
    const mapa = await criarMapa("Vale");
    const { imagem } = regras.consultas.mapa(mapa)!;
    await expect.poll(() => regras.consultas.preparoDoMapa(mapa).situacao).toBe("pronto");
    expect(disco.arquivos(PASTA)).toContain(pedacosDe(imagem));
    regras.acoes.excluir(mapa);
    expect(await regras.acoes.apagarDeVez(mapa)).toEqual(semAviso);
    expect(disco.arquivos(PASTA)).toEqual(["campanha.json", "mapas.json"]);
  });

  test("excluir um Mapa interrompe a preparação dele, que recomeça se ele voltar", async () => {
    disco.segurarPreparacoes();
    const mapa = await criarMapa("Vale");
    const outro = await criarMapa("Castelo");
    regras.acoes.excluir(mapa);
    expect(disco.preparacoes.map(({ cancelada }) => cancelada)).toEqual([true, false]);
    regras.acoes.restaurar(mapa);
    expect(regras.consultas.preparoDoMapa(mapa)).toEqual({ situacao: "pendente" });
    expect(regras.acoes.prepararMapa(mapa)).toEqual({ ok: true });
    expect(disco.preparacoes).toHaveLength(3);
    expect(regras.consultas.preparoDoMapa(outro).situacao).toBe("preparando");
  });

  describe("com imagens divididas entre tipos por fora do aplicativo", () => {
    const imagem = "imagens/vale.png";
    const mapa = { id: "m", nome: "Vale", imagem, largura: 100, altura: 50, marcadores: [] };

    async function abrirCom(mapas: object[], notas: object[]): Promise<void> {
      disco.colocar(PASTA, "mapas.json", JSON.stringify({ versaoDoFormato: 4, mapas, lixeira: [] }));
      disco.colocar(PASTA, "notas.json", JSON.stringify({ versaoDoFormato: 3, notas, lixeira: [] }));
      disco.colocar(PASTA, imagem, "bytes");
      disco.colocar(PASTA, pedacosDe(imagem), "pedaços");
      await cair();
    }

    test("a imagem fica para a Nota; os pedaços, que só um Mapa usa, não", async () => {
      // No Windows, é o mesmo arquivo.
      const nota = { id: "n", titulo: "Vila", texto: [], etiquetas: [], imagem: "imagens/Vale.PNG" };
      await abrirCom([mapa], [nota]);
      regras.acoes.excluir("m");
      expect(await regras.acoes.apagarDeVez("m")).toEqual(semAviso);
      expect(disco.arquivos(PASTA)).toContain(imagem);
      expect(disco.arquivos(PASTA)).not.toContain(pedacosDe(imagem));
    });

    test("ficam a imagem e os pedaços para outro Mapa, mesmo na Lixeira", async () => {
      await abrirCom([mapa, { ...mapa, id: "m2" }], []);
      for (const id of ["m", "m2"]) regras.acoes.excluir(id);
      expect(await regras.acoes.apagarDeVez("m")).toEqual(semAviso);
      expect(disco.arquivos(PASTA)).toEqual(expect.arrayContaining([imagem, pedacosDe(imagem)]));
    });

    test.each([
      "notas.json",
      "imagens/../notas.json",
      "imagens\\..\\notas.json",
      "../Outra/imagens/a.png",
      "D:/Mesas/a.png",
      "imagens",
      "imagens/",
      "imagens/notas.json",
      "imagens/sub/a.png",
      "imagens/VALE~1.PNG",
      "pedacos/vale/0-0-0.jpg",
      "",
    ])("uma referência que não é a de uma imagem copiada não apaga nada: %j", async (estranha) => {
      await abrirCom([{ ...mapa, imagem: estranha }], []);
      if (estranha) disco.colocar(PASTA, estranha, "não é do Mapa");
      const antes = disco.arquivos(PASTA);
      regras.acoes.excluir("m");
      expect(await regras.acoes.apagarDeVez("m")).toMatchObject({
        ok: true,
        aviso: expect.stringContaining(`"${estranha}"`),
      });
      expect(disco.arquivos(PASTA)).toEqual(antes);
      expect(regras.consultas.lixeira()).toEqual([]);
    });
  });

  test("se não der para gravar, o item continua na Lixeira, com a imagem", async () => {
    const { id, imagem } = await comRetrato("Ireena");
    regras.acoes.excluir(id);
    await regras.acoes.salvarPendencias();
    disco.falharAoGravar(PASTA, "disco-cheio");
    expect(await regras.acoes.apagarDeVez(id)).toMatchObject({
      ok: false,
      erro: { codigo: "falha-de-gravacao", mensagem: expect.stringContaining("cheio") },
    });
    expect(nomesNaLixeira()).toEqual(["Ireena"]);
    disco.normalizarGravacao(PASTA);
    await reabrir();
    expect(regras.acoes.restaurar(id)).toEqual({ ok: true });
    expect(regras.consultas.personagem(id)?.imagem).toBe(imagem);
    expect(disco.arquivos(PASTA)).toContain(imagem);
  });

  test("se outro arquivo não puder ser gravado, o item nem chega a sair do disco", async () => {
    const { id, imagem } = await comRetrato("Ireena");
    regras.acoes.excluir(id);
    await regras.acoes.salvarPendencias();
    disco.trancar("notas.json");
    criarNota("Diário");
    expect(await regras.acoes.apagarDeVez(id)).toMatchObject({
      ok: false,
      erro: { codigo: "falha-de-gravacao", mensagem: expect.stringContaining("continua na Lixeira") },
    });
    // Em nenhum momento: o app poderia cair logo depois.
    const versoes = disco.gravacoes.filter(({ caminho }) => caminho === "personagens.json");
    expect(versoes.filter(({ conteudo }) => !conteudo.includes(id))).toEqual([]);
    await cair();
    expect(nomesNaLixeira()).toEqual(["Ireena"]);
    expect(disco.arquivos(PASTA)).toContain(imagem);
  });

  test("se a gravação falhar já sem o item, ele volta a valer na próxima", async () => {
    const { id } = await comRetrato("Ireena");
    regras.acoes.excluir(id);
    await regras.acoes.salvarPendencias();
    disco.segurarGravacoes();
    const apagamento = regras.acoes.apagarDeVez(id);
    await expect.poll(() => disco.seguradas).toBe(1);
    disco.falharAoGravar(PASTA, "disco-cheio");
    disco.soltarGravacoes();
    expect(await apagamento).toMatchObject({ ok: false });
    expect(nomesNaLixeira()).toEqual(["Ireena"]);
    disco.normalizarGravacao(PASTA);
    await reabrir();
    expect(nomesNaLixeira()).toEqual(["Ireena"]);
  });

  test("se o item for restaurado enquanto o resto é gravado, não é apagado", async () => {
    const { id, imagem } = await comRetrato("Ireena");
    regras.acoes.excluir(id);
    const apagamento = regras.acoes.apagarDeVez(id);
    expect(regras.acoes.restaurar(id)).toEqual({ ok: true });
    expect(await apagamento).toMatchObject(recusa);
    await reabrir();
    expect(regras.consultas.personagem(id)?.imagem).toBe(imagem);
    expect(disco.arquivos(PASTA)).toContain(imagem);
  });

  test("só some da Lixeira depois de gravado, e outra mudança no meio não o traz de volta", async () => {
    const { id, imagem } = await comRetrato("Ireena");
    regras.acoes.excluir(id);
    await regras.acoes.salvarPendencias();
    disco.segurarGravacoes();
    const apagamento = regras.acoes.apagarDeVez(id);
    await expect.poll(() => disco.seguradas).toBe(1);
    expect(nomesNaLixeira()).toEqual(["Ireena"]);
    expect(disco.arquivos(PASTA)).toContain(imagem);
    expect(regras.acoes.restaurar(id)).toMatchObject({ ok: false });
    criarPersonagem("Ismark");

    disco.soltarGravacoes();
    expect(await apagamento).toEqual(semAviso);
    await reabrir();
    expect(regras.consultas.personagens()).toMatchObject([{ nome: "Ismark" }]);
    expect(regras.consultas.lixeira()).toEqual([]);
  });

  test("se a imagem não puder ser apagada, avisa, e a Lixeira continua funcionando", async () => {
    const { id, imagem } = await comRetrato("Ireena");
    const nota = criarNota("Diário");
    for (const excluido of [id, nota]) regras.acoes.excluir(excluido);
    disco.falharAoApagar(PASTA, "sem-permissao");
    const apagamento = await regras.acoes.apagarDeVez(id);
    expect(apagamento).toMatchObject({ ok: true, aviso: expect.stringContaining("permissões") });
    expect(apagamento).toMatchObject({ aviso: expect.stringContaining(imagem) });
    expect(nomesNaLixeira()).toEqual(["Diário"]);
    expect(await regras.acoes.apagarDeVez(nota)).toEqual(semAviso);
    await reabrir();
    expect(regras.consultas.lixeira()).toEqual([]);
  });

  test("fechar a Campanha espera o que está sendo apagado", async () => {
    const { id, imagem } = await comRetrato("Ireena");
    regras.acoes.excluir(id);
    const apagamento = regras.acoes.apagarDeVez(id);
    expect(await regras.acoes.fecharCampanha()).toEqual({ ok: true });
    expect(await apagamento).toEqual(semAviso);
    expect(disco.arquivos(PASTA)).not.toContain(imagem);
  });
});

describe("abrir o que está no disco", () => {
  const nota = { id: "n", titulo: "Vila", texto: citando("p"), etiquetas: [], imagem: null };
  const personagem = { id: "p", tipo: "pc", nome: "Ezmo", anotacoes: citando("n"), imagem: null };
  const marcador = {
    id: "a",
    posicao: { x: 0, y: 1 },
    titulo: "Ponte",
    icone: "ponto",
    cor: "azul",
    tipo: "perigo",
    anotacoes: [],
    links: ["n"],
  };
  const mapa = {
    id: "m",
    nome: "Vale",
    imagem: "imagens/x.png",
    largura: 100,
    altura: 50,
    marcadores: [marcador],
  };

  async function abrirCom(arquivo: string, conteudo: object): Promise<Resultado> {
    disco.colocar(PASTA, arquivo, JSON.stringify(conteudo));
    regras = await abrirApp(disco);
    return regras.acoes.abrirCampanha(PASTA);
  }

  test("arquivos de antes da Lixeira abrem iguais, sem nada nela", async () => {
    disco.colocar(PASTA, "notas.json", JSON.stringify({ versaoDoFormato: 2, notas: [nota] }));
    disco.colocar(PASTA, "mapas.json", JSON.stringify({ versaoDoFormato: 3, mapas: [mapa] }));
    const antigo = { versaoDoFormato: 2, personagens: [personagem] };
    expect(await abrirCom("personagens.json", antigo)).toEqual({ ok: true });
    const inventario = { itens: [], moedas: { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 } };
    const semFicha = {
      tipoDeFicha: "completa",
      fichaSimples: null,
      fichaCompleta: null,
      inventario,
      ajusteDePrecos: 0,
      xp: null,
    };
    expect(itens()).toEqual({ nota, personagem: { ...personagem, ...semFicha }, mapa });
    expect(regras.consultas.lixeira()).toEqual([]);
  });

  test.each([
    ["que não é uma lista", {}],
    ["com um item incompleto", [{ excluidoEm: EXCLUSAO, item: { ...nota, titulo: " " } }]],
    ["sem a data de exclusão", [{ item: nota }]],
    ["com uma data inválida", [{ excluidoEm: "ontem", item: nota }]],
    ["com um item que também está fora dela", [{ excluidoEm: EXCLUSAO, item: { ...nota, id: "v" } }]],
  ])("uma Lixeira %s é dada como danificada", async (_caso, lixeira) => {
    const notas = [{ ...nota, id: "v" }];
    const abertura = await abrirCom("notas.json", { versaoDoFormato: 3, notas, lixeira });
    expect(abertura).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado", mensagem: expect.stringContaining("notas.json") },
    });
  });
});
