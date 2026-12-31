import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import {
  camposVisiveis,
  type Campo,
  type ModuloDeRegras,
  type MudancaDaFichaCompleta,
  type Resultado,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, paragrafo, type Objeto } from "./apoio-da-biblioteca";
import { comInventarioNaFicha, fichaCompletaDe, valoresPorChave } from "./apoio-da-ficha";
import { cadastrado, editar } from "./apoio-do-formulario";

const PASTA = "D:\\Mesas\\Barovia";

const bonus = (em: string, valor: unknown, outros: Objeto = {}) => ({ tipo: "bonus", em, valor, ...outros });
const escolha = (chave: string, nome: string, entre: Objeto, outros: Objeto = {}) => ({
  tipo: "escolha",
  chave,
  nome,
  quantidade: 1,
  entre,
  ...outros,
});
const caracteristica = (nome: string, nivel: number, ...efeitos: Objeto[]) => ({
  nome,
  nivel,
  texto: [paragrafo(`O texto de ${nome}.`)],
  ...(efeitos.length > 0 && { efeitos }),
});
const opcional = (chave: string, nome: string, dados: Objeto) =>
  item("caracteristica-opcional", chave, nome, dados);

const posturas = (...opcoes: Objeto[]) => ({
  de: "opcoes",
  opcoes: [{ chave: "calm", nome: "Calma" }, ...opcoes],
});
const alerta = { chave: "alert", nome: "Alerta", efeitos: [bonus("iniciativa", 2)] };

/** Uma classe inventada, com uma escolha que volta no 5º nível e uma subclasse com outra de mesma chave. */
const vigia = item("classe", "watcher", "Vigia", {
  dadoDeVida: 10,
  subclasse: { nome: "Posto", niveis: [3] },
  caracteristicas: [
    caracteristica("Postura", 1, escolha("stance", "Postura", posturas(alerta))),
    caracteristica("Segunda Postura", 5, escolha("stance-5", "Outra postura", { de: "escolha", escolha: "stance" })),
    caracteristica("Ronda", 2, bonus("deslocamento", 3, { modo: "caminhada" })),
  ],
});
const farol = item("subclasse", "lighthouse", "Farol", {
  classe: "watcher",
  caracteristicas: [caracteristica("Postura do Farol", 3, escolha("stance", "Postura do Farol", posturas()))],
});
const tecela = item("classe", "weaver", "Tecelã", {
  dadoDeVida: 6,
  caracteristicas: [caracteristica("Postura", 1, escolha("stance", "Postura", posturas()))],
});
const doPrimeiroLivro = [vigia, farol, tecela];

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

/** O segundo livro só acrescenta ao primeiro. */
async function abrir(...doSegundo: Objeto[]): Promise<void> {
  const pacotes = [
    srd,
    pacote("primeiro", "Primeiro Livro", "2014-08-19", doPrimeiroLivro),
    pacote("segundo", "Segundo Livro", "2020-11-17", doSegundo),
  ];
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

/** Salva e reabre a Campanha em outro uso do app, com estes itens no segundo livro. */
async function reabrir(...doSegundo: Objeto[]): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  await abrir(...doSegundo);
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
}

const mudar = (id: string, mudanca: MudancaDaFichaCompleta): Resultado =>
  regras.acoes.alterarFichaCompleta(id, mudanca);
const mensagem = (resultado: Resultado) => (resultado.ok ? "" : resultado.erro.mensagem);

function criar(classe: string, nivel: number, mudanca: MudancaDaFichaCompleta = {}): string {
  const criacao = regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ismark" });
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  const atributos = { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 };
  const inteira = { raca: "raca:dragonborn", classe: `classe:${classe}`, nivel, atributos, ...mudanca };
  expect(mudar(criacao.id, inteira)).toEqual({ ok: true });
  return criacao.id;
}

const arquivo = () => JSON.parse(disco.conteudo(PASTA, "personagens.json")!);
const ficha = (id: string) => fichaCompletaDe(regras, id);
const valor = (id: string, chave: string) => valoresPorChave(ficha(id))[chave]!;

