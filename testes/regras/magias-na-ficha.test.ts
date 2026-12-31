import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type { ModuloDeRegras, MudancaDaFichaCompleta, Resultado } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, paragrafo, type Objeto } from "./apoio-da-biblioteca";
import { comInventarioNaFicha, fichaCompletaDe, valoresPorChave } from "./apoio-da-ficha";
import { editar } from "./apoio-do-formulario";
import { bruxo, clerigo, magia, paladino, runico } from "./conjuradores";

const PASTA = "D:\\Mesas\\Barovia";

const luz = magia("light", "Luz", 0, ["cleric", "wizard"]);
const orientacao = magia("guidance", "Orientação", 0, ["cleric"], { concentracao: true });
const bencao = magia("bless", "Bênção", 1, ["cleric", "paladin"], { concentracao: true });
const auxilio = magia("aid", "Auxílio", 2, ["cleric", "paladin"]);
const explosao = magia("eldritch-blast", "Rajada Mística", 0, ["warlock"]);
const maldicao = magia("hex", "Maldição", 1, ["warlock"]);
const itensDeTeste = [
  clerigo, paladino, bruxo, runico, luz, orientacao, bencao, auxilio, explosao, maldicao,
];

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
  await abrir(...itensDeTeste);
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

/** O draconato soma 1 no Carisma. Sabedoria 16, +3; Carisma 14 + 1, +2; Inteligência 12, +1. */
const base: MudancaDaFichaCompleta = {
  raca: "raca:dragonborn",
  antecedente: "antecedente:acolyte",
  atributos: { for: 13, des: 10, con: 10, int: 12, sab: 16, car: 14 },
};

function criar(classe: string, nivel: number, mudanca: MudancaDaFichaCompleta = {}): string {
  const criacao = regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ireena" });
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  expect(mudar(criacao.id, { ...base, classe: `classe:${classe}`, nivel, ...mudanca })).toEqual({ ok: true });
  return criacao.id;
}

const ficha = (id: string) => fichaCompletaDe(regras, id);
const valor = (id: string, chave: string) => valoresPorChave(ficha(id))[chave]!;
const escrito = (id: string, chave: string) => valor(id, chave)?.escrito;
const parcelas = (id: string, chave: string) =>
  valor(id, chave).parcelas.map(({ origem, escrito }) => `${origem}: ${escrito}`);
/** Como "1º: 4, 2º: 2". */
const espacos = (id: string) =>
  ficha(id).conjuracao.espacos.map(({ nivel, total }) => `${nivel}º: ${total.escrito}`).join(", ");

describe("CD, ataque e espaços", () => {
  test("de um conjurador completo", () => {
    const id = criar("cleric", 1);
    // 8 + 2 de proficiência + 3 de Sabedoria.
    expect(escrito(id, "cd-de-magia:sab")).toBe("13");
    expect(parcelas(id, "cd-de-magia:sab")).toEqual([
      "Base: 8",
      "Bônus de proficiência (Clérigo): +2",
      "Modificador de Sabedoria: +3",
    ]);
    expect(escrito(id, "ataque-de-magia:sab")).toBe("+5");
    expect(espacos(id)).toBe("1º: 2");
    mudar(id, { nivel: 5 });
    expect([escrito(id, "cd-de-magia:sab"), escrito(id, "ataque-de-magia:sab")]).toEqual(["14", "+6"]);
    expect(espacos(id)).toBe("1º: 4, 2º: 3, 3º: 2");
    mudar(id, { nivel: 20 });
    expect(espacos(id)).toBe("1º: 4, 2º: 3, 3º: 3, 4º: 3, 5º: 3, 6º: 2, 7º: 2, 8º: 1, 9º: 1");
    expect(ficha(id).conjuracao.recupera).toBe("descanso longo");
  });

  test("de um meio conjurador, que só começa no 2º nível", () => {
    const id = criar("paladin", 1);
    expect(ficha(id).conjuracao).toMatchObject({ habilidades: [], espacos: [], recupera: null });
    mudar(id, { nivel: 2 });
    // 8 + 2 + 2 de Carisma.
    expect([escrito(id, "cd-de-magia:car"), escrito(id, "ataque-de-magia:car")]).toEqual(["12", "+4"]);
    expect(espacos(id)).toBe("1º: 2");
    mudar(id, { nivel: 9 });
    expect([escrito(id, "cd-de-magia:car"), espacos(id)]).toEqual(["14", "1º: 4, 2º: 3, 3º: 2"]);
    mudar(id, { nivel: 20 });
    expect(espacos(id)).toBe("1º: 4, 2º: 3, 3º: 3, 4º: 3, 5º: 2");
  });

  test("da magia de pacto: todos os espaços são do mesmo nível e voltam no descanso curto", () => {
    const id = criar("warlock", 1);
    const porNivel = [1, 2, 3, 5, 9, 11, 17].map((nivel) => {
      mudar(id, { nivel });
      return espacos(id);
    });
    expect(porNivel).toEqual(["1º: 1", "1º: 2", "2º: 2", "3º: 2", "5º: 2", "5º: 3", "5º: 4"]);
    expect(ficha(id).conjuracao.recupera).toBe("descanso curto ou longo");
    // No 17º, 8 + 6 + 2.
    expect(escrito(id, "cd-de-magia:car")).toBe("16");
  });

  test("de uma subclasse que conjura, a partir do nível dela", () => {
    const id = criar("fighter", 3);
    expect(ficha(id).conjuracao.habilidades).toEqual([]);
    mudar(id, { subclasse: "subclasse:runic-knight" });
    expect(parcelas(id, "cd-de-magia:int")).toEqual([
      "Base: 8",
      "Bônus de proficiência (Cavaleiro Rúnico): +2",
      "Modificador de Inteligência: +1",
    ]);
    expect(espacos(id)).toBe("1º: 2");
    mudar(id, { nivel: 2 });
    expect(ficha(id).conjuracao.espacos).toEqual([]);
  });

  test("sem o nível ou o atributo, diz o que falta", () => {
    const id = criar("cleric", 5, { nivel: null, atributos: { sab: null } });
    expect(valor(id, "cd-de-magia:sab")).toMatchObject({
      escrito: "—",
      faltam: ["o nível", "o valor de Sabedoria"],
    });
    expect(valor(id, "truques")).toMatchObject({ escrito: "—", faltam: ["o nível"], parcelas: [] });
    expect(valor(id, "magias-preparadas")).toMatchObject({ escrito: "—", parcelas: [] });
    expect(ficha(id).conjuracao.espacos).toEqual([]);
  });
});

