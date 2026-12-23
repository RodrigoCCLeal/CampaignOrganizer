import { beforeEach, describe, expect, test } from "vitest";
import {
  abrir,
  ArquivosEmMemoria,
  esperada,
  magia,
  paginaDeMagia,
  paginas,
  paragrafo,
} from "./apoio";

let arquivos: ArquivosEmMemoria;

beforeEach(() => {
  arquivos = new ArquivosEmMemoria();
  abrir(arquivos).guardarTexto(
    "manual",
    paginas("capa", ...["Luz", "Brilho", "Faísca", "Clarão", "Raio"].map((nome) => paginaDeMagia(nome))),
  );
});

/** Cada magia em uma página. */
const esperadas = [
  esperada("light", "Luz", 1),
  esperada("glow", "Brilho", 2),
  esperada("spark", "Faísca", 3),
  esperada("flash", "Clarão", 4),
];

const naPagina = (pagina: number) => ({ referencia: { pagina } });

describe("dividir", () => {
  test("junta itens seguidos sem passar do limite de páginas nem do de itens", () => {
    arquivos.escrever("manual/esperados.json", esperadas);
    const conversao = abrir(arquivos);
    conversao.dividir("manual", { paginas: 3, itens: 10 });
    // Cada lote leva também a página seguinte à do último item, onde ele pode terminar.
    expect(conversao.lotes("manual").map(({ id, de, ate, itens }) => [id, de, ate, itens])).toEqual([
      ["magias-01", 1, 3, ["magia:light", "magia:glow"]],
      ["magias-02", 3, 5, ["magia:spark", "magia:flash"]],
    ]);

    const outros = new ArquivosEmMemoria();
    outros.escrever("manual/esperados.json", esperadas);
    abrir(outros).guardarTexto("manual", paginas("capa", "a", "b", "c", "d", "e"));
    abrir(outros).dividir("manual", { paginas: 9, itens: 3 });
    expect(abrir(outros).lotes("manual").map(({ itens }) => itens.length)).toEqual([3, 1]);
  });

  test("um item de muitas páginas fica sozinho e inteiro", () => {
    arquivos.escrever("manual/esperados.json", [
      esperada("light", "Luz", 1, { ate: 5 }),
      esperada("spark", "Faísca", 5),
    ]);
    const conversao = abrir(arquivos);
    conversao.dividir("manual", { paginas: 3, itens: 10 });
    expect(conversao.lotes("manual").map(({ de, ate }) => [de, ate])).toEqual([[1, 5], [5, 5]]);
  });

  test("grupos diferentes nunca se misturam", () => {
    arquivos.escrever("manual/esperados.json", [
      esperada("light", "Luz", 1),
      esperada("glow", "Brilho", 1, { grupo: "rituais" }),
    ]);
    const conversao = abrir(arquivos);
    conversao.dividir("manual");
    expect(conversao.lotes("manual").map(({ id }) => id)).toEqual(["magias-01", "rituais-01"]);
  });

  test("dividir de novo só cria lotes para o que é novo na lista", () => {
    arquivos.escrever("manual/esperados.json", esperadas.slice(0, 2));
    abrir(arquivos).dividir("manual");
    const antes = abrir(arquivos).lotes("manual");
    arquivos.escrever("manual/esperados.json", esperadas);
    expect(abrir(arquivos).dividir("manual").map(({ id }) => id)).toEqual(["magias-02"]);
    expect(abrir(arquivos).lotes("manual")[0]).toEqual(antes[0]);
    expect(abrir(arquivos).dividir("manual")).toEqual([]);
  });

  test("um item repetido na lista, ou de uma página que o livro não tem, é recusado", () => {
    arquivos.escrever("manual/esperados.json", [esperadas[0], esperadas[0]]);
    expect(() => abrir(arquivos).dividir("manual")).toThrow("“magia:light” está duas vezes na lista");
    arquivos.escrever("manual/esperados.json", [esperada("light", "Luz", 80)]);
    expect(() => abrir(arquivos).dividir("manual")).toThrow("não tem a página 80");
  });
});

