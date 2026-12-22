import { describe, expect, test } from "vitest";
import { EdicaoDeTexto, textoSimples, type Bloco, type Trecho } from "../../src/regras";

const paragrafo = (...trechos: Trecho[]): Bloco => ({ tipo: "paragrafo", trechos });
const titulo = (...trechos: Trecho[]): Bloco => ({ tipo: "titulo", trechos });
const lista = (...trechos: Trecho[]): Bloco => ({ tipo: "lista", trechos });
const t = (texto: string): Trecho => ({ texto });
const n = (texto: string): Trecho => ({ texto, negrito: true });
const em = (bloco: number, deslocamento: number) => ({ bloco, deslocamento });

/** Como o teclado: uma letra por vez, e Enter em cada quebra de linha. */
function digitar(edicao: EdicaoDeTexto, texto: string): void {
  for (const letra of texto) {
    if (letra === "\n") edicao.quebrar();
    else edicao.digitar(letra);
  }
}

function cursorEm(edicao: EdicaoDeTexto, bloco: number, deslocamento: number): void {
  edicao.selecionar({ ancora: em(bloco, deslocamento), foco: em(bloco, deslocamento) });
}

function selecionar(edicao: EdicaoDeTexto, ...[a, b, c, d]: [number, number, number, number]): void {
  edicao.selecionar({ ancora: em(a, b), foco: em(c, d) });
}

describe("escrever", () => {
  test("em um texto vazio, cada Enter começa outro parágrafo", () => {
    const edicao = new EdicaoDeTexto([]);
    digitar(edicao, "Névoa\nCorvos");
    expect(edicao.texto).toEqual([paragrafo(t("Névoa")), paragrafo(t("Corvos"))]);
    expect(edicao.selecao).toEqual({ ancora: em(1, 6), foco: em(1, 6) });
  });

  test("no meio do texto, sem tocar no resto nem no texto original", () => {
    const original = [paragrafo(t("Vila Barovia"), { link: "a" }), paragrafo(t("fim"))];
    const edicao = new EdicaoDeTexto(original);
    cursorEm(edicao, 0, 5);
    digitar(edicao, "de ");
    expect(edicao.texto).toEqual([
      paragrafo(t("Vila de Barovia"), { link: "a" }),
      paragrafo(t("fim")),
    ]);
    expect(original[0]).toEqual(paragrafo(t("Vila Barovia"), { link: "a" }));
  });

  test("sobre uma seleção de vários blocos, em qualquer sentido, a substitui", () => {
    const edicao = new EdicaoDeTexto(textoSimples("primeiro\nsegundo\nterceiro"));
    selecionar(edicao, 2, 5, 0, 3);
    edicao.digitar("X");
    expect(edicao.texto).toEqual([paragrafo(t("priXiro"))]);
    expect(edicao.selecao.foco).toEqual(em(0, 4));
  });

  test("Enter no fim de um título volta a parágrafo; em um item, continua a lista até um item vazio", () => {
    const edicao = new EdicaoDeTexto([titulo(t("Vila"))]);
    cursorEm(edicao, 0, 4);
    edicao.quebrar();
    edicao.alternarTipo("lista");
    digitar(edicao, "a\nb\n\nfim");
    expect(edicao.texto).toEqual([titulo(t("Vila")), lista(t("a")), lista(t("b")), paragrafo(t("fim"))]);
  });

  test("Enter divide um título ao meio e, no começo dele, abre uma linha comum acima", () => {
    const edicao = new EdicaoDeTexto([titulo(t("VilaCastelo"))]);
    cursorEm(edicao, 0, 4);
    edicao.quebrar();
    cursorEm(edicao, 0, 0);
    edicao.quebrar();
    expect(edicao.texto).toEqual([paragrafo(), titulo(t("Vila")), titulo(t("Castelo"))]);
  });
});

test("Enter sobre uma seleção a substitui, e o que sobra embaixo continua com o seu tipo", () => {
  const edicao = new EdicaoDeTexto([titulo(t("Vila velha")), lista(t("um dois"))]);
  selecionar(edicao, 0, 4, 1, 3);
  edicao.quebrar();
  expect(edicao.texto).toEqual([titulo(t("Vila")), lista(t("dois"))]);
  expect(edicao.selecao.foco).toEqual(em(1, 0));
});