function decisao(id: string, chave: string, origem?: string) {
  const achadas = ficha(id).decisoes.filter(
    ({ alvo }) => alvo.chave === chave && (origem === undefined || alvo.origem === origem),
  );
  if (achadas.length !== 1) throw new Error(`${achadas.length} escolhas "${chave}"`);
  return achadas[0]!;
}
const escolher = (id: string, chave: string, opcoes: (string | null)[], origem?: string): Resultado =>
  mudar(id, { decisoes: [{ ...decisao(id, chave, origem).alvo, opcoes }] });
function decidir(id: string, chave: string, opcoes: (string | null)[], origem?: string): void {
  expect(escolher(id, chave, opcoes, origem)).toEqual({ ok: true });
}
/** Os rótulos oferecidos no primeiro lugar de uma escolha. */
const oferecidas = (id: string, chave: string, origem?: string) =>
  regras.consultas
    .opcoesDaFichaCompleta(id)!
    .decisoes[decisao(id, chave, origem).id]![0]!.map(({ rotulo }) => rotulo);

const agucada = opcional("keen", "Aguçada", {
  classes: ["watcher"],
  escolha: "stance",
  efeitos: [bonus("iniciativa", 5)],
});

describe("uma opção a mais na escolha de um item de outro Pacote", () => {
  test("aparece com as do item, vale com os Efeitos e o texto dela e é salva", async () => {
    await reabrir(agucada);
    const id = criar("watcher", 1);
    expect(oferecidas(id, "stance")).toEqual(["Calma", "Alerta", "Aguçada"]);
    decidir(id, "stance", ["caracteristica-opcional:keen"]);
    expect(valor(id, "iniciativa").parcelas.map(({ origem, escrito }) => `${origem}: ${escrito}`)).toEqual([
      "Modificador de Destreza: +0",
      "Vigia, Postura, Aguçada: +5",
    ]);
    expect(decisao(id, "stance")).toMatchObject({ lugares: [{ nome: "Aguçada" }], faltam: 0, avisos: [] });
    const doVigia = ficha(id).caracteristicas.find(({ titulo }) => titulo === "Vigia")!;
    expect(doVigia.itens).toContainEqual({ nome: "Postura: Aguçada", texto: [paragrafo("Um texto.")] });
    await reabrir(agucada);
    expect(valor(id, "iniciativa").escrito).toBe("+5");
  });

  test("só entra na escolha das classes que ela diz, e na de outro nível que usa as mesmas opções", async () => {
    await reabrir(agucada);
    expect(oferecidas(criar("weaver", 1), "stance")).toEqual(["Calma"]);
    const id = criar("watcher", 5, { subclasse: "subclasse:lighthouse" });
    // A subclasse tem uma escolha de mesma chave, que não é a da classe.
    expect(oferecidas(id, "stance", "subclasse:lighthouse")).toEqual(["Calma"]);
    expect(oferecidas(id, "stance-5")).toEqual(["Calma", "Alerta", "Aguçada"]);
    decidir(id, "stance", ["caracteristica-opcional:keen"], "classe:watcher");
    expect(oferecidas(id, "stance-5")).toEqual(["Calma", "Alerta"]);
    expect(escolher(id, "stance", ["caracteristica-opcional:keen"], "subclasse:lighthouse")).toMatchObject({
      ok: false,
      erro: { mensagem: "A opção escolhida não está entre as opções de “Postura do Farol”." },
    });
  });

  test("pode ser da escolha de uma subclasse, sem ir para a de mesma chave da classe", async () => {
    await reabrir(opcional("beam", "Facho", { subclasses: ["lighthouse"], escolha: "stance" }));
    const id = criar("watcher", 3, { subclasse: "subclasse:lighthouse" });
    expect(oferecidas(id, "stance", "subclasse:lighthouse")).toEqual(["Calma", "Facho"]);
    expect(oferecidas(id, "stance", "classe:watcher")).toEqual(["Calma", "Alerta"]);
  });

  const estudiosa = opcional("scholar", "Estudiosa", {
    classes: ["watcher"],
    escolha: "stance",
    efeitos: [
      escolha("study", "Estudo", { de: "pericias", pericias: ["arcanismo", "historia"], efeito: "proficiencia" }),
    ],
  });

  test("pode ter escolhas dela, que somem com a opção e voltam com ela", async () => {
    await reabrir(agucada, estudiosa);
    const id = criar("watcher", 5);
    expect(valor(id, "pericia:historia").ressalvas).toContain("Falta escolher: Vigia, Segunda Postura.");
    decidir(id, "stance-5", ["caracteristica-opcional:scholar"]);
    expect(decisao(id, "study")).toMatchObject({
      alvo: { origem: "caracteristica-opcional:scholar", nivel: 5 },
      origem: "Vigia, Segunda Postura, Estudo",
      faltam: 1,
    });
    decidir(id, "study", ["historia"]);
    expect(valor(id, "pericia:historia").escrito).toBe("+3");
    decidir(id, "stance-5", ["caracteristica-opcional:keen"]);
    expect(valor(id, "pericia:historia").escrito).toBe("+0");
    expect(ficha(id).decisoesSemUso).toEqual([]);
    decidir(id, "stance-5", ["caracteristica-opcional:scholar"]);
    await reabrir(agucada, estudiosa);
    expect(valor(id, "pericia:historia").escrito).toBe("+3");
    expect(ficha(id).decisoesSemUso).toEqual([]);
  });

  test("sem o Pacote dela, não conta nem falta, e volta a valer com ele", async () => {
    await reabrir(estudiosa);
    const id = criar("watcher", 1);
    decidir(id, "stance", ["caracteristica-opcional:scholar"]);
    decidir(id, "study", ["historia"]);
    const antes = ficha(id);
    expect(regras.consultas.citacoes("caracteristica-opcional:scholar")).toMatchObject([{ id }]);
    await reabrir();
    expect(valor(id, "pericia:historia").escrito).toBe("+0");
    expect(ficha(id).ausentes).toEqual([
      expect.stringMatching(/^A opção escolhida não está .*Estudiosa \(ausente: Pacote “Segundo Livro”\)/),
    ]);
    expect(decisao(id, "stance")).toMatchObject({ faltam: 0, avisos: [] });
    expect(oferecidas(id, "stance")).toEqual(["Estudiosa (ausente: Pacote “Segundo Livro”)", "Calma", "Alerta"]);
    await reabrir(estudiosa);
    expect(ficha(id)).toEqual(antes);
  });
});

