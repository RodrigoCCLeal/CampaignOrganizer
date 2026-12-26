import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type { ModuloDeRegras, MudancaDaFichaCompleta, Resultado } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, paragrafo, type Objeto } from "./apoio-da-biblioteca";
import { fichaCompletaDe, valoresPorChave } from "./apoio-da-ficha";

const PASTA = "D:\\Mesas\\Barovia";

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

async function abrir(...itens: Objeto[]): Promise<void> {
  const pacotes = [srd, pacote("teste", "Pacote de Teste", "2014-08-19", itens)];
  regras = montarApp(disco, undefined, pacotes.map((pacote) => JSON.stringify(pacote)));
  expect(await regras.acoes.iniciar()).toEqual({ ok: true });
}

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(PASTA);
  await abrir();
  const campanha = { nome: "Barovia", sistema: "dnd5e-2014", evolucao: "marco", pasta: PASTA } as const;
  expect(await regras.acoes.criarCampanha(campanha)).toEqual({ ok: true });
});

/** Salva e reabre a Campanha em outro uso do app, com estes itens além dos do SRD. */
async function reabrir(...itens: Objeto[]): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  await abrir(...itens);
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
}

const mudar = (id: string, mudanca: MudancaDaFichaCompleta): Resultado =>
  regras.acoes.alterarFichaCompleta(id, mudanca);
const mensagem = (resultado: Resultado) => (resultado.ok ? "" : resultado.erro.mensagem);

function criar(mudanca: MudancaDaFichaCompleta): string {
  const criacao = regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ismark" });
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  expect(mudar(criacao.id, mudanca)).toEqual({ ok: true });
  return criacao.id;
}

const ficha = (id: string) => fichaCompletaDe(regras, id);
const valor = (id: string, chave: string) => valoresPorChave(ficha(id))[chave]!;
const escrito = (id: string, chave: string) => valor(id, chave).escrito;
const parcelas = (id: string, chave: string) =>
  valor(id, chave).parcelas.map(({ origem, escrito }) => `${origem}: ${escrito}`);
const arquivo = () => JSON.parse(disco.conteudo(PASTA, "personagens.json")!);

/** Um anão guerreiro, com os atributos em pares para os modificadores ficarem à vista. */
const guerreiro: MudancaDaFichaCompleta = {
  raca: "raca:dwarf",
  subRaca: "sub-raca:hill-dwarf",
  classe: "classe:fighter",
  antecedente: "antecedente:acolyte",
  nivel: 1,
  atributos: { for: 15, des: 14, con: 14, int: 10, sab: 12, car: 8 },
};

describe("subclasse e antecedente", () => {
  test("o antecedente dá as perícias dele, e a escolha é salva", async () => {
    const id = criar(guerreiro);
    // Sabedoria 12 + 1 do Anão da Colina = 13, +1; proficiência +2.
    expect(escrito(id, "pericia:intuicao")).toBe("+3");
    expect(parcelas(id, "pericia:religiao")).toEqual([
      "Modificador de Inteligência: +0",
      "Bônus de proficiência (Acólito): +2",
    ]);
    await reabrir();
    expect(ficha(id).escolhas.antecedente).toBe("antecedente:acolyte");
    expect(escrito(id, "pericia:intuicao")).toBe("+3");
    expect(regras.consultas.opcoesDaFichaCompleta(id)!.antecedentes).toEqual([
      { valor: "antecedente:acolyte", rotulo: "Acólito" },
    ]);
    expect(regras.consultas.citacoes("antecedente:acolyte")).toMatchObject([{ id }]);
    expect(mudar(id, { antecedente: null })).toEqual({ ok: true });
    expect(ficha(id).pendencias).toContain("Escolha o antecedente.");
    expect(mensagem(mudar(id, { antecedente: "classe:fighter" }))).toContain("não está mais na Biblioteca");
  });

  const mestreDeArmas = item("subclasse", "weapon-master", "Mestre de Armas", {
    classe: "fighter",
    // Sem nível: vale desde que a subclasse é escolhida.
    efeitos: [{ tipo: "proficiencia", pericias: ["historia"] }],
    caracteristicas: [
      {
        nome: "Postura",
        nivel: 7,
        texto: [paragrafo("Um texto.")],
        efeitos: [{ tipo: "proficiencia", salvaguardas: ["des"] }],
      },
    ],
  });

  test("a subclasse é pedida no nível em que a classe a escolhe e vale a partir dele", async () => {
    await reabrir(mestreDeArmas);
    const id = criar({ ...guerreiro, nivel: 2 });
    const opcoes = () => regras.consultas.opcoesDaFichaCompleta(id)!.subclasses;
    expect(opcoes()).toEqual([]);
    expect(mensagem(mudar(id, { subclasse: "subclasse:champion" }))).toContain("3º nível");
    mudar(id, { nivel: 3 });
    expect(opcoes().map(({ rotulo }) => rotulo)).toEqual(["Campeão", "Mestre de Armas"]);
    expect(ficha(id).pendencias).toContain("Escolha a subclasse (Arquétipo Marcial).");
    expect(mensagem(mudar(id, { subclasse: "subclasse:school-of-evocation" }))).toContain("não é da classe");
    expect(mudar(id, { subclasse: "subclasse:weapon-master" })).toEqual({ ok: true });
    expect(ficha(id).descricao).toBe("Anão da Colina, Guerreiro (Mestre de Armas), 3º nível");
    expect(escrito(id, "pericia:historia")).toBe("+2");
    // Destreza 14, +2; a proficiência só vem no 7º, quando é +3.
    expect(escrito(id, "salvaguarda:des")).toBe("+2");
    mudar(id, { nivel: 7 });
    expect(escrito(id, "salvaguarda:des")).toBe("+5");
    mudar(id, { nivel: 2 });
    expect(escrito(id, "pericia:historia")).toBe("+0");
    expect(ficha(id).descricao).toBe("Anão da Colina, Guerreiro, 2º nível");
    mudar(id, { nivel: 3 });
    expect(ficha(id).escolhas.subclasse).toBe("subclasse:weapon-master");
  });

  test("ao trocar de classe, a subclasse não vale na outra e volta com a anterior", async () => {
    await reabrir(mestreDeArmas);
    const id = criar({ ...guerreiro, nivel: 3, subclasse: "subclasse:weapon-master" });
    mudar(id, { classe: "classe:wizard" });
    expect(ficha(id).escolhas.subclasse).toBeNull();
    expect(escrito(id, "pericia:historia")).toBe("+0");
    expect(ficha(id).pendencias).toContain("Escolha a subclasse (Tradição Arcana).");
    mudar(id, { subclasse: "subclasse:school-of-evocation" });
    await reabrir(mestreDeArmas);
    mudar(id, { classe: "classe:fighter" });
    expect(ficha(id).escolhas.subclasse).toBe("subclasse:weapon-master");
    expect(escrito(id, "pericia:historia")).toBe("+2");
    mudar(id, { classe: null });
    expect(escrito(id, "pericia:historia")).toBe("+0");
    expect(mensagem(mudar(id, { subclasse: "subclasse:champion" }))).toContain("Escolha antes a classe");
  });

  test("uma subclasse ausente continua escolhida, com o Pacote que falta", async () => {
    await reabrir(mestreDeArmas);
    const id = criar({ ...guerreiro, nivel: 3, subclasse: "subclasse:weapon-master" });
    await reabrir();
    expect(ficha(id).ausentes).toEqual([
      expect.stringMatching(/^A subclasse escolhida .*Mestre de Armas \(ausente: Pacote “Pacote de Teste”\)/),
    ]);
    expect(valor(id, "pv").ressalvas).toContain("A subclasse escolhida não está na Biblioteca.");
    await reabrir(mestreDeArmas);
    expect(escrito(id, "pericia:historia")).toBe("+2");
  });
});

