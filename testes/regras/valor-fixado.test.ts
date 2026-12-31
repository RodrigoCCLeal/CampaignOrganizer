import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type { ModuloDeRegras, MudancaDaFichaCompleta, Resultado } from "../../src/regras";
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

/** Salva e reabre a Campanha em outro uso do app, com estes itens além dos do SRD. */
async function reabrir(...itens: Objeto[]): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  await abrir(...itens);
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
}

const mudar = (id: string, mudanca: MudancaDaFichaCompleta): Resultado =>
  regras.acoes.alterarFichaCompleta(id, mudanca);
const fixar = (id: string, fixados: Record<string, number | null>) => mudar(id, { fixados });
const mensagem = (resultado: Resultado) => (resultado.ok ? "" : resultado.erro.mensagem);

function criar(mudanca: MudancaDaFichaCompleta): string {
  const criacao = regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ismark" });
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  expect(mudar(criacao.id, mudanca)).toEqual({ ok: true });
  return criacao.id;
}

const ficha = (id: string) => fichaCompletaDe(regras, id);
const valor = (id: string, chave: string) => valoresPorChave(ficha(id))[chave]!;
const escritos = (id: string, ...chaves: string[]) => chaves.map((chave) => valor(id, chave).escrito);
const parcelas = (id: string, chave: string) =>
  valor(id, chave).parcelas.map(({ origem, escrito }) => `${origem}: ${escrito}`);
const arquivo = () => JSON.parse(disco.conteudo(PASTA, "personagens.json")!);

/** Constituição 14 e a do anão, +2: 16. Sabedoria 12 e a do anão da colina, +1: 13. */
const guerreiro: MudancaDaFichaCompleta = {
  raca: "raca:dwarf",
  subRaca: "sub-raca:hill-dwarf",
  classe: "classe:fighter",
  antecedente: "antecedente:acolyte",
  nivel: 1,
  atributos: { for: 15, des: 14, con: 14, int: 10, sab: 12, car: 8 },
};