describe("o que uma escolha por fazer ainda pode mudar", () => {
  const facho = opcional("beam", "Facho", {
    subclasses: ["lighthouse"],
    escolha: "stance",
    efeitos: [bonus("deslocamento", 3, { modo: "caminhada" })],
  });
  /** Uma opção que traz outra escolha, com as opções de uma terceira. */
  const dupla = (entre: Objeto) =>
    opcional("double", "Dupla", {
      classes: ["watcher"],
      escolha: "stance",
      efeitos: [escolha("double", "A outra", { de: "escolha", escolha: "stance", ...entre })],
    });
  const falta = "Falta escolher: Vigia, Postura.";
  const marcados = (id: string) =>
    ["iniciativa", "deslocamento:caminhada", "ca"].filter((chave) => valor(id, chave).ressalvas.includes(falta));

  test("é só o que as opções dão, também as que vêm de outra escolha", async () => {
    await reabrir(facho);
    const id = criar("watcher", 1);
    expect(marcados(id)).toEqual(["iniciativa"]);
    await reabrir(facho, dupla({ subclasse: "lighthouse" }));
    expect(marcados(id)).toEqual(["iniciativa", "deslocamento:caminhada"]);
  });

  test("uma opção que traz de novo a mesma escolha não trava a Ficha", async () => {
    await reabrir(dupla({ classe: "watcher" }));
    expect(marcados(criar("watcher", 1))).toEqual(["iniciativa"]);
  });

  test("de uma opção que não está na Biblioteca não se sabe, e pode ser qualquer valor", async () => {
    await reabrir(facho, agucada);
    const id = criar("watcher", 1);
    decidir(id, "stance", ["caracteristica-opcional:keen"]);
    await reabrir(facho);
    expect(valor(id, "ca").ressalvas).toEqual(["A opção escolhida não está na Biblioteca."]);
  });
});

