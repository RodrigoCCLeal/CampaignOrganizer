import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type { MetodoDeDistribuicao, ModuloDeRegras, MudancaDaFichaCompleta, Resultado } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, paragrafo, type Objeto } from "./apoio-da-biblioteca";
import { comInventarioNaFicha, fichaCompletaDe, valoresPorChave } from "./apoio-da-ficha";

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

/** Salva e reabre a Campanha em outro uso do app. */
async function reabrir(...itens: Objeto[]): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  await abrir(...itens);
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
}

function criar(mudanca: MudancaDaFichaCompleta = {}): string {
  const criacao = regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ireena" });
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  mudar(criacao.id, mudanca);
  return criacao.id;
}

function mudar(id: string, mudanca: MudancaDaFichaCompleta): void {
  expect(regras.acoes.alterarFichaCompleta(id, mudanca)).toEqual({ ok: true });
}

const mensagem = (resultado: Resultado) => (resultado.ok ? "" : resultado.erro.mensagem);
const ficha = (id: string) => fichaCompletaDe(regras, id);
const passo = (id: string, qual: string) => {
  const achado = ficha(id).passos.find((outro) => outro.passo === qual);
  if (!achado) throw new Error(`Não há o passo ${qual}.`);
  return achado;
};
const situacoes = (id: string) => ficha(id).passos.map(({ situacao }) => situacao);
const escritos = (id: string, ...chaves: string[]) =>
  chaves.map((chave) => valoresPorChave(ficha(id))[chave]!.escrito);
/** Como "Perícias, 1º nível". */
const decisoes = (id: string, qual: string) =>
  passo(id, qual).decisoes.map(({ nome, nivel }) => `${nome}, ${nivel}º nível`);

/** Faz a escolha de um passo, pelo nome e pelo nível dela. */
function escolher(id: string, qual: string, escolha: string, ...opcoes: string[]): void {
  const decisao = passo(id, qual).decisoes.find(({ nome, nivel }) => `${nome}, ${nivel}º nível` === escolha);
  if (!decisao) throw new Error(`O passo ${qual} não tem “${escolha}”.`);
  mudar(id, { decisoes: [{ ...decisao.alvo, opcoes }] });
}

describe("os passos", () => {
  test("são sete, na ordem da criação, e uma Ficha em branco tem o que falta em cada um", () => {
    const id = criar();
    expect(ficha(id).passos.map(({ nome, situacao, pendencias }) => [nome, situacao, pendencias])).toEqual([
      ["Raça", "falta", ["Escolha a raça."]],
      ["Classe", "falta", ["Escolha a classe.", "Escolha o nível."]],
      [
        "Atributos",
        "falta",
        ["Preencha os atributos: Força, Destreza, Constituição, Inteligência, Sabedoria, Carisma."],
      ],
      ["Antecedente", "falta", ["Escolha o antecedente."]],
      ["Perícias", "espera", []],
      ["Equipamento", "espera", []],
      ["Magias", "espera", []],
    ]);
    expect(passo(id, "pericias").aviso).toBe(
      "Escolha antes a classe e o antecedente: o que há neste passo depende disso.",
    );
    expect(passo(id, "magias").aviso).toBe(
      "Escolha antes a classe e o nível: o que há neste passo depende disso.",
    );
  });
});