describe("fixar e voltar", () => {
  test("o fixado toma o lugar do calculado, que continua à vista, e a marca some ao voltar", () => {
    const id = criar(guerreiro);
    const antes = valor(id, "ca");
    expect(antes).toMatchObject({ escrito: "12", calculado: null });
    expect(fixar(id, { ca: 17 })).toEqual({ ok: true });
    expect(valor(id, "ca")).toMatchObject({
      valor: 17,
      escrito: "17",
      parcelas: [{ origem: "Alterado à mão", valor: 17, escrito: "17" }],
      calculado: { valor: 12, escrito: "12", parcelas: antes.parcelas },
    });
    expect(fixar(id, { ca: null })).toEqual({ ok: true });
    expect(valor(id, "ca")).toEqual(antes);
  });

  const porAtributo = ["for", "des", "con", "int", "sab", "car"];
  test("qualquer valor da Ficha pode ser fixado, um a um, sem mudar o cálculo dele", () => {
    const id = criar({ ...guerreiro, nivel: 2 });
    const chaves = [
      ...["atributo", "modificador", "salvaguarda"].flatMap((familia) =>
        porAtributo.map((atributo) => `${familia}:${atributo}`),
      ),
      ...[
        ["acrobacia", "adestrar-animais", "arcanismo", "atletismo", "atuacao", "enganacao"],
        ["furtividade", "historia", "intimidacao", "intuicao", "investigacao", "medicina"],
        ["natureza", "percepcao", "persuasao", "prestidigitacao", "religiao", "sobrevivencia"],
      ].flatMap((nomes) => nomes.map((nome) => `pericia:${nome}`)),
      ...["proficiencia", "pv", "ca", "iniciativa", "deslocamento:caminhada"],
      ...["recurso:second-wind", "recurso:action-surge"],
      ...["ataque:desarmado", "dano:desarmado"],
    ];
    expect(Object.keys(valoresPorChave(ficha(id))).toSorted()).toEqual(chaves.toSorted());
    for (const chave of chaves) {
      const { valor: calculado, escrito } = valor(id, chave);
      expect(fixar(id, { [chave]: 29 }), chave).toEqual({ ok: true });
      expect(valor(id, chave), chave).toMatchObject({ valor: 29, calculado: { valor: calculado, escrito } });
      fixar(id, { [chave]: null });
      expect(valor(id, chave), chave).toMatchObject({ valor: calculado, calculado: null });
    }
  });

  test("cada fixado é escrito como o calculado seria", () => {
    const id = criar(guerreiro);
    fixar(id, { "atributo:for": 18, "pericia:atletismo": -2, iniciativa: 7, "deslocamento:caminhada": 10.5 });
    expect(escritos(id, "atributo:for", "pericia:atletismo", "iniciativa", "deslocamento:caminhada")).toEqual(
      ["18", "−2", "+7", "10,5 m"],
    );
  });

  test("menos zero é zero", () => {
    const id = criar({ ...guerreiro, fixados: { iniciativa: -0 } });
    expect(valor(id, "iniciativa")).toMatchObject({ valor: 0, escrito: "+0" });
  });

  test("voltar leva ao cálculo de agora, e não ao de quando foi fixado", () => {
    const id = criar(guerreiro);
    fixar(id, { pv: 40 });
    mudar(id, { nivel: 2 });
    // 1º nível: 10 + 3 da Constituição + 1 do anão da colina; 2º: 6 + 3 + 1.
    expect(valor(id, "pv")).toMatchObject({ escrito: "40", calculado: { escrito: "24" } });
    fixar(id, { pv: null });
    expect(escritos(id, "pv")).toEqual(["24"]);
  });

  test.each<[string, number, string]>([
    ["ca", 1.5, "“CA” deve ser um número inteiro a partir de 0."],
    ["pv", -1, "“PV máximos” deve ser um número inteiro a partir de 0."],
    ["atributo:for", 31, "“Força” deve ser um número inteiro de 1 a 30."],
    ["pericia:atletismo", Number.NaN, "“Atletismo” deve ser um número inteiro."],
    ["deslocamento:caminhada", -3, "“Deslocamento de caminhada” deve ser uma distância em metros."],
    ["deslocamento:voo", 9, "Este Personagem não tem este valor na Ficha."],
    ["recurso:arcane-recovery", 2, "Este Personagem não tem este valor na Ficha."],
    ["sorte", 2, "Este Personagem não tem este valor na Ficha."],
  ])("“%s” com %d é recusado, e nada muda", (chave, digitado, esperada) => {
    const id = criar(guerreiro);
    fixar(id, { ca: 17 });
    const antes = ficha(id);
    expect(mensagem(mudar(id, { nivel: 3, fixados: { iniciativa: 5, [chave]: digitado } }))).toBe(esperada);
    expect(ficha(id)).toEqual(antes);
  });

  test("um valor pode ser fixado na mesma mudança que o faz surgir", () => {
    const id = criar(guerreiro);
    expect(mudar(id, { nivel: 2, fixados: { "recurso:action-surge": 3 } })).toEqual({ ok: true });
    expect(escritos(id, "recurso:action-surge")).toEqual(["3"]);
  });
});