describe("o que os Efeitos mudam", () => {
  /** Um antecedente que dá estes Efeitos. */
  const treino = (...efeitos: Objeto[]) =>
    item("antecedente", "training", "Treino", {
      caracteristicas: [{ nome: "Treino", texto: [paragrafo("Um texto.")] }],
      efeitos,
    });

  test("um bônus em ataques com magias soma ao ataque, não à CD, e sai da lista à parte", async () => {
    await reabrir(...itensDeTeste, treino({ tipo: "bonus", em: "ataque", com: "magias", valor: 1 }));
    const id = criar("cleric", 1, { antecedente: "antecedente:training" });
    expect(parcelas(id, "ataque-de-magia:sab")).toEqual([
      "Bônus de proficiência (Clérigo): +2",
      "Modificador de Sabedoria: +3",
      "Treino: +1",
    ]);
    expect(escrito(id, "ataque-de-magia:sab")).toBe("+6");
    expect(escrito(id, "cd-de-magia:sab")).toBe("13");
    const titulos = () => ficha(id).listas.map(({ titulo }) => titulo);
    expect(titulos()).not.toContain("Bônus em ataques e dano");
    // Sem conjurar, não há ataque de magia em que ele entre.
    mudar(id, { classe: "classe:fighter" });
    expect(titulos()).toContain("Bônus em ataques e dano");
  });

  test("um aumento de atributo e uma escolha pendente chegam à CD e ao ataque", async () => {
    await reabrir(
      ...itensDeTeste,
      treino({ tipo: "bonus", em: "atributo", atributo: "sab", valor: 2 }, {
        tipo: "escolha", chave: "focus", nome: "Foco", quantidade: 1,
        entre: { de: "opcoes", opcoes: [
          { chave: "a", nome: "Certeiro", efeitos: [{ tipo: "bonus", em: "ataque", com: "magias", valor: 1 }] },
        ] },
      }),
    );
    const id = criar("cleric", 1, { antecedente: "antecedente:training" });
    expect(escrito(id, "cd-de-magia:sab")).toBe("14");
    expect(valor(id, "cd-de-magia:sab").ressalvas).toEqual([]);
    expect(valor(id, "ataque-de-magia:sab")).toMatchObject({
      escrito: "+6",
      ressalvas: ["Falta escolher: Treino, Foco."],
    });
  });

  test("uma magia concedida com outro atributo tem a CD e o ataque dele, também em quem não conjura", async () => {
    await reabrir(
      ...itensDeTeste,
      treino(
        { tipo: "magia", magia: "light", atributo: "int", usos: "a-vontade" },
        { tipo: "magia", magia: "aid", preparada: true, nivel: 2 },
      ),
    );
    const id = criar("cleric", 1, { antecedente: "antecedente:training" });
    const habilidades = () => ficha(id).conjuracao.habilidades.map(({ atributo }) => atributo);
    expect(habilidades()).toEqual(["sab", "int"]);
    expect(parcelas(id, "cd-de-magia:int")).toEqual([
      "Base: 8",
      "Bônus de proficiência (Treino): +2",
      "Modificador de Inteligência: +1",
    ]);
    mudar(id, { classe: "classe:fighter", nivel: 2 });
    expect(habilidades()).toEqual(["int"]);
    expect(ficha(id).conjuracao).toMatchObject({ espacos: [], recupera: null });
    expect(ficha(id).magiasConcedidas.map(({ nome, origem }) => `${nome} [${origem}]`)).toEqual([
      "Luz [Treino]",
      "Auxílio [Treino]",
    ]);
  });
});

const magias = (id: string) => ficha(id).magias.grupos.flatMap(({ itens }) => itens);
const escolhida = (id: string, qual: string) => magias(id).find((outra) => outra.id === `magia:${qual}`)!;
/** Acrescenta à Ficha, uma a uma, cada magia. */
function escolher(id: string, ...quais: string[]): void {
  for (const qual of quais) expect(mudar(id, { magias: { [`magia:${qual}`]: {} } })).toEqual({ ok: true });
}
/** Como "Truques conhecidos: 1 de 3". */
const limites = (id: string) =>
  ficha(id).magias.limites.map(({ maximo, usadas }) => `${maximo.rotulo}: ${usadas} de ${maximo.escrito}`);
const pendencias = (id: string) => ficha(id).pendencias.filter((pendencia) => /: falta escolher/.test(pendencia));