test("na criação guiada, a escolha que ela traz fica no passo da classe", async () => {
  const treino = escolha("drill", "Treino", posturas(alerta));
  await reabrir(opcional("drill", "Treino Duro", { classes: ["watcher"], efeitos: [treino] }));
  const id = criar("watcher", 1);
  const daClasse = () => ficha(id).passos.find(({ passo }) => passo === "classe")!;
  expect(daClasse().pendencias).toEqual(["Vigia, Postura: falta escolher 1."]);
  expect(ligar(id, "drill")).toEqual({ ok: true });
  expect(daClasse().pendencias).toEqual([
    "Vigia, Postura: falta escolher 1.",
    "Treino Duro, Treino: falta escolher 1.",
  ]);
  expect(daClasse().decisoes.map(({ nome }) => nome)).toEqual(["Postura", "Treino"]);
});

const ligar = (id: string, chave: string, ligada = true): Resultado =>
  mudar(id, { caracteristicasOpcionais: { [`caracteristica-opcional:${chave}`]: ligada } });
/** Como "Passo Leve: ligada". */
const situacoes = (id: string) =>
  ficha(id).caracteristicasOpcionais.map(({ nome, ligada }) => `${nome}: ${ligada ? "ligada" : "desligada"}`);
const textos = (id: string) =>
  Object.fromEntries(ficha(id).caracteristicas.map(({ titulo, itens }) => [titulo, itens.map(({ nome }) => nome)]));

const passoLeve = opcional("light-step", "Passo Leve", {
  classes: ["watcher"],
  efeitos: [bonus("iniciativa", 3), bonus("iniciativa", 1, { nivel: 4 })],
});

