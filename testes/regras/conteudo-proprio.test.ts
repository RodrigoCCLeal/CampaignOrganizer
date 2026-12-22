import { describe, expect, test } from "vitest";
import type { ModuloDeRegras, Rascunho } from "../../src/regras";
import { abrirApp, ArmazenamentoEmMemoria } from "./apoio";
import { paragrafo } from "./apoio-da-biblioteca";

type Objeto = Record<string, unknown>;

const texto = [paragrafo("Prende o alvo.")];

/** O que o Mestre preencheu: o formulário em branco com estes campos. */
function preencher(regras: ModuloDeRegras, tipo: "talento" | "magia", campos: Objeto, dados: Objeto = {}): Rascunho {
  const emBranco = regras.consultas.rascunhoDaBiblioteca(tipo);
  return { ...emBranco, ...campos, dados: { ...(emBranco.dados as Objeto), ...dados } };
}

const lacador = (regras: ModuloDeRegras) => preencher(regras, "talento", { nome: "Laçador", texto });

const nomes = (regras: ModuloDeRegras) => regras.consultas.biblioteca().map(({ nome }) => nome);

/** O identificador do item criado; falha se a ação não deu certo. */
function criado(resultado: ReturnType<ModuloDeRegras["acoes"]["cadastrarNaBiblioteca"]>): string {
  expect(resultado).toMatchObject({ ok: true });
  return resultado.ok ? resultado.id : "";
}

describe("cadastrar", () => {
  test("um item cadastrado entra na Biblioteca, identificado como Conteúdo próprio", async () => {
    const regras = await abrirApp(new ArmazenamentoEmMemoria());
    const id = criado(
      regras.acoes.cadastrarNaBiblioteca(
        "talento",
        preencher(regras, "talento", { nome: " Laçador ", texto }, { preRequisito: "Destreza 13" }),
      ),
    );
    expect(regras.consultas.biblioteca()).toEqual([
      {
        id,
        tipo: "talento",
        nome: "Laçador",
        nomeOriginal: "Laçador",
        livro: null,
        proprio: true,
        detalhe: "Talento",
      },
    ]);
    expect(regras.consultas.itemDaBiblioteca(id)).toMatchObject({
      dados: [{ rotulo: "Pré-requisito", valor: "Destreza 13" }],
      texto,
      proprio: true,
      referencia: null,
      atribuicao: null,
    });
  });

  test("um talento diz se pode ser escolhido mais de uma vez; sem marcar, nada é dito", async () => {
    const regras = await abrirApp(new ArmazenamentoEmMemoria());
    const cadastrar = (repetivel: boolean) =>
      criado(
        regras.acoes.cadastrarNaBiblioteca(
          "talento",
          preencher(regras, "talento", { nome: "Firme", texto }, { repetivel }),
        ),
      );
    expect(regras.consultas.itemDaBiblioteca(cadastrar(true))!.dados).toEqual([
      { rotulo: "Repetição", valor: "pode ser escolhido mais de uma vez" },
    ]);
    expect(regras.consultas.itemDaBiblioteca(cadastrar(false))!.dados).toEqual([]);
  });

  test("o item aparece em todas as Campanhas do Sistema e continua depois de reabrir o app", async () => {
    const disco = new ArmazenamentoEmMemoria();
    disco.criarPasta("C:/Barovia");
    disco.criarPasta("C:/Phandalin");
    const regras = await abrirApp(disco);
    const nova = { sistema: "dnd5e-2014", evolucao: "marco" } as const;
    await regras.acoes.criarCampanha({ ...nova, nome: "Barovia", pasta: "C:/Barovia" });
    const id = criado(regras.acoes.cadastrarNaBiblioteca("talento", lacador(regras)));
    await regras.acoes.criarCampanha({ ...nova, nome: "Phandalin", pasta: "C:/Phandalin" });
    expect(nomes(regras)).toEqual(["Laçador"]);
    expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });

    const reaberto = await abrirApp(disco);
    for (const pasta of ["C:/Barovia", "C:/Phandalin"]) {
      expect(await reaberto.acoes.abrirCampanha(pasta)).toEqual({ ok: true });
      expect(reaberto.consultas.itemDaBiblioteca(id)).toMatchObject({ nome: "Laçador", texto });
    }
    // Fica fora das pastas das Campanhas, que ele não pertence a nenhuma.
    for (const pasta of ["C:/Barovia", "C:/Phandalin"]) {
      expect(disco.arquivos(pasta).join()).not.toContain("conteudo");
    }
  });

  test("a origem que o Mestre informar vira a Referência", async () => {
    const regras = await abrirApp(new ArmazenamentoEmMemoria());
    const cadastrar = (referencia: Objeto) =>
      criado(regras.acoes.cadastrarNaBiblioteca("talento", { ...lacador(regras), referencia }));
    const comTudo = cadastrar({ livro: "Dragão Brasil", pagina: 12 });
    const soLivro = cadastrar({ livro: "Dragão Brasil", pagina: null });
    expect(regras.consultas.itemDaBiblioteca(comTudo)?.referencia).toBe("Dragão Brasil, página 12");
    expect(regras.consultas.itemDaBiblioteca(soLivro)?.referencia).toBe("Dragão Brasil");
    expect(regras.consultas.biblioteca({ livro: "Dragão Brasil" })).toHaveLength(2);
  });

  test("o que falta ou está errado é dito com os nomes que o Mestre vê, e nada é cadastrado", async () => {
    const regras = await abrirApp(new ArmazenamentoEmMemoria());
    const recusar = (rascunho: Rascunho) => {
      const resultado = regras.acoes.cadastrarNaBiblioteca("talento", rascunho);
      return resultado.ok ? "" : resultado.erro.mensagem;
    };
    expect(recusar({ ...lacador(regras), nome: "  " })).toBe("Nome: falta preencher.");
    expect(recusar({ ...lacador(regras), texto: [] })).toBe("Texto: o item não tem nenhum texto.");
    expect(recusar({ ...lacador(regras), referencia: { livro: "", pagina: 0 } })).toBe(
      "Referência, Página: deve ser um número inteiro a partir de 1.",
    );
    expect(regras.consultas.biblioteca()).toEqual([]);
  });
});

describe("editar", () => {
  test("o formulário volta como foi preenchido, e a mudança vale na hora", async () => {
    const regras = await abrirApp(new ArmazenamentoEmMemoria());
    const id = criado(regras.acoes.cadastrarNaBiblioteca("talento", lacador(regras)));
    const rascunho = regras.consultas.rascunhoDoItem(id)!;
    expect(rascunho).toEqual(lacador(regras));

    const mudanca = { ...rascunho, nome: "Mestre do Laço", nomeOriginal: "Roper" };
    expect(regras.acoes.alterarNaBiblioteca(id, mudanca)).toEqual({ ok: true });
    expect(regras.consultas.biblioteca()).toMatchObject([
      { id, nome: "Mestre do Laço", nomeOriginal: "Roper" },
    ]);
  });

  test("uma mudança inválida é recusada, e o item fica como estava", async () => {
    const regras = await abrirApp(new ArmazenamentoEmMemoria());
    const id = criado(regras.acoes.cadastrarNaBiblioteca("talento", lacador(regras)));
    const recusa = regras.acoes.alterarNaBiblioteca(id, { ...lacador(regras), nome: "" });
    expect(recusa).toMatchObject({ ok: false, erro: { codigo: "dados-invalidos" } });
    expect(nomes(regras)).toEqual(["Laçador"]);
  });
});