describe("magias escolhidas", () => {
  test("quem prepara da lista inteira já põe a magia como preparada, e os truques ficam à parte", async () => {
    const id = criar("cleric", 1);
    escolher(id, "guidance", "light", "bless", "cure-wounds");
    const conferir = () =>
      expect(ficha(id).magias.grupos).toEqual([
        {
          titulo: "Truques",
          itens: [
            { id: "magia:light", nome: "Luz", detalhe: "Evocação", preparada: null, avisos: [] },
            { id: "magia:guidance", nome: "Orientação", detalhe: "Evocação, concentração", preparada: null, avisos: [] },
          ],
        },
        {
          titulo: "1º nível",
          itens: [
            { id: "magia:bless", nome: "Bênção", detalhe: "Evocação, concentração", preparada: true, avisos: [] },
            { id: "magia:cure-wounds", nome: "Curar Ferimentos", detalhe: "Evocação", preparada: true, avisos: [] },
          ],
        },
      ]);
    conferir();
    // Preparadas: 3 de Sabedoria + 1 do nível.
    expect(limites(id)).toEqual(["Truques conhecidos: 2 de 3", "Magias preparadas: 2 de 4"]);
    await reabrir(...itensDeTeste);
    conferir();
    // Outra no lugar, no dia seguinte: a de antes continua à mão.
    expect(mudar(id, { magias: { "magia:bless": { preparada: false } } })).toEqual({ ok: true });
    expect(escolhida(id, "bless").preparada).toBe(false);
    expect(limites(id)[1]).toBe("Magias preparadas: 1 de 4");
    expect(mudar(id, { magias: { "magia:bless": null } })).toEqual({ ok: true });
    expect(escolhida(id, "bless")).toBeUndefined();
  });

  test("quem tem um grimório prepara dele, e os dois limites são à parte", () => {
    const id = criar("wizard", 1);
    escolher(id, "fire-bolt", "magic-missile", "detect-magic");
    expect(escolhida(id, "magic-missile").preparada).toBe(false);
    expect(mudar(id, { magias: { "magia:magic-missile": { preparada: true } } })).toEqual({ ok: true });
    // Inteligência 12: 1 + 1 do nível.
    expect(limites(id)).toEqual([
      "Truques conhecidos: 1 de 3",
      "Magias no grimório: 2 de 6",
      "Magias preparadas: 1 de 2",
    ]);
  });

  test("quem só conhece magias não as prepara", () => {
    const id = criar("warlock", 3);
    escolher(id, "eldritch-blast", "hex");
    expect(limites(id)).toEqual(["Truques conhecidos: 1 de 2", "Magias conhecidas: 1 de 4"]);
    expect(escolhida(id, "hex").preparada).toBeNull();
  });

  test("o limite de preparadas diz de onde vem: o nível inteiro ou metade dele, e pelo menos 1", () => {
    const id = criar("paladin", 5);
    expect(parcelas(id, "magias-preparadas")).toEqual([
      "Paladino, metade do 5º nível: 2",
      "Modificador de Carisma: +2",
    ]);
    mudar(id, { nivel: 2, atributos: { car: 5 } });
    // Carisma 5 + 1 = 6, −2; metade de 2 é 1.
    expect(parcelas(id, "magias-preparadas")).toEqual([
      "Paladino, metade do 2º nível: 1",
      "Modificador de Carisma: −2",
      "Mínimo de 1: +2",
    ]);
    expect(escrito(id, "magias-preparadas")).toBe("1");
    mudar(id, { classe: "classe:cleric", nivel: 5 });
    expect(parcelas(id, "magias-preparadas")).toEqual(["Clérigo, 5º nível: 5", "Modificador de Sabedoria: +3"]);
  });

  test("passar do limite é avisado, sem impedir", () => {
    const id = criar("warlock", 1);
    escolher(id, "eldritch-blast", "light", "guidance", "hex", "bless", "cure-wounds", "detect-magic");
    expect(limites(id)).toEqual(["Truques conhecidos: 3 de 2", "Magias conhecidas: 4 de 2"]);
    expect(ficha(id).magias.limites.map(({ aviso }) => aviso)).toEqual([
      "Passa do limite: 1 a mais.",
      "Passa do limite: 2 a mais.",
    ]);
    mudar(id, { magias: { "magia:light": null } });
    expect(ficha(id).magias.limites[0]!.aviso).toBeNull();
  });

  test("no grimório, passar das ganhas com o nível não é erro: pode ter copiado outras", () => {
    const id = criar("wizard", 1, { fixados: { "magias-no-grimorio": 1 } });
    escolher(id, "magic-missile", "detect-magic");
    expect(ficha(id).magias.limites[1]!.aviso).toBe(
      "1 a mais que as ganhas com o nível. As copiadas de pergaminhos ou de outros grimórios não contam no limite.",
    );
  });

  test("o que falta escolher entra nas pendências; preparar, que se refaz a cada dia, não", () => {
    const id = criar("wizard", 1, { decisoes: [] });
    expect(pendencias(id)).toEqual([
      "Draconato, Ancestral Dracônico: falta escolher 1.",
      "Mago, Perícias: falta escolher 2.",
      "Mago, Truques conhecidos: falta escolher 3.",
      "Mago, Magias no grimório: falta escolher 6.",
    ]);
    escolher(id, "fire-bolt", "magic-missile");
    expect(pendencias(id).slice(2)).toEqual([
      "Mago, Truques conhecidos: falta escolher 2.",
      "Mago, Magias no grimório: falta escolher 5.",
    ]);
    const clerigo = criar("cleric", 1);
    expect(pendencias(clerigo).slice(1)).toEqual(["Clérigo, Truques conhecidos: falta escolher 3."]);
  });

  test("o que não serve é recusado, e nada muda", () => {
    const id = criar("cleric", 1);
    escolher(id, "light");
    const antes = ficha(id);
    const tentar = (magias: NonNullable<MudancaDaFichaCompleta["magias"]>) => mensagem(mudar(id, { nivel: 2, magias }));
    expect(tentar({ "magia:sumida": {} })).toBe("Este item não está mais na Biblioteca.");
    expect(tentar({ "equipamento:dagger": {} })).toBe("Só uma magia pode entrar aqui.");
    expect(tentar({ "magia:light": { preparada: true } })).toBe("Um truque não é preparado: está sempre disponível.");
    expect(tentar({ "magia:guidance": { preparada: true } })).toContain("Um truque não é preparado");
    expect(ficha(id)).toEqual(antes);
  });
});

