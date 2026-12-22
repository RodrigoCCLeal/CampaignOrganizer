import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type { DetalhesDoItem, ModuloDeRegras, ResultadoDaCriacao } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

async function abrir(): Promise<ModuloDeRegras> {
  const app = montarApp(disco, undefined, [JSON.stringify(srd)]);
  expect(await app.acoes.iniciar()).toEqual({ ok: true });
  return app;
}

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  regras = await abrir();
});

function criado(resultado: ResultadoDaCriacao): string {
  expect(resultado).toMatchObject({ ok: true });
  return resultado.ok ? resultado.id : "";
}

const duplicar = (id: string) => criado(regras.acoes.duplicarNaBiblioteca(id));
const detalhes = (id: string) => regras.consultas.itemDaBiblioteca(id)!;

/** O que a cópia tem de ter igual ao original: tudo o que se lê, também os Efeitos. */
function conteudo({ dados, atributos, tabela, secoes, texto, descricao, nomeOriginal, livro }: DetalhesDoItem) {
  return { dados, atributos, tabela, secoes, texto, descricao, nomeOriginal, livro };
}

describe("duplicar", () => {
  test("a cópia de um item do Conteúdo base é Conteúdo próprio, com a origem dele", () => {
    const id = duplicar("inimigo:goblin");
    const original = detalhes("inimigo:goblin");
    expect(detalhes(id)).toMatchObject({ nome: "Goblin (cópia)", tipo: "inimigo", proprio: true });
    expect(conteudo(detalhes(id))).toEqual(conteudo(original));
    expect(detalhes(id).referencia).toBe(original.referencia);
    expect(detalhes(id).atribuicao).toBe(
      `${original.atribuicao} Este item é uma cópia e pode ter sido alterado.`,
    );
  });

  test("a cópia e o original são independentes", async () => {
    const id = duplicar("inimigo:goblin");
    const antes = detalhes("inimigo:goblin");
    const outra = duplicar(id);
    const rascunho = regras.consultas.rascunhoDoItem(id)!;
    expect(regras.acoes.alterarNaBiblioteca(id, { ...rascunho, nome: "Grak" })).toEqual({ ok: true });

    expect(detalhes(id).nome).toBe("Grak");
    expect(detalhes("inimigo:goblin")).toEqual(antes);
    expect(detalhes(outra).nome).toBe("Goblin (cópia 2)");
    expect(detalhes(outra).atribuicao).toBe(detalhes(id).atribuicao);

    expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
    const reaberto = await abrir();
    expect(reaberto.consultas.biblioteca({ busca: "goblin", tipo: "inimigo" }).map(({ nome }) => nome)).toEqual([
      "Goblin",
      "Goblin (cópia 2)",
      "Grak",
    ]);
  });

  test("o Conteúdo base não pode ser alterado", () => {
    expect(regras.consultas.rascunhoDoItem("inimigo:goblin")).toBeNull();
    const rascunho = regras.consultas.rascunhoDoItem(duplicar("inimigo:goblin"))!;
    expect(regras.acoes.alterarNaBiblioteca("inimigo:goblin", rascunho)).toMatchObject({
      ok: false,
      erro: { codigo: "conteudo-base" },
    });
  });

  test("duplicar um item que não existe é recusado", () => {
    expect(regras.acoes.duplicarNaBiblioteca("inimigo:nenhum")).toMatchObject({
      ok: false,
      erro: { codigo: "item-nao-encontrado" },
    });
  });

  // Cobre todos os tipos e tudo o que o recorte do SRD usa.
  test.each(srd.itens.map(({ tipo, chave }) => `${tipo}:${chave}`))(
    "%s: salvar a cópia sem mudar nada mantém tudo, inclusive os Efeitos",
    (original) => {
      const id = duplicar(original);
      const rascunho = regras.consultas.rascunhoDoItem(id)!;
      expect(regras.acoes.alterarNaBiblioteca(id, rascunho)).toEqual({ ok: true });
      expect(conteudo(detalhes(id))).toEqual(conteudo(detalhes(original)));
    },
  );
});

test("o filtro separa o Conteúdo próprio do Conteúdo base", () => {
  const id = duplicar("inimigo:goblin");
  const filtrar = (origem: "base" | "proprio") =>
    regras.consultas.biblioteca({ busca: "goblin", tipo: "inimigo", origem });
  expect(filtrar("proprio").map((item) => item.id)).toEqual([id]);
  expect(filtrar("base").map((item) => item.id)).toEqual(["inimigo:goblin"]);
});
