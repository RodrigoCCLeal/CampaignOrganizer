import { beforeEach, describe, expect, test } from "vitest";
import { abrir, ArquivosEmMemoria, esperada, magia, paginaDeMagia, paginas, suplemento } from "./apoio";
import { item, type Objeto } from "../regras/apoio-da-biblioteca";

let arquivos: ArquivosEmMemoria;

function preparar(livro: "manual" | "suplemento", texto: string, esperado: Objeto = esperada("light", "Luz", 1)) {
  arquivos = new ArquivosEmMemoria();
  const lidas = paginas("capa", texto, "outra página");
  abrir(arquivos).guardarTexto(livro, livro === suplemento.id ? lidas.slice(1).map((p, i) => ({ ...p, pdf: i + 1 })) : lidas);
  arquivos.escrever(`${livro}/esperados.json`, [esperado]);
  abrir(arquivos).dividir(livro);
}

/** As suspeitas de um lote só com este item, como "tipo: texto". */
function suspeitas(convertido: Objeto, livro = "manual"): string[] {
  const lote = abrir(arquivos).lotes(livro)[0]!.id;
  arquivos.escrever(`${livro}/lotes/${lote}.json`, [convertido]);
  const conferencia = abrir(arquivos).conferirLote(livro, lote);
  expect(conferencia.problemas).toEqual([]);
  return conferencia.suspeitas.map(({ tipo, texto }) => `${tipo}: ${texto}`);
}

/** Uma magia cujo texto é `texto`, em uma página que o traz como `noLivro`. */
function comTexto(texto: string, noLivro = texto): string[] {
  preparar("manual", `${paginaDeMagia("Luz")}\n${noLivro}`);
  return suspeitas(magia("light", "Luz", { texto }));
}

beforeEach(() => preparar("manual", paginaDeMagia("Luz")));

test("um item fiel ao livro não tem nenhuma", () => {
  expect(suspeitas(magia("light", "Luz"))).toEqual([]);
});

