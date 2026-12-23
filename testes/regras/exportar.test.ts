import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type { ModuloDeRegras, Resultado, ResultadoDaCriacao, TipoDaBiblioteca } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, paragrafo, type Objeto } from "./apoio-da-biblioteca";
import { cadastrado } from "./apoio-do-formulario";

const PASTA = "D:\\Mesas\\Barovia";
const DESTINO = "D:\\Barovia.zip";
const VALE = "C:\\Imagens\\Vale.png";

/** Traz a classe que uma subclasse do Mestre cita e um talento que ninguém usa. */
const classes = pacote("classes", "Livro das Classes", "2014-08-19", [
  item("classe", "vigia", "Vigia", { dadoDeVida: 8, caracteristicas: [] }),
]);
const talentos = pacote("talentos", "Livro dos Talentos", "2014-08-19", [
  item("talento", "atento", "Atento", {}),
]);
const subclasses = pacote("subclasses", "Livro das Subclasses", "2014-08-19", [
  item("subclasse", "farol", "Farol", { classe: "vigia", caracteristicas: [] }),
]);

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  disco.colocarImagemNoComputador(VALE, "bytes do vale", { largura: 800, altura: 600 });
  const pacotes = [srd, classes, talentos, subclasses];
  regras = montarApp(disco, undefined, pacotes.map((dados) => JSON.stringify(dados)));
  await regras.acoes.iniciar();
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

function cadastrar(tipo: TipoDaBiblioteca, nome: string, dados: Objeto = {}): string {
  const emBranco = regras.consultas.rascunhoDaBiblioteca(tipo);
  return idDe(
    regras.acoes.cadastrarNaBiblioteca(tipo, {
      ...emBranco,
      nome,
      texto: [paragrafo("Faz algo.")],
      dados: { ...(emBranco.dados as Objeto), ...dados },
    }),
  );
}

const citando = (...ids: string[]) => [
  { tipo: "paragrafo" as const, trechos: ids.map((link) => ({ link })) },
];

const mensagem = (resultado: Resultado) => (resultado.ok ? "" : resultado.erro.mensagem);
const nomes = () => (disco.exportado(DESTINO) ?? []).map(({ nome }) => nome).sort();
const texto = (nome: string) =>
  disco.exportado(DESTINO)?.find((entrada) => entrada.nome === nome)?.conteudo;

async function exportar() {
  expect(await regras.acoes.exportarCampanha(DESTINO)).toMatchObject({ ok: true });
  return JSON.parse(texto("exportacao.json")!);
}

test("o arquivo tem a Campanha salva e as imagens dela, também as da Lixeira", async () => {
  const nota = idDe(regras.acoes.criarNota({ titulo: "Sessão 1" }));
  await regras.acoes.escolherImagemDaNota(nota, VALE);
  regras.acoes.excluir(nota);
  const mapa = await regras.acoes.criarMapa({ nome: "Vale", imagem: VALE });
  expect(mapa.ok).toBe(true);
  // Sem esperar a gravação: exportar é que precisa esperar.
  regras.acoes.criarNota({ titulo: "Sessão 2" });
  const manifesto = await exportar();

  const imagens = disco.arquivos(PASTA).filter((arquivo) => /^imagens\/[^ ]+$/.test(arquivo));
  expect(imagens).toHaveLength(2);
  expect(nomes()).toEqual(
    ["campanha.json", "exportacao.json", "mapas.json", "notas.json", ...imagens].sort(),
  );
  expect(texto("notas.json")).toContain("Sessão 2");
  for (const arquivo of ["campanha.json", "notas.json", "mapas.json", ...imagens]) {
    expect(texto(arquivo)).toBe(disco.conteudo(PASTA, arquivo));
  }
  expect(manifesto).toMatchObject({
    versaoDoFormato: 1,
    exportadaEm: "2026-01-10T20:00:00.000Z",
    pacotes: [],
    conteudoProprio: [],
  });
});

