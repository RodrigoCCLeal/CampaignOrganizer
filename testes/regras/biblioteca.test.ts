import { describe, expect, test } from "vitest";
import type { ModuloDeRegras, Resultado } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";

type Objeto = Record<string, unknown>;

const paragrafo = (texto: string) => ({ tipo: "paragrafo", trechos: [{ texto }] });

const goblin = {
  chave: "goblin",
  tipo: "inimigo",
  nome: "Goblin",
  nomeOriginal: "Goblin",
  referencia: { pagina: 7 },
  texto: [paragrafo("Vive em bandos.")],
  dados: {
    tamanho: "pequeno",
    tipoDeCriatura: "humanoide",
    subtipo: "goblinoide",
    tendencia: "neutro e mau",
    ca: { valor: 15, descricao: "armadura de couro, escudo" },
    pv: { media: 7, formula: "2d6" },
    deslocamento: [{ modo: "caminhada", metros: 9 }],
    atributos: { for: 8, des: 14, con: 10, int: 10, sab: 8, car: 8 },
    pericias: [{ pericia: "furtividade", grau: "especialista" }],
    sentidos: [{ sentido: "visao-no-escuro", metros: 18 }],
    idiomas: "Comum, Goblin",
    nd: 0.25,
    xp: 50,
    tracos: [{ nome: "Escapada Ágil", texto: [paragrafo("Escapa com uma ação bônus.")] }],
    acoes: [
      {
        nome: "Cimitarra",
        texto: [paragrafo("+4 para atingir, 5 (1d6 + 2) de dano cortante.")],
        ataque: 4,
        danos: [{ formula: "1d6+2", tipo: "cortante" }],
      },
    ],
  },
};

const bolaDeFogo = {
  chave: "fireball",
  tipo: "magia",
  nome: "Bola de Fogo",
  nomeOriginal: "Fireball",
  referencia: { pagina: 12 },
  texto: [paragrafo("Uma explosão de chamas.")],
  dados: {
    nivel: 3,
    escola: "evocacao",
    ritual: false,
    tempoDeConjuracao: "1 ação",
    alcance: "45 metros",
    componentes: { verbal: true, somatico: true, material: "enxofre" },
    concentracao: false,
    duracao: "Instantânea",
    classes: ["sorcerer", "wizard"],
  },
};

function pacote(itens: readonly unknown[], outros: Objeto = {}): Objeto {
  return {
    versaoDoFormato: 1,
    id: "livro-de-teste",
    nome: "Livro de Teste",
    versao: 1,
    sistema: "dnd5e-2014",
    livro: "Livro de Teste",
    publicadoEm: "2014-08-19",
    atribuicao: "Escrito para os testes.",
    itens,
    ...outros,
  };
}

async function abrir(...pacotes: unknown[]): Promise<{ regras: ModuloDeRegras; inicio: Resultado }> {
  const textos = pacotes.map((dados) => (typeof dados === "string" ? dados : JSON.stringify(dados)));
  const regras = montarApp(new ArmazenamentoEmMemoria(), undefined, textos);
  return { regras, inicio: await regras.acoes.iniciar() };
}

describe("consultar", () => {
  test("a Biblioteca funciona sem Campanha aberta e lista os itens em ordem alfabética", async () => {
    const { regras, inicio } = await abrir(pacote([goblin, bolaDeFogo]));
    expect(inicio).toEqual({ ok: true });
    expect(regras.consultas.campanhaAberta()).toBeNull();
    expect(regras.consultas.biblioteca()).toEqual([
      {
        id: "magia:fireball",
        tipo: "magia",
        nome: "Bola de Fogo",
        nomeOriginal: "Fireball",
        livro: "Livro de Teste",
        proprio: false,
        detalhe: "Magia de 3º nível",
      },
      {
        id: "inimigo:goblin",
        tipo: "inimigo",
        nome: "Goblin",
        nomeOriginal: "Goblin",
        livro: "Livro de Teste",
        proprio: false,
        detalhe: "Inimigo, ND 1/4",
      },
    ]);
  });
});