describe("o texto é comparado com o das páginas do lote", () => {
  test("uma palavra trocada ou um número errado", () => {
    expect(suspeitas(magia("light", "Luz", { texto: "Uma luz enorme surge na sua mão." }))).toEqual([
      "texto-diferente: texto: “Uma luz enorme surge na sua mão.” não está assim nas páginas 1 a 2: difere em “enorme”",
    ]);
    expect(suspeitas(magia("light", "Luz", {}, { alcance: "18 metros" }))).toEqual([
      "texto-diferente: dados.alcance: “18 metros” não está assim nas páginas 1 a 2: difere em “18”",
    ]);
  });

  test("um número não é achado dentro de outro", () => {
    const livro = "O alvo anda 18 metros e sofre 12 de dano. Recua 1,5 metro.";
    expect(comTexto("O alvo anda 18 metros.", livro)).toEqual([]);
    expect(comTexto("Anda 8 metros.", livro)).toContainEqual(expect.stringContaining("texto-diferente"));
    expect(comTexto("O alvo anda 18 metros e sofre 1.", livro)).toHaveLength(1);
    expect(comTexto("O alvo anda 18 metros e sofre 12 de dano. Recua 1.", livro)).toHaveLength(1);
    preparar("manual", "LUZ\n1 ação\n18 metros\nInstantânea\nUma luz pequena surge na sua mão.");
    expect(suspeitas(magia("light", "Luz", {}, { alcance: "8 metros" }))).toContainEqual(
      expect.stringContaining("texto-diferente: dados.alcance"),
    );
  });

  test("quebras de linha, hifens de fim de linha, maiúsculas e acentos não importam", () => {
    expect(comTexto("O espírito ilumina o caminho.", "O espirito ilu-\nmina o\n  caminho.")).toEqual([]);
  });

  test("uma frase com partes de lugares diferentes parece coluna misturada", () => {
    const livro =
      "O mago ergue a mão direita e aponta para o alto do salão.\nA criatura precisa passar em um teste antes de fugir dali.";
    expect(
      comTexto("O mago ergue a mão direita e aponta para o alto precisa passar em um teste antes de fugir dali.", livro),
    ).toEqual([expect.stringMatching(/^coluna-misturada: texto: /)]);
  });

  test("os textos de dentro dos dados também, mas não os nomes que são só do app", () => {
    preparar("manual", "FURIOSO\nVocê luta sem medo.", { ...esperada("angry", "Furioso", 1), tipo: "talento" });
    const talento = (texto: string) => ({
      ...item("talento", "angry", "Furioso", {
        efeitos: [
          {
            tipo: "escolha",
            chave: "way",
            nome: "Jeito que o livro não nomeia",
            quantidade: 1,
            entre: { de: "opcoes", opcoes: [{ chave: "a", nome: "Um jeito", texto }] },
          },
        ],
      }),
      nomeOriginal: "Angry",
      texto: "Você luta sem medo.",
    });
    expect(suspeitas(talento("Você luta sem medo."))).toEqual([]);
    expect(suspeitas(talento("Você foge."))).toEqual([
      "texto-diferente: dados.efeitos, 1º: entre.opcoes, 1º: texto: “Você foge.” não está assim nas páginas 1 a 2: difere em “foge.”",
    ]);
  });

  test("de um PDF traduzido por máquina, a revisão não é apontada", () => {
    arquivos = new ArquivosEmMemoria();
    const conversao = abrir(arquivos);
    conversao.guardarTexto("automatico", paginas("capa", paginaDeMagia("Luz")));
    arquivos.escrever("automatico/esperados.json", [esperada("light", "Luz", 1)]);
    conversao.dividir("automatico");
    expect(suspeitas(magia("light", "Luz", { texto: "Surge uma luz." }), "automatico")).toEqual([]);
  });

  test("de um livro em inglês, são comparados os dados rolados", () => {
    preparar("suplemento", "LIGHT\nThe target takes 2d6 fire damage.");
    expect(suspeitas(magia("light", "Luz", { texto: "O alvo sofre 2d6 de dano de fogo." }), "suplemento")).toEqual([]);
    expect(suspeitas(magia("light", "Luz", { texto: "O alvo sofre 3d6 de dano de fogo." }), "suplemento")).toEqual([
      "texto-diferente: texto: 3d6 não está nas páginas 1 a 2",
    ]);
  });
});

describe("restos da extração", () => {
  test("campo vazio, ou com o que se põe no lugar do que falta", () => {
    expect(suspeitas(magia("light", "Luz", {}, { duracao: "—" }))).toEqual([
      "campo-vazio: dados.duracao: “—” parece um lugar por preencher",
    ]);
    expect(suspeitas(magia("light", "Luz", {}, { classes: [] }))).toEqual([
      "campo-vazio: dados.classes: a lista está vazia",
    ]);
  });

  test("palavra partida", () => {
    expect(comTexto("A luz ilu- mina o caminho.")).toEqual([
      "palavra-partida: texto: “ilu- mina”",
    ]);
    // O livro escreve a palavra inteira em outros lugares.
    expect(comTexto("A luz ilu mina.", "A luz ilu mina. Ela ilumina, ilumina e ilumina.")).toEqual([
      "palavra-partida: texto: “ilu mina” parece ser “ilumina”",
    ]);
  });

  test("caractere que não é de texto e separador de coluna", () => {
    expect(comTexto("A luz \ufffd brilha.")).toEqual(["caractere-estranho: texto: “\ufffd”"]);
    expect(comTexto("A luz | brilha.")).toEqual(["caractere-estranho: texto: “|”"]);
  });

  test("a mesma suspeita em dois parágrafos aparece uma vez", () => {
    expect(comTexto("A luz | brilha.\nA mão | brilha.")).toHaveLength(1);
  });

  test("texto que termina no meio de uma frase", () => {
    expect(comTexto("A luz brilha até o")).toEqual([
      "texto-cortado: texto: “A luz brilha até o” não termina com um ponto",
    ]);
  });
});