/** Um antecedente inventado, para conferir um Efeito de cada vez. */
const treino = (...efeitos: Objeto[]) =>
  item("antecedente", "training", "Treino", { efeitos, caracteristicas: [] });

/** O guerreiro com esse antecedente e os Efeitos dados. */
async function comEfeitos(efeitos: Objeto[], mudanca: MudancaDaFichaCompleta = {}): Promise<string> {
  await reabrir(treino(...efeitos));
  return criar({ ...guerreiro, antecedente: "antecedente:training", ...mudanca });
}

const bonus = (em: string, valor: unknown, outros: Objeto = {}) => ({ tipo: "bonus", em, valor, ...outros });
const listas = (id: string) =>
  Object.fromEntries(
    ficha(id).listas.map(({ titulo, itens }) => [titulo, itens.map(({ nome, origem }) => `${nome} [${origem}]`)]),
  );

describe("cada tipo de Efeito", () => {
  // O guerreiro de 1º nível: For 15, Des 14, Con 14 + 2 = 16, Int 10, Sab 12 + 1 = 13, Car 8.
  test("os PV do Anão da Colina têm 1 a mais por nível", () => {
    const id = criar(guerreiro);
    expect(escrito(id, "pv")).toBe("14"); // 10 + 3 + 1
    mudar(id, { nivel: 3 });
    expect(escrito(id, "pv")).toBe("34"); // 13 + 2 × 9 + 3
    expect(parcelas(id, "pv")).toContain("Anão da Colina, Tenacidade Anã: +3");
    expect(ficha(id).foraDoCalculo).toEqual([]);
  });

  test("bônus em iniciativa, perícia e salvaguarda", async () => {
    const id = await comEfeitos([
      bonus("iniciativa", 5),
      bonus("pericia", 1, { pericia: "todas" }),
      bonus("pericia", -3, { pericia: "furtividade" }),
      bonus("salvaguarda", { de: "sab", minimo: 1 }, { atributo: "todas" }),
      bonus("salvaguarda", 2, { atributo: "car" }),
    ]);
    expect(escrito(id, "iniciativa")).toBe("+7");
    expect(escrito(id, "pericia:arcanismo")).toBe("+1");
    expect(escrito(id, "pericia:furtividade")).toBe("+0"); // 2 + 1 − 3
    expect(escrito(id, "salvaguarda:car")).toBe("+2"); // −1 + 1 + 2
    expect(escrito(id, "salvaguarda:con")).toBe("+6"); // 3 + 2 + 1
    expect(parcelas(id, "iniciativa")).toEqual(["Modificador de Destreza: +2", "Treino: +5"]);
    expect(valor(id, "iniciativa").ressalvas).toEqual([]);
  });

  test("uma quantidade acompanha o nível, a proficiência ou um atributo, com vezes e mínimo", async () => {
    const id = await comEfeitos([
      bonus("iniciativa", { de: "proficiencia", vezes: 2 }),
      bonus("pericia", { de: "car", minimo: 1 }, { pericia: "arcanismo" }),
      bonus("pericia", { de: "nivel" }, { pericia: "historia" }),
    ]);
    expect([escrito(id, "iniciativa"), escrito(id, "pericia:arcanismo")]).toEqual(["+6", "+1"]);
    mudar(id, { nivel: 9 });
    expect([escrito(id, "iniciativa"), escrito(id, "pericia:historia")]).toEqual(["+10", "+9"]);
    mudar(id, { nivel: null, atributos: { car: null } });
    expect(valor(id, "pericia:historia")).toMatchObject({ valor: null, faltam: ["o nível"] });
    expect(valor(id, "pericia:arcanismo")).toMatchObject({ valor: null, faltam: ["o valor de Carisma"] });
  });

  test("bônus em atributo respeita o limite do Efeito, na ordem dos níveis", async () => {
    // O de limite 24 está escrito antes, mas só vem no 20º nível.
    const forca = { atributo: "for" };
    const id = await comEfeitos(
      [bonus("atributo", 4, { ...forca, maximo: 24, nivel: 20 }), bonus("atributo", 2, forca)],
      { atributos: { ...guerreiro.atributos, for: 19 } },
    );
    expect(escrito(id, "atributo:for")).toBe("20");
    mudar(id, { nivel: 20 });
    expect(escrito(id, "atributo:for")).toBe("24");
    expect(escrito(id, "modificador:for")).toBe("+7");
  });

  test("um bônus em atributo que depende de outro atributo fica fora da conta, com aviso", async () => {
    const id = await comEfeitos([bonus("atributo", { de: "con" }, { atributo: "for" })]);
    expect(escrito(id, "atributo:for")).toBe("15");
    expect(ficha(id).foraDoCalculo).toEqual([
      { origem: "Treino", texto: "+ modificador de Constituição em Força" },
    ]);
    expect(valor(id, "modificador:for").ressalvas.join()).toContain("Ainda não conta: Treino");
    expect(valor(id, "modificador:des").ressalvas).toEqual([]);
  });

  test("na CA sem armadura, só entra o que vale sem armadura; o resto é lembrado à parte", async () => {
    const id = await comEfeitos([
      bonus("ca", 1),
      bonus("ca", 2, { quando: "sem-armadura" }),
      bonus("ca", 4, { quando: "com-armadura" }),
    ]);
    expect(escrito(id, "ca")).toBe("15"); // 10 + 2 + 1 + 2
    expect(valor(id, "ca")).toMatchObject({
      ressalvas: [],
      situacionais: ["+4 na CA, usando armadura (Treino)"],
    });
  });

  test("fórmulas de CA não se somam: vale a melhor", async () => {
    const formula = (base: number, ...atributos: string[]) => ({
      tipo: "formula-de-ca",
      base,
      atributos,
      escudo: true,
    });
    const id = await comEfeitos([formula(10, "des", "con"), formula(13, "des"), formula(9, "des")]);
    expect(escrito(id, "ca")).toBe("15"); // 10 + 2 + 3 empata com 13 + 2: vale a primeira
    expect(parcelas(id, "ca")).toEqual([
      "Base (Treino): 10",
      "Modificador de Destreza: +2",
      "Modificador de Constituição: +3",
    ]);
    mudar(id, { atributos: { con: 8 } }); // 10 com a raça: +0
    expect(escrito(id, "ca")).toBe("15");
    expect(parcelas(id, "ca")).toEqual(["Base (Treino): 13", "Modificador de Destreza: +2"]);
    mudar(id, { atributos: { con: null } });
    expect(valor(id, "ca")).toMatchObject({ valor: null, faltam: ["o valor de Constituição"] });
  });

  test("uma fórmula pior que a comum não baixa a CA", async () => {
    const id = await comEfeitos([{ tipo: "formula-de-ca", base: 11, atributos: [], escudo: false }]);
    expect(parcelas(id, "ca")).toEqual(["Base: 10", "Modificador de Destreza: +2"]);
  });

  test("o deslocamento vem da raça, com os bônus que valem com o que ele veste", async () => {
    const id = await comEfeitos([
      bonus("deslocamento", 1.5, { modo: "caminhada" }),
      bonus("deslocamento", 3, { modo: "caminhada", quando: "sem-armadura-nem-escudo", nivel: 2 }),
      bonus("deslocamento", 9, { modo: "voo" }),
    ]);
    expect(parcelas(id, "deslocamento:caminhada")).toEqual(["Anão: 7,5 m", "Treino: +1,5"]);
    expect(valor(id, "deslocamento:caminhada")).toMatchObject({ escrito: "9 m", situacionais: [] });
    expect(valor(id, "deslocamento:voo")).toMatchObject({ rotulo: "Deslocamento de voo", escrito: "9 m" });
    mudar(id, { nivel: 2 });
    expect(valor(id, "deslocamento:caminhada")).toMatchObject({ escrito: "12 m", situacionais: [] });
    mudar(id, { raca: null });
    expect(valor(id, "deslocamento:caminhada")).toMatchObject({ valor: null, faltam: ["a raça"] });
  });

  test("especialização dobra a proficiência de quem a tem, e só uma vez", async () => {
    const id = await comEfeitos([
      { tipo: "proficiencia", pericias: ["furtividade"], ferramentas: ["smiths-tools"] },
      { tipo: "especializacao", pericias: ["furtividade", "atletismo"], ferramentas: ["smiths-tools"] },
      { tipo: "especializacao", pericias: ["furtividade"] },
    ]);
    expect(escrito(id, "pericia:furtividade")).toBe("+6"); // 2 + 2 + 2
    expect(parcelas(id, "pericia:furtividade").at(-1)).toBe("Especialização (Treino): +2");
    expect(escrito(id, "pericia:atletismo")).toBe("+2"); // sem proficiência, só a Força
    expect(listas(id)["Proficiência em ferramentas"]).toEqual([
      "Ferramentas de Ferreiro, com especialização [Treino]",
    ]);
  });

  test("as outras proficiências aparecem uma vez, com todas as origens", async () => {
    const id = await comEfeitos([
      { tipo: "proficiencia", armaduras: ["leve"], armas: ["warhammer"], categoriasDeArmas: ["simples"] },
    ]);
    expect(listas(id)["Proficiência em armaduras"]).toEqual([
      "armaduras leves [Guerreiro; Treino]",
      "armaduras médias [Guerreiro]",
      "armaduras pesadas [Guerreiro]",
      "escudos [Guerreiro]",
    ]);
    const armas = listas(id)["Proficiência em armas"]!;
    expect(armas.slice(0, 2)).toEqual(["armas simples [Guerreiro; Treino]", "armas marciais [Guerreiro]"]);
    expect(armas).toContain("Martelo de Guerra [Anão, Treinamento Anão em Combate; Treino]");
  });

  test("resistências, imunidades e vulnerabilidades, com a condição de cada uma", async () => {
    const id = await comEfeitos([
      { tipo: "resistencia", danos: ["veneno", "fogo"] },
      { tipo: "resistencia", danos: ["cortante"], condicao: "de ataques não mágicos" },
      { tipo: "vulnerabilidade", danos: ["frio"] },
      { tipo: "imunidade", danos: ["acido"], condicoes: ["amedrontado"] },
    ]);
    expect(listas(id)).toMatchObject({
      "Resistência a dano": [
        "veneno [Anão, Resiliência Anã; Treino]",
        "fogo [Treino]",
        "cortante de ataques não mágicos [Treino]",
      ],
      "Vulnerabilidade a dano": ["frio [Treino]"],
      "Imunidade a dano": ["ácido [Treino]"],
      "Imunidade a condições": ["amedrontado [Treino]"],
    });
  });

  test("um bônus de ataque ou dano aparece à parte só se não entra em nenhum ataque", async () => {
    const id = await comEfeitos([
      bonus("ataque", 2, { com: "armas-a-distancia" }),
      bonus("dano", { de: "for" }, { com: "desarmado" }),
    ]);
    expect(listas(id)["Bônus em ataques e dano"]).toEqual([
      "+2 nas jogadas de ataque com armas à distância [Treino]",
    ]);
    const forca = valor(id, "modificador:for").valor!;
    expect(valor(id, "dano:desarmado").valor).toBe(1 + 2 * forca);
  });

  test("uma magia concedida diz como é conjurada e leva ao item da Biblioteca", async () => {
    const id = await comEfeitos([
      { tipo: "magia", magia: "magic-missile", atributo: "sab", usos: "a-vontade" },
      { tipo: "magia", magia: "ausente", usos: { quantidade: 1, recupera: "longo" }, preparada: true, nivel: 3 },
    ]);
    const luz = { id: "magia:magic-missile", nome: "Mísseis Mágicos", forma: "à vontade, com Sabedoria", origem: "Treino" };
    expect(ficha(id).magiasConcedidas).toEqual([luz]);
    mudar(id, { nivel: 3 });
    expect(ficha(id).magiasConcedidas).toEqual([
      luz,
      {
        id: null,
        nome: "ausente",
        forma: "1 uso por descanso longo sem gastar espaço, sempre preparada",
        origem: "Treino",
      },
    ]);
  });

  test("um recurso tem usos calculados, e o de nível maior substitui o anterior", async () => {
    const id = await comEfeitos([
      { tipo: "recurso", chave: "cura", nome: "Cura", usos: { de: "nivel", vezes: 5 }, recupera: "longo" },
      { tipo: "recurso", chave: "inspiracao", nome: "Inspiração", usos: { de: "car" }, recupera: "curto", nivel: 5 },
      { tipo: "recurso", chave: "inspiracao", nome: "Inspiração", usos: { de: "car", minimo: 1 }, recupera: "longo" },
    ]);
    const recursos = () => ficha(id).recursos.map(({ nome, usos, recupera }) => `${nome} ${usos.escrito} ${recupera}`);
    expect(recursos()).toEqual([
      "Retomar o Fôlego 1 descanso curto ou longo",
      "Cura 5 descanso longo",
      "Inspiração 1 descanso longo",
    ]);
    mudar(id, { nivel: 5 });
    // Carisma 8, −1: nunca menos de zero usos.
    expect(recursos()).toContain("Inspiração 0 descanso curto ou longo");
    expect(recursos()).toContain("Cura 25 descanso longo");
    expect(recursos()).toHaveLength(4);
    expect(parcelas(id, "recurso:cura")).toEqual(["Treino: 25"]);
  });

  test("os usos de um recurso podem somar um número fixo ao que acompanha o Personagem", async () => {
    const id = await comEfeitos([
      { tipo: "recurso", chave: "faro", nome: "Faro", usos: { de: "car", mais: 1 }, recupera: "longo" },
      { tipo: "recurso", chave: "treta", nome: "Treta", usos: { de: "nivel", vezes: 2, mais: 3 }, recupera: "longo" },
      { tipo: "recurso", chave: "zelo", nome: "Zelo", usos: { de: "car", mais: 1, minimo: 2 }, recupera: "longo" },
    ]);
    const usos = () =>
      ["Faro", "Treta", "Zelo"].map((nome) => ficha(id).recursos.find((outro) => outro.nome === nome)?.usos.escrito);
    mudar(id, { nivel: 5, atributos: { car: 16 } });
    expect(usos()).toEqual(["4", "13", "4"]);
    mudar(id, { atributos: { car: 8 } });
    expect(usos()).toEqual(["0", "13", "2"]);
  });

  // Tabela do guerreiro no SRD: Surto de Ação no 2º e no 17º; Indomável no 9º, 13º e 17º.
  test.each([
    [1, { "second-wind": "1" }],
    [2, { "second-wind": "1", "action-surge": "1" }],
    [9, { "second-wind": "1", "action-surge": "1", indomitable: "1" }],
    [13, { "second-wind": "1", "action-surge": "1", indomitable: "2" }],
    [17, { "second-wind": "1", "action-surge": "2", indomitable: "3" }],
  ])("os recursos do guerreiro no %iº nível", (nivel, esperados) => {
    const { recursos } = ficha(criar({ ...guerreiro, nivel }));
    expect(Object.fromEntries(recursos.map(({ chave, usos }) => [chave, usos.escrito]))).toEqual(esperados);
  });
});