describe("avisos de cada magia", () => {
  const avisos = (id: string, qual: string) => escolhida(id, qual).avisos;

  test("fora da lista da classe ou acima do nível dos espaços, é apontada e continua na Ficha", () => {
    const id = criar("cleric", 1);
    escolher(id, "bless", "hex", "aid", "eldritch-blast");
    expect(avisos(id, "bless")).toEqual([]);
    expect(avisos(id, "hex")).toEqual(["Não está na lista de magias de Clérigo."]);
    expect(avisos(id, "eldritch-blast")).toEqual(["Não está na lista de magias de Clérigo."]);
    expect(avisos(id, "aid")).toEqual(["O Personagem ainda não tem espaços de magia de 2º nível."]);
    mudar(id, { nivel: 3 });
    expect(avisos(id, "aid")).toEqual([]);
  });

  test("com magia de pacto, vale o nível dos espaços que ele tem", () => {
    const id = criar("warlock", 3);
    escolher(id, "hex", "misty-step", "finger-of-death");
    expect(magias(id).map(({ nome, avisos }) => [nome, avisos])).toEqual([
      ["Maldição", []],
      ["Passo Nebuloso", []],
      ["Dedo da Morte", ["O Personagem ainda não tem espaços de magia de 7º nível."]],
    ]);
  });

  test("a lista é a que a conjuração diz: a da subclasse do Guerreiro é a do Mago", () => {
    const id = criar("fighter", 3, { subclasse: "subclasse:runic-knight" });
    escolher(id, "magic-missile", "bless");
    expect(avisos(id, "magic-missile")).toEqual([]);
    expect(avisos(id, "bless")).toEqual(["Não está na lista de magias de Mago."]);
  });

  test("trocar de classe ou de nível não apaga nada, e tudo volta como estava", async () => {
    const id = criar("cleric", 3);
    escolher(id, "bless", "aid");
    mudar(id, { magias: { "magia:bless": { preparada: false } } });
    const antes = ficha(id).magias;
    expect(ficha(id).magias.aviso).toBeNull();
    mudar(id, { classe: "classe:fighter" });
    expect(magias(id).map(({ nome, preparada, avisos }) => [nome, preparada, avisos])).toEqual([
      ["Bênção", null, []],
      ["Auxílio", null, []],
    ]);
    expect(ficha(id).magias).toMatchObject({
      limites: [],
      aviso:
        "Não dá para saber se o Personagem conjura: falta escolher a subclasse. As magias escolhidas continuam guardadas.",
    });
    mudar(id, { classe: "classe:paladin", nivel: 1 });
    expect(ficha(id).magias.aviso).toBe("Paladino só começa a conjurar no 2º nível.");
    await reabrir(...itensDeTeste);
    mudar(id, { classe: "classe:cleric", nivel: 3 });
    expect(ficha(id).magias).toEqual(antes);
  });

  test("quem não conjura e não escolheu nenhuma não tem nada a mostrar", () => {
    const id = criar("fighter", 5);
    expect(ficha(id).magias).toEqual({ aviso: null, limites: [], grupos: [] });
  });

  test("a ausente da Biblioteca continua na Ficha, não entra nas contas e volta a valer", async () => {
    const id = criar("cleric", 1);
    escolher(id, "bless", "light");
    const antes = ficha(id);
    await reabrir(clerigo);
    expect(ficha(id).magias.grupos).toEqual([
      {
        titulo: "Ausentes da Biblioteca",
        itens: ["Bênção", "Luz"].map((nome) => ({
          id: nome === "Luz" ? "magia:light" : "magia:bless",
          nome: `${nome} (ausente: Pacote “Pacote de Teste”)`,
          detalhe: "",
          preparada: null,
          avisos: ["Não está na Biblioteca deste computador: não entra nas contas até voltar a ela."],
        })),
      },
    ]);
    expect(limites(id)).toEqual(["Truques conhecidos: 0 de 3", "Magias preparadas: 0 de 4"]);
    // Não se sabe se alguma é um truque: pode faltar só um.
    expect(ficha(id).pendencias).toContain("Clérigo, Truques conhecidos: falta escolher 1.");
    await reabrir(...itensDeTeste);
    expect(ficha(id)).toEqual(antes);
    await reabrir(clerigo);
    expect(mudar(id, { magias: { "magia:bless": null } })).toEqual({ ok: true });
    expect(magias(id)).toHaveLength(1);
  });

  const comDominio = item("antecedente", "domain", "Domínio", {
    caracteristicas: [{ nome: "Domínio", texto: [paragrafo("Um texto.")] }],
    efeitos: [
      { tipo: "magia", magia: "bless", preparada: true },
      { tipo: "magia", magia: "light", usos: "a-vontade" },
      { tipo: "magia", magia: "cure-wounds", usos: { quantidade: 1, recupera: "longo" } },
    ],
  });

  test("as concedidas ficam separadas, com origem e usos, e nunca contam nos limites", async () => {
    await reabrir(...itensDeTeste, comDominio);
    const id = criar("cleric", 1, { antecedente: "antecedente:domain" });
    expect(magias(id)).toEqual([]);
    expect(limites(id)).toEqual(["Truques conhecidos: 0 de 3", "Magias preparadas: 0 de 4"]);
    expect(ficha(id).magiasConcedidas).toEqual([
      { id: "magia:bless", nome: "Bênção", forma: "sempre preparada", origem: "Domínio" },
      { id: "magia:light", nome: "Luz", forma: "à vontade", origem: "Domínio" },
      {
        id: "magia:cure-wounds",
        nome: "Curar Ferimentos",
        forma: "1 uso por descanso longo sem gastar espaço",
        origem: "Domínio",
      },
    ]);
  });

  test("uma escolhida que também é concedida é apontada; a sempre preparada não ocupa o limite", async () => {
    await reabrir(...itensDeTeste, comDominio);
    const id = criar("cleric", 1, { antecedente: "antecedente:domain" });
    escolher(id, "bless", "light", "cure-wounds");
    expect(avisos(id, "bless")).toEqual(["Já está sempre preparada por Domínio, sem contar no limite de preparadas."]);
    expect(avisos(id, "light")).toEqual(["Já vem de Domínio: tê-lo duas vezes não acrescenta nada."]);
    // Um uso por dia não a prepara: vale a pena tê-la entre as preparadas.
    expect(avisos(id, "cure-wounds")).toEqual([]);
    expect(limites(id)).toEqual(["Truques conhecidos: 1 de 3", "Magias preparadas: 1 de 4"]);
    // Quem só conhece magias também não gasta uma com ela.
    mudar(id, { classe: "classe:warlock" });
    expect(limites(id)[1]).toBe("Magias conhecidas: 1 de 2");
    // Já no grimório ela está escrita como as outras.
    mudar(id, { classe: "classe:wizard" });
    expect(limites(id).slice(1)).toEqual(["Magias no grimório: 2 de 6", "Magias preparadas: 1 de 2"]);
    expect(avisos(id, "bless")).toEqual(["Já está sempre preparada por Domínio, sem contar no limite de preparadas."]);
    mudar(id, { classe: "classe:warlock" });
    expect(avisos(id, "bless")).toEqual(["Já está sempre preparada por Domínio, sem contar no limite de conhecidas."]);
    mudar(id, { classe: "classe:fighter" });
    expect(avisos(id, "bless")).toEqual(["Já está sempre preparada por Domínio."]);
  });
});

