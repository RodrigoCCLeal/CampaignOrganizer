import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type {
  ModuloDeRegras,
  MudancaDaFichaCompleta,
  Resultado,
  ResultadoDaCriacao,
  ValorDaFicha,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, paragrafo } from "./apoio-da-biblioteca";

const PASTA = "D:\\Mesas\\Barovia";

/** Inventada: a sub-raça do exemplo do livro não está no SRD, e aqui só importa a Força +2. */
const anaoDeTeste = item("sub-raca", "test-dwarf", "Anão de Teste", {
  raca: "dwarf",
  caracteristicas: [
    {
      nome: "Aumento no Valor de Habilidade",
      texto: [paragrafo("Força +2.")],
      efeitos: [{ tipo: "bonus", em: "atributo", atributo: "for", valor: 2 }],
    },
  ],
});
const pacoteDeTeste = pacote("teste", "Pacote de Teste", "2014-08-19", [anaoDeTeste]);

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

async function abrir(pacotes: readonly object[] = [srd, pacoteDeTeste]): Promise<void> {
  regras = montarApp(disco, undefined, pacotes.map((pacote) => JSON.stringify(pacote)));
  expect(await regras.acoes.iniciar()).toEqual({ ok: true });
}

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  await abrir();
  await regras.acoes.criarCampanha({
    nome: "Barovia",
    sistema: "dnd5e-2014",
    evolucao: "marco",
    pasta: PASTA,
  });
});

/** Salva e reabre a Campanha em outro uso do app, talvez em um computador com outros Pacotes. */
async function reabrir(pacotes?: readonly object[]): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  await abrir(pacotes);
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
}

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

const preencher = (id: string, mudanca: MudancaDaFichaCompleta): Resultado =>
  regras.acoes.alterarFichaCompleta(id, mudanca);

function criar(mudanca: MudancaDaFichaCompleta = {}, tipo: "pc" | "npc" = "pc"): string {
  const id = idDe(regras.acoes.criarPersonagem({ tipo, nome: "Bruenor" }));
  expect(preencher(id, mudanca)).toEqual({ ok: true });
  return id;
}

/** Na ordem do livro: Força, Destreza, Constituição, Inteligência, Sabedoria e Carisma. */
function valores(...[forca, des, con, int, sab, car]: number[]) {
  return { for: forca!, des: des!, con: con!, int: int!, sab: sab!, car: car! };
}

function completa(id: string) {
  const ficha = regras.consultas.ficha(id);
  if (ficha?.tipo !== "completa") throw new Error("Não usa a Ficha completa.");
  return ficha;
}

/** Todos os valores da Ficha, por `chave`. */
function calculados(id: string): Record<string, ValorDaFicha> {
  const { atributos, pericias, proficiencia, pv, ca, iniciativa } = completa(id);
  const todos = [
    ...atributos.flatMap(({ valor, modificador, salvaguarda }) => [valor, modificador, salvaguarda]),
    ...pericias,
    proficiencia,
    pv,
    ca,
    iniciativa,
  ];
  return Object.fromEntries(todos.map((valor) => [valor.chave, valor]));
}

const escritos = (id: string, ...chaves: string[]) =>
  chaves.map((chave) => calculados(id)[chave]!.escrito);
const daCada = (id: string, tipo: string) =>
  escritos(id, ...["for", "des", "con", "int", "sab", "car"].map((atributo) => `${tipo}:${atributo}`));

const soma = ({ parcelas }: ValorDaFicha) => parcelas.reduce((total, { valor }) => total + valor, 0);

const bruenor: MudancaDaFichaCompleta = {
  raca: "raca:dwarf",
  subRaca: "sub-raca:test-dwarf",
  classe: "classe:fighter",
  nivel: 1,
  atributos: valores(15, 10, 14, 8, 13, 12),
};