describe("uma que o Mestre liga no Personagem", () => {
  test("aparece desligada, sem ser pendência, e só conta enquanto ligada", async () => {
    await reabrir(agucada, passoLeve);
    const id = criar("watcher", 1);
    const antes = ficha(id);
    expect(situacoes(id)).toEqual(["Passo Leve: desligada"]);
    expect(antes.pendencias.join()).not.toContain("Passo Leve");
    expect(textos(id).Opcionais).toBeUndefined();

    expect(ligar(id, "light-step")).toEqual({ ok: true });
    expect(situacoes(id)).toEqual(["Passo Leve: ligada"]);
    expect(valor(id, "iniciativa").parcelas.at(-1)).toMatchObject({ origem: "Passo Leve", escrito: "+3" });
    expect(textos(id).Opcionais).toEqual(["Passo Leve"]);
    mudar(id, { nivel: 4 });
    expect(valor(id, "iniciativa").escrito).toBe("+4");
    await reabrir(agucada, passoLeve);
    expect(valor(id, "iniciativa").escrito).toBe("+4");

    mudar(id, { nivel: 1 });
    expect(ligar(id, "light-step", false)).toEqual({ ok: true });
    expect(ficha(id)).toEqual(antes);
  });

  const olhosDeCoruja = opcional("owl-eyes", "Olhos de Coruja", {
    subclasses: ["lighthouse"],
    nivel: 7,
    efeitos: [bonus("iniciativa", 2)],
  });

  test("só a partir do nível dela, na classe ou na subclasse que ela diz, e volta com eles", async () => {
    await reabrir(passoLeve, olhosDeCoruja);
    expect(situacoes(criar("weaver", 20))).toEqual([]);
    const id = criar("watcher", 7);
    expect(situacoes(id)).toEqual(["Passo Leve: desligada"]);
    mudar(id, { subclasse: "subclasse:lighthouse" });
    expect(situacoes(id)).toEqual(["Passo Leve: desligada", "Olhos de Coruja: desligada"]);
    ligar(id, "owl-eyes");
    expect(valor(id, "iniciativa").escrito).toBe("+2");
    mudar(id, { nivel: 6 });
    expect([situacoes(id), valor(id, "iniciativa").escrito]).toEqual([["Passo Leve: desligada"], "+0"]);
    mudar(id, { nivel: 7, classe: "classe:weaver" });
    expect([situacoes(id), valor(id, "iniciativa").escrito]).toEqual([[], "+0"]);
    mudar(id, { classe: "classe:watcher" });
    expect(valor(id, "iniciativa").escrito).toBe("+2");
  });

  test("pode tomar o lugar de outras, que voltam quando ela é desligada", async () => {
    const rondaVeloz = opcional("swift-round", "Ronda Veloz", {
      classes: ["watcher"],
      nivel: 2,
      substitui: ["Ronda", "Uma que a classe não tem"],
      efeitos: [bonus("deslocamento", 6, { modo: "caminhada" })],
    });
    await reabrir(rondaVeloz);
    const id = criar("watcher", 2);
    const antes = ficha(id);
    // O Mestre lê o que ela faz antes de decidir.
    expect(antes.caracteristicasOpcionais).toEqual([
      {
        id: "caracteristica-opcional:swift-round",
        nome: "Ronda Veloz",
        nivel: 2,
        ligada: false,
        substitui: ["Ronda"],
        texto: [paragrafo("Um texto.")],
      },
    ]);
    expect([valor(id, "deslocamento:caminhada").escrito, textos(id).Vigia]).toEqual(["12 m", ["Postura", "Ronda"]]);
    ligar(id, "swift-round");
    expect([valor(id, "deslocamento:caminhada").escrito, textos(id).Vigia]).toEqual(["15 m", ["Postura"]]);
    ligar(id, "swift-round", false);
    expect(ficha(id)).toEqual(antes);
  });

  test("a escolha de uma substituída não é pendência e espera por ela, sem tirar as opções de outra", async () => {
    await reabrir(
      opcional("eager", "Prontidão", { classes: ["watcher"], substitui: ["Postura", "Postura do Farol"] }),
    );
    const id = criar("watcher", 5, { subclasse: "subclasse:lighthouse" });
    decidir(id, "stance", ["alert"], "classe:watcher");
    const antes = ficha(id);
    const daClasse = () =>
      ficha(id).decisoes.filter(({ alvo }) => !alvo.origem.startsWith("raca:")).map(({ nome }) => nome);
    expect(daClasse()).toEqual(["Postura", "Outra postura", "Postura do Farol"]);
    ligar(id, "eager");
    expect(daClasse()).toEqual(["Outra postura"]);
    expect(ficha(id).pendencias.join()).not.toContain("Postura do Farol");
    expect(ficha(id).decisoesSemUso).toEqual([]);
    expect(valor(id, "iniciativa").escrito).toBe("+0");
    expect(oferecidas(id, "stance-5")).toEqual(["Calma", "Alerta"]);
    ligar(id, "eager", false);
    expect(ficha(id)).toEqual(antes);
  });

  test("a escolha dentro dela é do nível dela, e a que o item não pede mais é apontada", async () => {
    const treinada = (chave: string) =>
      opcional("drilled", "Treinada", {
        classes: ["watcher"],
        nivel: 2,
        efeitos: [escolha(chave, "Treino", { de: "pericias", efeito: "proficiencia" })],
      });
    await reabrir(treinada("drill"));
    const id = criar("watcher", 3);
    ligar(id, "drilled");
    expect(decisao(id, "drill")).toMatchObject({ alvo: { nivel: 2 }, origem: "Treinada, Treino", faltam: 1 });
    expect(ficha(id).pendencias).toContain("Treinada, Treino: falta escolher 1.");
    decidir(id, "drill", ["acrobacia"]);
    expect(valor(id, "pericia:acrobacia").escrito).toBe("+2");
    expect(ficha(id).decisoesSemUso).toEqual([]);
    await reabrir(treinada("drill-2"));
    expect(ficha(id).decisoesSemUso).toMatchObject([
      { rotulo: "Treinada, uma escolha que não existe mais (2º nível)", escrito: "Acrobacia" },
    ]);
    ligar(id, "drilled", false);
    expect(ficha(id).decisoesSemUso).toEqual([]);
  });

  test("o Valor fixado de um recurso dela fica guardado, com o nome dele, enquanto ela está desligada", async () => {
    const folego = { tipo: "recurso", chave: "breath", nome: "Fôlego", usos: 1, recupera: "curto" };
    await reabrir(opcional("deep-breath", "Respiração Funda", { classes: ["watcher"], efeitos: [folego] }));
    const id = criar("watcher", 1);
    ligar(id, "deep-breath");
    expect(mudar(id, { fixados: { "recurso:breath": 3 } })).toEqual({ ok: true });
    ligar(id, "deep-breath", false);
    expect(ficha(id).fixadosSemUso).toEqual([
      { chave: "recurso:breath", rotulo: "Usos de Fôlego", escrito: "3" },
    ]);
    ligar(id, "deep-breath");
    expect(valor(id, "recurso:breath").escrito).toBe("3");
  });

  test("só liga a que a Ficha oferece", async () => {
    await reabrir(agucada, passoLeve, olhosDeCoruja);
    const id = criar("watcher", 6, { subclasse: "subclasse:lighthouse" });
    const antes = ficha(id);
    const outra = criar("weaver", 1);
    const recusadas = [ligar(id, "nenhuma"), ligar(id, "keen"), ligar(id, "owl-eyes"), ligar(outra, "light-step")];
    expect(recusadas.map(mensagem)).toEqual([
      "Este item não está mais na Biblioteca.",
      "“Aguçada” é uma opção de uma escolha: escolha-a nela.",
      "“Olhos de Coruja” só pode ser ligada a partir do 7º nível.",
      "“Passo Leve” não é da classe nem da subclasse deste Personagem.",
    ]);
    expect(ficha(id)).toEqual(antes);
    // Junto com o nível e a classe que a oferecem, pode.
    const mudanca = { nivel: 7, caracteristicasOpcionais: { "caracteristica-opcional:owl-eyes": true } };
    expect(mudar(id, mudanca)).toEqual({ ok: true });
    expect(valor(id, "iniciativa").escrito).toBe("+2");
  });

  test("sem o Pacote dela, continua à vista para ser desligada, e volta a valer com ele", async () => {
    await reabrir(passoLeve);
    const id = criar("watcher", 1);
    ligar(id, "light-step");
    const antes = ficha(id);
    expect(regras.consultas.citacoes("caracteristica-opcional:light-step")).toMatchObject([{ id }]);
    await reabrir();
    expect(valor(id, "iniciativa").escrito).toBe("+0");
    expect(situacoes(id)).toEqual(["Passo Leve (ausente: Pacote “Segundo Livro”): ligada"]);
    expect(ficha(id).ausentes).toEqual([
      expect.stringMatching(/^A característica opcional ligada não está .*: Passo Leve \(ausente: /),
    ]);
    await reabrir(passoLeve);
    expect(ficha(id)).toEqual(antes);
    await reabrir();
    expect(ligar(id, "light-step", false)).toEqual({ ok: true });
    expect([situacoes(id), ficha(id).ausentes]).toEqual([[], []]);
  });

  test("uma Ficha da versão 14 abre com o que tinha e nada ligado, também na Lixeira", async () => {
    await reabrir(passoLeve);
    const id = criar("watcher", 1);
    expect(regras.acoes.subirDeNivel(id, { pv: 9 })).toEqual({ ok: true });
    const antes = ficha(id);
    await regras.acoes.salvarPendencias();
    const versao14 = comInventarioNaFicha(arquivo());
    versao14.versaoDoFormato = 14;
    const [personagem] = versao14.personagens;
    delete personagem.fichaCompleta.caracteristicasOpcionais;
    versao14.personagens.push({ ...personagem, id: "s", fichaCompleta: null });
    versao14.lixeira = [{ excluidoEm: "2026-01-02T10:00:00.000Z", item: { ...personagem, id: "x" } }];
    disco.colocar(PASTA, "personagens.json", JSON.stringify(versao14));
    await abrir(passoLeve);
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
    expect(ficha(id)).toEqual(antes);
    expect(regras.consultas.personagem("s")!.fichaCompleta).toBeNull();
    expect(regras.acoes.restaurar("x")).toEqual({ ok: true });
    expect(ficha("x")).toEqual(antes);
    expect(ligar("x", "light-step")).toEqual({ ok: true });
    await reabrir(passoLeve);
    expect(situacoes("x")).toEqual(["Passo Leve: ligada"]);
    expect(arquivo().versaoDoFormato).toBe(18);
  });

  test.each<[string, unknown]>([
    ["que não é uma característica opcional", ["talento:grappler"]],
    ["repetida", ["caracteristica-opcional:keen", "caracteristica-opcional:keen"]],
    ["fora de uma lista", "caracteristica-opcional:keen"],
  ])("um arquivo com uma %s é dado como danificado", async (_caso, valor) => {
    criar("watcher", 1);
    await regras.acoes.salvarPendencias();
    const conteudo = arquivo();
    conteudo.personagens[0].fichaCompleta.caracteristicasOpcionais = valor;
    disco.colocar(PASTA, "personagens.json", JSON.stringify(conteudo));
    await abrir();
    expect(await regras.acoes.abrirCampanha(PASTA)).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado" },
    });
  });
});