describe("procurar magias para a Ficha", () => {
  const achadas = (id: string, filtro: Parameters<typeof regras.consultas.magiasParaAFicha>[1] = {}) =>
    regras.consultas.magiasParaAFicha(id, filtro).map(({ nome }) => nome);

  test("sem filtro, as da lista da classe até o nível que ele conjura, por nível e nome", () => {
    const id = criar("cleric", 1);
    expect(regras.consultas.magiasParaAFicha(id)).toEqual([
      { id: "magia:light", nome: "Luz", detalhe: "Truque, evocação", naFicha: false },
      { id: "magia:guidance", nome: "Orientação", detalhe: "Truque, evocação, concentração", naFicha: false },
      { id: "magia:bless", nome: "Bênção", detalhe: "1º nível, evocação, concentração", naFicha: false },
      { id: "magia:cure-wounds", nome: "Curar Ferimentos", detalhe: "1º nível, evocação", naFicha: false },
      { id: "magia:detect-magic", nome: "Detectar Magia", detalhe: "1º nível, adivinhação, concentração, ritual", naFicha: false },
    ]);
    mudar(id, { nivel: 3 });
    expect(achadas(id)).toContain("Auxílio");
    escolher(id, "light");
    expect(regras.consultas.magiasParaAFicha(id)[0]).toMatchObject({ nome: "Luz", naFicha: true });
  });

  test("a busca aceita parte do nome, sem acentos, em português ou em inglês", () => {
    const id = criar("cleric", 1);
    expect(achadas(id, { busca: "bencao" })).toEqual(["Bênção"]);
    expect(achadas(id, { busca: " wounds " })).toEqual(["Curar Ferimentos"]);
    expect(achadas(id, { busca: "bola" })).toEqual([]);
  });

  test("um nível escolhido vale mesmo acima dos espaços, e dá para sair da lista da classe", () => {
    const id = criar("cleric", 1);
    expect(achadas(id, { nivel: 2 })).toEqual(["Auxílio"]);
    expect(achadas(id, { nivel: 2, deQualquerLista: true })).toEqual(["Auxílio", "Passo Nebuloso"]);
    expect(achadas(id, { deQualquerLista: true, busca: "maldicao" })).toEqual(["Maldição"]);
  });

  test("a subclasse procura na lista que ela diz, e quem não conjura, em todas", () => {
    const id = criar("fighter", 3, { subclasse: "subclasse:runic-knight" });
    expect(achadas(id)).toEqual(["Luz", "Raio de Fogo", "Detectar Magia", "Mísseis Mágicos"]);
    mudar(id, { nivel: 2 });
    expect(achadas(id, { busca: "bola de fogo" })).toEqual(["Bola de Fogo"]);
    // Ainda sem espaços, as da lista dela.
    mudar(id, { classe: "classe:paladin", nivel: 1 });
    expect(achadas(id)).toEqual(["Bênção", "Curar Ferimentos", "Detectar Magia", "Auxílio"]);
    expect(regras.consultas.magiasParaAFicha("ninguem")).toEqual([]);
  });
});