describe("quem depende de um fixado", () => {
  test("o atributo fixado muda o modificador e tudo o que vem dele", () => {
    const id = criar(guerreiro);
    fixar(id, { "atributo:con": 20 });
    expect(escritos(id, "modificador:con", "salvaguarda:con", "pv")).toEqual(["+5", "+7", "16"]);
    expect(parcelas(id, "modificador:con")).toEqual(["Constituição 20, alterado à mão: +5"]);
    expect(parcelas(id, "salvaguarda:con")).toEqual([
      "Modificador de Constituição, com “Constituição” alterado à mão: +5",
      "Bônus de proficiência (Guerreiro): +2",
    ]);
    expect(parcelas(id, "pv")).toContain(
      "Modificador de Constituição, com “Constituição” alterado à mão, +5 em cada nível: +5",
    );
    fixar(id, { "atributo:con": null });
    expect(escritos(id, "modificador:con", "salvaguarda:con", "pv")).toEqual(["+3", "+5", "14"]);
  });

  test("o modificador fixado vale mais que o atributo fixado e não muda o atributo", () => {
    const id = criar(guerreiro);
    fixar(id, { "atributo:des": 20, "modificador:des": 1 });
    expect(escritos(id, "atributo:des", "modificador:des", "ca", "iniciativa")).toEqual(["20", "+1", "11", "+1"]);
    expect(escritos(id, "salvaguarda:des", "pericia:acrobacia")).toEqual(["+1", "+1"]);
    expect(parcelas(id, "iniciativa")).toEqual(["Modificador de Destreza, alterado à mão: +1"]);
    expect(valor(id, "modificador:des").calculado).toMatchObject({ escrito: "+5" });
    fixar(id, { "modificador:des": null });
    expect(escritos(id, "ca", "iniciativa")).toEqual(["15", "+5"]);
  });

  test("o bônus de proficiência fixado vale onde há proficiência e em dobro com especialização", async () => {
    const especialista = item("sub-raca", "expert", "Especialista", {
      raca: "dwarf",
      caracteristicas: [],
      efeitos: [{ tipo: "especializacao", pericias: ["intuicao"] }],
    });
    const id = criar(guerreiro);
    await reabrir(especialista);
    mudar(id, { subRaca: "sub-raca:expert", fixados: { proficiencia: 4 } });
    // Sabedoria 12: +1.
    expect(escritos(id, "pericia:intuicao", "pericia:religiao", "pericia:percepcao")).toEqual(["+9", "+4", "+1"]);
    expect(parcelas(id, "pericia:intuicao")).toEqual([
      "Modificador de Sabedoria: +1",
      "Bônus de proficiência (Acólito), alterado à mão: +4",
      "Especialização (Especialista), com “Bônus de proficiência” alterado à mão: +4",
    ]);
  });

  test("um Efeito cujo valor sai de um fixado também o usa, e diz isso", async () => {
    const texto = [paragrafo("Teste.")];
    const sabio = item("sub-raca", "sage", "Sábio", {
      raca: "dwarf",
      caracteristicas: [
        {
          nome: "Foco",
          texto,
          efeitos: [
            { tipo: "bonus", em: "iniciativa", valor: { de: "sab" } },
            { tipo: "recurso", chave: "focus", nome: "Foco", usos: { de: "proficiencia" }, recupera: "longo" },
          ],
        },
        { nome: "Pele Rija", texto, efeitos: [{ tipo: "formula-de-ca", base: 10, atributos: ["des", "sab"], escudo: true }] },
      ],
    });
    const id = criar(guerreiro);
    await reabrir(sabio);
    mudar(id, { subRaca: "sub-raca:sage", fixados: { "modificador:sab": 6, proficiencia: 5 } });
    expect(escritos(id, "iniciativa", "recurso:focus", "ca")).toEqual(["+8", "5", "18"]);
    expect(parcelas(id, "iniciativa")).toEqual([
      "Modificador de Destreza: +2",
      "Sábio, Foco, com “Modificador de Sabedoria” alterado à mão: +6",
    ]);
    expect(parcelas(id, "recurso:focus")).toEqual([
      "Sábio, Foco, com “Bônus de proficiência” alterado à mão: 5",
    ]);
  });
});