describe("buscar e filtrar", () => {
  const curarFerimentos = {
    ...bolaDeFogo,
    chave: "cure-wounds",
    nome: "Curar Ferimentos",
    nomeOriginal: "Cure Wounds",
    dados: { ...bolaDeFogo.dados, nivel: 1 },
  };
  const luz = {
    ...bolaDeFogo,
    chave: "light",
    nome: "Luz",
    nomeOriginal: "Light",
    dados: { ...bolaDeFogo.dados, nivel: 0 },
  };
  const dragao = {
    ...goblin,
    chave: "adult-red-dragon",
    nome: "Dragão Vermelho Adulto",
    nomeOriginal: "Adult Red Dragon",
    dados: { ...goblin.dados, nd: 17 },
  };
  const outroLivro = pacote([dragao, luz], { id: "outro", nome: "Outro", livro: "Outro Livro" });

  async function nomes(filtro: Parameters<ModuloDeRegras["consultas"]["biblioteca"]>[0]) {
    const { regras } = await abrir(pacote([goblin, bolaDeFogo, curarFerimentos]), outroLivro);
    return regras.consultas.biblioteca(filtro).map(({ nome }) => nome);
  }

  test.each([
    ["parte do nome em português", "ferim", ["Curar Ferimentos"]],
    ["parte do nome em inglês", "wound", ["Curar Ferimentos"]],
    ["sem o acento que o nome tem", "dragao", ["Dragão Vermelho Adulto"]],
    ["com um acento que o nome não tem", "fógo", ["Bola de Fogo"]],
    ["em maiúsculas e com espaços nas pontas", "  FIREBALL ", ["Bola de Fogo"]],
    ["sem nada igual", "tarrasque", []],
  ])("busca %s", async (_caso, busca, esperados) => {
    expect(await nomes({ busca })).toEqual(esperados);
  });

  test("filtra por tipo", async () => {
    expect(await nomes({ tipo: "inimigo" })).toEqual(["Dragão Vermelho Adulto", "Goblin"]);
    expect(await nomes({ tipo: "magia" })).toEqual(["Bola de Fogo", "Curar Ferimentos", "Luz"]);
  });

  test("filtra por livro", async () => {
    expect(await nomes({ livro: "Outro Livro" })).toEqual(["Dragão Vermelho Adulto", "Luz"]);
  });

  test("filtra pelo nível da magia, inclusive truques, e deixa só magias", async () => {
    expect(await nomes({ proprios: { nivel: 3 } })).toEqual(["Bola de Fogo"]);
    expect(await nomes({ proprios: { nivel: 0 } })).toEqual(["Luz"]);
  });

  test("filtra pelo nível de desafio e deixa só Inimigos", async () => {
    expect(await nomes({ proprios: { nd: 0.25 } })).toEqual(["Goblin"]);
    expect(await nomes({ proprios: { nd: 17 } })).toEqual(["Dragão Vermelho Adulto"]);
    expect(await nomes({ proprios: { nd: 0 } })).toEqual([]);
  });

  test("junta busca e filtros", async () => {
    const proprios = { nivel: 1 };
    expect(
      await nomes({ busca: "r", tipo: "magia", livro: "Livro de Teste", proprios }),
    ).toEqual(["Curar Ferimentos"]);
  });

  test("oferece só as opções que levam a algum item, em ordem", async () => {
    const { regras } = await abrir(pacote([goblin, bolaDeFogo, curarFerimentos]), outroLivro);
    expect(regras.consultas.filtrosDaBiblioteca()).toEqual({
      tipos: [
        {
          valor: "inimigo",
          rotulo: "Inimigos",
          filtros: [
            {
              chave: "nd",
              rotulo: "Nível de desafio",
              opcoes: [
                { valor: 0.25, rotulo: "1/4" },
                { valor: 17, rotulo: "17" },
              ],
            },
          ],
        },
        {
          valor: "magia",
          rotulo: "Magias",
          filtros: [
            {
              chave: "nivel",
              rotulo: "Nível da magia",
              opcoes: [
                { valor: 0, rotulo: "Truque" },
                { valor: 1, rotulo: "1º nível" },
                { valor: 3, rotulo: "3º nível" },
              ],
            },
          ],
        },
      ],
      livros: ["Livro de Teste", "Outro Livro"],
    });
  });
});