describe("Valores fixados", () => {
  test("a CD, o ataque, os espaços e os limites podem ser fixados, e o que depende deles acompanha", async () => {
    const id = criar("cleric", 1);
    const chaves = ["cd-de-magia:sab", "ataque-de-magia:sab", "espacos:1", "truques", "magias-preparadas"];
    for (const chave of chaves) {
      const antes = valor(id, chave);
      expect(mudar(id, { fixados: { [chave]: 7 } }), chave).toEqual({ ok: true });
      expect(valor(id, chave), chave).toMatchObject({ valor: 7, calculado: { escrito: antes.escrito } });
    }
    await reabrir(...itensDeTeste);
    expect(chaves.map((chave) => escrito(id, chave))).toEqual(["7", "+7", "7", "7", "7"]);
    expect(limites(id)).toEqual(["Truques conhecidos: 0 de 7", "Magias preparadas: 0 de 7"]);
    mudar(id, { fixados: Object.fromEntries(chaves.map((chave) => [chave, null])) });
    expect(escrito(id, "cd-de-magia:sab")).toBe("13");
    mudar(id, { fixados: { proficiencia: 4 } });
    expect(escrito(id, "cd-de-magia:sab")).toBe("15");
    expect(mensagem(mudar(id, { fixados: { "cd-de-magia:sab": -1 } }))).toBe(
      "“CD de magia (Sabedoria)” deve ser um número inteiro a partir de 0.",
    );
    expect(mensagem(mudar(id, { fixados: { "espacos:2": 1 } }))).toContain("não tem este valor");
  });

  test("os que ele deixou de ter ficam à parte, com o nome", () => {
    const id = criar("warlock", 1, {
      fixados: {
        "cd-de-magia:car": 15, "ataque-de-magia:car": 9, "espacos:1": 3, truques: 4, "magias-conhecidas": 6,
      },
    });
    mudar(id, { classe: "classe:fighter" });
    expect(ficha(id).fixadosSemUso.map(({ rotulo, escrito }) => `${rotulo}: ${escrito}`)).toEqual([
      "CD de magia (Carisma): 15",
      "Ataque de magia (Carisma): +9",
      "Espaços de 1º nível: 3",
      "Truques conhecidos: 4",
      "Magias conhecidas: 6",
    ]);
    mudar(id, { classe: "classe:warlock" });
    expect(ficha(id).fixadosSemUso).toEqual([]);
    expect(espacos(id)).toBe("1º: 3");
  });
});

test("a barra lateral mostra a CD, o ataque e os espaços de quem conjura", () => {
  const id = criar("cleric", 3, { fixados: { "cd-de-magia:sab": 15 } });
  const dados = () => regras.consultas.resumo(id)!.dados.map(({ rotulo, valor }) => `${rotulo}: ${valor}`);
  expect(dados().slice(-3)).toEqual([
    "CD de magia (Sabedoria): 15 (alterado à mão)",
    "Ataque de magia (Sabedoria): +5",
    "Espaços de magia: 1º nível, 4; 2º nível, 2",
  ]);
  mudar(id, { classe: "classe:fighter" });
  expect(dados().join()).not.toContain("magia");
});

describe("as magias no resto do app e no arquivo", () => {
  const arquivo = () => JSON.parse(disco.conteudo(PASTA, "personagens.json")!);
  async function abrirCom(conteudo: object): Promise<Resultado> {
    disco.colocar(PASTA, "personagens.json", JSON.stringify(conteudo));
    await abrir(...itensDeTeste);
    return regras.acoes.abrirCampanha(PASTA);
  }

  test("só as escolhas são gravadas, e a magia mostra quem a tem", async () => {
    const id = criar("cleric", 1);
    escolher(id, "light", "bless");
    await regras.acoes.salvarPendencias();
    const { magias } = arquivo().personagens[0].fichaCompleta;
    expect(magias).toEqual([
      { magia: "magia:light", preparada: false },
      { magia: "magia:bless", preparada: true },
    ]);
    expect(regras.consultas.citacoes("magia:bless")).toEqual([expect.objectContaining({ nome: "Ireena" })]);
    mudar(id, { magias: { "magia:bless": null } });
    expect(regras.consultas.citacoes("magia:bless")).toEqual([]);
  });

  test("a cópia de um Personagem leva as magias, e mudar uma não muda a outra", () => {
    const id = criar("cleric", 1);
    escolher(id, "bless");
    const copia = regras.acoes.duplicarPersonagem(id);
    if (!copia.ok) throw new Error(copia.erro.mensagem);
    expect(ficha(copia.id).magias).toEqual(ficha(id).magias);
    mudar(copia.id, { magias: { "magia:bless": null } });
    expect(magias(id)).toHaveLength(1);
  });

  test("uma Ficha da versão 9 abre sem magias e com o inventário e as moedas que tinha, também na Lixeira", async () => {
    const id = criar("cleric", 1, { fixados: { ca: 18 } });
    regras.acoes.alterarMoedas(id, { po: 15, pc: 3 });
    expect(regras.acoes.acrescentarAoInventario(id, { item: "equipamento:dagger" })).toMatchObject({ ok: true });
    // Quem já tinha algo no inventário não passa a dever o equipamento inicial.
    regras.acoes.receberEquipamentoInicial(id, "antecedente:acolyte", null);
    const antes = ficha(id);
    expect(antes.inventario.itens).toHaveLength(1);
    await regras.acoes.salvarPendencias();
    const versao9 = comInventarioNaFicha(arquivo());
    versao9.versaoDoFormato = 9;
    const [personagem] = versao9.personagens;
    delete personagem.fichaCompleta.magias;
    versao9.personagens.push({ ...personagem, id: "s", fichaCompleta: null });
    versao9.lixeira = [
      { excluidoEm: "2026-01-02T10:00:00.000Z", item: { ...personagem, id: "x", nome: "Izek" } },
    ];
    expect(await abrirCom(versao9)).toEqual({ ok: true });
    expect(ficha(id)).toEqual(antes);
    expect(regras.consultas.personagem("s")!.fichaCompleta).toBeNull();
    expect(regras.acoes.restaurar("x")).toEqual({ ok: true });
    expect(ficha("x")).toEqual(antes);
    escolher("x", "bless");
    await reabrir(...itensDeTeste);
    expect(magias("x")).toHaveLength(1);
    expect(ficha("x").inventario).toEqual(antes.inventario);
    expect(arquivo().versaoDoFormato).toBe(18);
  });

  const luzDoArquivo = { magia: "magia:light", preparada: false };
  test.each<[string, unknown]>([
    ["sem as magias", undefined],
    ["com uma magia repetida", [luzDoArquivo, luzDoArquivo]],
    ["com um item que não é magia", [{ ...luzDoArquivo, magia: "equipamento:dagger" }]],
    ["sem dizer se está preparada", [{ magia: "magia:light" }]],
  ])("uma Ficha %s é dada como danificada, e o arquivo não muda", async (_caso, magias) => {
    criar("cleric", 1);
    await regras.acoes.salvarPendencias();
    const conteudo = arquivo();
    conteudo.personagens[0].fichaCompleta.magias = magias;
    expect(await abrirCom(conteudo)).toMatchObject({ ok: false, erro: { codigo: "arquivo-danificado" } });
    expect(disco.conteudo(PASTA, "personagens.json")).toBe(JSON.stringify(conteudo));
  });
});