/** A escolha de mesma chave; em uma característica que volta, a do nível dado. */
function decisao(id: string, chave: string, nivel?: number) {
  const achadas = ficha(id).decisoes.filter(
    ({ alvo }) => alvo.chave === chave && (nivel === undefined || alvo.nivel === nivel),
  );
  if (achadas.length !== 1) throw new Error(`${achadas.length} escolhas "${chave}"`);
  return achadas[0]!;
}

const escolher = (id: string, chave: string, opcoes: (string | null)[], nivel?: number) =>
  mudar(id, { decisoes: [{ ...decisao(id, chave, nivel).alvo, opcoes }] });
function decidir(id: string, chave: string, opcoes: (string | null)[], nivel?: number): void {
  expect(escolher(id, chave, opcoes, nivel)).toEqual({ ok: true });
}
const chavesDasDecisoes = (id: string) =>
  ficha(id).decisoes.map(({ alvo }) => `${alvo.chave}@${alvo.nivel}`);
/** Os rótulos oferecidos em cada lugar de uma escolha. */
const oferecidas = (id: string, chave: string, nivel?: number) =>
  regras.consultas
    .opcoesDaFichaCompleta(id)!
    .decisoes[decisao(id, chave, nivel).id]!.map((opcoes) => opcoes.map(({ rotulo }) => rotulo));

