import { expect, test } from "vitest";
import { abrir, ArquivosEmMemoria, paginas } from "./apoio";

test("a página é a impressa no livro, e não a do PDF", () => {
  const conversao = abrir(new ArquivosEmMemoria());
  conversao.guardarTexto("manual", paginas("capa", "primeira", "segunda"));
  expect(conversao.textoDaPagina("manual", 2)).toBe("segunda");
  expect(() => conversao.textoDaPagina("manual", 9)).toThrow("Manual de Teste não tem a página 9");
});

test("o deslocamento é conferido com o número impresso em cada página", () => {
  const conversao = abrir(new ArquivosEmMemoria());
  const lidas = paginas("capa", "a", "b", "c", "d");
  // Uma sem número, e outra em que o número solto na margem é de outra coisa.
  conversao.guardarTexto("manual", [
    ...lidas.slice(0, 3),
    { ...lidas[3]!, impresso: null },
    { ...lidas[4]!, impresso: 17 },
  ]);
  expect(conversao.conferirPaginas("manual")).toEqual({
    conferem: 2,
    semNumero: 2,
    divergem: [{ pdf: 5, esperado: 4, impresso: 17 }],
  });
});

test("uma correção anotada troca o trecho, mesmo partido em duas linhas, e fica à vista", () => {
  const arquivos = new ArquivosEmMemoria();
  const conversao = abrir(arquivos);
  conversao.guardarTexto("manual", paginas("capa", "Acerto: 10 (3d6) de\ndano de fogo."));
  arquivos.escrever("manual/correcoes.json", [
    { pagina: 1, trecho: "10 (3d6) de dano", correto: "7 (2d6) de dano", motivo: "O original traz 2d6." },
  ]);
  expect(conversao.textoDaPagina("manual", 1)).toBe("Acerto: 7 (2d6) de dano de fogo.");
  expect(conversao.correcoes("manual")).toEqual([
    {
      pagina: 1,
      trecho: "10 (3d6) de dano",
      correto: "7 (2d6) de dano",
      motivo: "O original traz 2d6.",
      problema: null,
    },
  ]);
});

test("uma correção que não acha o trecho, ou o acha duas vezes, é apontada e não muda nada", () => {
  const arquivos = new ArquivosEmMemoria();
  const conversao = abrir(arquivos);
  conversao.guardarTexto("manual", paginas("capa", "um dado e um dado"));
  arquivos.escrever("manual/correcoes.json", [
    { pagina: 1, trecho: "três dados", correto: "dois dados", motivo: "Teste." },
    { pagina: 1, trecho: "um dado", correto: "dois dados", motivo: "Teste." },
  ]);
  expect(conversao.textoDaPagina("manual", 1)).toBe("um dado e um dado");
  expect(conversao.correcoes("manual").map(({ problema }) => problema)).toEqual([
    "o trecho não está na página",
    "o trecho aparece 2 vezes na página: escreva um maior",
  ]);
});

test("um arquivo escrito à mão com um campo faltando diz o que falta", () => {
  const arquivos = new ArquivosEmMemoria();
  const conversao = abrir(arquivos);
  conversao.guardarTexto("manual", paginas("capa", "a"));
  arquivos.escrever("manual/correcoes.json", [{ pagina: 1, trecho: "a", correto: "b" }]);
  expect(() => conversao.textoDaPagina("manual", 1)).toThrow(
    "manual/correcoes.json, 1º: falta “motivo” (texto)",
  );
  arquivos.gravar("manual/correcoes.json", "[");
  expect(() => conversao.textoDaPagina("manual", 1)).toThrow("manual/correcoes.json não é um JSON válido");
});

test("um PDF que só tem imagens não apaga o texto que já havia, lido por OCR", () => {
  const conversao = abrir(new ArquivosEmMemoria());
  conversao.guardarTexto("manual", paginas("capa", "lida por OCR"));
  expect(() => conversao.guardarTexto("manual", paginas("", " "))).toThrow("precisa de OCR");
  expect(conversao.textoDaPagina("manual", 1)).toBe("lida por OCR");
});