describe("o que não se sabe e o que muda depois", () => {
  const { conjuracao: doClerigo } = clerigo.dados as { conjuracao: Objeto };
  /** Uma ordem de Clérigo, escolhida já no 1º nível. */
  const clerigoComOrdem = item("classe", "cleric", "Clérigo", {
    ...(clerigo.dados as Objeto),
    subclasse: { nome: "Ordem", niveis: [1] },
  });
  const ordem = (dados: Objeto) =>
    item("subclasse", "order", "Ordem da Bruma", { classe: "cleric", caracteristicas: [], ...dados });
  const queDa = (...efeitos: Objeto[]) =>
    ordem({ caracteristicas: [{ nivel: 1, nome: "Dom", texto: [paragrafo("Um texto.")], efeitos }] });
  const semClerigo = itensDeTeste.filter((outro) => outro !== clerigo);
  const comOrdem = { subclasse: "subclasse:order", atributos: { sab: 10 } };
  const aviso = (id: string) => ficha(id).magias.aviso;
  const naoSeSabe = (motivo: string) =>
    `Não dá para saber se o Personagem conjura: ${motivo}. As magias escolhidas continuam guardadas.`;

  test("a conjuração da classe vale até a da subclasse começar", async () => {
    const vazios = [[], []];
    const daOrdem = {
      ...doClerigo,
      atributo: "int",
      espacos: [...vazios, ...Array.from({ length: 18 }, () => [1])],
      truques: [0, 0, ...Array.from({ length: 18 }, () => 1)],
    };
    await reabrir(...semClerigo, clerigoComOrdem, ordem({ conjuracao: daOrdem }));
    const id = criar("cleric", 1, { subclasse: "subclasse:order" });
    expect(espacos(id)).toBe("1º: 2");
    expect(escrito(id, "cd-de-magia:sab")).toBe("13");
    expect(aviso(id)).toBeNull();
    mudar(id, { nivel: 3 });
    expect(espacos(id)).toBe("1º: 1");
    expect(ficha(id).conjuracao.habilidades.map(({ atributo }) => atributo)).toEqual(["int"]);
  });

  test("só diz que ele não conjura quando a classe, a subclasse e o nível são conhecidos", async () => {
    const id = criar("fighter", 3, { subclasse: "subclasse:champion" });
    escolher(id, "bless");
    expect(aviso(id)).toBe(
      "O Personagem não conjura com a classe e o nível de agora. As magias escolhidas continuam guardadas.",
    );
    mudar(id, { nivel: null });
    expect(aviso(id)).toBe(naoSeSabe("falta escolher o nível"));
    mudar(id, { nivel: 3, subclasse: "subclasse:runic-knight" });
    expect(aviso(id)).toBeNull();
    await reabrir(bencao);
    expect(aviso(id)).toBe(naoSeSabe("a subclasse escolhida não está na Biblioteca"));
    await reabrir(...itensDeTeste);
    mudar(id, { classe: "classe:cleric" });
    await reabrir(bencao);
    expect(aviso(id)).toBe(naoSeSabe("a classe escolhida não está na Biblioteca"));
    mudar(id, { classe: null });
    expect(aviso(id)).toBe(naoSeSabe("falta escolher a classe"));
  });

  test("com a subclasse por escolher ou ausente, os limites e os espaços são parciais e o aviso o diz", async () => {
    const dom = queDa({ tipo: "magia", magia: "bless", preparada: true });
    await reabrir(...semClerigo, clerigoComOrdem, dom);
    const id = criar("cleric", 1, comOrdem);
    escolher(id, "bless", "cure-wounds");
    const preparadas = () => ficha(id).magias.limites[1]!;
    expect(preparadas()).toMatchObject({ usadas: 1, aviso: null });
    expect(valor(id, "espacos:1").ressalvas).toEqual([]);
    await reabrir(...semClerigo, clerigoComOrdem);
    expect(preparadas().aviso).toBe("Passa do limite: 1 a mais. O que falta na Ficha pode mudar esta conta.");
    for (const chave of ["truques", "espacos:1"]) {
      expect(valor(id, chave).ressalvas, chave).toEqual(["A subclasse escolhida não está na Biblioteca."]);
    }
  });

  test("a que está sempre preparada não recebe avisos da classe nem pode ser despreparada", async () => {
    const dadas = ["hex", "aid"].map((qual) => ({ tipo: "magia", magia: qual, preparada: true }));
    await reabrir(...semClerigo, clerigoComOrdem, queDa(...dadas));
    const id = criar("cleric", 1, comOrdem);
    escolher(id, "hex", "aid");
    for (const qual of ["hex", "aid"]) {
      expect(escolhida(id, qual), qual).toMatchObject({
        preparada: null,
        avisos: ["Já está sempre preparada por Ordem da Bruma, Dom, sem contar no limite de preparadas."],
      });
    }
  });

  test("a acrescentada sem a classe na Biblioteca volta preparada, como as outras", async () => {
    const id = criar("cleric", 1);
    escolher(id, "bless");
    await reabrir(...semClerigo);
    escolher(id, "cure-wounds");
    await reabrir(...itensDeTeste);
    expect(magias(id).map(({ preparada }) => preparada)).toEqual([true, true]);
  });

  test("o limite fixado do grimório não vira o de conhecidas ao trocar de classe", () => {
    const id = criar("wizard", 1, { fixados: { "magias-no-grimorio": 9 } });
    expect(limites(id)[1]).toBe("Magias no grimório: 0 de 9");
    mudar(id, { classe: "classe:warlock" });
    expect(limites(id)[1]).toBe("Magias conhecidas: 0 de 2");
    expect(ficha(id).fixadosSemUso.map(({ rotulo }) => rotulo)).toEqual(["Magias no grimório"]);
  });
});

