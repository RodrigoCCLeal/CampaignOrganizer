import { beforeEach, expect, test } from "vitest";
import type { ModuloDeRegras, Resultado } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { paragrafo } from "./apoio-da-biblioteca";

const ARQUIVO = "conteudo-proprio-dnd5e-2014.json";

let disco: ArmazenamentoEmMemoria;

beforeEach(() => {
  disco = new ArmazenamentoEmMemoria();
});

async function abrir(): Promise<{ regras: ModuloDeRegras; inicio: Resultado }> {
  const regras = montarApp(disco);
  return { regras, inicio: await regras.acoes.iniciar() };
}

function cadastrar(regras: ModuloDeRegras, nome: string) {
  const rascunho = regras.consultas.rascunhoDaBiblioteca("talento");
  return regras.acoes.cadastrarNaBiblioteca("talento", {
    ...rascunho,
    nome,
    texto: [paragrafo("Faz algo.")],
  });
}

const nomes = (regras: ModuloDeRegras) => regras.consultas.biblioteca().map(({ nome }) => nome);
const mensagem = (resultado: Resultado) => (resultado.ok ? "" : resultado.erro.mensagem);
const guardados = () => disco.arquivos("dados").filter((arquivo) => arquivo.includes("danificado"));

test("um arquivo danificado é guardado à parte, e o app abre", async () => {
  disco.colocar("dados", ARQUIVO, "{ quebrado");
  const { regras, inicio } = await abrir();
  expect(inicio).toMatchObject({ ok: false, erro: { codigo: "arquivo-danificado" } });
  const [guardado] = guardados();
  expect(disco.conteudo("dados", guardado!)).toBe("{ quebrado");
  expect(mensagem(inicio)).toContain(guardado);

  expect(cadastrar(regras, "Novo")).toMatchObject({ ok: true });
  await regras.acoes.salvarPendencias();
  const reaberto = await abrir();
  expect(reaberto.inicio).toEqual({ ok: true });
  expect(nomes(reaberto.regras)).toEqual(["Novo"]);
  expect(regras.consultas.impedimentoDaBiblioteca()).toBeNull();
});

test("um segundo dano não substitui o que foi guardado do primeiro", async () => {
  disco.colocar("dados", ARQUIVO, "primeiro");
  await (await abrir()).regras.acoes.salvarPendencias();
  disco.colocar("dados", ARQUIVO, "segundo");
  const { regras } = await abrir();
  await regras.acoes.salvarPendencias();
  expect(guardados().map((arquivo) => disco.conteudo("dados", arquivo))).toEqual([
    "primeiro",
    "segundo",
  ]);
});

test("se o arquivo danificado não puder ser guardado, nada o substitui", async () => {
  disco.colocar("dados", ARQUIVO, "{ quebrado");
  disco.falharAoGravar("dados", "disco-cheio");
  const { regras, inicio } = await abrir();
  expect(inicio).toMatchObject({ ok: false, erro: { codigo: "arquivo-danificado" } });
  disco.normalizarGravacao("dados");
  expect(cadastrar(regras, "Novo")).toMatchObject({ ok: false });
  await regras.acoes.salvarPendencias();
  expect(disco.conteudo("dados", ARQUIVO)).toBe("{ quebrado");
});

test.each([
  ["não é texto", () => disco.estragar(ARQUIVO)],
  ["não pôde ser lido", () => disco.impedirLeitura(ARQUIVO)],
  [
    "é de uma versão mais nova",
    () => disco.colocar("dados", ARQUIVO, JSON.stringify({ versaoDoFormato: 99, itens: [] })),
  ],
])("se o arquivo %s, o app abre, e cadastrar é recusado em vez de se perder", async (_, estragar) => {
  disco.colocar("dados", ARQUIVO, "original");
  estragar();
  const antes = disco.conteudo("dados", ARQUIVO);
  const { regras, inicio } = await abrir();
  expect(inicio.ok).toBe(false);
  expect(mensagem(inicio)).toContain("Conteúdo próprio");
  const recusa = cadastrar(regras, "Novo");
  expect(recusa.ok).toBe(false);
  expect(regras.consultas.impedimentoDaBiblioteca()).toBe(mensagem(recusa));
  expect(nomes(regras)).toEqual([]);
  await regras.acoes.salvarPendencias();
  expect(disco.conteudo("dados", ARQUIVO)).toBe(antes);
});

test("um item danificado não esconde os outros, é dito qual é e continua no arquivo", async () => {
  const { regras } = await abrir();
  cadastrar(regras, "Bom");
  cadastrar(regras, "Ruim");
  await regras.acoes.salvarPendencias();
  const arquivo = JSON.parse(disco.conteudo("dados", ARQUIVO)!);
  const ruim = arquivo.itens.find((item: { nome: string }) => item.nome === "Ruim");
  ruim.dados.preRequisito = 7;
  disco.colocar("dados", ARQUIVO, JSON.stringify(arquivo));

  const reaberto = await abrir();
  expect(reaberto.inicio).toMatchObject({ ok: false, erro: { codigo: "arquivo-danificado" } });
  expect(mensagem(reaberto.inicio)).toContain("Ruim");
  expect(nomes(reaberto.regras)).toEqual(["Bom"]);

  expect(cadastrar(reaberto.regras, "Novo")).toMatchObject({ ok: true });
  await reaberto.regras.acoes.salvarPendencias();
  expect(JSON.parse(disco.conteudo("dados", ARQUIVO)!).itens).toContainEqual(ruim);
});

test("uma falha ao gravar é avisada, e tentar de novo salva", async () => {
  const { regras } = await abrir();
  disco.falharAoGravar("dados", "disco-cheio");
  expect(cadastrar(regras, "Novo")).toMatchObject({ ok: true });
  expect(await regras.acoes.salvarPendencias()).toMatchObject({ ok: false });
  expect(regras.consultas.gravacao()).toMatchObject({ situacao: "falhou" });
  disco.normalizarGravacao("dados");
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  expect(nomes((await abrir()).regras)).toEqual(["Novo"]);
});

test("um item cujos campos nem texto podem virar não impede o app de abrir", async () => {
  const estranho = { tipo: { toString: null }, chave: { toString: null } };
  disco.colocar("dados", ARQUIVO, JSON.stringify({ versaoDoFormato: 1, itens: [estranho] }));
  const { regras, inicio } = await abrir();
  expect(inicio).toMatchObject({ ok: false, erro: { codigo: "arquivo-danificado" } });
  expect(cadastrar(regras, "Novo")).toMatchObject({ ok: true });
  await regras.acoes.salvarPendencias();
  expect(JSON.parse(disco.conteudo("dados", ARQUIVO)!).itens).toContainEqual(estranho);
});