function aumentar(id: string, nivel: number, ...quais: string[]): void {
  decidir(id, "ability-score-improvement", ["ability-scores"], nivel);
  decidir(id, "increased-abilities", quais, nivel);
}

describe("escolhas do Mestre", () => {
  test("as perícias da classe entram na conta e são guardadas com a origem, a chave e o nível", async () => {
    const id = criar(guerreiro);
    expect(decisao(id, "skills")).toMatchObject({
      nome: "Perícias",
      origem: "Guerreiro, Perícias",
      nivel: 1,
      lugares: [{ opcao: null }, { opcao: null }],
      faltam: 2,
      avisos: [],
    });
    expect(ficha(id).pendencias).toContain("Guerreiro, Perícias: falta escolher 2.");
    expect(valor(id, "pericia:atletismo").ressalvas).toEqual(["Falta escolher: Guerreiro, Perícias."]);
    expect(valor(id, "pericia:arcanismo").ressalvas).toEqual([]);
    expect(oferecidas(id, "skills")[0]).toHaveLength(8);

    decidir(id, "skills", ["atletismo", null]);
    expect(ficha(id).pendencias).toContain("Guerreiro, Perícias: falta escolher 1.");
    expect(oferecidas(id, "skills")[1]).not.toContain("Atletismo");
    decidir(id, "skills", ["atletismo", "percepcao"]);
    expect(escrito(id, "pericia:atletismo")).toBe("+4"); // Força 15, +2, e proficiência +2
    expect(parcelas(id, "pericia:percepcao")).toEqual([
      "Modificador de Sabedoria: +1",
      "Bônus de proficiência (Guerreiro, Perícias): +2",
    ]);
    expect(valor(id, "pericia:historia").ressalvas).toEqual([]);

    await reabrir();
    expect(escrito(id, "pericia:atletismo")).toBe("+4");
    await regras.acoes.salvarPendencias();
    expect(arquivo().personagens[0].fichaCompleta.decisoes).toEqual([
      { origem: "classe:fighter", chave: "skills", nivel: 1, vez: 1, opcoes: ["atletismo", "percepcao"] },
    ]);
    decidir(id, "skills", [null, null]);
    await regras.acoes.salvarPendencias();
    expect(arquivo().personagens[0].fichaCompleta.decisoes).toEqual([]);
  });

  test("uma opção com Efeitos os aplica, e a que só tem texto não muda números", () => {
    const id = criar(guerreiro);
    decidir(id, "fighting-style", ["defense"]);
    expect(valor(id, "ca")).toMatchObject({
      escrito: "12",
      situacionais: ["+1 na CA, usando armadura (Guerreiro, Estilo de Luta, Defesa)"],
    });
    decidir(id, "fighting-style", ["archery"]);
    expect(valor(id, "ca").situacionais).toEqual([]);
    expect(listas(id)["Bônus em ataques e dano"]).toEqual([
      "+2 nas jogadas de ataque com armas à distância [Guerreiro, Estilo de Luta, Arquearia]",
    ]);
    decidir(id, "artisans-tools", ["smiths-tools"]);
    expect(listas(id)["Proficiência em ferramentas"]).toEqual([
      "Ferramentas de Ferreiro [Anão, Proficiência com Ferramentas, Ferramentas de ferreiro]",
    ]);
  });

  test("a ancestralidade do draconato dá a resistência do tipo escolhido", () => {
    const id = criar({ ...guerreiro, raca: "raca:dragonborn", subRaca: null });
    expect(listas(id)["Resistência a dano"]).toBeUndefined();
    decidir(id, "draconic-ancestry", ["silver"]);
    expect(listas(id)["Resistência a dano"]).toEqual(["frio [Draconato, Ancestral Dracônico, Prata]"]);
  });

  test("escolha dentro de escolha: o aumento de atributo do 4º nível, em um ou em dois", () => {
    const id = criar({ ...guerreiro, nivel: 4 });
    expect(chavesDasDecisoes(id)).toContain("ability-score-improvement@4");
    expect(chavesDasDecisoes(id)).not.toContain("increased-abilities@4");
    expect(valor(id, "atributo:for").ressalvas).toContain(
      "Falta escolher: Guerreiro, Incremento no Valor de Habilidade (4º nível).",
    );
    // Pode ser um talento, que muda qualquer coisa.
    expect(valor(id, "pv").ressalvas.join()).toContain("Incremento no Valor de Habilidade");
    decidir(id, "ability-score-improvement", ["ability-scores"], 4);
    expect(ficha(id).pendencias).toContain(
      "Guerreiro, Incremento no Valor de Habilidade (4º nível), Atributos (o mesmo duas vezes, para +2, ou dois diferentes): falta escolher 2.",
    );
    decidir(id, "increased-abilities", ["strength", "strength"], 4);
    expect(parcelas(id, "atributo:for")).toEqual([
      "Valor digitado: 15",
      "Guerreiro, Incremento no Valor de Habilidade (4º nível), Força: +2",
    ]);
    decidir(id, "increased-abilities", ["strength", "constitution"], 4);
    expect([escrito(id, "atributo:for"), escrito(id, "atributo:con")]).toEqual(["16", "17"]);
    expect(decisao(id, "increased-abilities", 4).avisos).toEqual([]);
  });

  // PV no 8º nível: 13 + 7 × 9 = 76 com Con 16; com 18 e com 20, 84 e 92; e 8 da Tenacidade Anã.
  test("a mesma característica volta em outros níveis, cada um com a sua escolha", () => {
    const id = criar({ ...guerreiro, nivel: 8 });
    aumentar(id, 4, "constitution", "constitution");
    expect(escrito(id, "pv")).toBe("92");
    aumentar(id, 6, "constitution", "constitution");
    expect(escrito(id, "pv")).toBe("100");
    aumentar(id, 8, "constitution", "strength");
    // A Constituição já está em 20.
    expect([escrito(id, "atributo:con"), escrito(id, "atributo:for")]).toEqual(["20", "16"]);

    mudar(id, { nivel: 5 });
    expect(escrito(id, "atributo:con")).toBe("18");
    expect(chavesDasDecisoes(id).filter((chave) => chave.startsWith("increased"))).toEqual([
      "increased-abilities@4",
    ]);
    mudar(id, { nivel: 8 });
    expect([escrito(id, "atributo:con"), escrito(id, "atributo:for")]).toEqual(["20", "16"]);
  });

  test("trocar de classe não deixa Efeito da anterior, e as escolhas voltam com ela", () => {
    const id = criar({ ...guerreiro, nivel: 4 });
    decidir(id, "skills", ["atletismo", "percepcao"]);
    aumentar(id, 4, "strength", "strength");
    mudar(id, { classe: "classe:wizard" });
    // O mago tem escolhas de mesma chave, e elas começam vazias.
    expect(decisao(id, "skills").faltam).toBe(2);
    expect(decisao(id, "ability-score-improvement", 4).faltam).toBe(1);
    expect([escrito(id, "atributo:for"), escrito(id, "pericia:atletismo")]).toEqual(["15", "+2"]);
    decidir(id, "skills", ["arcanismo", "historia"]);
    mudar(id, { classe: "classe:fighter" });
    expect([escrito(id, "atributo:for"), escrito(id, "pericia:atletismo")]).toEqual(["17", "+5"]);
    expect(escrito(id, "pericia:arcanismo")).toBe("+0");
  });

  test("a mudança de nível e as escolhas dele podem vir juntas", () => {
    const id = criar({ ...guerreiro, nivel: 3 });
    const doNivel4 = { origem: "classe:fighter", nivel: 4, vez: 1 };
    expect(
      mudar(id, {
        nivel: 4,
        decisoes: [
          { ...doNivel4, chave: "ability-score-improvement", opcoes: ["ability-scores"] },
          { ...doNivel4, chave: "increased-abilities", opcoes: ["dexterity", "dexterity"] },
        ],
      }),
    ).toEqual({ ok: true });
    expect(escrito(id, "atributo:des")).toBe("16");
  });

  test.each<[string, string, (string | null)[], string]>([
    ["uma opção que não existe", "fighting-style", ["magia"], "não está entre as opções"],
    ["uma perícia fora da lista da classe", "skills", ["arcanismo", null], "não está entre as opções"],
    ["mais opções do que a escolha pede", "fighting-style", ["defense", "archery"], "pede 1"],
  ])("%s é recusada, e a Ficha não muda", (_caso, chave, opcoes, motivo) => {
    const id = criar(guerreiro);
    const antes = ficha(id);
    expect(mensagem(escolher(id, chave, opcoes))).toContain(motivo);
    expect(ficha(id)).toEqual(antes);
  });

  test("uma escolha que o Personagem não tem é recusada", () => {
    const id = criar(guerreiro);
    const alvo = { origem: "classe:fighter", chave: "ability-score-improvement", nivel: 4, vez: 1 };
    expect(mensagem(mudar(id, { decisoes: [{ ...alvo, opcoes: ["feat"] }] }))).toContain("não tem esta escolha");
  });
});