describe("uma classe que traz magias de outros livros para a lista dela", () => {
  /** De um livro novo: as magias dos outros não dizem que são dela. */
  const artesao = item("classe", "tinker", "Artesão", {
    ...(clerigo.dados as Objeto),
    conjuracao: { ...(clerigo.dados as { conjuracao: Objeto }).conjuracao, lista: "tinker" },
    caracteristicas: [
      {
        nome: "Conjuração",
        nivel: 1,
        texto: [paragrafo("Um texto.")],
        efeitos: [{ tipo: "lista-de-magias", magias: ["aid", "light", "uma-que-ninguem-tem"] }],
      },
    ],
  });
  const faisca = magia("spark", "Faísca", 1, ["tinker"]);
  const comArtesao = [...itensDeTeste, artesao, faisca];

  test("a Ficha oferece as que dizem que são dela e as que ela traz, sem avisos", async () => {
    await reabrir(...comArtesao);
    const id = criar("tinker", 3);
    expect(regras.consultas.magiasParaAFicha(id).map(({ nome }) => nome)).toEqual(["Luz", "Faísca", "Auxílio"]);
    escolher(id, "light", "spark", "aid", "bless");
    expect(magias(id).map(({ nome, avisos }) => [nome, avisos])).toEqual([
      ["Luz", []],
      ["Bênção", ["Não está na lista de magias de Artesão."]],
      ["Faísca", []],
      ["Auxílio", []],
    ]);
  });

  test("são da lista dela também na escolha de outro item e no que a Biblioteca diz da magia", async () => {
    const aprendiz = item("antecedente", "apprentice", "Aprendiz de Artesão", {
      caracteristicas: [],
      efeitos: [
        {
          tipo: "escolha",
          chave: "trick",
          nome: "Truque",
          quantidade: 1,
          entre: { de: "magias", classe: "tinker", nivelDaMagia: 0, usos: "a-vontade" },
        },
      ],
    });
    await reabrir(...comArtesao, aprendiz);
    const id = criar("cleric", 1, { antecedente: "antecedente:apprentice" });
    const truque = ficha(id).decisoes.find(({ nome }) => nome === "Truque")!;
    const oferecidos = regras.consultas.opcoesDaFichaCompleta(id)!.decisoes[truque.id]![0]!;
    expect(oferecidos).toEqual([{ valor: "magia:light", rotulo: "Luz" }]);

    expect(regras.consultas.itemDaBiblioteca("magia:light")!.dados.at(-1)).toEqual({
      rotulo: "Classes",
      valor: "Clérigo, Mago, Artesão",
    });
  });

  test("uma de Conteúdo próprio continua como o Mestre a escreveu", async () => {
    await reabrir(...itensDeTeste);
    const copia = regras.acoes.duplicarNaBiblioteca("magia:light");
    if (!copia.ok) throw new Error(copia.erro.mensagem);
    const escrita = regras.consultas.rascunhoDoItem(copia.id)!;
    const chave = copia.id.replace("magia:", "");
    const outra = regras.acoes.duplicarNaBiblioteca("classe:cleric");
    if (!outra.ok) throw new Error(outra.erro.mensagem);
    editar(regras, outra.id, (rascunho) => ({
      ...rascunho,
      dados: { ...(rascunho.dados as Objeto), efeitos: [{ tipo: "lista-de-magias", magias: [chave] }] },
    }));
    const { nome } = regras.consultas.itemDaBiblioteca(outra.id)!;
    expect(regras.consultas.itemDaBiblioteca(copia.id)!.dados.at(-1)!.valor).toBe(`Clérigo, Mago, ${nome}`);
    expect(regras.consultas.rascunhoDoItem(copia.id)).toEqual(escrita);
  });
});

test("as que um Efeito acrescenta à lista só contam para quem o tem, na classe com que conjura", async () => {
  const listaMaior = item("caracteristica-opcional", "longer-list", "Lista Maior", {
    classes: ["cleric"],
    efeitos: [
      { tipo: "lista-de-magias", magias: ["hex"] },
      { tipo: "lista-de-magias", nivel: 3, magias: ["misty-step"] },
    ],
  });
  await reabrir(...itensDeTeste, listaMaior);
  const [id, outro] = [criar("cleric", 1), criar("cleric", 3)];
  const oferecidas = (de: string) => regras.consultas.magiasParaAFicha(de).map(({ nome }) => nome);
  const doClerigo = oferecidas(id);
  expect(doClerigo).not.toContain("Maldição");
  for (const qual of [id, outro]) escolher(qual, "hex");
  const ligar = (ligada: boolean) =>
    expect(mudar(id, { caracteristicasOpcionais: { "caracteristica-opcional:longer-list": ligada } })).toEqual({ ok: true });
  const avisos = (de: string) => escolhida(de, "hex").avisos;

  ligar(true);
  expect(oferecidas(id)).toEqual([...doClerigo, "Maldição"]);
  expect([avisos(id), avisos(outro)]).toEqual([[], ["Não está na lista de magias de Clérigo."]]);
  mudar(id, { nivel: 3 });
  expect(oferecidas(id)).toContain("Passo Nebuloso");
  expect(oferecidas(outro)).not.toContain("Passo Nebuloso");
  mudar(id, { nivel: 1 });
  ligar(false);
  expect(oferecidas(id)).toEqual(doClerigo);
  expect(avisos(id)).toEqual(["Não está na lista de magias de Clérigo."]);
});