describe("as escolhas de cada passo", () => {
  test("ficam com quem as pede, e as perícias e magias no passo delas", () => {
    const id = criar({ raca: "raca:elf", subRaca: "sub-raca:high-elf", classe: "classe:wizard", nivel: 1 });
    expect(decisoes(id, "raca")).toEqual([]);
    expect(decisoes(id, "classe")).toEqual([]);
    expect(decisoes(id, "pericias")).toEqual(["Perícias, 1º nível"]);
    expect(decisoes(id, "magias")).toEqual(["Truque, 1º nível"]);
    expect(passo(id, "magias").pendencias).toEqual([
      "Alto Elfo, Truque: falta escolher 1.",
      "Mago, Truques conhecidos: falta escolher 3.",
      "Mago, Magias no grimório: falta escolher 6.",
    ]);
    mudar(id, { raca: "raca:dwarf" });
    expect(decisoes(id, "raca")).toEqual(["Ferramenta de artesão, 1º nível"]);
    expect(passo(id, "raca").pendencias).toEqual([
      "Escolha a sub-raça.",
      "Anão, Proficiência com Ferramentas: falta escolher 1.",
    ]);
  });

  test("em nível alto, vêm todas até ele, na ordem dos níveis, com a subclasse e os talentos", () => {
    const id = criar({ classe: "classe:fighter", nivel: 10 });
    expect(passo(id, "classe").pendencias[0]).toBe("Escolha a subclasse (Arquétipo Marcial).");
    expect(passo(id, "magias").aviso).toBe("Escolha antes a subclasse: o que há neste passo depende disso.");
    mudar(id, { subclasse: "subclasse:champion" });
    expect(decisoes(id, "classe")).toEqual([
      "Estilo de Luta, 1º nível",
      "Incremento ou talento, 4º nível",
      "Incremento ou talento, 6º nível",
      "Incremento ou talento, 8º nível",
      "Estilo de Luta, 10º nível",
    ]);
    escolher(id, "classe", "Incremento ou talento, 4º nível", "ability-scores");
    escolher(id, "classe", "Incremento ou talento, 6º nível", "feat");
    expect(decisoes(id, "classe").slice(1, 5)).toEqual([
      "Incremento ou talento, 4º nível",
      "Atributos (o mesmo duas vezes, para +2, ou dois diferentes), 4º nível",
      "Incremento ou talento, 6º nível",
      "Talento, 6º nível",
    ]);
  });

  test("as de um talento ficam no passo de quem deu o talento", async () => {
    const talento = item("talento", "gifted", "Dotado", {
      efeitos: [
        {
          tipo: "escolha",
          chave: "gift",
          nome: "Dom",
          quantidade: 1,
          entre: { de: "opcoes", opcoes: [{ chave: "a", nome: "A" }, { chave: "b", nome: "B" }] },
        },
        {
          tipo: "escolha",
          chave: "skill",
          nome: "Perícia do dom",
          quantidade: 1,
          entre: { de: "pericias", efeito: "proficiencia" },
        },
      ],
    });
    const raca = item("raca", "versatile", "Versátil", {
      tamanho: "medio",
      deslocamento: [{ modo: "caminhada", metros: 9 }],
      caracteristicas: [
        {
          nome: "Talento",
          texto: [paragrafo("Um texto.")],
          efeitos: [
            { tipo: "escolha", chave: "feat", nome: "Talento", quantidade: 1, entre: { de: "talentos" } },
          ],
        },
      ],
    });
    await reabrir(talento, raca);
    const id = criar({ raca: "raca:versatile", classe: "classe:wizard", nivel: 4 });
    escolher(id, "raca", "Talento, 1º nível", "talento:gifted");
    expect(decisoes(id, "raca")).toEqual(["Talento, 1º nível", "Dom, 1º nível"]);
    expect(decisoes(id, "pericias")).toEqual(["Perícia do dom, 1º nível", "Perícias, 1º nível"]);
  });

  test("um passo sem nada a escolher diz por quê", () => {
    const id = criar({ classe: "classe:fighter", nivel: 1, antecedente: "antecedente:acolyte" });
    expect(passo(id, "magias")).toMatchObject({
      situacao: "pronto",
      aviso: "O Personagem não conjura com a classe e o nível de agora.",
    });
    expect(passo(id, "pericias")).toMatchObject({ situacao: "falta", aviso: null });
  });
});