test("um item pode usar as opções da escolha de uma classe ou subclasse que o Personagem não tem", async () => {
  const emprestada = (de: Objeto) =>
    opcional("borrowed", "Emprestada", {
      classes: ["watcher", "weaver"],
      efeitos: [escolha("borrowed", "Outra", { de: "escolha", escolha: "stance", ...de })],
    });
  const facho = opcional("beam", "Facho", { subclasses: ["lighthouse"], escolha: "stance" });
  await reabrir(agucada, facho, emprestada({ classe: "watcher" }));
  const [alheio, daClasse] = [criar("weaver", 1), criar("watcher", 1)];
  for (const id of [alheio, daClasse]) ligar(id, "borrowed");
  expect(oferecidas(alheio, "borrowed")).toEqual(["Calma", "Alerta", "Aguçada"]);
  decidir(alheio, "borrowed", ["alert"]);
  expect(valor(alheio, "iniciativa").parcelas.at(-1)).toMatchObject({ origem: "Emprestada, Outra, Alerta", escrito: "+2" });
  // Quem é da classe não escolhe de novo o que já tem.
  decidir(daClasse, "stance", ["alert"]);
  expect(oferecidas(daClasse, "borrowed")).toEqual(["Calma", "Aguçada"]);

  await reabrir(agucada, facho, emprestada({ subclasse: "lighthouse" }));
  expect(oferecidas(alheio, "borrowed")).toContain("Facho");
  await reabrir(emprestada({ classe: "sumida" }));
  expect(decisao(alheio, "borrowed").avisos).toEqual([
    "As opções são as de outra escolha, que não está na Biblioteca.",
  ]);
});