describe("consultar um item", () => {
  async function consultar(item: Objeto) {
    const { regras, inicio } = await abrir(pacote([item]));
    expect(inicio).toEqual({ ok: true });
    return regras.consultas.itemDaBiblioteca(`${item.tipo}:${item.chave}`);
  }

  test("um Inimigo traz a Referência, os dados e o que ele faz", async () => {
    expect(await consultar(goblin)).toEqual({
      id: "inimigo:goblin",
      tipo: "inimigo",
      nome: "Goblin",
      nomeOriginal: "Goblin",
      livro: "Livro de Teste",
      proprio: false,
      detalhe: "Inimigo, ND 1/4",
      referencia: "Livro de Teste, página 7",
      descricao: "Humanoide Pequeno (goblinoide), neutro e mau",
      dados: [
        { rotulo: "CA", valor: "15 (armadura de couro, escudo)" },
        { rotulo: "PV", valor: "7 (2d6)" },
        { rotulo: "Deslocamento", valor: "9 m" },
        { rotulo: "Perícias", valor: "Furtividade +6" },
        { rotulo: "Sentidos", valor: "visão no escuro 18 m, Percepção passiva 9" },
        { rotulo: "Idiomas", valor: "Comum, Goblin" },
        { rotulo: "Nível de desafio", valor: "1/4 (50 XP)" },
      ],
      atributos: [
        { nome: "Força", valor: 8, modificador: "−1" },
        { nome: "Destreza", valor: 14, modificador: "+2" },
        { nome: "Constituição", valor: 10, modificador: "+0" },
        { nome: "Inteligência", valor: 10, modificador: "+0" },
        { nome: "Sabedoria", valor: 8, modificador: "−1" },
        { nome: "Carisma", valor: 8, modificador: "−1" },
      ],
      texto: goblin.texto,
      secoes: [
        { titulo: "Traços", texto: [], itens: goblin.dados.tracos },
        {
          titulo: "Ações",
          texto: [],
          itens: [
            {
              nome: "Cimitarra",
              texto: goblin.dados.acoes[0]!.texto,
              rolagens: [
                { chave: "ataque:acoes:0", nome: "Ataque", escrito: "+4" },
                { chave: "dano:acoes:0:0", nome: "Dano", escrito: "1d6+2 cortante" },
              ],
            },
          ],
        },
      ],
      rolagens: [
        { titulo: "Salvaguardas", itens: expect.any(Array) },
        { titulo: "Perícias", itens: expect.any(Array) },
      ],
      atribuicao: "Escrito para os testes.",
    });
  });

  // Os valores são os do Adult Red Dragon e do Specter do SRD 5.1, páginas 287 e 346.
  test("calcula testes de resistência, perícias e Percepção passiva pelo nível de desafio", async () => {
    const dragao = await consultar({
      ...goblin,
      dados: {
        ...goblin.dados,
        atributos: { for: 27, des: 10, con: 25, int: 16, sab: 13, car: 21 },
        nd: 17,
        xp: 18000,
        salvaguardas: ["des", "con", "sab", "car"].map((atributo) => ({ atributo })),
        pericias: [
          { pericia: "furtividade", grau: "proficiente" },
          { pericia: "percepcao", grau: "especialista" },
        ],
      },
    });
    expect(dragao?.dados).toEqual(
      expect.arrayContaining([
        {
          rotulo: "Testes de resistência",
          valor: "Destreza +6, Constituição +13, Sabedoria +7, Carisma +11",
        },
        { rotulo: "Perícias", valor: "Furtividade +6, Percepção +13" },
        { rotulo: "Sentidos", valor: "visão no escuro 18 m, Percepção passiva 23" },
        { rotulo: "Nível de desafio", valor: "17 (18.000 XP)" },
      ]),
    );
  });

  test("um bônus do livro diferente do calculado prevalece, também na Percepção passiva", async () => {
    const inimigo = await consultar({
      ...goblin,
      dados: {
        ...goblin.dados,
        salvaguardas: [{ atributo: "des", bonus: 9 }],
        pericias: [{ pericia: "percepcao", grau: "proficiente", bonus: 5 }],
      },
    });
    expect(inimigo?.dados).toEqual(
      expect.arrayContaining([
        { rotulo: "Testes de resistência", valor: "Destreza +9" },
        { rotulo: "Perícias", valor: "Percepção +5" },
        { rotulo: "Sentidos", valor: "visão no escuro 18 m, Percepção passiva 15" },
      ]),
    );
  });

  test("escreve defesas, condições, deslocamentos e o feminino do tamanho", async () => {
    const { pericias: _, sentidos: __, idiomas: ___, ...dados } = goblin.dados;
    const inimigo = await consultar({
      ...goblin,
      dados: {
        ...dados,
        tipoDeCriatura: "monstruosidade",
        subtipo: undefined,
        tendencia: "imparcial",
        ca: { valor: 12 },
        pv: { media: 22 },
        deslocamento: [
          { modo: "caminhada", metros: 0 },
          { modo: "voo", metros: 7.5, observacao: "planar" },
        ],
        vulnerabilidades: [{ tipos: ["radiante"] }],
        resistencias: [
          { tipos: ["acido", "frio"] },
          { tipos: ["concussao", "cortante", "perfurante"], condicao: "de ataques não mágicos" },
        ],
        imunidades: [{ tipos: ["veneno"] }],
        imunidadesACondicoes: ["caido", "envenenado"],
      },
    });
    expect(inimigo?.descricao).toBe("Monstruosidade Pequena, imparcial");
    expect(inimigo?.dados).toEqual([
      { rotulo: "CA", valor: "12" },
      { rotulo: "PV", valor: "22" },
      { rotulo: "Deslocamento", valor: "0 m, voo 7,5 m (planar)" },
      { rotulo: "Vulnerabilidade a dano", valor: "radiante" },
      {
        rotulo: "Resistência a dano",
        valor: "ácido, frio; concussão, cortante, perfurante de ataques não mágicos",
      },
      { rotulo: "Imunidade a dano", valor: "veneno" },
      { rotulo: "Imunidade a condições", valor: "caído, envenenado" },
      { rotulo: "Sentidos", valor: "Percepção passiva 9" },
      { rotulo: "Idiomas", valor: "—" },
      { rotulo: "Nível de desafio", valor: "1/4 (50 XP)" },
    ]);
  });

  test("separa os tipos de ação, com o limite de uso e o custo das lendárias", async () => {
    const texto = [paragrafo("Faz algo.")];
    const inimigo = await consultar({
      ...goblin,
      dados: {
        ...goblin.dados,
        tracos: undefined,
        acoes: [{ nome: "Sopro", uso: "recarga 5–6", texto }],
        acoesBonus: [{ nome: "Fugir", texto }],
        reacoes: [{ nome: "Aparar", texto }],
        acoesLendarias: {
          quantidade: 3,
          texto: [paragrafo("Pode usar 3 ações lendárias.")],
          opcoes: [
            { nome: "Detectar", custo: 1, texto },
            { nome: "Asas", custo: 2, texto },
          ],
        },
      },
    });
    expect(inimigo?.secoes).toEqual([
      { titulo: "Ações", texto: [], itens: [{ nome: "Sopro (recarga 5–6)", texto }] },
      { titulo: "Ações bônus", texto: [], itens: [{ nome: "Fugir", texto }] },
      { titulo: "Reações", texto: [], itens: [{ nome: "Aparar", texto }] },
      {
        titulo: "Ações lendárias",
        texto: [paragrafo("Pode usar 3 ações lendárias.")],
        itens: [
          { nome: "Detectar", texto },
          { nome: "Asas (custa 2 ações)", texto },
        ],
      },
    ]);
  });

  test("uma magia traz a Referência, os dados e o texto", async () => {
    expect(await consultar(bolaDeFogo)).toEqual({
      id: "magia:fireball",
      tipo: "magia",
      nome: "Bola de Fogo",
      nomeOriginal: "Fireball",
      livro: "Livro de Teste",
      proprio: false,
      detalhe: "Magia de 3º nível",
      referencia: "Livro de Teste, página 12",
      descricao: "3º nível de evocação",
      dados: [
        { rotulo: "Tempo de conjuração", valor: "1 ação" },
        { rotulo: "Alcance", valor: "45 metros" },
        { rotulo: "Componentes", valor: "V, S, M (enxofre)" },
        { rotulo: "Duração", valor: "Instantânea" },
        { rotulo: "Classes", valor: "Feiticeiro, Mago" },
      ],
      atributos: [],
      texto: bolaDeFogo.texto,
      secoes: [],
      atribuicao: "Escrito para os testes.",
    });
  });

  test("uma magia mostra se é truque ou ritual e se exige concentração", async () => {
    const magia = await consultar({
      ...bolaDeFogo,
      dados: {
        ...bolaDeFogo.dados,
        nivel: 0,
        ritual: true,
        componentes: { verbal: true, somatico: false },
        concentracao: true,
        duracao: "até 1 minuto",
      },
    });
    expect(magia?.descricao).toBe("Truque de evocação (ritual)");
    expect(magia?.dados).toEqual(
      expect.arrayContaining([
        { rotulo: "Componentes", valor: "V" },
        { rotulo: "Duração", valor: "Concentração, até 1 minuto" },
      ]),
    );
  });

  test("um item que não existe é nulo", async () => {
    const { regras } = await abrir(pacote([goblin]));
    expect(regras.consultas.itemDaBiblioteca("inimigo:fireball")).toBeNull();
  });

  test("a atribuição de cada Pacote aparece uma vez, com o nome dele", async () => {
    const { regras } = await abrir(
      pacote([goblin, bolaDeFogo]),
      pacote([], { id: "sem", nome: "Sem licença", atribuicao: undefined }),
    );
    expect(regras.consultas.atribuicoesDaBiblioteca()).toEqual([
      { pacote: "Livro de Teste", texto: "Escrito para os testes." },
    ]);
  });
});