/** Talentos inventados: o único do SRD não tem Efeitos. */
const robusto = item("talento", "sturdy", "Robusto", {
  efeitos: [{ tipo: "bonus", em: "pv", valor: { de: "nivel", vezes: 2 } }],
});
const resiliente = (outros: Objeto = {}) =>
  item("talento", "steady", "Firme", {
    efeitos: [
      {
        tipo: "escolha",
        chave: "ability",
        nome: "Atributo",
        quantidade: 1,
        entre: {
          de: "opcoes",
          opcoes: [
            {
              chave: "wisdom",
              nome: "Sabedoria",
              efeitos: [
                bonus("atributo", 1, { atributo: "sab" }),
                { tipo: "proficiencia", salvaguardas: ["sab"] },
              ],
            },
            { chave: "charisma", nome: "Carisma", efeitos: [bonus("atributo", 1, { atributo: "car" })] },
          ],
        },
      },
    ],
    ...outros,
  });

function escolherTalento(id: string, nivel: number, talento: string): void {
  decidir(id, "ability-score-improvement", ["feat"], nivel);
  decidir(id, "feat-choice", [talento], nivel);
}

describe("talentos", () => {
  test("um talento no lugar do aumento vale com os Efeitos e as escolhas dele", async () => {
    await reabrir(robusto, resiliente());
    const id = criar({ ...guerreiro, nivel: 6 });
    escolherTalento(id, 4, "talento:sturdy");
    expect(oferecidas(id, "feat-choice", 4)).toEqual([["Firme", "Imobilizador", "Robusto"]]);
    expect(parcelas(id, "pv").at(-1)).toBe("Robusto: +12");
    escolherTalento(id, 6, "talento:steady");
    expect(decisao(id, "ability")).toMatchObject({ origem: "Firme, Atributo", nivel: 6, faltam: 1 });
    decidir(id, "ability", ["wisdom"]);
    expect(escrito(id, "atributo:sab")).toBe("14");
    expect(escrito(id, "salvaguarda:sab")).toBe("+5"); // +2 e a proficiência do 6º nível, +3
    await reabrir(robusto, resiliente());
    expect(escrito(id, "atributo:sab")).toBe("14");
    expect(regras.consultas.citacoes("talento:steady")).toMatchObject([{ id }]);

    // Voltar atrás tira o talento e tudo o que veio dele.
    mudar(id, { nivel: 5 });
    expect(escrito(id, "atributo:sab")).toBe("13");
    mudar(id, { nivel: 6 });
    aumentar(id, 6, "strength", "strength");
    expect(escrito(id, "atributo:sab")).toBe("13");
  });

  test("um talento repetido é apontado e não conta de novo", async () => {
    await reabrir(robusto);
    const id = criar({ ...guerreiro, nivel: 6 });
    escolherTalento(id, 4, "talento:sturdy");
    escolherTalento(id, 6, "talento:sturdy");
    expect(parcelas(id, "pv").filter((parcela) => parcela.startsWith("Robusto"))).toHaveLength(1);
    expect(decisao(id, "feat-choice", 4).avisos).toEqual([]);
    expect(decisao(id, "feat-choice", 6).avisos).toEqual(["Robusto já foi escolhido e não conta de novo."]);
    expect(oferecidas(id, "feat-choice", 4)).toEqual([["Imobilizador", "Robusto"]]);
  });

  test("um talento que diz poder ser repetido vale de novo, com outra escolha", async () => {
    await reabrir(resiliente({ repetivel: true }));
    const id = criar({ ...guerreiro, nivel: 6 });
    escolherTalento(id, 4, "talento:steady");
    escolherTalento(id, 6, "talento:steady");
    decidir(id, "ability", ["wisdom"], 4);
    decidir(id, "ability", ["charisma"], 6);
    expect([escrito(id, "atributo:sab"), escrito(id, "atributo:car")]).toEqual(["14", "9"]);
    expect(decisao(id, "feat-choice", 6).avisos).toEqual([]);
    expect(regras.consultas.itemDaBiblioteca("talento:steady")!.dados).toContainEqual({
      rotulo: "Repetição",
      valor: "pode ser escolhido mais de uma vez",
    });
    // Cada vez diz de que nível é, e um aviso igual aparece uma vez só.
    decidir(id, "ability", [null], 4);
    decidir(id, "ability", [null], 6);
    expect(ficha(id).pendencias).toContain("Firme (4º nível), Atributo: falta escolher 1.");
    expect(ficha(id).pendencias).toContain("Firme (6º nível), Atributo: falta escolher 1.");
    await reabrir();
    expect(ficha(id).ausentes).toHaveLength(1);
  });

  test("a mesma opção em três lugares gera um aviso só", async () => {
    const entre = { de: "pericias", efeito: "proficiencia" };
    const id = await comEfeitos([{ tipo: "escolha", chave: "dons", nome: "Dons", quantidade: 3, entre }]);
    decidir(id, "dons", ["natureza", "natureza", "natureza"]);
    expect(decisao(id, "dons").avisos).toEqual(["Natureza já foi escolhido e não conta de novo."]);
    expect(decisao(id, "dons").faltam).toBe(2);
  });
});