describe("cadastrada pelo Mestre", () => {
  const TIPO = "caracteristica-opcional";
  const texto = [paragrafo("Diz tudo.")];

  /** Os campos que o Mestre vê com estes dados já preenchidos. */
  function camposCom(dados: Objeto): readonly Campo[] {
    const novo = regras.consultas.rascunhoDaBiblioteca(TIPO);
    const rascunho = { ...novo, dados: { ...(novo.dados as Objeto), ...dados } };
    const grupo = regras.consultas.formularioDaBiblioteca(TIPO, rascunho).find(({ chave }) => chave === "dados");
    if (grupo?.tipo !== "grupo") throw new Error("não há dados no formulário");
    return camposVisiveis(grupo.campos, rascunho.dados);
  }
  const oferecidosEm = (chave: string, dados: Objeto): string[] | undefined => {
    const campo = camposCom(dados).find((outro) => outro.chave === chave);
    return campo && "opcoes" in campo ? campo.opcoes.map(({ rotulo }) => rotulo) : undefined;
  };

  test("o formulário oferece, pelo nome, as escolhas e as características do que está marcado", () => {
    expect([oferecidosEm("escolha", {}), oferecidosEm("substitui", {})]).toEqual([[], []]);
    expect(oferecidosEm("escolha", { classes: ["watcher"] })).toEqual(["Postura (Vigia)"]);
    expect(oferecidosEm("escolha", { classes: ["watcher", "weaver"] })).toEqual(["Postura (Vigia, Tecelã)"]);
    expect(oferecidosEm("escolha", { subclasses: ["lighthouse"] })).toEqual(["Postura do Farol (Farol)"]);
    expect(oferecidosEm("substitui", { classes: ["watcher"], subclasses: ["lighthouse"] })).toEqual([
      "Postura",
      "Segunda Postura",
      "Ronda",
      "Postura do Farol",
    ]);
  });

  test("uma opção de uma escolha não tem nível nem substitui outra", () => {
    const campos = (dados: Objeto) => camposCom(dados).map(({ chave }) => chave);
    expect(campos({ classes: ["watcher"] })).toEqual([
      "classes", "subclasses", "escolha", "nivel", "substitui", "efeitos",
    ]);
    expect(campos({ classes: ["watcher"], escolha: "stance" })).toEqual([
      "classes", "subclasses", "escolha", "efeitos",
    ]);
  });

  test("a citação do que não existe mais continua à vista", () => {
    const dados = { classes: ["weaver"], escolha: "outra", substitui: ["Ronda"] };
    expect(oferecidosEm("escolha", dados)).toEqual(["Postura (Tecelã)", "Uma escolha que não está mais aqui"]);
    expect(oferecidosEm("substitui", { ...dados, escolha: null })).toEqual(["Postura", "Ronda"]);
  });

  test("sem classe nem subclasse, não é cadastrada", () => {
    const { rascunhoDaBiblioteca } = regras.consultas;
    const rascunho = { ...rascunhoDaBiblioteca(TIPO), nome: "De Ninguém", texto };
    expect(mensagem(regras.acoes.cadastrarNaBiblioteca(TIPO, rascunho))).toBe(
      "Classes: deve ser de ao menos uma classe ou subclasse.",
    );
  });

  test("vale na Ficha como as dos livros", async () => {
    const opcao = cadastrado(regras, TIPO, {
      nome: "Ligeira",
      texto,
      dados: {
        classes: ["watcher"],
        escolha: "stance",
        efeitos: [{ tipo: "bonus", em: "iniciativa", valor: { numero: 4 } }],
      },
    });
    const ligada = cadastrado(regras, TIPO, {
      nome: "Ronda Calma",
      texto,
      dados: { subclasses: ["lighthouse"], nivel: 3, substitui: ["Ronda"] },
    });
    expect([opcao.detalhe, ligada.detalhe]).toEqual([
      "Opção de Postura (Vigia)",
      "Característica opcional de Farol, 3º nível",
    ]);
    const id = criar("watcher", 3, { subclasse: "subclasse:lighthouse" });
    expect(oferecidas(id, "stance", "classe:watcher")).toEqual(["Calma", "Alerta", "Ligeira (Conteúdo próprio)"]);
    decidir(id, "stance", [opcao.id], "classe:watcher");
    expect(mudar(id, { caracteristicasOpcionais: { [ligada.id]: true } })).toEqual({ ok: true });
    await reabrir();
    expect([valor(id, "iniciativa").escrito, valor(id, "deslocamento:caminhada").escrito]).toEqual(["+4", "9 m"]);
    expect(situacoes(id)).toEqual(["Ronda Calma: ligada"]);
  });

  test("a cópia de uma de um livro, aberta e salva, continua igual e vale à parte", async () => {
    const calada = opcional("quiet", "Calada", {
      subclasses: ["lighthouse"],
      nivel: 3,
      substitui: ["Ronda"],
      efeitos: [bonus("iniciativa", 2, { nivel: 5 })],
    });
    await reabrir(agucada, calada);
    for (const chave of ["keen", "quiet"]) {
      const original = regras.consultas.itemDaBiblioteca(`${TIPO}:${chave}`)!;
      const copia = regras.acoes.duplicarNaBiblioteca(original.id);
      if (!copia.ok) throw new Error(copia.erro.mensagem);
      editar(regras, copia.id, (rascunho) => ({ ...rascunho, nome: "Outra" }));
      const { detalhe, descricao, dados, secoes } = original;
      expect(regras.consultas.itemDaBiblioteca(copia.id)).toMatchObject({ detalhe, descricao, dados, secoes });
      editar(regras, copia.id, (rascunho) => ({ ...rascunho, nome: `${original.nome} de novo` }));
    }
    const id = criar("watcher", 3, { subclasse: "subclasse:lighthouse" });
    expect(oferecidas(id, "stance", "classe:watcher")).toEqual([
      "Calma",
      "Alerta",
      "Aguçada",
      "Aguçada de novo (Conteúdo próprio)",
    ]);
    expect(situacoes(id)).toEqual(["Calada: desligada", "Calada de novo: desligada"]);
  });
});