describe("cálculo base", () => {
  // Livro do Jogador, capítulo 1, "Construindo Bruenor", passos 2 e 3: guerreiro de 1º nível
  // com o conjunto padrão, e os valores finais que o próprio livro dá.
  test("Bruenor, o exemplo do livro, tem os números que o livro diz", async () => {
    const id = criar(bruenor);
    const conferir = () => {
      expect(daCada(id, "atributo")).toEqual(["17", "10", "16", "8", "13", "12"]);
      expect(daCada(id, "modificador")).toEqual(["+3", "+0", "+3", "−1", "+1", "+1"]);
      expect(escritos(id, "proficiencia", "pv")).toEqual(["+2", "13"]);
    };
    conferir();
    await reabrir();
    conferir();
  });

  // Tabela "Valores e Modificadores de Habilidade" do capítulo 1: 1 dá −5; 2 e 3, −4; 8 e 9, −1;
  // 10 e 11, +0; 15, +2; 20, +5; 30, +10. A divisão arredonda para baixo também abaixo de 10.
  test.each([
    [1, "−5"],
    [3, "−4"],
    [7, "−2"],
    [8, "−1"],
    [9, "−1"],
    [10, "+0"],
    [11, "+0"],
    [15, "+2"],
    [20, "+5"],
    [30, "+10"],
  ])("o atributo %i dá o modificador %s", (valor, esperado) => {
    const id = criar({ atributos: { des: valor } });
    expect(escritos(id, "modificador:des", "iniciativa")).toEqual([esperado, esperado]);
  });

  // Tabela "Avanço de Personagem", página 15 do Livro do Jogador.
  test.each([
    [1, "+2"],
    [4, "+2"],
    [5, "+3"],
    [8, "+3"],
    [9, "+4"],
    [12, "+4"],
    [13, "+5"],
    [16, "+5"],
    [17, "+6"],
    [20, "+6"],
  ])("no %iº nível, o bônus de proficiência é %s", (nivel, esperado) => {
    expect(escritos(criar({ nivel }), "proficiencia")).toEqual([esperado]);
  });

  // "Pontos de Vida" de cada classe: guerreiro, 10 + Con no 1º nível e 6 + Con em cada seguinte;
  // mago, 6 + Con e 4 + Con. Contas à mão, com o modificador da Constituição do exemplo.
  test.each([
    ["guerreiro", 1, 16, "13"], // 10 + 3
    ["guerreiro", 2, 16, "22"], // 13 + 9
    ["guerreiro", 8, 16, "76"], // 13 + 7 × 9
    ["guerreiro", 8, 18, "84"], // O livro: de +3 para +4 no 8º nível são 8 PV a mais.
    ["guerreiro", 20, 16, "184"], // 13 + 19 × 9
    ["mago", 1, 9, "5"], // 6 − 1
    ["mago", 5, 14, "32"], // 8 + 4 × 6
    ["mago", 5, 9, "17"], // 5 + 4 × 3
  ])("PV de %s de %iº nível com Constituição %i: %s", (classe, nivel, con, esperado) => {
    const chave = classe === "mago" ? "wizard" : "fighter";
    const id = criar({ classe: `classe:${chave}`, nivel, atributos: { con } });
    expect(escritos(id, "pv")).toEqual([esperado]);
  });

  // Errata do Livro do Jogador, "Além do 1º nível": cada nível dá pelo menos 1 PV.
  test("uma Constituição muito baixa não tira PV ao subir de nível", () => {
    const id = criar({ classe: "classe:wizard", nivel: 5, atributos: { con: 1 } });
    expect(calculados(id).pv).toMatchObject({ valor: 5 }); // 6 − 5, e mais 1 em cada nível
    expect(soma(calculados(id).pv!)).toBe(5);
  });

  // Alto Elfo mago de 5º nível. Raça: Destreza +2, Inteligência +1 e proficiência em Percepção.
  // Classe: proficiência nas salvaguardas de Inteligência e Sabedoria. No 5º nível, +3.
  const elfa: MudancaDaFichaCompleta = {
    raca: "raca:elf",
    subRaca: "sub-raca:high-elf",
    classe: "classe:wizard",
    nivel: 5,
    atributos: valores(8, 14, 13, 15, 12, 10),
  };

  test("salvaguardas, perícias, CA sem armadura e iniciativa de uma maga elfa", () => {
    const id = criar(elfa, "npc");
    expect(daCada(id, "atributo")).toEqual(["8", "16", "13", "16", "12", "10"]);
    expect(daCada(id, "salvaguarda")).toEqual(["−1", "+3", "+1", "+6", "+4", "+0"]);
    expect(escritos(id, "ca", "iniciativa", "pv")).toEqual(["13", "+3", "27"]); // 7 + 4 × 5
    expect(
      escritos(id, "pericia:percepcao", "pericia:intuicao", "pericia:furtividade", "pericia:atletismo"),
    ).toEqual(["+4", "+1", "+3", "−1"]);
    expect(completa(id).pericias).toHaveLength(18);
  });

  test("cada valor mostra as parcelas e de onde vem cada uma", () => {
    const id = criar(elfa);
    const parcelas = (chave: string) =>
      calculados(id)[chave]!.parcelas.map(({ origem, escrito }) => `${origem}: ${escrito}`);
    expect(parcelas("atributo:des")).toEqual([
      "Valor digitado: 14",
      "Elfo, Aumento no Valor de Habilidade: +2",
    ]);
    expect(parcelas("modificador:des")).toEqual(["Destreza 16: +3"]);
    expect(parcelas("proficiencia")).toEqual(["5º nível: +3"]);
    expect(parcelas("salvaguarda:int")).toEqual([
      "Modificador de Inteligência: +3",
      "Bônus de proficiência (Mago): +3",
    ]);
    expect(parcelas("pericia:percepcao")).toEqual([
      "Modificador de Sabedoria: +1",
      "Bônus de proficiência (Elfo, Sentidos Aguçados): +3",
    ]);
    expect(parcelas("pv")).toEqual([
      "Mago, 1º nível: d6 inteiro: 6",
      "Mago, 2º ao 5º nível: 4 por nível, a média do d6: +16",
      "Modificador de Constituição, +1 em cada nível: +5",
    ]);
    expect(parcelas("ca")).toEqual(["Base: 10", "Modificador de Destreza: +3"]);
    expect(parcelas("iniciativa")).toEqual(["Modificador de Destreza: +3"]);
    for (const valor of Object.values(calculados(id))) expect(soma(valor)).toBe(valor.valor);
  });

  test("a mesma proficiência de duas origens conta uma vez só", async () => {
    // A classe também dá Percepção.
    const batedor = item("classe", "scout", "Batedor", {
      dadoDeVida: 8,
      efeitos: [{ tipo: "proficiencia", pericias: ["percepcao"], armas: ["longbow"] }],
      caracteristicas: [],
    });
    await abrir([srd, pacote("outro", "Outro Livro", "2015-01-01", [batedor])]);
    await regras.acoes.abrirCampanha(PASTA);
    const id = criar({ ...elfa, classe: "classe:scout" });
    expect(calculados(id)["pericia:percepcao"]).toMatchObject({
      escrito: "+4",
      parcelas: [{}, { origem: "Bônus de proficiência (Elfo, Sentidos Aguçados; Batedor)" }],
    });
  });

  test("um aumento não leva o atributo além de 20, mas um valor digitado maior continua", () => {
    const id = criar({ ...elfa, atributos: valores(8, 19, 13, 20, 12, 10) });
    expect(escritos(id, "atributo:des", "atributo:int")).toEqual(["20", "20"]);
    preencher(id, { atributos: { des: 22 } });
    expect(escritos(id, "atributo:des")).toEqual(["22"]);
  });

  test("um Efeito só vale a partir do nível dele, e uma penalidade diminui o atributo", async () => {
    const caracteristica = (nome: string, efeitos: object[], outros = {}) => ({
      nome,
      texto: [paragrafo("Um texto.")],
      efeitos,
      ...outros,
    });
    const forca = (valor: number) => ({ tipo: "bonus", em: "atributo", atributo: "for", valor });
    const kobold = item("raca", "kobold", "Kobold", {
      tamanho: "pequeno",
      deslocamento: [{ modo: "caminhada", metros: 9 }],
      caracteristicas: [caracteristica("Fraco", [forca(-2)])],
    });
    const barbaro = item("classe", "barbarian", "Bárbaro", {
      dadoDeVida: 12,
      caracteristicas: [caracteristica("Treino", [forca(1)], { nivel: 4, tambemEm: [8] })],
    });
    await abrir([srd, pacote("outro", "Outro Livro", "2015-01-01", [kobold, barbaro])]);
    await regras.acoes.abrirCampanha(PASTA);
    const id = criar({ raca: "raca:kobold", classe: "classe:barbarian", atributos: { for: 13 } });
    const comNivel = (nivel: number) => {
      preencher(id, { nivel });
      return escritos(id, "atributo:for")[0];
    };
    expect([1, 3, 4, 7, 8].map(comNivel)).toEqual(["11", "11", "12", "12", "13"]);
  });
});