describe("apagar", () => {
  test("uma palavra inteira, sem mudar a seleção de quem desfaz", () => {
    const edicao = new EdicaoDeTexto(textoSimples("ola mundo"));
    cursorEm(edicao, 0, 9);
    edicao.apagar("antes", { ancora: em(0, 4), foco: em(0, 9) });
    expect(edicao.texto).toEqual(textoSimples("ola "));
    edicao.desfazer();
    edicao.digitar("!");
    expect(edicao.texto).toEqual(textoSimples("ola mundo!"));
  });

  test("uma letra de cada vez, mesmo acentuada em duas partes ou emoji, e um link inteiro", () => {
    const edicao = new EdicaoDeTexto([paragrafo(t("xa\u0303👩‍🚀"), { link: "a" })]);
    cursorEm(edicao, 0, 100);
    edicao.apagar("antes");
    expect(edicao.texto).toEqual([paragrafo(t("xa\u0303👩‍🚀"))]);
    edicao.apagar("antes");
    expect(edicao.texto).toEqual([paragrafo(t("xa\u0303"))]);
    edicao.apagar("antes");
    expect(edicao.texto).toEqual([paragrafo(t("x"))]);
    cursorEm(edicao, 0, 0);
    edicao.apagar("depois");
    expect(edicao.texto).toEqual([paragrafo()]);
  });

  test("no começo de um título ou item, primeiro volta a parágrafo e depois junta com a linha de cima", () => {
    const edicao = new EdicaoDeTexto([titulo(t("Vila")), lista(t("um"))]);
    cursorEm(edicao, 1, 0);
    edicao.apagar("antes");
    expect(edicao.texto).toEqual([titulo(t("Vila")), paragrafo(t("um"))]);
    edicao.apagar("antes");
    expect(edicao.texto).toEqual([titulo(t("Vilaum"))]);
    expect(edicao.selecao.foco).toEqual(em(0, 4));
  });

  test("no fim da linha, junta com a de baixo; em uma linha vazia, a de baixo continua como era", () => {
    const edicao = new EdicaoDeTexto([paragrafo(t("a")), paragrafo(), titulo(t("Vila"))]);
    cursorEm(edicao, 1, 0);
    edicao.apagar("depois");
    expect(edicao.texto).toEqual([paragrafo(t("a")), titulo(t("Vila"))]);
    cursorEm(edicao, 0, 1);
    edicao.apagar("depois");
    expect(edicao.texto).toEqual([paragrafo(t("aVila"))]);
  });

  test("nas pontas do texto não faz nada, nem conta como mudança", () => {
    const edicao = new EdicaoDeTexto(textoSimples("a"));
    const { texto } = edicao;
    cursorEm(edicao, 0, 0);
    edicao.apagar("antes");
    cursorEm(edicao, 0, 1);
    edicao.apagar("depois");
    expect(edicao.texto).toBe(texto);
    expect(edicao.desfazer()).toBe(false);
  });
});

describe("negrito", () => {
  test("liga e desliga na seleção, mesmo com links e várias linhas", () => {
    const edicao = new EdicaoDeTexto([paragrafo(t("ver "), { link: "a" }), paragrafo(t("fim"))]);
    selecionar(edicao, 0, 2, 1, 1);
    expect(edicao.negrito).toBe(false);
    edicao.alternarNegrito();
    expect(edicao.negrito).toBe(true);
    expect(edicao.texto).toEqual([
      paragrafo(t("ve"), n("r "), { link: "a", negrito: true }),
      paragrafo(n("f"), t("im")),
    ]);
    edicao.alternarNegrito();
    expect(edicao.texto).toEqual([paragrafo(t("ver "), { link: "a" }), paragrafo(t("fim"))]);
  });

  test("em parte negrito, a seleção fica toda negrito", () => {
    const edicao = new EdicaoDeTexto([paragrafo(t("a"), n("b"), t("c"))]);
    selecionar(edicao, 0, 0, 0, 3);
    expect(edicao.negrito).toBe(false);
    edicao.alternarNegrito();
    expect(edicao.texto).toEqual([paragrafo(n("abc"))]);
  });

  test("sem seleção, vale para o que for digitado em seguida", () => {
    const edicao = new EdicaoDeTexto([]);
    digitar(edicao, "a");
    edicao.alternarNegrito();
    expect(edicao.negrito).toBe(true);
    digitar(edicao, "bc");
    edicao.alternarNegrito();
    digitar(edicao, "d");
    expect(edicao.texto).toEqual([paragrafo(t("a"), n("bc"), t("d"))]);
  });
});