describe("validar um Pacote", () => {
  const comDados = (dados: Objeto) => ({ ...goblin, dados: { ...goblin.dados, ...dados } });
  const comDadosDeMagia = (dados: Objeto) => ({
    ...bolaDeFogo,
    dados: { ...bolaDeFogo.dados, ...dados },
  });

  test.each<[string, unknown, string]>([
    ["sem identificação", pacote([], { id: undefined }), "id: falta"],
    ["com identificação fora do padrão", pacote([], { id: "Meu Livro" }), "id: "],
    ["sem nome", pacote([], { nome: " " }), "nome: "],
    ["sem versão", pacote([], { versao: undefined }), "versao: falta"],
    ["com versão que não é inteira", pacote([], { versao: 1.5 }), "versao: "],
    ["de um Sistema que não existe", pacote([], { sistema: "dnd5e-2024" }), "não conhece"],
    ["sem livro", pacote([], { livro: "" }), "livro: "],
    ["sem data de publicação", pacote([], { publicadoEm: undefined }), "publicadoEm: falta"],
    ["com data impossível", pacote([], { publicadoEm: "2014-02-30" }), "publicadoEm: "],
    ["sem itens", pacote([], { itens: undefined }), "itens: falta"],
    ["com um campo que não existe", pacote([], { autor: "Eu" }), "autor: "],
    ["com um item que não é um objeto", pacote(["goblin"]), "item 1: "],
    ["com item de tipo desconhecido", pacote([{ ...goblin, tipo: "monstro" }]), "tipo: "],
    ["com item sem chave", pacote([{ ...goblin, chave: undefined }]), "chave: falta"],
    ["com chave fora do padrão", pacote([{ ...goblin, chave: "Fire Bolt" }]), "chave: "],
    ["com item sem nome em português", pacote([{ ...goblin, nome: "" }]), "nome: "],
    [
      "com item sem nome em inglês",
      pacote([{ ...goblin, nomeOriginal: undefined }]),
      "nomeOriginal: falta",
    ],
    ["com item sem Referência", pacote([{ ...goblin, referencia: undefined }]), "referencia: falta"],
    [
      "com página impossível",
      pacote([{ ...goblin, referencia: { pagina: 0 } }]),
      "referencia.pagina: ",
    ],
    ["com item sem o campo do texto", pacote([{ ...goblin, texto: undefined }]), "texto: falta"],
    ["com magia sem nenhum texto", pacote([{ ...bolaDeFogo, texto: [] }]), "texto: "],
    [
      "com Inimigo sem texto nem características",
      pacote([{ ...comDados({ tracos: [], acoes: undefined }), texto: [] }]),
      "texto: ",
    ],
    ["com magia de texto em branco", pacote([{ ...bolaDeFogo, texto: [paragrafo("  ")] }]), "texto: "],
    [
      "com característica de texto em branco",
      pacote([comDados({ acoes: [{ nome: "Raio", texto: [paragrafo(" ")] }] })]),
      "dados.acoes, 1º: texto: ",
    ],
    ["com texto que não é formatado", pacote([{ ...goblin, texto: "Olá" }]), "texto: "],
    [
      "com link no texto",
      pacote([{ ...goblin, texto: [{ tipo: "paragrafo", trechos: [{ link: "x" }] }] }]),
      "texto: ",
    ],
    ["com item sem dados", pacote([{ ...goblin, dados: undefined }]), "dados: falta"],
    ["com tamanho desconhecido", pacote([comDados({ tamanho: "gigante" })]), "dados.tamanho: "],
    ["com CA que não é número", pacote([comDados({ ca: { valor: "15" } })]), "dados.ca.valor: "],
    [
      "com fórmula de PV inválida",
      pacote([comDados({ pv: { media: 7, formula: "dois d6" } })]),
      "dados.pv.formula: ",
    ],
    ["sem deslocamento", pacote([comDados({ deslocamento: [] })]), "dados.deslocamento: "],
    [
      "com um atributo faltando",
      pacote([comDados({ atributos: { for: 1, des: 1, con: 1, int: 1, sab: 1 } })]),
      "dados.atributos.car: falta",
    ],
    [
      "com perícia desconhecida",
      pacote([comDados({ pericias: [{ pericia: "voar", grau: "proficiente" }] })]),
      "dados.pericias, 1º: pericia: ",
    ],
    ["com nível de desafio impossível", pacote([comDados({ nd: 0.3 })]), "dados.nd: "],
    [
      "com tipo de dano desconhecido em uma ação",
      pacote([
        comDados({
          acoes: [
            { nome: "Raio", texto: goblin.texto, danos: [{ formula: "1d6", tipo: "arcano" }] },
          ],
        }),
      ]),
      "dados.acoes, 1º: danos, 1º: tipo: ",
    ],
    ["com nível de magia impossível", pacote([comDadosDeMagia({ nivel: 10 })]), "dados.nivel: "],
    ["com escola desconhecida", pacote([comDadosDeMagia({ escola: "magia" })]), "dados.escola: "],
    [
      "com componente faltando",
      pacote([comDadosDeMagia({ componentes: { verbal: true } })]),
      "dados.componentes.somatico: falta",
    ],
    ["com chave repetida no mesmo tipo", pacote([goblin, goblin]), "chave: "],
  ])("recusa inteiro, e diz o problema, um Pacote %s", async (_caso, dados, problema) => {
    const { regras, inicio } = await abrir(dados);
    expect(inicio).toMatchObject({ ok: false, erro: { codigo: "pacote-invalido" } });
    expect(inicio.ok || inicio.erro.mensagem).toContain(problema);
    expect(regras.consultas.biblioteca()).toEqual([]);
    expect(regras.consultas.atribuicoesDaBiblioteca()).toEqual([]);
  });

  test("a mensagem diz qual Pacote e qual item, e quantos problemas faltou mostrar", async () => {
    const ruim = comDados({ ca: 15, nd: "1/4", xp: -1, tamanho: "médio", tendencia: "" });
    const { inicio } = await abrir(pacote([bolaDeFogo, ruim]));
    const mensagem = inicio.ok ? "" : inicio.erro.mensagem;
    expect(mensagem).toContain('"Livro de Teste"');
    expect(mensagem).toContain("item 2 (Goblin): dados.tamanho: ");
    expect(mensagem).toContain("mais 2 problemas");
  });

  test("a mesma chave pode servir a tipos diferentes", async () => {
    const { inicio } = await abrir(pacote([goblin, { ...bolaDeFogo, chave: "goblin" }]));
    expect(inicio).toEqual({ ok: true });
  });

  test("recusa um arquivo que não é um Pacote e um de versão mais nova", async () => {
    expect((await abrir("{ cortado")).inicio).toMatchObject({
      ok: false,
      erro: { codigo: "pacote-invalido" },
    });
    expect((await abrir(pacote([], { versaoDoFormato: 999 }))).inicio).toMatchObject({
      ok: false,
      erro: { codigo: "versao-mais-nova" },
    });
  });

  test("um Pacote recusado não impede os outros, e o aviso aparece", async () => {
    const { regras, inicio } = await abrir(
      pacote([], { id: "ruim", nome: "Ruim", livro: undefined }),
      pacote([goblin]),
    );
    expect(inicio.ok || inicio.erro.mensagem).toContain('"Ruim"');
    expect(regras.consultas.biblioteca()).toHaveLength(1);
  });

  test("o mesmo item em dois Pacotes aparece uma vez só", async () => {
    const { regras, inicio } = await abrir(pacote([goblin]), pacote([goblin], { id: "outro" }));
    expect(inicio).toEqual({ ok: true });
    expect(regras.consultas.biblioteca()).toHaveLength(1);
  });
});