describe("o Conteúdo próprio e os Pacotes", () => {
  const doMestre = (manifesto: { conteudoProprio: { nome: string }[] }) =>
    manifesto.conteudoProprio.map(({ nome }) => nome).sort();

  test("vai o que a Campanha usa, e o que esses itens citam", async () => {
    const classe = cadastrar("classe", "Ferreiro", { dadoDeVida: 8 });
    const chave = classe.split(":")[1]!;
    const subclasse = cadastrar("subclasse", "Armeiro", { classe: chave });
    const nota = cadastrar("talento", "Da Nota");
    const lixeira = cadastrar("talento", "Da Lixeira");
    const ficha = cadastrar("raca", "Da Ficha", { tamanho: "medio", deslocamento: [{ modo: "caminhada", metros: 9 }] });
    cadastrar("talento", "Sem uso");
    regras.acoes.criarNota({ titulo: "Cita", texto: citando(nota, subclasse) });
    regras.acoes.excluir(
      idDe(regras.acoes.criarNota({ titulo: "Excluída", texto: citando(lixeira) })),
    );
    const pc = idDe(regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ana" }));
    expect(regras.acoes.alterarFichaCompleta(pc, { raca: ficha })).toEqual({ ok: true });
    expect(doMestre(await exportar())).toEqual([
      "Armeiro",
      "Da Ficha",
      "Da Lixeira",
      "Da Nota",
      "Ferreiro",
    ]);
  });

  test("o que os Efeitos citam também vai, até dentro das opções de uma escolha", async () => {
    const chaveDe = (id: string) => id.split(":")[1]!;
    const magia = chaveDe(
      cadastrado(regras, "magia", {
        nome: "Névoa",
        texto: [paragrafo("Cobre o vale.")],
        dados: {
          nivel: 1,
          escola: "ilusao",
          tempoDeConjuracao: "1 ação",
          alcance: "9 m",
          duracao: "1 hora",
          componentes: { verbal: true },
          classes: ["wizard"],
        },
      }).id,
    );
    const ferramenta = chaveDe(
      cadastrado(regras, "equipamento", {
        nome: "Kit de Barovia",
        texto: [paragrafo("Alho e estacas.")],
        dados: { categoria: "ferramenta" },
      }).id,
    );
    const classe = chaveDe(cadastrar("classe", "Ferreiro", { dadoDeVida: 8 }));
    const nome = "Guarda";
    const talento = cadastrado(regras, "talento", {
      nome,
      texto: [paragrafo("Tudo.")],
      dados: {
        efeitos: [
          { tipo: "magia", magia, usos: { forma: "a-vontade" } },
          {
            tipo: "escolha",
            nome,
            entre: {
              de: "opcoes",
              opcoes: [
                { nome: "Kit", efeitos: [{ tipo: "proficiencia", ferramentas: [ferramenta] }] },
                {
                  nome: "Truque",
                  efeitos: [
                    { tipo: "escolha", nome, entre: { de: "magias", classe, nivelDaMagia: 0, preparada: true } },
                  ],
                },
              ],
            },
          },
        ],
      },
    }).id;
    regras.acoes.criarNota({ titulo: "Cita", texto: citando(talento) });
    expect(doMestre(await exportar())).toEqual(["Ferreiro", "Guarda", "Kit de Barovia", "Névoa"]);
  });

  test("a classe de que um talento usa as opções de uma escolha também vai", async () => {
    const classe = cadastrado(regras, "classe", {
      nome: "Ferreiro",
      texto: [paragrafo("Tudo.")],
      dados: {
        dadoDeVida: 8,
        efeitos: [{ tipo: "escolha", nome: "Têmpera", entre: { de: "pericias" } }],
      },
    });
    const { efeitos } = regras.consultas.rascunhoDoItem(classe.id)!.dados as { efeitos: Objeto[] };
    const entre = { de: "escolha", escolha: efeitos[0]!.chave };
    const talento = cadastrar("talento", "Aprendiz", {
      efeitos: [{ tipo: "escolha", nome: "Lição", quantidade: 1, entre }],
    });
    regras.acoes.criarNota({ titulo: "Cita", texto: citando(talento) });
    expect(doMestre(await exportar())).toEqual(["Aprendiz", "Ferreiro"]);
  });

  test("a classe de que só ficou a subclasse guardada também vai", async () => {
    const classe = cadastrar("classe", "Ferreiro", {
      dadoDeVida: 8,
      subclasse: { nome: "Oficina", niveis: [1] },
    });
    const pc = idDe(regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ana" }));
    const subclasse = cadastrar("subclasse", "Armeiro", { classe: classe.split(":")[1]! });
    expect(regras.acoes.alterarFichaCompleta(pc, { classe, subclasse, nivel: 1 })).toEqual({ ok: true });
    expect(regras.acoes.alterarFichaCompleta(pc, { classe: "classe:vigia" })).toEqual({ ok: true });
    expect(doMestre(await exportar())).toEqual(["Armeiro", "Ferreiro"]);
  });

  test("dos Pacotes vai só a lista dos necessários, também para o Conteúdo próprio", async () => {
    const subclasse = cadastrar("subclasse", "Sentinela", { classe: "vigia" });
    regras.acoes.criarNota({ titulo: "Cita", texto: citando(subclasse, "inimigo:goblin") });
    const manifesto = await exportar();
    expect(manifesto.pacotes).toEqual([
      { id: "classes", nome: "Livro das Classes" },
      { id: srd.id, nome: srd.nome },
    ]);
    expect(texto("exportacao.json")).not.toContain("Vigia");
  });

  test("a característica opcional ligada em uma Ficha também vai", async () => {
    const opcional = cadastrar("caracteristica-opcional", "Facho", { classes: ["vigia"] });
    const pc = idDe(regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ana" }));
    const ligada = { classe: "classe:vigia", caracteristicasOpcionais: { [opcional]: true } };
    expect(regras.acoes.alterarFichaCompleta(pc, ligada)).toEqual({ ok: true });
    expect(doMestre(await exportar())).toEqual(["Facho"]);
  });

  test.each<[string, TipoDaBiblioteca, Objeto]>([
    ["de uma característica opcional", "caracteristica-opcional", { subclasses: ["farol"] }],
    [
      "que tem as opções de uma escolha",
      "talento",
      {
        efeitos: [
          { tipo: "escolha", nome: "Lição", quantidade: 1, entre: { de: "escolha", escolha: "x", subclasse: "farol" } },
        ],
      },
    ],
  ])("o Pacote da subclasse %s é dos necessários", async (_caso, tipo, dados) => {
    regras.acoes.criarNota({ titulo: "Cita", texto: citando(cadastrar(tipo, "Facho", dados)) });
    expect((await exportar()).pacotes).toEqual([{ id: "subclasses", nome: "Livro das Subclasses" }]);
  });
});

describe("o que não dá para exportar", () => {
  test("sem Campanha aberta ou com mudanças que não foram salvas, nada é criado", async () => {
    regras.acoes.criarNota({ titulo: "Sessão 1" });
    disco.falharAoGravar(PASTA, "disco-cheio");
    const comPendencia = await regras.acoes.exportarCampanha(DESTINO);
    expect(mensagem(comPendencia)).toContain("disco está cheio");
    disco.normalizarGravacao(PASTA);
    await regras.acoes.fecharCampanha();
    expect(await regras.acoes.exportarCampanha(DESTINO)).toMatchObject({
      ok: false,
      erro: { codigo: "nenhuma-campanha-aberta" },
    });
    expect(disco.exportado(DESTINO)).toBeUndefined();
  });

  test("uma falha ao criar o arquivo diz onde foi", async () => {
    disco.falharAoGravar(DESTINO, "sem-permissao");
    const resultado = await regras.acoes.exportarCampanha(DESTINO);
    expect(resultado).toMatchObject({ ok: false, erro: { codigo: "falha-de-gravacao" } });
    expect(mensagem(resultado)).toContain('"D:\\"');
  });

  test("um destino que não termina em .zip é recusado, para não substituir outro arquivo", async () => {
    expect(await regras.acoes.exportarCampanha(`${PASTA}\\campanha.json`)).toMatchObject({
      ok: false,
      erro: { codigo: "dados-invalidos" },
    });
  });

  test("um arquivo estragado no lugar de uma imagem fica de fora, porque impediria importar", async () => {
    const nota = idDe(regras.acoes.criarNota({ titulo: "Sessão 1" }));
    await regras.acoes.escolherImagemDaNota(nota, VALE);
    const imagem = regras.consultas.nota(nota)!.imagem!;
    disco.colocar(PASTA, imagem, "não é imagem");
    const resultado = await regras.acoes.exportarCampanha(DESTINO);
    expect(resultado.ok && resultado.mensagem).toContain("não abre");
    expect(nomes()).not.toContain(imagem);
  });

  test("uma imagem que sumiu da pasta não impede, mas o Mestre fica sabendo", async () => {
    const nota = idDe(regras.acoes.criarNota({ titulo: "Sessão 1" }));
    await regras.acoes.escolherImagemDaNota(nota, VALE);
    disco.remover(PASTA, regras.consultas.nota(nota)!.imagem!);
    const resultado = await regras.acoes.exportarCampanha(DESTINO);
    expect(resultado).toMatchObject({ ok: true });
    expect(resultado.ok && resultado.mensagem).toContain("1 imagem");
  });
});

test.each([
  ["Barovia", "Barovia.zip"],
  ['A Maldição: "Strahd"?', "A Maldição Strahd.zip"],
  ["aux", "Campanha aux.zip"],
  ["...", "Campanha.zip"],
])("o nome sugerido para %s é %s", (nome, esperado) => {
  regras.acoes.alterarCampanha({ nome });
  expect(regras.consultas.nomeParaExportar()).toBe(esperado);
});