describe("títulos e listas", () => {
  test("valem para todas as linhas da seleção, e repetir volta a parágrafo", () => {
    const edicao = new EdicaoDeTexto(textoSimples("a\nb\nc"));
    selecionar(edicao, 0, 1, 1, 0);
    // O fim no começo de uma linha não inclui essa linha.
    edicao.alternarTipo("titulo");
    expect(edicao.texto).toEqual([titulo(t("a")), paragrafo(t("b")), paragrafo(t("c"))]);

    selecionar(edicao, 0, 0, 2, 1);
    edicao.alternarTipo("lista");
    expect(edicao.tipo).toBe("lista");
    expect(edicao.texto).toEqual([lista(t("a")), lista(t("b")), lista(t("c"))]);
    edicao.alternarTipo("lista");
    expect(edicao.texto).toEqual(textoSimples("a\nb\nc"));
  });
});

describe("copiar e colar", () => {
  test("o que foi copiado mantém formatação e links onde for colado", () => {
    const origem = new EdicaoDeTexto([
      titulo(t("Vila")),
      lista(n("Ver "), { link: "a" }),
      paragrafo(t("fim")),
    ]);
    selecionar(origem, 0, 2, 2, 1);
    const copiado = origem.selecionado;
    expect(copiado).toEqual([titulo(t("la")), lista(n("Ver "), { link: "a" }), paragrafo(t("f"))]);

    const destino = new EdicaoDeTexto(textoSimples("antesdepois"));
    cursorEm(destino, 0, 5);
    destino.colar(copiado);
    expect(destino.texto).toEqual([
      paragrafo(t("antesla")),
      lista(n("Ver "), { link: "a" }),
      paragrafo(t("fdepois")),
    ]);
    expect(destino.selecao.foco).toEqual(em(2, 1));
  });

  test("parte de uma linha não leva o tipo dela; a linha inteira leva", () => {
    const origem = new EdicaoDeTexto([titulo(t("Vila de Barovia"))]);
    selecionar(origem, 0, 0, 0, 4);
    expect(origem.selecionado).toEqual([paragrafo(t("Vila"))]);
    selecionar(origem, 0, 0, 0, 15);
    const destino = new EdicaoDeTexto([]);
    destino.colar(origem.selecionado);
    expect(destino.texto).toEqual([titulo(t("Vila de Barovia"))]);
  });

  test("texto de fora entra como texto, linha por linha, dentro da lista se for o caso", () => {
    const edicao = new EdicaoDeTexto([lista(t("a"))]);
    cursorEm(edicao, 0, 1);
    edicao.colar("<b>x</b>\r\n# y");
    expect(edicao.texto).toEqual([lista(t("a<b>x</b>")), lista(t("# y"))]);
  });

  test("uma correção troca só a palavra, e desfazer devolve o cursor ao lugar", () => {
    const edicao = new EdicaoDeTexto(textoSimples("a vla dorme"));
    cursorEm(edicao, 0, 11);
    edicao.colar("vila", { ancora: em(0, 2), foco: em(0, 5) });
    expect(edicao.texto).toEqual(textoSimples("a vila dorme"));
    edicao.desfazer();
    expect(edicao.selecao).toEqual({ ancora: em(0, 11), foco: em(0, 11) });
    edicao.colar("", { ancora: em(0, 2), foco: em(0, 5) });
    expect(edicao.selecao).toEqual({ ancora: em(0, 11), foco: em(0, 11) });
  });

  test("colar nada não apaga a seleção", () => {
    const edicao = new EdicaoDeTexto(textoSimples("a"));
    selecionar(edicao, 0, 0, 0, 1);
    edicao.colar("");
    expect(edicao.texto).toEqual(textoSimples("a"));
  });
});