describe("Ficha com escolhas faltando", () => {
  test("em branco, diz o que falta e não mostra nenhum número inventado", () => {
    const id = idDe(regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ezmo" }));
    const { descricao, escolhas, pendencias } = completa(id);
    expect(descricao).toBe("");
    expect(escolhas).toMatchObject({ raca: null, subRaca: null, classe: null, nivel: null });
    expect(pendencias).toEqual([
      "Escolha a raça.",
      "Escolha a classe.",
      "Escolha o nível.",
      "Preencha os atributos: Força, Destreza, Constituição, Inteligência, Sabedoria, Carisma.",
    ]);
    for (const { valor, escrito } of Object.values(calculados(id))) {
      expect([valor, escrito]).toEqual([null, "—"]);
    }
  });

  test("cada valor sem cálculo diz do que precisa, e os outros continuam calculados", () => {
    const id = criar({ classe: "classe:fighter", atributos: { con: 14, des: 12 } });
    const faltam = (chave: string) => calculados(id)[chave]!.faltam;
    expect(faltam("pv")).toEqual(["o nível"]);
    expect(faltam("salvaguarda:con")).toEqual(["o nível"]);
    expect(faltam("salvaguarda:for")).toEqual(["o valor de Força", "o nível"]);
    expect(faltam("pericia:percepcao")).toEqual(["o valor de Sabedoria"]);
    expect(escritos(id, "ca", "iniciativa", "salvaguarda:des")).toEqual(["11", "+1", "+1"]);
    expect(faltam("ca")).toEqual([]);
    expect(completa(id).pendencias).toEqual([
      "Escolha a raça.",
      "Escolha o nível.",
      "Preencha os atributos: Força, Inteligência, Sabedoria, Carisma.",
    ]);
    preencher(id, { classe: null, nivel: 3 });
    expect(faltam("pv")).toEqual(["a classe"]);
  });

  test("sem raça ou classe, os valores que elas podem mudar são parciais", () => {
    const id = criar({ nivel: 1, atributos: valores(15, 10, 14, 8, 13, 12) });
    expect(calculados(id)["salvaguarda:for"]).toMatchObject({
      valor: 2,
      ressalvas: ["Falta escolher a raça.", "Falta escolher a classe."],
    });
    expect(calculados(id).proficiencia!.ressalvas).toEqual([]);
    preencher(id, { raca: "raca:dwarf" });
    expect(completa(id).pendencias).toEqual(["Escolha a sub-raça.", "Escolha a classe."]);
    expect(calculados(id)["atributo:for"]!.ressalvas).toEqual([
      "Falta escolher a sub-raça.",
      "Falta escolher a classe.",
    ]);
  });

  test("a sub-raça só é pedida se a raça tiver alguma", () => {
    const id = criar({ ...bruenor, subRaca: null, raca: "raca:dragonborn" });
    expect(completa(id).pendencias).toEqual([]);
  });

  test("com tudo escolhido, os valores que não dependem de mais nada não têm ressalvas", () => {
    const id = criar(bruenor);
    const semRessalvas = Object.values(calculados(id)).filter(({ ressalvas }) => !ressalvas.length);
    expect(completa(id).pendencias).toEqual([]);
    expect(completa(id).descricao).toBe("Anão de Teste, Guerreiro, 1º nível");
    // As outras 8 são as perícias entre as quais o guerreiro ainda não pode escolher.
    expect(semRessalvas).toHaveLength(6 * 3 + 18 + 4 - 8);
  });

  test("limpar uma escolha a devolve às pendências", () => {
    const id = criar(bruenor);
    expect(preencher(id, { nivel: null, atributos: { con: null } })).toEqual({ ok: true });
    expect(completa(id).pendencias).toEqual([
      "Escolha o nível.",
      "Preencha os atributos: Constituição.",
    ]);
    expect(escritos(id, "pv", "atributo:for")).toEqual(["—", "17"]);
  });
});

describe("Efeitos que ainda não entram na conta", () => {
  const colina: MudancaDaFichaCompleta = { ...bruenor, subRaca: "sub-raca:hill-dwarf", nivel: 4 };
  const ressalvas = (id: string, chave: string) => calculados(id)[chave]!.ressalvas.join(" ");

  test("o valor que um deles mudaria aparece como parcial, com o motivo", () => {
    const id = criar({ ...colina, nivel: 1 });
    expect(ressalvas(id, "pv")).toBe(
      "Ainda não conta: Anão da Colina, Tenacidade Anã (+1 por nível nos PV máximos).",
    );
    expect(ressalvas(id, "pericia:atletismo")).toContain("Guerreiro (Perícias: escolha 2");
    // Arcanismo não está entre as que o guerreiro pode escolher.
    expect(ressalvas(id, "pericia:arcanismo")).toBe("");
    // O estilo Defesa só vale com armadura, e esta CA é a de quem está sem.
    expect(ressalvas(id, "ca")).toBe("");
  });

  test("uma escolha que muda atributos torna parcial tudo o que depende deles", () => {
    const id = criar({ ...colina, nivel: 8 });
    for (const chave of ["atributo:for", "modificador:des", "ca", "iniciativa", "pv"]) {
      expect(ressalvas(id, chave)).toContain(
        "Guerreiro, Incremento no Valor de Habilidade (4º, 6º e 8º níveis)",
      );
    }
    expect(ressalvas(id, "proficiencia")).toBe("");
  });

  test("todos estão em uma lista, com a origem, conforme o nível", () => {
    const id = criar(colina);
    const lista = () => completa(id).foraDoCalculo.map(({ origem, texto }) => `${origem}: ${texto}`);
    expect(lista()).toEqual(
      expect.arrayContaining([
        "Anão, Resiliência Anã: Resistência a dano: veneno",
        "Anão da Colina, Tenacidade Anã: +1 por nível nos PV máximos",
        "Guerreiro, Surto de Ação: Recurso: Surto de Ação, 1 uso por descanso curto ou longo",
      ]),
    );
    expect(lista().join()).not.toContain("Indomável");
    // O que já entrou na conta não se repete na lista.
    expect(lista().join()).not.toMatch(/\+2 em Constituição|testes de resistência de Força/);
    preencher(id, { nivel: 1 });
    expect(lista().join()).not.toContain("Surto de Ação");
  });

  test("de um Efeito que só em parte entra na conta, a lista mostra o resto", async () => {
    const batedor = item("classe", "scout", "Batedor", {
      dadoDeVida: 8,
      efeitos: [
        { tipo: "proficiencia", pericias: ["percepcao"], salvaguardas: ["des"], armaduras: ["leve"] },
        { tipo: "formula-de-ca", base: 13, atributos: ["des"], escudo: true },
      ],
      caracteristicas: [],
    });
    await abrir([srd, pacote("outro", "Outro Livro", "2015-01-01", [batedor])]);
    await regras.acoes.abrirCampanha(PASTA);
    const id = criar({ ...colina, classe: "classe:scout" });
    const textos = completa(id).foraDoCalculo.map(({ texto }) => texto);
    expect(textos).toContain("Proficiência em armaduras leves");
    expect(ressalvas(id, "ca")).toContain("CA sem armadura: 13 + Destreza");
  });
});

const arquivo = () => JSON.parse(disco.conteudo(PASTA, "personagens.json")!);
const mensagem = (resultado: Resultado) => (resultado.ok ? "" : resultado.erro.mensagem);

describe("raça ou classe que não está neste computador", () => {
  test("as escolhas continuam, a Ficha diz qual Pacote falta e volta ao normal com ele", async () => {
    const id = criar(bruenor);
    regras.acoes.alterarEstado(id, { pvAtuais: 6 });
    const antes = completa(id);
    await reabrir([]);

    const sem = completa(id);
    expect(sem.escolhas).toEqual(antes.escolhas);
    expect(sem.ausentes).toEqual([
      "A raça escolhida não está na Biblioteca deste computador: Anão (ausente: Pacote “SRD 5.1 (recorte)”). A escolha está guardada e volta a valer quando ela voltar.",
      "A sub-raça escolhida não está na Biblioteca deste computador: Anão de Teste (ausente: Pacote “Pacote de Teste”). A escolha está guardada e volta a valer quando ela voltar.",
      "A classe escolhida não está na Biblioteca deste computador: Guerreiro (ausente: Pacote “SRD 5.1 (recorte)”). A escolha está guardada e volta a valer quando ela voltar.",
    ]);
    expect(sem.pendencias).toEqual([]);
    expect(sem.descricao).toBe(
      "Anão de Teste (ausente: Pacote “Pacote de Teste”), Guerreiro (ausente: Pacote “SRD 5.1 (recorte)”), 1º nível",
    );
    // Sem a raça, a Força é só a digitada; sem a classe, não há como saber os PV.
    expect(calculados(id)["atributo:for"]).toMatchObject({
      valor: 15,
      ressalvas: [
        "A raça escolhida não está na Biblioteca.",
        "A sub-raça escolhida não está na Biblioteca.",
        "A classe escolhida não está na Biblioteca.",
      ],
    });
    expect(calculados(id).pv).toMatchObject({ valor: null, faltam: ["a classe"] });

    // Mudar outra coisa não perde as escolhas nem o que se sabe delas.
    expect(preencher(id, { atributos: { car: 12 } })).toEqual({ ok: true });
    await reabrir([]);
    expect(completa(id).ausentes).toEqual(sem.ausentes);
    await reabrir();
    expect(completa(id)).toEqual(antes);
  });

  test("de Conteúdo próprio, diz isso no lugar do Pacote", async () => {
    const proprio = idDe(regras.acoes.duplicarNaBiblioteca("classe:fighter"));
    const id = criar({ ...bruenor, classe: proprio });
    expect(escritos(id, "pv", "salvaguarda:for")).toEqual(["13", "+5"]);
    expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
    for (const nome of disco.arquivos("dados")) disco.remover("dados", nome);
    await reabrir();
    expect(completa(id).ausentes).toEqual([expect.stringContaining("(ausente: Conteúdo próprio)")]);
  });

  test("a raça, a sub-raça e a classe contam como citadas, também na Lixeira", async () => {
    const id = criar({ ...bruenor });
    regras.acoes.alterarPersonagem(id, {
      anotacoes: [{ tipo: "paragrafo", trechos: [{ link: "classe:fighter" }] }],
    });
    expect(regras.consultas.citacoes("classe:fighter")).toEqual([
      { tipo: "personagem", id, nome: "Bruenor" },
    ]);
    regras.acoes.excluir(id);
    await regras.acoes.salvarPendencias();
    const pacoteDoSrd = { id: "srd-5-1", nome: "SRD 5.1 (recorte)" };
    expect(arquivo().citados).toHaveLength(3);
    expect(arquivo().citados).toEqual(
      expect.arrayContaining([
        { id: "raca:dwarf", nome: "Anão", pacote: pacoteDoSrd },
        {
          id: "sub-raca:test-dwarf",
          nome: "Anão de Teste",
          pacote: { id: "teste", nome: "Pacote de Teste" },
        },
        { id: "classe:fighter", nome: "Guerreiro", pacote: pacoteDoSrd },
      ]),
    );
  });
});

describe("escolher", () => {
  const opcoes = (id: string) => regras.consultas.opcoesDaFichaCompleta(id)!;
  const rotulos = (lista: readonly { rotulo: string }[]) => lista.map(({ rotulo }) => rotulo);

  test("as opções vêm da Biblioteca, e as sub-raças são só as da raça escolhida", () => {
    regras.acoes.duplicarNaBiblioteca("classe:wizard");
    const id = criar();
    expect(rotulos(opcoes(id).racas)).toEqual(["Anão", "Draconato", "Elfo"]);
    expect(rotulos(opcoes(id).classes)).toEqual([
      "Guerreiro",
      "Mago",
      "Mago (cópia) (Conteúdo próprio)",
    ]);
    expect(opcoes(id).subRacas).toEqual([]);
    expect(opcoes(id).niveis).toHaveLength(20);
    expect(opcoes(id).niveis.at(-1)).toEqual({ valor: 20, rotulo: "20º" });
    preencher(id, { raca: "raca:dwarf" });
    expect(opcoes(id).subRacas).toEqual([
      { valor: "sub-raca:hill-dwarf", rotulo: "Anão da Colina" },
      { valor: "sub-raca:test-dwarf", rotulo: "Anão de Teste" },
    ]);
  });

  test("a escolhida continua entre as opções mesmo ausente da Biblioteca", async () => {
    const id = criar(bruenor);
    await reabrir([]);
    expect(opcoes(id)).toMatchObject({
      racas: [{ valor: "raca:dwarf", rotulo: "Anão (ausente: Pacote “SRD 5.1 (recorte)”)" }],
      subRacas: [{ valor: "sub-raca:test-dwarf" }],
      classes: [{ valor: "classe:fighter" }],
    });
  });

  test("trocar de raça tira a sub-raça, que é da anterior", () => {
    const id = criar(bruenor);
    expect(preencher(id, { raca: "raca:dwarf" })).toEqual({ ok: true });
    expect(completa(id).escolhas.subRaca).toBe("sub-raca:test-dwarf");
    expect(preencher(id, { raca: "raca:elf" })).toEqual({ ok: true });
    expect(completa(id).escolhas.subRaca).toBeNull();
    expect(completa(id).pendencias).toEqual(["Escolha a sub-raça."]);
  });

  test("uma sub-raça que deixa de ser da raça não entra na conta", () => {
    const propria = idDe(regras.acoes.duplicarNaBiblioteca("sub-raca:test-dwarf"));
    const id = criar({ ...bruenor, subRaca: propria });
    expect(escritos(id, "atributo:for")).toEqual(["17"]);
    const rascunho = regras.consultas.rascunhoDoItem(propria)!;
    const dados = { ...(rascunho.dados as object), raca: "elf" };
    expect(regras.acoes.alterarNaBiblioteca(propria, { ...rascunho, dados })).toEqual({ ok: true });
    expect(escritos(id, "atributo:for")).toEqual(["15"]);
    expect(completa(id)).toMatchObject({ pendencias: ["Escolha a sub-raça."], ausentes: [] });
  });

  test.each<[string, MudancaDaFichaCompleta, string]>([
    ["uma raça que não está na Biblioteca", { raca: "raca:tiefling" }, "não está mais na Biblioteca"],
    ["uma classe no lugar da raça", { raca: "classe:fighter" }, "não está mais na Biblioteca"],
    ["a sub-raça de outra raça", { subRaca: "sub-raca:high-elf" }, "não é da raça"],
    [
      "trocar a raça mantendo a sub-raça da anterior",
      { raca: "raca:elf", subRaca: "sub-raca:test-dwarf" },
      "não é da raça",
    ],
    ["um nível acima de 20", { nivel: 21 }, "nível"],
    ["um nível que não é inteiro", { nivel: 1.5 }, "nível"],
    ["um atributo zerado", { atributos: { con: 0 } }, "Constituição"],
    ["um atributo que não é um número", { atributos: { des: Number.NaN } }, "Destreza"],
    ["um atributo acima de 30", { atributos: { for: 31 } }, "Força"],
  ])("%s é recusado, e a Ficha não muda", (_caso, mudanca, motivo) => {
    const id = criar(bruenor);
    const antes = completa(id);
    const recusa = preencher(id, mudanca);
    expect(recusa.ok).toBe(false);
    expect(mensagem(recusa)).toContain(motivo);
    expect(completa(id)).toEqual(antes);
  });

  test("só muda a Ficha completa de quem a usa", () => {
    const npc = idDe(
      regras.acoes.criarPersonagem({ tipo: "npc", nome: "Grak", ficha: { tipo: "simples" } }),
    );
    expect(mensagem(preencher(npc, { nivel: 1 }))).toBe(
      "Este Personagem não usa uma Ficha completa.",
    );
    expect(regras.consultas.opcoesDaFichaCompleta(npc)).toBeNull();
    expect(regras.consultas.opcoesDaFichaCompleta("nenhum")).toBeNull();
    expect(preencher("nenhum", {})).toMatchObject({ erro: { codigo: "item-nao-encontrado" } });
  });
});

describe("estado atual", () => {
  test("PV e condições usam o máximo calculado e acompanham as mudanças dele", async () => {
    const id = criar(bruenor);
    expect(completa(id).estado).toEqual({
      pvAtuais: 13,
      pvMaximos: 13,
      pvTemporarios: 0,
      condicoes: [],
    });
    const recusa = regras.acoes.alterarEstado(id, { pvAtuais: 14 });
    expect(mensagem(recusa)).toContain("de 0 a 13");
    preencher(id, { nivel: 2 });
    expect(completa(id).estado).toMatchObject({ pvAtuais: 22, pvMaximos: 22 });
    regras.acoes.alterarEstado(id, { pvAtuais: 5, pvTemporarios: 3, condicoes: ["cego"] });
    await reabrir();
    const ferido = { pvAtuais: 5, pvMaximos: 22, pvTemporarios: 3, condicoes: ["cego"] };
    expect(completa(id).estado).toEqual(ferido);
  });

  test("sem como calcular o máximo, os PV atuais podem ser anotados e não se perdem", async () => {
    const id = criar({ atributos: { con: 16 } });
    expect(completa(id).estado).toMatchObject({ pvAtuais: null, pvMaximos: null });
    expect(regras.acoes.alterarEstado(id, { condicoes: ["caido"] })).toEqual({ ok: true });
    expect(completa(id).estado).toMatchObject({ pvAtuais: null, condicoes: ["caido"] });
    expect(regras.acoes.alterarEstado(id, { pvAtuais: 9 })).toEqual({ ok: true });
    expect(mensagem(regras.acoes.alterarEstado(id, { pvAtuais: -1 }))).toContain("a partir de 0");
    preencher(id, { classe: "classe:fighter", nivel: 1 });
    expect(completa(id).estado).toMatchObject({ pvAtuais: 9, pvMaximos: 13 });
    await reabrir([]);
    expect(completa(id).estado).toMatchObject({ pvAtuais: 9, pvMaximos: null });
  });
});

describe("guardar", () => {
  test("o arquivo só tem as escolhas e o estado atual", async () => {
    criar(bruenor);
    await regras.acoes.salvarPendencias();
    expect(arquivo().versaoDoFormato).toBe(6);
    expect(arquivo().personagens[0].fichaCompleta).toEqual({
      raca: "raca:dwarf",
      subRaca: "sub-raca:test-dwarf",
      classe: "classe:fighter",
      nivel: 1,
      atributos: { for: 15, des: 10, con: 14, int: 8, sab: 13, car: 12 },
      estado: { pvAtuais: null, pvTemporarios: 0, condicoes: [] },
    });
  });

  test("se a classe muda na Biblioteca, a Ficha é recalculada", () => {
    const propria = idDe(regras.acoes.duplicarNaBiblioteca("classe:fighter"));
    const id = criar({ ...bruenor, classe: propria });
    const rascunho = regras.consultas.rascunhoDoItem(propria)!;
    const dados = { ...(rascunho.dados as object), dadoDeVida: 12 };
    expect(regras.acoes.alterarNaBiblioteca(propria, { ...rascunho, dados })).toEqual({ ok: true });
    expect(escritos(id, "pv")).toEqual(["15"]);
  });

  test("a cópia de um Personagem tem Ficha própria", () => {
    const id = criar(bruenor);
    regras.acoes.alterarEstado(id, { pvAtuais: 4 });
    const antes = completa(id);
    const copia = idDe(regras.acoes.duplicarPersonagem(id));
    expect(completa(copia)).toEqual(antes);
    preencher(copia, { nivel: 5, atributos: { for: 8 } });
    regras.acoes.alterarEstado(copia, { pvAtuais: 1 });
    expect(completa(id)).toEqual(antes);
  });

  test("trocar entre PC e NPC, e entre a completa e a simples, não perde nenhuma das duas", async () => {
    const id = criar(bruenor, "npc");
    const antes = completa(id);
    regras.acoes.escolherFicha(id, { tipo: "simples", inimigo: "inimigo:goblin" });
    regras.acoes.alterarEstado(id, { pvAtuais: 2 });
    await reabrir();
    expect(regras.consultas.ficha(id)).toMatchObject({ tipo: "simples", estado: { pvAtuais: 2 } });
    regras.acoes.alterarPersonagem(id, { tipo: "pc" });
    expect(completa(id)).toEqual({ ...antes, simplesGuardada: true });
    regras.acoes.alterarPersonagem(id, { tipo: "npc" });
    expect(regras.consultas.ficha(id)).toMatchObject({ tipo: "simples", estado: { pvAtuais: 2 } });
  });

  test("voltar a uma cópia de segurança traz a Ficha daquele momento", async () => {
    const id = criar(bruenor);
    const antes = completa(id);
    await reabrir();
    preencher(id, { nivel: 9, classe: "classe:wizard" });
    await regras.acoes.salvarPendencias();
    const copias = await regras.acoes.listarCopias(PASTA);
    if (!copias.ok) throw new Error(copias.erro.mensagem);
    const [ultima] = copias.copias;
    expect(await regras.acoes.restaurarCopia(PASTA, ultima!.id)).toEqual({ ok: true });
    expect(completa(id)).toEqual(antes);
  });
});

describe("resumo na barra lateral", () => {
  test("mostra quem é, CA, PV e iniciativa, e diz quais ainda são parciais", () => {
    const id = criar(bruenor);
    regras.acoes.alterarEstado(id, { pvAtuais: 6, condicoes: ["caido"] });
    expect(regras.consultas.resumo(id)).toMatchObject({
      descricao: "Anão de Teste, Guerreiro, 1º nível",
      dados: [
        { rotulo: "Tipo", valor: "PC" },
        { rotulo: "CA sem armadura", valor: "10" },
        { rotulo: "PV", valor: "6 de 13" },
        { rotulo: "Condições", valor: "caído" },
        { rotulo: "Iniciativa", valor: "+0" },
      ],
    });
    preencher(id, { subRaca: "sub-raca:hill-dwarf" });
    expect(regras.consultas.resumo(id)?.dados).toContainEqual({
      rotulo: "PV",
      valor: "6 de 13 (parcial)",
    });
    preencher(id, { subRaca: null });
    expect(regras.consultas.resumo(id)?.dados).toContainEqual({
      rotulo: "CA sem armadura",
      valor: "10 (parcial)",
    });
  });

  test("o que ainda não dá para calcular não aparece", () => {
    const id = criar({ classe: "classe:fighter" });
    expect(regras.consultas.resumo(id)).toMatchObject({
      descricao: "Guerreiro",
      dados: [{ rotulo: "Tipo", valor: "PC" }],
    });
    regras.acoes.alterarEstado(id, { pvAtuais: 7, pvTemporarios: 2 });
    expect(regras.consultas.resumo(id)?.dados.slice(1)).toEqual([
      { rotulo: "PV", valor: "7" },
      { rotulo: "PV temporários", valor: "2" },
    ]);
  });
});

describe("abrir o que está no disco", () => {
  async function abrirCom(conteudo: object): Promise<Resultado> {
    disco.colocar(PASTA, "personagens.json", JSON.stringify(conteudo));
    await abrir();
    return regras.acoes.abrirCampanha(PASTA);
  }

  test("Personagens da versão 5, também os da Lixeira e as Fichas simples guardadas, não perdem nada", async () => {
    const grak = idDe(
      regras.acoes.criarPersonagem({
        tipo: "npc",
        nome: "Grak",
        ficha: { tipo: "simples", inimigo: "inimigo:goblin" },
      }),
    );
    regras.acoes.alterarEstado(grak, { pvAtuais: 3, condicoes: ["caido"] });
    const { fichaCompleta: _nova, ...antigo } = regras.consultas.personagem(grak)!;
    const guardada = { ...antigo, id: "g", tipo: "pc" };
    const excluido = { ...antigo, id: "x", nome: "Izek" };
    const simples = regras.consultas.ficha(grak);
    await regras.acoes.fecharCampanha();
    const versao5 = {
      versaoDoFormato: 5,
      personagens: [antigo, guardada],
      lixeira: [{ excluidoEm: "2026-01-02T10:00:00.000Z", item: excluido }],
      citados: [],
    };
    expect(await abrirCom(versao5)).toEqual({ ok: true });
    const conferir = () => {
      expect(regras.consultas.personagem(grak)).toEqual({ ...antigo, fichaCompleta: null });
      expect(regras.consultas.ficha(grak)).toEqual(simples);
      expect(completa("g")).toMatchObject({ simplesGuardada: true, descricao: "" });
      expect(regras.consultas.lixeira()).toMatchObject([{ id: "x", nome: "Izek" }]);
    };
    conferir();
    // A primeira mudança regrava o arquivo no formato novo.
    regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ezmo" });
    await reabrir();
    conferir();
    regras.acoes.restaurar("x");
    expect(regras.consultas.ficha("x")).toEqual(simples);
    regras.acoes.alterarPersonagem("g", { tipo: "npc" });
    expect(regras.consultas.ficha("g")).toEqual(simples);
  });

  test.each<[string, (ficha: any) => unknown]>([
    ["sem o estado", (ficha) => delete ficha.estado],
    ["com um nível que não existe", (ficha) => (ficha.nivel = 0)],
    ["com um atributo a menos", (ficha) => delete ficha.atributos.car],
    ["com um atributo que não é um número", (ficha) => (ficha.atributos.car = "12")],
    ["com a raça no lugar da classe", (ficha) => (ficha.classe = "raca:dwarf")],
    ["com um valor calculado", (ficha) => (ficha.pv = 13)],
  ])("uma Ficha completa %s é dada como danificada, e o arquivo não muda", async (_caso, mudar) => {
    criar(bruenor);
    await regras.acoes.salvarPendencias();
    const conteudo = arquivo();
    mudar(conteudo.personagens[0].fichaCompleta);
    expect(await abrirCom(conteudo)).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado", mensagem: expect.stringContaining("personagens.json") },
    });
    expect(disco.conteudo(PASTA, "personagens.json")).toBe(JSON.stringify(conteudo));
  });
});