describe("com o cálculo incompleto", () => {
  test("fixar resolve o valor e o que depende dele, e o cálculo continua dizendo o que falta", () => {
    const id = criar({});
    expect(escritos(id, "atributo:des", "iniciativa", "ca", "pv")).toEqual(["—", "—", "—", "—"]);
    fixar(id, { "atributo:des": 16, pv: 30, proficiencia: 3, "deslocamento:caminhada": 12 });
    expect(escritos(id, "modificador:des", "ca", "iniciativa", "pv")).toEqual(["+3", "13", "+3", "30"]);
    expect(valor(id, "modificador:des").faltam).toEqual([]);
    expect(valor(id, "pv")).toMatchObject({
      faltam: [],
      ressalvas: [],
      calculado: { valor: null, escrito: "—", faltam: ["a classe", "o nível", "o valor de Constituição"] },
    });
    expect(ficha(id).estado).toMatchObject({ pvAtuais: 30, pvMaximos: 30 });
    fixar(id, { pv: null });
    expect(valor(id, "pv")).toMatchObject({ escrito: "—", calculado: null });
  });

  test("um atributo fixado não é mais pedido entre as pendências", () => {
    const id = criar({ ...guerreiro, atributos: { for: 15, des: 14 } });
    const pedidos = () => ficha(id).pendencias.filter((pendencia) => pendencia.includes("atributos"));
    fixar(id, { "atributo:con": 14, "atributo:int": 10, "atributo:sab": 12 });
    expect(pedidos()).toEqual(["Preencha os atributos: Carisma."]);
    fixar(id, { "atributo:car": 8 });
    expect(pedidos()).toEqual([]);
    fixar(id, { "atributo:int": null });
    expect(pedidos()).toEqual(["Preencha os atributos: Inteligência."]);
  });

  test("um fixado não é parcial, e o cálculo por trás dele guarda a ressalva", () => {
    const id = criar({ ...guerreiro, subRaca: null });
    fixar(id, { ca: 17 });
    expect(valor(id, "ca").ressalvas).toEqual([]);
    expect(valor(id, "ca").calculado!.ressalvas).toEqual(["Falta escolher a sub-raça."]);
  });
});

describe("fixado que não tem mais a que se aplicar", () => {
  const alado = item("sub-raca", "winged", "Alado", {
    raca: "dwarf",
    caracteristicas: [],
    efeitos: [{ tipo: "bonus", em: "deslocamento", modo: "voo", valor: 9 }],
  });

  test("aparece à parte, sem mudar o resto da Ficha, e volta a valer com o que o trouxe", async () => {
    const id = criar({ ...guerreiro, nivel: 2 });
    await reabrir(alado);
    mudar(id, { subRaca: "sub-raca:winged" });
    fixar(id, { "deslocamento:voo": 18, "recurso:action-surge": 3 });
    expect(ficha(id).fixadosSemUso).toEqual([]);
    mudar(id, { nivel: 1, subRaca: "sub-raca:hill-dwarf" });
    const esperados = [
      { chave: "deslocamento:voo", rotulo: "Deslocamento de voo", escrito: "18 m" },
      { chave: "recurso:action-surge", rotulo: "Usos de Surto de Ação", escrito: "3" },
    ];
    expect(ficha(id).fixadosSemUso).toEqual(esperados);
    expect(escritos(id, "pv", "deslocamento:caminhada")).toEqual(["14", "7,5 m"]);
    await reabrir(alado);
    expect(ficha(id).fixadosSemUso).toEqual(esperados);
    mudar(id, { nivel: 2, subRaca: "sub-raca:winged" });
    expect(ficha(id).fixadosSemUso).toEqual([]);
    expect(escritos(id, "deslocamento:voo", "recurso:action-surge")).toEqual(["18 m", "3"]);
  });

  test("pode ser retirado, e então não volta", () => {
    const id = criar({ ...guerreiro, nivel: 2, fixados: { "recurso:action-surge": 3 } });
    mudar(id, { nivel: 1 });
    expect(fixar(id, { "recurso:action-surge": null })).toEqual({ ok: true });
    expect(ficha(id).fixadosSemUso).toEqual([]);
    mudar(id, { nivel: 2 });
    expect(escritos(id, "recurso:action-surge")).toEqual(["1"]);
  });

  test("de um recurso que nem a Biblioteca tem mais, aparece a chave", async () => {
    const texto = [paragrafo("Teste.")];
    const efeito = { tipo: "recurso", chave: "blessing", nome: "Bênção", usos: 1, recupera: "longo" };
    const opcoes = [
      { chave: "a", nome: "Primeira", efeitos: [efeito] },
      { chave: "b", nome: "Segunda" },
    ];
    const escolha = { tipo: "escolha", chave: "gift", nome: "Dom", quantidade: 1, entre: { de: "opcoes", opcoes } };
    const abencoado = item("sub-raca", "blessed", "Abençoado", {
      raca: "dwarf",
      caracteristicas: [{ nome: "Dom", texto, efeitos: [escolha] }],
    });
    const id = criar(guerreiro);
    await reabrir(abencoado);
    const alvo = { origem: "sub-raca:blessed", chave: "gift", nivel: 1, vez: 1 };
    const decisoes = [{ ...alvo, opcoes: ["a"] }];
    expect(mudar(id, { subRaca: "sub-raca:blessed", decisoes, fixados: { "recurso:blessing": 4 } })).toEqual({
      ok: true,
    });
    mudar(id, { subRaca: "sub-raca:hill-dwarf" });
    expect(ficha(id).fixadosSemUso).toMatchObject([{ rotulo: "Usos de Bênção" }]);
    await reabrir();
    expect(ficha(id).fixadosSemUso).toEqual([
      { chave: "recurso:blessing", rotulo: "Usos de blessing", escrito: "4" },
    ]);
  });
});