describe("números", () => {
  test("dado que não existe e distância que não vem de pés", () => {
    expect(comTexto("O alvo sofre 2d7 de dano.")).toEqual(["numero-fora-da-faixa: texto: “2d7” não é um dado"]);
    expect(comTexto("O alvo anda 10 metros.")).toEqual([
      "numero-fora-da-faixa: texto: “10 metros” não vem de uma medida em pés",
    ]);
    expect(comTexto("O alvo anda 1,5 metro, 10,5 metros ou 27 metros.")).toEqual([]);
  });

  test("um “D” maiúsculo é o mesmo dado", () => {
    preparar("suplemento", "LIGHT\nThe target takes 2D6 fire damage.");
    const texto = (dado: string) => magia("light", "Luz", { texto: `O alvo sofre ${dado} de dano.` });
    expect(suspeitas(texto("2d6"), "suplemento")).toEqual([]);
    expect(suspeitas(texto("2D6"), "suplemento")).toEqual([]);
    expect(suspeitas(texto("9 (2D6)"), "suplemento")).toEqual([
      "numero-fora-da-faixa: texto: “9 (2D6)”: a média é 7",
    ]);
    expect(suspeitas(texto("2D7"), "suplemento")).toEqual([
      "texto-diferente: texto: 2D7 não está nas páginas 1 a 2",
      "numero-fora-da-faixa: texto: “2D7” não é um dado",
    ]);
  });

  test("média que não é a dos dados", () => {
    expect(comTexto("Acerto: 10 (2d6 + 3) de dano e 7 (2d6) de fogo.")).toEqual([]);
    expect(comTexto("Acerto: 12 (2d6 + 3) de dano.")).toEqual([
      "numero-fora-da-faixa: texto: “12 (2d6 + 3)”: a média é 10",
    ]);
  });

  test("página fora do lote ou diferente da lista", () => {
    expect(suspeitas(magia("light", "Luz", { referencia: { pagina: 2 } }))).toEqual([
      "diferente-da-lista: referencia.pagina: é 2, e a lista diz 1",
    ]);
  });

  describe("de um Inimigo", () => {
    const texto = "LOBO\nneutro\n7 (2d6)\nMordida. +4 para atingir. CD 12.";
    const lobo = (mudancas: Objeto = {}, acao: Objeto = {}) => ({
      ...item("inimigo", "wolf", "Lobo", {
        tamanho: "medio",
        tipoDeCriatura: "besta",
        tendencia: "neutro",
        ca: { valor: 13 },
        pv: { media: 7, formula: "2d6" },
        deslocamento: [{ modo: "caminhada", metros: 12 }],
        atributos: { for: 14, des: 12, con: 10, int: 3, sab: 10, car: 6 },
        nd: 1,
        xp: 200,
        acoes: [{ nome: "Mordida", texto: "Mordida. +4 para atingir. CD 12.", ataque: 4, salvaguarda: { atributo: "for", cd: 12 }, ...acao }],
        ...mudancas,
      }),
      nomeOriginal: "Wolf",
      texto: [],
    });
    beforeEach(() => preparar("manual", texto, { ...esperada("wolf", "Lobo", 1), tipo: "inimigo" }));

    test("o que concorda com os atributos e a proficiência passa", () => {
      expect(suspeitas(lobo())).toEqual([]);
    });

    test("ataque, CD e PV que não saem deles", () => {
      expect(suspeitas(lobo({}, { ataque: 9 }))).toEqual([
        "numero-fora-da-faixa: Mordida: ataque +9; pelos atributos seria −2, +0, +2, +3 ou +4",
      ]);
      expect(suspeitas(lobo({}, { salvaguarda: { atributo: "for", cd: 19 } }))).toEqual([
        "numero-fora-da-faixa: Mordida: CD 19; pelos atributos seria 6, 8, 10, 11 ou 12",
      ]);
      expect(suspeitas(lobo({ pv: { media: 9, formula: "2d6" } }))).toEqual([
        "numero-fora-da-faixa: dados.pv: a média de 2d6 é 7, e não 9",
      ]);
    });

    test("dados rolados que não estão nas páginas", () => {
      expect(suspeitas(lobo({ pv: { media: 9, formula: "2d8" } }))).toEqual([
        "texto-diferente: dados.pv.formula: 2d8 não está nas páginas 1 a 2",
      ]);
    });
  });
});