describe("os atributos", () => {
  const digitados = (id: string) => Object.values(ficha(id).escolhas.atributos);
  const distribuicao = (id: string, metodo: MetodoDeDistribuicao) =>
    regras.consultas.distribuicaoDeAtributos(id, metodo)!;
  const valores = (id: string, metodo: MetodoDeDistribuicao, qual: string) =>
    distribuicao(id, metodo).atributos.find(({ atributo }) => atributo === qual)!.opcoes.map(({ valor }) => valor);
  const distribuir = (...args: Parameters<ModuloDeRegras["acoes"]["distribuirAtributo"]>) =>
    regras.acoes.distribuirAtributo(...args);

  test("há três métodos", () => {
    expect(regras.consultas.metodosDeAtributos()).toEqual([
      { valor: "digitados", rotulo: "Digitar os valores" },
      { valor: "conjunto-padrao", rotulo: "Conjunto padrão" },
      { valor: "compra-de-pontos", rotulo: "Compra de pontos" },
    ]);
  });

  test("digitados, aceitam o que foi rolado", () => {
    const id = criar({ atributos: { for: 18, des: 3, con: 11, int: 9, sab: 16, car: 7 } });
    expect(digitados(id)).toEqual([18, 3, 11, 9, 16, 7]);
    expect(passo(id, "atributos")).toMatchObject({ situacao: "pronto", pendencias: [] });
  });

  test("do conjunto padrão, cada valor vai para um atributo só", () => {
    const id = criar();
    expect(valores(id, "conjunto-padrao", "for")).toEqual([15, 14, 13, 12, 10, 8]);
    for (const [atributo, valor] of [["for", 15], ["des", 14], ["con", 13], ["int", 12], ["sab", 10]] as const) {
      expect(distribuir(id, "conjunto-padrao", atributo, valor)).toEqual({ ok: true });
    }
    expect(passo(id, "atributos").pendencias).toEqual(["Preencha os atributos: Carisma."]);
    distribuir(id, "conjunto-padrao", "car", 8);
    expect(digitados(id)).toEqual([15, 14, 13, 12, 10, 8]);
    // Pôr em um o que está em outro troca os dois.
    distribuir(id, "conjunto-padrao", "sab", 15);
    expect(digitados(id)).toEqual([10, 14, 13, 12, 15, 8]);
    distribuir(id, "conjunto-padrao", "sab", null);
    expect(digitados(id)).toEqual([10, 14, 13, 12, null, 8]);
    distribuir(id, "conjunto-padrao", "sab", 8);
    expect(digitados(id)).toEqual([10, 14, 13, 12, 8, null]);
    expect(mensagem(distribuir(id, "conjunto-padrao", "car", 16))).toBe(
      "O conjunto padrão só tem 15, 14, 13, 12, 10, 8.",
    );
  });

  test("do conjunto padrão, um valor de fora dele ou repetido é apontado e não some sozinho", () => {
    const id = criar({ atributos: { for: 17, des: 10, con: 10 } });
    const { atributos, avisos, pontos } = distribuicao(id, "conjunto-padrao");
    expect(atributos.map(({ valor }) => valor)).toEqual([null, 10, null, null, null, null]);
    expect(avisos).toEqual([
      "Força tem 17, que não cabe neste método. O valor continua na Ficha até você escolher outro.",
      "Constituição tem 10, que não cabe neste método. O valor continua na Ficha até você escolher outro.",
    ]);
    expect(pontos).toBeNull();
    expect(digitados(id)).toEqual([17, 10, 10, null, null, null]);
    // O 17 não vai para a Destreza, e nenhum 10 sobra.
    distribuir(id, "conjunto-padrao", "for", 10);
    expect(digitados(id)).toEqual([10, null, null, null, null, null]);
  });

  test("da compra, os pontos são 27, e cada valor de 8 a 15 tem o seu custo", () => {
    const id = criar();
    expect(distribuicao(id, "compra-de-pontos").pontos).toEqual({ total: 27, gastos: 0, restantes: 27 });
    expect(distribuicao(id, "compra-de-pontos").atributos[0]!.opcoes.map(({ rotulo }) => rotulo)).toEqual([
      "8 (0 pontos)",
      "9 (1 ponto)",
      "10 (2 pontos)",
      "11 (3 pontos)",
      "12 (4 pontos)",
      "13 (5 pontos)",
      "14 (7 pontos)",
      "15 (9 pontos)",
    ]);
    // Quem compra começa com 8 em todos.
    distribuir(id, "compra-de-pontos", "for", 15);
    expect(digitados(id)).toEqual([15, 8, 8, 8, 8, 8]);
    distribuir(id, "compra-de-pontos", "des", 14);
    distribuir(id, "compra-de-pontos", "con", 14);
    // 9 + 7 + 7.
    expect(distribuicao(id, "compra-de-pontos").pontos).toEqual({ total: 27, gastos: 23, restantes: 4 });
    expect(valores(id, "compra-de-pontos", "int")).toEqual([8, 9, 10, 11, 12]);
    expect(valores(id, "compra-de-pontos", "des")).toEqual([8, 9, 10, 11, 12, 13, 14, 15]);
    expect(mensagem(distribuir(id, "compra-de-pontos", "int", 13))).toBe(
      "Não há pontos para isso: 13 custa 5 pontos, e o disponível é 4.",
    );
    expect(distribuir(id, "compra-de-pontos", "int", 12)).toEqual({ ok: true });
    expect(digitados(id)).toEqual([15, 14, 14, 12, 8, 8]);
    expect(mensagem(distribuir(id, "compra-de-pontos", "int", 16))).toBe(
      "Na compra de pontos, cada valor vai de 8 a 15.",
    );
  });

  test("da compra, valores que já passam dos pontos só podem diminuir", () => {
    const id = criar({ atributos: { for: 15, des: 15, con: 15, int: 15, sab: 8, car: 17 } });
    const { pontos, avisos } = distribuicao(id, "compra-de-pontos");
    expect(pontos).toEqual({ total: 27, gastos: 36, restantes: -9 });
    expect(avisos).toEqual([
      "Carisma tem 17, que não cabe neste método. O valor continua na Ficha até você escolher outro.",
      "Os valores passam dos 27 pontos: 9 a mais.",
    ]);
    expect(valores(id, "compra-de-pontos", "sab")).toEqual([8]);
    expect(distribuir(id, "compra-de-pontos", "int", 13)).toEqual({ ok: true });
    expect(distribuir(id, "compra-de-pontos", "sab", 9).ok).toBe(false);
  });

  test("só em uma Ficha completa", () => {
    const npc = regras.acoes.criarPersonagem({ tipo: "npc", nome: "Ismark", ficha: { tipo: "simples" } });
    if (!npc.ok) throw new Error(npc.erro.mensagem);
    expect(regras.consultas.distribuicaoDeAtributos(npc.id, "conjunto-padrao")).toBeNull();
    expect(distribuir(npc.id, "conjunto-padrao", "for", 15).ok).toBe(false);
  });
});

