import { beforeEach, describe, expect, test } from "vitest";
import type { ModuloDeRegras, ResultadoDaCriacao, TextoFormatado } from "../../src/regras";
import { abrirApp, ArmazenamentoEmMemoria } from "./apoio";

const PASTA = "D:\\Mesas\\Barovia";
const RETRATO = "C:\\Imagens\\retrato.png";
const VALE = "C:\\Imagens\\Vale.png";
const texto: TextoFormatado = [
  { tipo: "titulo", trechos: [{ texto: "Segredos" }] },
  { tipo: "lista", trechos: [{ texto: "Foi mordida", negrito: true }] },
];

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

describe("resumo de um item", () => {
  test("de um Personagem, traz PC ou NPC, a imagem e as anotações inteiras", async () => {
    const id = idDe(
      regras.acoes.criarPersonagem({ tipo: "npc", nome: "Ireena", anotacoes: texto }),
    );
    await regras.acoes.escolherImagemDoPersonagem(id, RETRATO);
    expect(regras.consultas.resumo(id)).toEqual({
      tipo: "personagem",
      id,
      nome: "Ireena",
      dados: [{ rotulo: "Tipo", valor: "NPC" }],
      imagem: regras.consultas.personagem(id)?.imagem,
      texto,
    });
    regras.acoes.alterarPersonagem(id, { tipo: "pc", imagem: null });
    expect(regras.consultas.resumo(id)).toMatchObject({
      dados: [{ rotulo: "Tipo", valor: "PC" }],
      imagem: null,
    });
  });

  test("de uma Nota, traz as etiquetas, se houver, e o texto", () => {
    const id = idDe(regras.acoes.criarNota({ titulo: "Videira", texto, etiquetas: ["vila", "local"] }));
    const resumo = { tipo: "nota", id, nome: "Videira", imagem: null, texto };
    expect(regras.consultas.resumo(id)).toEqual({
      ...resumo,
      dados: [{ rotulo: "Etiquetas", valor: "vila, local" }],
    });
    regras.acoes.alterarNota(id, { etiquetas: [] });
    expect(regras.consultas.resumo(id)).toEqual({ ...resumo, dados: [] });
  });

  test("de um Mapa, diz quantos Marcadores ele tem, sem a imagem, grande demais para isso", async () => {
    const id = idDe(await regras.acoes.criarMapa({ nome: "Vale", imagem: VALE }));
    regras.acoes.criarMarcador(id, { x: 0.5, y: 0.5 });
    regras.acoes.criarMarcador(id, { x: 0.1, y: 0.5 });
    expect(regras.consultas.resumo(id)).toEqual({
      tipo: "mapa",
      id,
      nome: "Vale",
      dados: [{ rotulo: "Marcadores", valor: "2" }],
      imagem: null,
      texto: [],
    });
  });

  test("acompanha as mudanças no item", () => {
    const id = idDe(regras.acoes.criarNota({ titulo: "Videira" }));
    regras.acoes.alterarNota(id, { titulo: "Sangue na Videira", texto });
    expect(regras.consultas.resumo(id)).toMatchObject({ nome: "Sangue na Videira", texto });
  });

  test("não há para um item que não existe nem para um Marcador, que não é um item", async () => {
    const mapa = idDe(await regras.acoes.criarMapa({ nome: "Vale", imagem: VALE }));
    const marcador = idDe(regras.acoes.criarMarcador(mapa, { x: 0, y: 0 }));
    expect(regras.consultas.resumo(marcador)).toBeNull();
    expect(regras.consultas.resumo("nenhum")).toBeNull();
    await regras.acoes.fecharCampanha();
    expect(regras.consultas.resumo(mapa)).toBeNull();
  });
});