describe("a lista de esperados", () => {
  test("nome e valores que outra parte do livro diz", () => {
    preparar(
      "manual",
      `${paginaDeMagia("Luz")}\nCLARIDADE`,
      esperada("light", "Luz", 1, { confere: { "dados.nivel": 2, "dados.classes": ["wizard"] } }),
    );
    expect(suspeitas(magia("light", "Claridade"))).toEqual([
      "diferente-da-lista: nome: é “Claridade”, e a lista diz “Luz”",
      "diferente-da-lista: dados.nivel: é 1, e a lista diz 2",
    ]);
  });

  test("chave que não é a do nome em inglês", () => {
    preparar("manual", paginaDeMagia("Luz"));
    expect(suspeitas(magia("light", "Luz", { nomeOriginal: "Bright Light" }))).toEqual([
      "chave-diferente: chave: é “light”, e a de “Bright Light” seria “bright-light”",
    ]);
  });
});

describe("aceitar uma suspeita", () => {
  const errada = magia("light", "Luz", { texto: "Uma luz grande surge na sua mão." });
  const concluir = () => abrir(arquivos).concluir("manual", "magias-01");

  beforeEach(() => arquivos.escrever("manual/lotes/magias-01.json", [errada]));

  test("uma suspeita impede de concluir até ser resolvida ou aceita com um motivo", () => {
    const { concluido, suspeitas } = concluir();
    expect(concluido).toBe(false);
    expect(suspeitas).toHaveLength(1);
    expect(() => abrir(arquivos).aceitar("manual", suspeitas[0]!.id, " ")).toThrow("motivo");
    abrir(arquivos).aceitar("manual", suspeitas[0]!.id, "A frase tem um quadro no meio.");
    expect(concluir()).toMatchObject({ concluido: true, suspeitas: [] });
    expect(abrir(arquivos).aceitas("manual")).toEqual([
      {
        suspeita: suspeitas[0]!.id,
        item: "magia:light",
        texto: suspeitas[0]!.texto,
        motivo: "A frase tem um quadro no meio.",
      },
    ]);
  });

  test("a aceitação vale só para aquela: outra mudança no item volta a ser apontada", () => {
    abrir(arquivos).aceitar("manual", concluir().suspeitas[0]!.id, "Certo assim.");
    arquivos.escrever("manual/lotes/magias-01.json", [
      magia("light", "Luz", { texto: "Uma luz imensa surge na sua mão." }),
    ]);
    expect(concluir().suspeitas).toHaveLength(1);
  });

  test("outra ocorrência do mesmo problema, em outra frase, não vem aceita", () => {
    preparar("manual", `${paginaDeMagia("Luz")}\nAnda 10 metros.\nRecua 10 metros.`);
    const escrever = (texto: string) =>
      arquivos.escrever("manual/lotes/magias-01.json", [magia("light", "Luz", { texto })]);
    escrever("Anda 10 metros.");
    abrir(arquivos).aceitar("manual", concluir().suspeitas[0]!.id, "Está assim no livro.");
    expect(concluir().concluido).toBe(true);
    escrever("Anda 10 metros.\nRecua 10 metros.");
    expect(concluir().suspeitas).toHaveLength(1);
  });

  test("um código que não existe é recusado", () => {
    expect(() => abrir(arquivos).aceitar("manual", "nenhuma", "Motivo.")).toThrow("nenhuma");
  });
});