describe("o equipamento inicial", () => {
  const inicial = (id: string) => ficha(id).equipamentoInicial;
  const receber = (id: string, origem: string, opcoes: readonly (number | null)[] | null) =>
    regras.acoes.receberEquipamentoInicial(id, origem, opcoes);
  /** Como "2 Machadinha". */
  const inventario = (id: string) =>
    ficha(id).inventario.itens.map(({ quantidade, nome }) => `${quantidade} ${nome}`);
  const moedas = (id: string) =>
    ficha(id).inventario.moedas.filter(({ quantidade }) => quantidade > 0).map(({ moeda, quantidade }) => `${quantidade} ${moeda}`);

  test("é oferecido pela classe e pelo antecedente, e fica pendente", () => {
    const id = criar({ classe: "classe:wizard", nivel: 1 });
    expect(inicial(id)).toEqual([
      {
        origem: "classe:wizard",
        nome: "Mago",
        linhas: [
          ["Um bordão", "Uma adaga"],
          ["Uma bolsa de componentes", "Um foco arcano"],
          ["Um pacote de estudioso", "Um pacote de explorador"],
          ["Um grimório"],
        ],
        recebido: null,
      },
    ]);
    expect(passo(id, "equipamento")).toMatchObject({
      situacao: "falta",
      pendencias: ["Mago: falta receber o equipamento inicial."],
      aviso: "Escolha antes o antecedente: o que há neste passo depende disso.",
    });
    mudar(id, { antecedente: "antecedente:acolyte" });
    expect(passo(id, "equipamento")).toMatchObject({
      pendencias: [
        "Mago: falta receber o equipamento inicial.",
        "Acólito: falta receber o equipamento inicial.",
      ],
      aviso: null,
    });
  });

  test("o recebido vai para o inventário, e o que o Mestre ainda precisa escolher vai como texto", () => {
    const id = criar({ classe: "classe:fighter", nivel: 1 });
    expect(receber(id, "classe:fighter", [0, 1, 1, 0])).toEqual({ ok: true });
    expect(inventario(id)).toEqual([
      "1 Cota de Malha",
      "1 Duas armas marciais",
      "2 Machadinha",
      "1 Pacote de Aventureiro",
    ]);
    expect(inicial(id)[0]!.recebido).toEqual([
      "Cota de malha",
      "Duas armas marciais",
      "Duas machadinhas",
      "Um pacote de aventureiro",
    ]);
    expect(passo(id, "equipamento").pendencias).toEqual([]);
    expect(mensagem(receber(id, "classe:fighter", [0, 1, 1, 0]))).toBe(
      "O equipamento inicial de Guerreiro já foi recebido.",
    );
    expect(inventario(id)).toHaveLength(4);
  });

  test("as moedas se somam às que já tem, e a linha de uma opção só dispensa a escolha", () => {
    const id = criar({ antecedente: "antecedente:acolyte" });
    regras.acoes.alterarMoedas(id, { po: 5, pp: 2 });
    expect(receber(id, "antecedente:acolyte", [null, null, null, null, null, null])).toEqual({ ok: true });
    expect(moedas(id)).toEqual(["2 pp", "20 po"]);
    expect(inventario(id)).toHaveLength(5);
    expect(inventario(id).at(-1)).toBe("1 Um conjunto de roupas comuns");
  });

  test("uma linha sem escolha, uma opção que não existe ou outra classe são recusadas", () => {
    const id = criar({ classe: "classe:fighter", nivel: 1 });
    const falta = "De cada linha do equipamento inicial, escolha uma das opções.";
    expect(mensagem(receber(id, "classe:fighter", [0, null, 1, 0]))).toBe(falta);
    expect(mensagem(receber(id, "classe:fighter", [0, 0, 2, 0]))).toBe(falta);
    expect(mensagem(receber(id, "classe:fighter", [0]))).toBe(falta);
    expect(mensagem(receber(id, "classe:wizard", [0, 0, 0, 0]))).toBe(
      "Este Personagem não tem este equipamento inicial.",
    );
    expect(inventario(id)).toEqual([]);
  });

  test("pode ser dispensado e reaberto, sem mexer no inventário", () => {
    const id = criar({ classe: "classe:fighter", nivel: 1 });
    expect(receber(id, "classe:fighter", null)).toEqual({ ok: true });
    expect(inicial(id)[0]!.recebido).toEqual([]);
    expect([inventario(id), passo(id, "equipamento").pendencias]).toEqual([[], []]);
    expect(regras.acoes.reabrirEquipamentoInicial(id, "classe:fighter")).toEqual({ ok: true });
    expect(passo(id, "equipamento").situacao).toBe("falta");
    receber(id, "classe:fighter", [0, 0, 0, 0]);
    regras.acoes.reabrirEquipamentoInicial(id, "classe:fighter");
    expect(inventario(id)).toHaveLength(5);
    expect(inicial(id)[0]!.recebido).toBeNull();
  });

  test("o de cada classe é lembrado ao trocar de classe e ao reabrir a Campanha", async () => {
    const id = criar({ classe: "classe:fighter", nivel: 1 });
    receber(id, "classe:fighter", [0, 0, 0, 0]);
    mudar(id, { classe: "classe:wizard" });
    expect(passo(id, "equipamento").pendencias).toEqual(["Mago: falta receber o equipamento inicial."]);
    mudar(id, { classe: "classe:fighter" });
    await reabrir();
    expect(passo(id, "equipamento").pendencias).toEqual([]);
    expect(inicial(id)[0]!.recebido).toHaveLength(4);
  });

  test("o que não está na Biblioteca vai como texto, para nada se perder", async () => {
    const classe = item("classe", "sailor", "Marujo", {
      dadoDeVida: 8,
      caracteristicas: [],
      equipamentoInicial: [
        { opcoes: [{ texto: "um escudo e um gancho", itens: [{ equipamento: "shield" }, { equipamento: "hook" }] }] },
      ],
    });
    await reabrir(classe);
    const id = criar({ classe: "classe:sailor", nivel: 1 });
    expect(receber(id, "classe:sailor", [0])).toEqual({ ok: true });
    expect(inventario(id)).toEqual(["1 Escudo", "1 Um escudo e um gancho"]);
  });
});