describe("desfazer e refazer", () => {
  test("voltam palavra por palavra, com o cursor onde estava", () => {
    const edicao = new EdicaoDeTexto([]);
    digitar(edicao, "a bela vila");
    edicao.desfazer();
    expect(edicao.texto).toEqual(textoSimples("a bela "));
    expect(edicao.selecao.foco).toEqual(em(0, 7));
    edicao.desfazer();
    edicao.desfazer();
    expect(edicao.texto).toEqual([paragrafo()]);
    expect(edicao.desfazer()).toBe(false);

    while (edicao.refazer());
    expect(edicao.texto).toEqual(textoSimples("a bela vila"));
    expect(edicao.selecao.foco).toEqual(em(0, 11));
  });

  test("cada formatação, colagem e link é um passo, e digitar em outro ponto começa outro", () => {
    const edicao = new EdicaoDeTexto([]);
    digitar(edicao, "ab");
    edicao.colar("c");
    cursorEm(edicao, 0, 0);
    digitar(edicao, "x");
    edicao.alternarTipo("titulo");
    expect(edicao.texto).toEqual([titulo(t("xabc"))]);
    edicao.desfazer();
    expect(edicao.texto).toEqual(textoSimples("xabc"));
    edicao.desfazer();
    expect(edicao.texto).toEqual(textoSimples("abc"));
    edicao.desfazer();
    expect(edicao.texto).toEqual(textoSimples("ab"));
  });

  test("uma mudança nova descarta o que havia para refazer", () => {
    const edicao = new EdicaoDeTexto([]);
    digitar(edicao, "a");
    edicao.desfazer();
    digitar(edicao, "b");
    expect(edicao.refazer()).toBe(false);
    expect(edicao.texto).toEqual(textoSimples("b"));
  });

  test("um texto que mudou por fora recomeça a edição, com o cursor em um lugar que existe", () => {
    const edicao = new EdicaoDeTexto([]);
    digitar(edicao, "abc\ndef");
    edicao.trocar(textoSimples("xy"));
    expect(edicao.texto).toEqual(textoSimples("xy"));
    expect(edicao.selecao.foco).toEqual(em(0, 2));
    expect(edicao.desfazer()).toBe(false);
  });
});

describe("criar um link com @", () => {
  test("o que se digita depois do @ é a busca, e escolher troca tudo pelo link", () => {
    const edicao = new EdicaoDeTexto([]);
    digitar(edicao, "Ver ");
    expect(edicao.buscaDeLink).toBeNull();
    digitar(edicao, "@");
    expect(edicao.buscaDeLink).toBe("");
    digitar(edicao, "vila de");
    expect(edicao.buscaDeLink).toBe("vila de");
    edicao.inserirLink("a");
    expect(edicao.buscaDeLink).toBeNull();
    digitar(edicao, ".");
    expect(edicao.texto).toEqual([paragrafo(t("Ver "), { link: "a" }, t("."))]);

    edicao.desfazer();
    edicao.desfazer();
    expect(edicao.texto).toEqual(textoSimples("Ver @vila de"));
  });

  test("só busca depois de um @ recém-digitado e fora de uma palavra", () => {
    const edicao = new EdicaoDeTexto(textoSimples("@antigo"));
    cursorEm(edicao, 0, 4);
    expect(edicao.buscaDeLink).toBeNull();
    cursorEm(edicao, 0, 7);
    digitar(edicao, " mestre@casa");
    expect(edicao.buscaDeLink).toBeNull();
    digitar(edicao, " (@x");
    expect(edicao.buscaDeLink).toBe("x");
  });

  test("um espaço logo depois do @, dispensar, sair dali ou apagar o @ encerra a busca", () => {
    const comBusca = () => {
      const edicao = new EdicaoDeTexto(textoSimples("a "));
      cursorEm(edicao, 0, 2);
      digitar(edicao, "@x");
      return edicao;
    };
    const comEspaco = new EdicaoDeTexto([]);
    digitar(comEspaco, "@ x");
    expect(comEspaco.buscaDeLink).toBeNull();

    const dispensada = comBusca();
    dispensada.dispensarSugestoes();
    digitar(dispensada, "y");
    expect(dispensada.buscaDeLink).toBeNull();
    expect(dispensada.texto).toEqual(textoSimples("a @xy"));

    const deixada = comBusca();
    cursorEm(deixada, 0, 0);
    cursorEm(deixada, 0, 4);
    expect(deixada.buscaDeLink).toBeNull();

    const apagada = comBusca();
    apagada.apagar("antes");
    expect(apagada.buscaDeLink).toBe("");
    apagada.apagar("antes");
    expect(apagada.buscaDeLink).toBeNull();
  });

  test("o link herda o negrito de onde foi criado", () => {
    const edicao = new EdicaoDeTexto([]);
    edicao.alternarNegrito();
    digitar(edicao, "a @b");
    edicao.inserirLink("b");
    expect(edicao.texto).toEqual([paragrafo(n("a "), { link: "b", negrito: true })]);
  });
});