describe("o guerreiro Campeão e a maga elfa", () => {
  test("a mesma escolha em outro nível só repete uma opção com `repetir`", async () => {
    const opcoes = ["a", "b"].map((chave) => ({
      chave,
      nome: `Dom ${chave}`,
      efeitos: [{ tipo: "bonus", em: "pv", valor: 3 }],
    }));
    const dons = (chave: string, extra: Objeto) => ({
      nome: `Dons ${chave}`,
      nivel: 1,
      tambemEm: [2],
      texto: [paragrafo("Escolha.")],
      efeitos: [{ tipo: "escolha", chave, nome: "Dom", quantidade: 1, ...extra, entre: { de: "opcoes", opcoes } }],
    });
    const base = srd.itens.find(({ tipo, chave }) => tipo === "classe" && chave === "fighter")!;
    const classe = { ...base, chave: "gifted", dados: { ...base.dados, caracteristicas: [dons("unico", {}), dons("livre", { repetir: true })] } };
    await reabrir(classe);
    const id = criar({ ...guerreiro, classe: "classe:gifted", nivel: 2 });
    const pv = Number(escrito(id, "pv"));
    const escolher = (chave: string, nivel: number) => {
      const alvo = { origem: "classe:gifted", chave, nivel, vez: 1 };
      expect(mudar(id, { decisoes: [{ ...alvo, opcoes: ["a"] }] })).toEqual({ ok: true });
    };
    const feita = (chave: string, nivel: number) =>
      ficha(id).decisoes.find(({ alvo }) => alvo.chave === chave && alvo.nivel === nivel)!;

    escolher("unico", 1);
    const oferecidas = regras.consultas.opcoesDaFichaCompleta(id)!.decisoes[feita("unico", 2).id]![0]!;
    expect(oferecidas.map(({ valor }) => valor)).toEqual(["b"]);
    escolher("unico", 2);
    expect(feita("unico", 2)).toMatchObject({
      faltam: 1,
      avisos: ["Dom a já foi escolhido e não conta de novo."],
    });
    expect(Number(escrito(id, "pv"))).toBe(pv + 3);

    escolher("livre", 1);
    escolher("livre", 2);
    expect(feita("livre", 2)).toMatchObject({ faltam: 0, avisos: [] });
    expect(Number(escrito(id, "pv"))).toBe(pv + 9);
  });

  test("o estilo de luta adicional do 10º nível não repete o primeiro", () => {
    const id = criar({ ...guerreiro, nivel: 10, subclasse: "subclasse:champion" });
    decidir(id, "fighting-style", ["archery"]);
    const nomes = oferecidas(id, "additional-fighting-style")[0]!;
    expect(nomes).toHaveLength(5);
    expect(nomes).not.toContain("Arquearia");
    decidir(id, "additional-fighting-style", ["dueling"]);
    expect(listas(id)["Bônus em ataques e dano"]).toEqual([
      "+2 nas jogadas de ataque com armas à distância [Guerreiro, Estilo de Luta, Arquearia]",
      "+2 nas jogadas de dano com uma arma corpo a corpo em uma das mãos e nenhuma outra arma [Campeão, Estilo de Luta Adicional, Duelismo]",
    ]);
    // Mudar o primeiro para o mesmo repete a escolha: a Ficha aponta e conta uma vez só.
    decidir(id, "fighting-style", ["dueling"]);
    expect(decisao(id, "additional-fighting-style").avisos).toEqual([
      "Duelismo já foi escolhido e não conta de novo.",
    ]);
    expect(listas(id)["Bônus em ataques e dano"]).toEqual([
      "+2 nas jogadas de dano com uma arma corpo a corpo em uma das mãos e nenhuma outra arma [Guerreiro, Estilo de Luta, Duelismo]",
    ]);
    mudar(id, { nivel: 9 });
    expect(chavesDasDecisoes(id)).not.toContain("additional-fighting-style@10");
  });

  const maga: MudancaDaFichaCompleta = {
    raca: "raca:elf",
    subRaca: "sub-raca:high-elf",
    classe: "classe:wizard",
    antecedente: "antecedente:acolyte",
    nivel: 1,
    atributos: { for: 8, des: 14, con: 14, int: 15, sab: 12, car: 10 },
  };

  test("no 1º nível: truque da raça, perícias e Recuperação Arcana", () => {
    const id = criar(maga);
    expect(oferecidas(id, "cantrip")).toEqual([["Raio de Fogo"]]);
    decidir(id, "cantrip", ["magia:fire-bolt"]);
    decidir(id, "skills", ["arcanismo", "investigacao"]);
    expect(ficha(id).magiasConcedidas).toEqual([
      {
        id: "magia:fire-bolt",
        nome: "Raio de Fogo",
        forma: "à vontade, com Inteligência",
        origem: "Alto Elfo, Truque",
      },
    ]);
    expect(regras.consultas.citacoes("magia:fire-bolt")).toMatchObject([{ id }]);
    // Inteligência 15 + 1 = 16, +3, e proficiência +2; PV 6 + 2.
    expect([escrito(id, "pericia:arcanismo"), escrito(id, "pv")]).toEqual(["+5", "8"]);
    expect(ficha(id).recursos.map(({ nome, recupera }) => `${nome}, ${recupera}`)).toEqual([
      "Recuperação Arcana, descanso longo",
    ]);
    expect(ficha(id).pendencias).toEqual([
      "Mago: falta receber o equipamento inicial.",
      "Acólito: falta receber o equipamento inicial.",
      "Mago, Truques conhecidos: falta escolher 3.",
      "Mago, Magias no grimório: falta escolher 6.",
    ]);
  });

  test("no 20º nível: cinco aumentos, magias dominadas e assinaturas", () => {
    const id = criar({ ...maga, nivel: 20, subclasse: "subclasse:school-of-evocation" });
    for (const nivel of [4, 8]) aumentar(id, nivel, "intelligence", "intelligence");
    for (const nivel of [12, 16, 19]) aumentar(id, nivel, "constitution", "dexterity");
    decidir(id, "spell-mastery-1", ["magia:magic-missile"]);
    decidir(id, "spell-mastery-2", ["magia:misty-step"]);
    decidir(id, "signature-spells", ["magia:fireball", null]);
    expect(["int", "con", "des"].map((atributo) => escrito(id, `atributo:${atributo}`))).toEqual([
      "20", // 16 + 4
      "17", // 14 + 3
      "19", // 14 + 2 + 3
    ]);
    // 6 + 3 no 1º nível e 19 × (4 + 3).
    expect(escrito(id, "pv")).toBe("142");
    expect(ficha(id).magiasConcedidas.map(({ nome, forma }) => `${nome}, ${forma}`)).toEqual([
      "Mísseis Mágicos, à vontade",
      "Passo Nebuloso, à vontade",
      "Bola de Fogo, 1 uso por descanso curto ou longo sem gastar espaço, sempre preparada",
    ]);
    mudar(id, { nivel: 17 });
    expect(ficha(id).magiasConcedidas).toEqual([]);
    mudar(id, { nivel: 18 });
    expect(ficha(id).magiasConcedidas).toHaveLength(2);
  });
});

