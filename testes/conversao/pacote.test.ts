import { beforeEach, expect, test } from "vitest";
import { ArmazenamentoEmMemoria, montarApp } from "../regras/apoio";
import { pacote as pacoteDoApp } from "../regras/apoio-da-biblioteca";
import { abrir, ArquivosEmMemoria, esperada, magia, paginaDeMagia, paginas } from "./apoio";

let arquivos: ArquivosEmMemoria;

beforeEach(() => {
  arquivos = new ArquivosEmMemoria();
  const conversao = abrir(arquivos);
  conversao.guardarTexto("manual", paginas("capa", paginaDeMagia("Luz"), paginaDeMagia("Brilho")));
  arquivos.escrever("manual/esperados.json", [
    esperada("light", "Luz", 1),
    esperada("glow", "Brilho", 2),
  ]);
  conversao.dividir("manual", { itens: 1 });
});

const converter = (lote: string, ...itens: unknown[]) => {
  arquivos.escrever(`manual/lotes/${lote}.json`, itens);
  expect(abrir(arquivos).concluir("manual", lote)).toMatchObject({ concluido: true });
};
const luz = magia("light", "Luz");
const brilho = magia("glow", "Brilho", { referencia: { pagina: 2 } });

test("o Pacote junta os lotes prontos, diz quais faltam e é aceito pelo app", async () => {
  converter("magias-01", luz);
  expect(await abrir(arquivos).juntar("manual")).toEqual({
    caminho: "manual/pacote.json",
    versao: 1,
    itens: 1,
    mudou: true,
    porFazer: ["magias-02"],
  });

  const armazenamento = new ArmazenamentoEmMemoria();
  armazenamento.colocarPacoteNoComputador("C:/pacote.json", arquivos.ler("manual/pacote.json")!);
  const regras = montarApp(armazenamento);
  await regras.acoes.iniciar();
  expect(await regras.acoes.importarPacote("C:/pacote.json")).toMatchObject({ ok: true });
  expect(regras.consultas.itemDaBiblioteca("magia:light")).toMatchObject({
    nome: "Luz",
    livro: "Manual de Teste",
  });
});

test("a versão só sobe quando o conteúdo muda", async () => {
  converter("magias-01", luz);
  const juntar = () => abrir(arquivos).juntar("manual");
  expect(await juntar()).toMatchObject({ versao: 1, mudou: true });
  expect(await juntar()).toMatchObject({ versao: 1, mudou: false });
  converter("magias-02", brilho);
  expect(await juntar()).toMatchObject({ versao: 2, itens: 2, mudou: true, porFazer: [] });
});

test("um lote que mudou depois de pronto precisa ser conferido antes", async () => {
  converter("magias-01", luz);
  arquivos.escrever("manual/lotes/magias-01.json", [magia("light", "Luz", {}, { nivel: 3 })]);
  await expect(abrir(arquivos).juntar("manual")).rejects.toThrow("Mudou depois de concluído: magias-01");
  expect(arquivos.ler("manual/pacote.json")).toBeNull();
});

test("o mesmo item em dois lotes impede de juntar", async () => {
  converter("magias-01", luz);
  converter("magias-02", brilho, luz);
  await expect(abrir(arquivos).juntar("manual")).rejects.toThrow(
    "magia:light: chave: outro item do mesmo tipo já tem esta chave",
  );
});

test("o que só a leitura da Biblioteca recusa também impede", async () => {
  converter("magias-01", luz);
  const doApp = JSON.stringify(pacoteDoApp("app", "Manual de Teste", "2010-01-01", []));
  await expect(abrir(arquivos, [doApp]).juntar("manual")).rejects.toThrow("já vem no aplicativo");
});

test("sem nenhum lote pronto não há o que juntar", async () => {
  await expect(abrir(arquivos).juntar("manual")).rejects.toThrow("nenhum lote pronto");
});

test("um termo novo no glossário que contraria um lote pronto impede de juntar", async () => {
  converter("magias-01", luz);
  arquivos.escrever("glossario.json", [
    { ingles: "Light", portugues: "Claridade", categoria: "magia", tipo: "magia" },
  ]);
  await expect(abrir(arquivos).juntar("manual")).rejects.toThrow("Há o que resolver em lotes prontos: magias-01");
});