describe("PV atuais com o máximo fixado", () => {
  test("quem está inteiro acompanha o máximo, na ida e na volta", () => {
    const id = criar(guerreiro);
    fixar(id, { pv: 30 });
    expect(ficha(id).estado).toMatchObject({ pvAtuais: 30, pvMaximos: 30 });
    expect(mensagem(regras.acoes.alterarEstado(id, { pvAtuais: 31 }))).toContain("de 0 a 30");
    fixar(id, { pv: null });
    expect(ficha(id).estado).toMatchObject({ pvAtuais: 14, pvMaximos: 14 });
  });

  test("um máximo menor limita os PV atuais, e os anotados voltam com o cálculo", () => {
    const id = criar(guerreiro);
    regras.acoes.alterarEstado(id, { pvAtuais: 12 });
    fixar(id, { pv: 5 });
    expect(ficha(id).estado).toMatchObject({ pvAtuais: 5, pvMaximos: 5 });
    fixar(id, { pv: null });
    expect(ficha(id).estado).toMatchObject({ pvAtuais: 12, pvMaximos: 14 });
  });
});

describe("resumo na barra lateral", () => {
  test("mostra o fixado, diz que foi alterado à mão e usa o fixado no que depende dele", () => {
    const id = criar(guerreiro);
    regras.acoes.alterarEstado(id, { pvAtuais: 6 });
    fixar(id, { ca: 17, pv: 20, "modificador:des": 4 });
    expect(regras.consultas.resumo(id)?.dados).toEqual([
      { rotulo: "Tipo", valor: "PC" },
      { rotulo: "CA", valor: "17 (alterado à mão)" },
      { rotulo: "PV", valor: "6 de 20 (alterado à mão)" },
      { rotulo: "Iniciativa", valor: "+4" },
    ]);
  });
});