describe("o Conteúdo base não pode ser alterado", () => {
  test("nenhuma ação sobre itens o alcança", async () => {
    const disco = new ArmazenamentoEmMemoria();
    disco.criarPasta("A");
    const regras = montarApp(disco, undefined, [JSON.stringify(pacote([goblin]))]);
    await regras.acoes.iniciar();
    await regras.acoes.criarCampanha({
      nome: "Mesa",
      sistema: "dnd5e-2014",
      evolucao: "xp",
      pasta: "A",
    });
    const antes = JSON.stringify(regras.consultas.itemDaBiblioteca("inimigo:goblin"));

    expect(regras.acoes.excluir("inimigo:goblin")).toMatchObject({ ok: false });
    expect(await regras.acoes.apagarDeVez("inimigo:goblin")).toMatchObject({ ok: false });
    expect(regras.acoes.alterarPersonagem("inimigo:goblin", { nome: "Grak" })).toMatchObject({
      ok: false,
    });
    expect(regras.acoes.alterarNota("inimigo:goblin", { titulo: "Grak" })).toMatchObject({
      ok: false,
    });
    expect(JSON.stringify(regras.consultas.itemDaBiblioteca("inimigo:goblin"))).toBe(antes);
  });

  test("o que as consultas devolvem não serve para mudá-lo", async () => {
    const { regras } = await abrir(pacote([goblin]));
    const consultar = () => ({
      lista: regras.consultas.biblioteca(),
      item: regras.consultas.itemDaBiblioteca("inimigo:goblin")!,
    });
    const antes = JSON.stringify(consultar());
    const { lista, item } = consultar();

    expect(() => Object.assign(lista[0]!, { nome: "Grak" })).toThrow(TypeError);
    expect(() => Object.assign(item.texto[0]!, { tipo: "titulo" })).toThrow(TypeError);
    expect(() => Object.assign(item.secoes[1]!.itens[0]!.texto[0]!, { trechos: [] })).toThrow(
      TypeError,
    );
    Object.assign(item, { nome: "Grak" });
    expect(JSON.stringify(consultar())).toBe(antes);
  });
});