describe("a criação inteira", () => {
  const todosProntos = Array.from({ length: 7 }, () => "pronto");
  const padrao = { for: 15, con: 14, des: 13, sab: 12, car: 10, int: 8 } as const;

  function distribuir(id: string): void {
    for (const [atributo, valor] of Object.entries(padrao)) {
      const resultado = regras.acoes.distribuirAtributo(
        id,
        "conjunto-padrao",
        atributo as keyof typeof padrao,
        valor,
      );
      expect(resultado).toEqual({ ok: true });
    }
  }

  /** Um Anão da Colina Guerreiro, com tudo o que não é do 1º nível em branco. */
  function criarGuerreiro(nivel: number): string {
    const id = criar({ raca: "raca:dwarf", subRaca: "sub-raca:hill-dwarf" });
    escolher(id, "raca", "Ferramenta de artesão, 1º nível", "smiths-tools");
    mudar(id, { nivel, classe: "classe:fighter" });
    escolher(id, "classe", "Estilo de Luta, 1º nível", "defense");
    distribuir(id);
    mudar(id, { antecedente: "antecedente:acolyte" });
    escolher(id, "pericias", "Perícias, 1º nível", "atletismo", "percepcao");
    for (const [origem, opcoes] of [
      ["classe:fighter", [0, 0, 1, 1]],
      ["antecedente:acolyte", [0, 0, 0, 0, 0, 0]],
    ] as const) {
      expect(regras.acoes.receberEquipamentoInicial(id, origem, opcoes)).toEqual({ ok: true });
    }
    return id;
  }

  test("no 1º nível, passo a passo", () => {
    const id = criarGuerreiro(1);
    expect(situacoes(id)).toEqual(todosProntos);
    expect(ficha(id).pendencias).toEqual([]);
    for (const linha of ficha(id).inventario.itens) {
      if (!["Cota de Malha", "Escudo"].includes(linha.nome)) continue;
      expect(regras.acoes.alterarNoInventario(id, linha.id, { equipado: true })).toEqual({ ok: true });
    }
    // PV: 10, +3 de Constituição 16 e +1 da Tenacidade Anã. CA: 16, +2 do escudo e +1 do estilo.
    expect(escritos(id, "pv", "ca", "atributo:con", "pericia:atletismo", "pericia:religiao")).toEqual([
      "14",
      "19",
      "16",
      "+4",
      "+1",
    ]);
  });

  test("no 5º nível, com a subclasse e um talento", () => {
    const id = criarGuerreiro(5);
    expect(passo(id, "classe").pendencias).toEqual([
      "Escolha a subclasse (Arquétipo Marcial).",
      "Guerreiro, Incremento no Valor de Habilidade (4º nível): falta escolher 1.",
    ]);
    mudar(id, { subclasse: "subclasse:champion" });
    escolher(id, "classe", "Incremento ou talento, 4º nível", "feat");
    expect(passo(id, "classe").situacao).toBe("falta");
    escolher(id, "classe", "Talento, 4º nível", "talento:grappler");
    expect(situacoes(id)).toEqual(todosProntos);
    // PV: 14 no 1º nível e 6 + 3 + 1 em cada um dos outros 4.
    expect(escritos(id, "pv", "proficiencia", "pericia:atletismo")).toEqual(["54", "+3", "+5"]);
    expect(ficha(id).descricao).toBe("Anão da Colina, Guerreiro (Campeão), 5º nível");
  });

  test("no 5º nível de um conjurador, com as magias", () => {
    const id = criar({ raca: "raca:elf", subRaca: "sub-raca:high-elf", classe: "classe:wizard", nivel: 5 });
    mudar(id, { subclasse: "subclasse:school-of-evocation" });
    // Do 1º ao 5º nível, 6 magias e mais 2 por nível.
    expect(passo(id, "magias").pendencias).toEqual([
      "Alto Elfo, Truque: falta escolher 1.",
      "Mago, Truques conhecidos: falta escolher 4.",
      "Mago, Magias no grimório: falta escolher 14.",
    ]);
    mudar(id, { magias: { "magia:magic-missile": {}, "magia:fire-bolt": {} } });
    expect(passo(id, "magias").pendencias.slice(1)).toEqual([
      "Mago, Truques conhecidos: falta escolher 3.",
      "Mago, Magias no grimório: falta escolher 13.",
    ]);
  });

  test("as etapas puladas ficam pendentes, também ao reabrir, e podem ser feitas em qualquer ordem", async () => {
    const id = criar({ nivel: 1, classe: "classe:fighter" });
    await reabrir();
    expect(situacoes(id)).toEqual(["falta", "falta", "falta", "falta", "falta", "falta", "pronto"]);
    // A Ficha tem as mesmas pendências, com ou sem o passo a passo.
    expect(ficha(id).passos.flatMap(({ pendencias }) => pendencias).sort()).toEqual(
      [...ficha(id).pendencias].sort(),
    );
    regras.acoes.receberEquipamentoInicial(id, "classe:fighter", null);
    escolher(id, "pericias", "Perícias, 1º nível", "atletismo");
    distribuir(id);
    expect(passo(id, "pericias").pendencias).toEqual(["Guerreiro, Perícias: falta escolher 1."]);
    expect(situacoes(id)).toEqual(["falta", "falta", "pronto", "falta", "falta", "espera", "pronto"]);
  });
});