describe("escolhas que deixam de servir", () => {
  test("a mesma perícia de duas origens não dobra, e a escolha desperdiçada é apontada", async () => {
    const id = await comEfeitos([{ tipo: "proficiencia", pericias: ["atletismo"] }]);
    decidir(id, "skills", ["atletismo", "percepcao"]);
    expect(escrito(id, "pericia:atletismo")).toBe("+4");
    expect(decisao(id, "skills").avisos).toEqual([
      "Atletismo já vem de Treino: escolha outra para não a desperdiçar.",
    ]);
  });

  test("uma especialização sem a proficiência é apontada e só conta quando ela vier", async () => {
    const id = await comEfeitos([
      {
        tipo: "escolha",
        chave: "expertise",
        nome: "Especialização",
        quantidade: 2,
        entre: { de: "pericias", efeito: "especializacao" },
      },
    ]);
    expect(oferecidas(id, "expertise")[0]).toHaveLength(18);
    decidir(id, "expertise", ["atletismo", "atletismo"]);
    expect(escrito(id, "pericia:atletismo")).toBe("+2");
    expect(decisao(id, "expertise").avisos).toEqual([
      "Falta a proficiência em Atletismo: a especialização só conta com ela.",
      "Atletismo já foi escolhido e não conta de novo.",
    ]);
    decidir(id, "skills", ["atletismo", null]);
    expect(escrito(id, "pericia:atletismo")).toBe("+6");
  });

  test("a especialização que vem de uma opção, como a do ladino, também é apontada sem a proficiência", async () => {
    const opcao = (chave: string, nome: string, ...efeitos: Objeto[]) => ({ chave, nome, efeitos });
    const especialista = (pericia: string) => ({ tipo: "especializacao", pericias: [pericia] });
    const id = await comEfeitos([
      {
        tipo: "escolha",
        chave: "expertise",
        nome: "Especialização",
        quantidade: 2,
        entre: {
          de: "opcoes",
          opcoes: [
            opcao("atletismo", "Atletismo", especialista("atletismo")),
            opcao(
              "historia",
              "História",
              { tipo: "proficiencia", pericias: ["historia"] },
              especialista("historia"),
            ),
          ],
        },
      },
    ]);
    // História já traz a proficiência.
    decidir(id, "expertise", ["atletismo", "historia"]);
    expect(escrito(id, "pericia:atletismo")).toBe("+2");
    expect(escrito(id, "pericia:historia")).toBe("+4");
    expect(decisao(id, "expertise").avisos).toEqual([
      "Falta a proficiência em Atletismo: a especialização só conta com ela.",
    ]);
    decidir(id, "skills", ["atletismo", null]);
    expect(escrito(id, "pericia:atletismo")).toBe("+6");
    expect(decisao(id, "expertise").avisos).toEqual([]);
  });

  test("um talento e uma magia que somem da Biblioteca não contam, não se perdem e voltam a valer", async () => {
    await reabrir(robusto);
    const id = criar({ ...guerreiro, raca: "raca:elf", subRaca: "sub-raca:high-elf", nivel: 4 });
    escolherTalento(id, 4, "talento:sturdy");
    decidir(id, "cantrip", ["magia:fire-bolt"]);
    const antes = ficha(id);
    await reabrir();
    expect(parcelas(id, "pv").join()).not.toContain("Robusto");
    expect(ficha(id).ausentes).toEqual([
      expect.stringMatching(/^O talento escolhido não está .*Robusto \(ausente: Pacote “Pacote de Teste”\)/),
    ]);
    // Não se sabe o que ele mudaria.
    expect(valor(id, "pv").ressalvas).toContain("O talento escolhido não está na Biblioteca.");
    expect(ficha(id).pendencias).toEqual(antes.pendencias);
    expect(oferecidas(id, "feat-choice", 4)).toEqual([
      ["Robusto (ausente: Pacote “Pacote de Teste”)", "Imobilizador"],
    ]);
    // Mudar outra coisa não perde a escolha.
    decidir(id, "skills", ["atletismo", null]);
    decidir(id, "skills", [null, null]);
    await reabrir(robusto);
    expect(ficha(id)).toEqual(antes);
  });

  test("uma opção que o item deixou de ter não conta, e a Ficha a aponta", async () => {
    const id = await comEfeitos([
      {
        tipo: "escolha",
        chave: "dom",
        nome: "Dom",
        quantidade: 1,
        entre: {
          de: "opcoes",
          opcoes: [
            { chave: "a", nome: "Agilidade", efeitos: [bonus("iniciativa", 3)] },
            { chave: "b", nome: "Bravura" },
          ],
        },
      },
    ]);
    decidir(id, "dom", ["a"]);
    expect(escrito(id, "iniciativa")).toBe("+5");
    await reabrir(
      treino({
        tipo: "escolha",
        chave: "dom",
        nome: "Dom",
        quantidade: 1,
        entre: { de: "opcoes", opcoes: [{ chave: "b", nome: "Bravura" }] },
      }),
    );
    expect(escrito(id, "iniciativa")).toBe("+2");
    expect(decisao(id, "dom")).toMatchObject({
      faltam: 1,
      avisos: ["A opção “a” não está mais entre as desta escolha."],
    });
    decidir(id, "dom", ["b"]);
    expect(decisao(id, "dom")).toMatchObject({ faltam: 0, avisos: [] });
  });

  test("uma escolha entre as opções de outra que o Personagem não tem não trava a Ficha", async () => {
    const id = await comEfeitos([
      { tipo: "escolha", chave: "extra", nome: "Extra", quantidade: 1, entre: { de: "escolha", escolha: "metamagic" } },
      { tipo: "escolha", chave: "volta", nome: "Volta", quantidade: 1, entre: { de: "escolha", escolha: "volta" } },
    ]);
    expect(oferecidas(id, "extra")).toEqual([[]]);
    expect(oferecidas(id, "volta")).toEqual([[]]);
    expect(decisao(id, "extra").avisos).toEqual([
      "As opções são as de outra escolha, que este Personagem não tem.",
    ]);
    expect(escrito(id, "pv")).toBe("14");
  });
});