describe("converter um lote", () => {
  beforeEach(() => {
    arquivos.escrever("manual/esperados.json", esperadas);
    abrir(arquivos).dividir("manual", { paginas: 3, itens: 10 });
  });

  test("o texto do lote diz de que página é cada parte", () => {
    const texto = abrir(arquivos).textoDoLote("manual", "magias-02");
    expect(texto).toContain("===== página 3 (PDF 4) =====\nFAÍSCA");
    expect(texto).toContain("===== página 5 (PDF 6) =====\nRAIO");
    expect(texto).not.toContain("BRILHO");
  });

  test("um item com texto também em outras páginas é comparado com elas, sem aumentar o lote", () => {
    arquivos.escrever("manual/esperados.json", [
      { ...esperadas[0], tambem: [5] },
      { ...esperadas[1], tambem: [2, 4, 5] },
      ...esperadas.slice(2),
    ]);
    const [lote] = abrir(arquivos).lotes("manual");
    expect(lote).toMatchObject({ de: 1, ate: 3, tambem: [4, 5] });
    const texto = abrir(arquivos).textoDoLote("manual", "magias-01");
    expect(texto.match(/página \d/g)).toEqual(["página 1", "página 2", "página 3", "página 4", "página 5"]);

    // Só a página 5 tem esta palavra.
    arquivos.escrever("manual/lotes/magias-01.json", [magia("light", "Luz", { texto: "Raio." })]);
    const textoDiferente = () =>
      abrir(arquivos)
        .conferirLote("manual", "magias-01")
        .suspeitas.filter(({ tipo }) => tipo === "texto-diferente");
    expect(textoDiferente()).toEqual([]);
    arquivos.escrever("manual/esperados.json", esperadas);
    expect(textoDiferente()).not.toEqual([]);

    arquivos.escrever("manual/esperados.json", [{ ...esperadas[0], tambem: [80] }]);
    expect(() => abrir(arquivos).lotes("manual")).toThrow("não tem a página 80");
    arquivos.escrever("manual/esperados.json", [{ ...esperadas[0], tambem: ["5"] }]);
    expect(() => abrir(arquivos).lotes("manual")).toThrow("“tambem” deve ser lista de números");
  });

  test("só é concluído com todos os itens da lista e sem problemas, e diz todos eles", () => {
    arquivos.escrever("manual/lotes/magias-01.json", [
      magia("light", "Luz", { nome: "" }, { nivel: 12, escola: "x", ritual: "sim", alcance: "" }),
    ]);
    const { concluido, faltando, problemas } = abrir(arquivos).concluir("manual", "magias-01");
    expect(concluido).toBe(false);
    expect(faltando).toEqual(["magia:glow"]);
    expect(problemas).toEqual([
      { item: "magia:light", texto: "nome: deve ser um texto não vazio" },
      { item: "magia:light", texto: "dados.nivel: deve ser um número inteiro de 0 a 9" },
      expect.objectContaining({ texto: expect.stringContaining("dados.escola") }),
      expect.objectContaining({ texto: expect.stringContaining("dados.ritual") }),
      expect.objectContaining({ texto: expect.stringContaining("dados.alcance") }),
    ]);
    expect(abrir(arquivos).lotes("manual")[0]).toMatchObject({ situacao: "em-andamento", convertidos: 1 });
  });

  test("interromper e retomar em outra sessão continua do que falta, sem refazer", () => {
    expect(abrir(arquivos).proximo("manual")).toMatchObject({ id: "magias-01", situacao: "a-fazer" });
    arquivos.escrever("manual/lotes/magias-01.json", [magia("light", "Luz")]);

    // Outra sessão: o lote parou no meio.
    expect(abrir(arquivos).proximo("manual")).toMatchObject({
      id: "magias-01",
      situacao: "em-andamento",
      convertidos: 1,
      faltando: ["magia:glow"],
    });
    arquivos.escrever("manual/lotes/magias-01.json", [
      magia("light", "Luz"),
      magia("glow", "Brilho", naPagina(2)),
    ]);
    expect(abrir(arquivos).concluir("manual", "magias-01").concluido).toBe(true);

    expect(abrir(arquivos).proximo("manual")).toMatchObject({ id: "magias-02" });
    expect(abrir(arquivos).lotes("manual").map(({ situacao }) => situacao)).toEqual(["pronto", "a-fazer"]);
  });

  describe("depois de concluído", () => {
    beforeEach(() => {
      arquivos.escrever("manual/lotes/magias-01.json", [
        magia("light", "Luz"),
        magia("glow", "Brilho", naPagina(2)),
      ]);
      expect(abrir(arquivos).concluir("manual", "magias-01").concluido).toBe(true);
    });
    const situacao = () => abrir(arquivos).lotes("manual")[0]!.situacao;

    test("mudar os itens é percebido, e o lote volta a ser o próximo", () => {
      arquivos.escrever("manual/lotes/magias-01.json", [
        magia("light", "Luz", {}, { nivel: 2 }),
        magia("glow", "Brilho", naPagina(2)),
      ]);
      expect(situacao()).toBe("itens-mudaram");
      expect(abrir(arquivos).proximo("manual")?.id).toBe("magias-01");
      expect(abrir(arquivos).concluir("manual", "magias-01").concluido).toBe(true);
      expect(situacao()).toBe("pronto");
    });

    test("uma correção nova nas páginas dele é percebida", () => {
      arquivos.escrever("manual/correcoes.json", [
        { pagina: 1, trecho: "9 metros", correto: "18 metros", motivo: "Teste." },
      ]);
      expect(situacao()).toBe("texto-mudou");
    });

    test("uma correção em outra página não o afeta", () => {
      arquivos.escrever("manual/correcoes.json", [
        { pagina: 5, trecho: "9 metros", correto: "18 metros", motivo: "Teste." },
      ]);
      expect(situacao()).toBe("pronto");
    });
  });

  test("um item novo na lista, ainda sem lote, é apontado", () => {
    expect(abrir(arquivos).semLote("manual")).toEqual([]);
    arquivos.escrever("manual/esperados.json", [...esperadas, esperada("ray", "Raio", 5)]);
    expect(abrir(arquivos).semLote("manual")).toEqual(["magia:ray"]);
  });

  test("uma correção que não se aplica impede de concluir o lote da página dela", () => {
    arquivos.escrever("manual/lotes/magias-01.json", [
      magia("light", "Luz"),
      magia("glow", "Brilho", naPagina(2)),
    ]);
    arquivos.escrever("manual/correcoes.json", [
      { pagina: 1, trecho: "não está lá", correto: "x", motivo: "Teste." },
    ]);
    const { concluido, problemas } = abrir(arquivos).concluir("manual", "magias-01");
    expect(concluido).toBe(false);
    expect(problemas).toEqual([
      { item: null, texto: "a correção de “não está lá”, na página 1, não foi aplicada: o trecho não está na página" },
    ]);
  });

  test("um item com problema não esconde as suspeitas dos outros", () => {
    arquivos.escrever("manual/lotes/magias-01.json", [
      magia("light", "Luz", {}, { nivel: 12 }),
      magia("glow", "Brilho", { ...naPagina(2), texto: "Uma luz grande." }),
    ]);
    const { problemas, suspeitas } = abrir(arquivos).conferirLote("manual", "magias-01");
    expect(problemas).toHaveLength(1);
    expect(suspeitas).toMatchObject([{ item: "magia:glow", tipo: "texto-diferente" }]);
  });

  test("tirar da lista tudo o que um lote já converteu é apontado, e não perdido", () => {
    arquivos.escrever("manual/lotes/magias-01.json", [magia("light", "Luz")]);
    arquivos.escrever("manual/esperados.json", esperadas.slice(2));
    expect(() => abrir(arquivos).lotes("manual")).toThrow(
      "O lote magias-01 tem itens escritos, mas nenhum dos dele está mais em manual/esperados.json",
    );
  });

  test("o texto pode ser escrito em linhas simples", () => {
    arquivos.escrever("manual/lotes/magias-01.json", [
      magia("light", "Luz", { texto: "# Uso\nBrilha. **Sempre.** Apaga.\n- um\n- dois" }),
    ]);
    expect(abrir(arquivos).itensDoLote("manual", "magias-01")[0]?.texto).toEqual([
      { tipo: "titulo", trechos: [{ texto: "Uso" }] },
      {
        tipo: "paragrafo",
        trechos: [{ texto: "Brilha. " }, { texto: "Sempre.", negrito: true }, { texto: " Apaga." }],
      },
      { tipo: "lista", trechos: [{ texto: "um" }] },
      { tipo: "lista", trechos: [{ texto: "dois" }] },
    ]);
  });

  test("um texto já em blocos fica como está", () => {
    const blocos = [paragrafo("Brilha.")];
    arquivos.escrever("manual/lotes/magias-01.json", [magia("light", "Luz", { texto: blocos })]);
    expect(abrir(arquivos).itensDoLote("manual", "magias-01")[0]?.texto).toEqual(blocos);
  });

  test("também nos textos de dentro dos dados, menos no do equipamento inicial, que é simples", () => {
    arquivos.escrever("manual/lotes/magias-01.json", [
      {
        tipo: "classe",
        dados: {
          equipamentoInicial: [{ opcoes: [{ texto: "um escudo" }] }],
          caracteristicas: [{ nome: "Fúria", texto: "Você luta." }],
        },
      },
    ]);
    expect(abrir(arquivos).itensDoLote("manual", "magias-01")[0]?.dados).toEqual({
      equipamentoInicial: [{ opcoes: [{ texto: "um escudo" }] }],
      caracteristicas: [{ nome: "Fúria", texto: [paragrafo("Você luta.")] }],
    });
  });
});
