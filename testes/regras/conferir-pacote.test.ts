import { expect, test } from "vitest";
import { problemasDoPacote } from "../../src/regras";
import { item, pacote } from "./apoio-da-biblioteca";

const escrever = (...itens: Record<string, unknown>[]) =>
  JSON.stringify(pacote("teste", "Livro de Teste", "2014-08-19", itens));

const talento = (chave: string, outros = {}) => ({ ...item("talento", chave, "Talento", {}), ...outros });

test("um Pacote certo não tem problemas", () => {
  expect(problemasDoPacote(escrever(talento("alert")))).toEqual([]);
});

test("traz todos os problemas, e não só os três primeiros, cada um com o item em que está", () => {
  const conteudo = escrever(
    talento("alert", { nome: "", nomeOriginal: "", texto: "errado" }),
    talento("lucky"),
    talento("mobile", { referencia: {}, sobra: 1 }),
  );
  expect(problemasDoPacote(conteudo)).toEqual([
    { item: 0, texto: "nome: deve ser um texto não vazio" },
    { item: 0, texto: "nomeOriginal: deve ser um texto não vazio" },
    { item: 0, texto: "texto: deve ser um texto formatado, sem links" },
    { item: 2, texto: "referencia.pagina: falta" },
    { item: 2, texto: "sobra: este campo não existe" },
  ]);
});

test("o que não é de um item diz só o campo", () => {
  const conteudo = JSON.stringify({ ...pacote("teste", "Livro", "19/08/2014", []) });
  expect(problemasDoPacote(conteudo)).toEqual([
    { item: null, texto: "publicadoEm: deve ser uma data, como 2014-08-19" },
  ]);
});

test("o que nem é um Pacote tem um problema só, com a mesma mensagem da importação", () => {
  expect(problemasDoPacote("isto não é JSON")).toEqual([
    {
      item: null,
      texto: "Um Pacote não foi carregado: o arquivo não é um Pacote ou está danificado.",
    },
  ]);
});

test("de um Sistema desconhecido, diz só isso", () => {
  const outros = { sistema: "dnd5e-2024", versao: 0 };
  const conteudo = JSON.stringify(pacote("teste", "Livro", "2014-08-19", [{}], outros));
  expect(problemasDoPacote(conteudo)).toEqual([
    {
      item: null,
      texto:
        'O Pacote "Livro" não foi carregado: ele é do Sistema "dnd5e-2024", que este aplicativo não conhece.',
    },
  ]);
});