describe("características como texto", () => {
  const nomes = (id: string) =>
    Object.fromEntries(
      ficha(id).caracteristicas.map(({ titulo, itens }) => [titulo, itens.map(({ nome }) => nome)]),
    );
  const textoDe = (id: string, titulo: string, nome: string) => {
    const itens = ficha(id).caracteristicas.find((grupo) => grupo.titulo === titulo)?.itens;
    return JSON.stringify(itens?.find((caracteristica) => caracteristica.nome === nome)?.texto);
  };

  test("as que não são cálculo aparecem por item, conforme o nível", () => {
    const id = criar({ ...guerreiro, nivel: 7, subclasse: "subclasse:champion" });
    expect(Object.keys(nomes(id))).toEqual(["Anão", "Anão da Colina", "Guerreiro", "Campeão", "Acólito"]);
    // A resistência a veneno é calculada; a vantagem, que é situacional, só está no texto.
    expect(textoDe(id, "Anão", "Resiliência Anã")).toContain("vantagem");
    expect(nomes(id).Guerreiro).toEqual([
      "Estilo de Luta",
      "Retomar o Fôlego",
      "Surto de Ação",
      "Arquétipo Marcial",
      "Incremento no Valor de Habilidade (4º e 6º níveis)",
      "Ataque Extra",
    ]);
    expect(nomes(id)["Campeão"]).toEqual(["Crítico Aprimorado", "Atletismo Extraordinário"]);
    expect(nomes(id)["Acólito"]).toContain("Abrigo dos Fiéis");
    mudar(id, { nivel: 1 });
    expect(nomes(id).Guerreiro).toEqual(["Estilo de Luta", "Retomar o Fôlego"]);
    expect(nomes(id)["Campeão"]).toBeUndefined();
  });

  test("a opção e o talento escolhidos trazem o texto deles, e somem com a escolha", () => {
    const id = criar({ ...guerreiro, nivel: 4 });
    decidir(id, "fighting-style", ["protection"]);
    expect(nomes(id).Guerreiro!.slice(0, 2)).toEqual(["Estilo de Luta", "Estilo de Luta: Proteção"]);
    expect(textoDe(id, "Guerreiro", "Estilo de Luta: Proteção")).toContain("reação");
    escolherTalento(id, 4, "talento:grappler");
    expect(textoDe(id, "Talentos", "Imobilizador")).toContain("agarr");
    aumentar(id, 4, "strength", "strength");
    expect(nomes(id).Talentos).toBeUndefined();
  });

  test("os idiomas do antecedente, que não são um Efeito, também aparecem", () => {
    expect(textoDe(criar(guerreiro), "Acólito", "Idiomas")).toContain("dois à sua escolha");
  });
});