describe("guardar", () => {
  test("a cópia de um Personagem leva os fixados, e mudar os dela não muda os dele", () => {
    const id = criar({ ...guerreiro, fixados: { ca: 17 } });
    const antes = ficha(id);
    const copia = regras.acoes.duplicarPersonagem(id);
    if (!copia.ok) throw new Error(copia.erro.mensagem);
    expect(ficha(copia.id)).toEqual(antes);
    fixar(copia.id, { ca: null, pv: 3 });
    expect(ficha(id)).toEqual(antes);
  });

  test("os fixados voltam da Lixeira e de uma cópia de segurança", async () => {
    const id = criar({ ...guerreiro, fixados: { ca: 17 } });
    const antes = ficha(id);
    regras.acoes.excluir(id);
    await reabrir();
    expect(regras.acoes.restaurar(id)).toEqual({ ok: true });
    expect(ficha(id)).toEqual(antes);
    await reabrir();
    fixar(id, { ca: null });
    await regras.acoes.salvarPendencias();
    const copias = await regras.acoes.listarCopias(PASTA);
    if (!copias.ok) throw new Error(copias.erro.mensagem);
    expect(await regras.acoes.restaurarCopia(PASTA, copias.copias[0]!.id)).toEqual({ ok: true });
    expect(ficha(id)).toEqual(antes);
  });

  async function abrirCom(conteudo: object): Promise<Resultado> {
    disco.colocar(PASTA, "personagens.json", JSON.stringify(conteudo));
    await abrir();
    return regras.acoes.abrirCampanha(PASTA);
  }

  test("só o fixado vai para o arquivo, e continua lá ao reabrir", async () => {
    const id = criar(guerreiro);
    fixar(id, { ca: 17, "modificador:des": -1 });
    const antes = ficha(id);
    await reabrir();
    expect(ficha(id)).toEqual(antes);
    expect(arquivo().versaoDoFormato).toBe(17);
    expect(arquivo().personagens[0].fichaCompleta.fixados).toEqual({ ca: 17, "modificador:des": -1 });
    fixar(id, { ca: null });
    await reabrir();
    expect(arquivo().personagens[0].fichaCompleta.fixados).toEqual({ "modificador:des": -1 });
  });

  test("uma Ficha da versão 7 abre como estava, sem nada fixado, também na Lixeira", async () => {
    const id = criar(guerreiro);
    const antes = ficha(id);
    await regras.acoes.salvarPendencias();
    const versao7 = comInventarioNaFicha(arquivo());
    versao7.versaoDoFormato = 7;
    const [personagem] = versao7.personagens;
    for (const novo of ["fixados", "inventario", "moedas", "magias"]) delete personagem.fichaCompleta[novo];
    versao7.personagens.push({ ...personagem, id: "s", fichaCompleta: null });
    const excluido = { ...personagem, id: "x", nome: "Izek" };
    versao7.lixeira = [{ excluidoEm: "2026-01-02T10:00:00.000Z", item: excluido }];
    expect(await abrirCom(versao7)).toEqual({ ok: true });
    expect(ficha(id)).toEqual(antes);
    expect(regras.consultas.personagem("s")!.fichaCompleta).toBeNull();
    expect(regras.acoes.restaurar("x")).toEqual({ ok: true });
    await reabrir();
    expect(ficha("x")).toEqual(antes);
    expect(arquivo().versaoDoFormato).toBe(17);
  });

  test.each<[string, unknown]>([
    ["sem os fixados", undefined],
    ["com os fixados em uma lista", []],
    ["com um valor que a Ficha não tem", { "atributo:sorte": 12 }],
    ["com o nome de um que não existe em objeto nenhum", { "pericia:constructor": 2 }],
    ["com um recurso sem chave", { "recurso:": 2 }],
    ["com um fixado que não é um número", { ca: "17" }],
    ["com um fixado sem valor", { ca: null }],
    ["com um atributo acima de 30", { "atributo:for": 31 }],
  ])("uma Ficha %s é dada como danificada, e o arquivo não muda", async (_caso, fixados) => {
    criar(guerreiro);
    await regras.acoes.salvarPendencias();
    const conteudo = arquivo();
    conteudo.personagens[0].fichaCompleta.fixados = fixados;
    expect(await abrirCom(conteudo)).toMatchObject({ ok: false, erro: { codigo: "arquivo-danificado" } });
    expect(disco.conteudo(PASTA, "personagens.json")).toBe(JSON.stringify(conteudo));
  });
});