describe("no arquivo", () => {
  const arquivo = () => JSON.parse(disco.conteudo(PASTA, "personagens.json")!);
  async function abrirCom(conteudo: object): Promise<Resultado> {
    disco.colocar(PASTA, "personagens.json", JSON.stringify(conteudo));
    await abrir();
    return regras.acoes.abrirCampanha(PASTA);
  }

  test("uma Ficha da versão 11 com algo no inventário não passa a dever o equipamento; as outras, sim", async () => {
    const quem = { classe: "classe:fighter", nivel: 3, antecedente: "antecedente:acolyte" };
    const equipado = criar(quem);
    regras.acoes.acrescentarAoInventario(equipado, { item: "equipamento:longsword" });
    const comMoedas = criar(quem);
    regras.acoes.alterarMoedas(comMoedas, { po: 3 });
    const semNada = criar(quem);
    await regras.acoes.salvarPendencias();
    const versao11 = comInventarioNaFicha(arquivo());
    versao11.versaoDoFormato = 11;
    for (const { fichaCompleta } of versao11.personagens) delete fichaCompleta.equipamentosRecebidos;
    versao11.personagens.push({ ...versao11.personagens[0], id: "s", fichaCompleta: null });
    expect(await abrirCom(versao11)).toEqual({ ok: true });
    expect([equipado, comMoedas, semNada].map((id) => passo(id, "equipamento").situacao)).toEqual([
      "pronto",
      "pronto",
      "falta",
    ]);
    expect(ficha(equipado).inventario.itens).toHaveLength(1);
    expect(regras.consultas.personagem("s")!.fichaCompleta).toBeNull();
  });

  const recebido = { origem: "classe:fighter", textos: [] };
  test.each<[string, unknown]>([
    ["sem dizer o equipamento recebido", undefined],
    ["com uma origem repetida", [recebido, recebido]],
    ["com uma origem que não dá equipamento", [{ ...recebido, origem: "raca:elf" }]],
  ])("uma Ficha %s é dada como danificada", async (_caso, equipamentosRecebidos) => {
    criar({ nivel: 1 });
    await regras.acoes.salvarPendencias();
    const conteudo = arquivo();
    conteudo.personagens[0].fichaCompleta.equipamentosRecebidos = equipamentosRecebidos;
    expect(await abrirCom(conteudo)).toMatchObject({ ok: false, erro: { codigo: "arquivo-danificado" } });
  });
});
