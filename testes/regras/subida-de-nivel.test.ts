import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type { Decisao, EscolhasDaSubida, ModuloDeRegras, MudancaDaFichaCompleta, SubidaDescrita } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { item, pacote, type Objeto } from "./apoio-da-biblioteca";
import { comInventarioNaFicha, fichaCompletaDe, valoresPorChave } from "./apoio-da-ficha";
import { bruxo, clerigo, magia, runico } from "./conjuradores";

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

const mensagem = (resultado: { ok: true } | { ok: false; erro: { mensagem: string } }) =>
  resultado.ok ? "" : resultado.erro.mensagem;
const ficha = (id: string) => fichaCompletaDe(regras, id);
const valor = (id: string, chave: string) => valoresPorChave(ficha(id))[chave]!;
const arquivo = () => JSON.parse(disco.conteudo(PASTA, "personagens.json")!);

/** Com Constituição 14, um Guerreiro ganha 6 + 2 = 8 PV por nível: 12, 20, 28, 36, 44. */
function criar(classe: string | null, nivel: number | null, mudanca: MudancaDaFichaCompleta = {}): string {
  const criacao = regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ireena" });
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  const atributos = { for: 15, des: 12, con: 14, int: 16, sab: 10, car: 8, ...mudanca.atributos };
  mudar(criacao.id, { classe: classe && `classe:${classe}`, nivel, ...mudanca, atributos });
  return criacao.id;
}

function mudar(id: string, mudanca: MudancaDaFichaCompleta): void {
  expect(regras.acoes.alterarFichaCompleta(id, mudanca)).toEqual({ ok: true });
}

function prever(id: string, escolhas?: EscolhasDaSubida): SubidaDescrita {
  const prevista = regras.consultas.subidaDeNivel(id, escolhas);
  if (!prevista.ok) throw new Error(prevista.erro.mensagem);
  return prevista.subida;
}

function subir(id: string, escolhas?: EscolhasDaSubida): void {
  expect(regras.acoes.subirDeNivel(id, escolhas)).toEqual({ ok: true });
}

/** Como "PV máximos: 36 → 44". */
const mudancas = ({ mudancas }: SubidaDescrita) =>
  mudancas.map(({ nome, antes, depois }) => `${nome}: ${antes} → ${depois}`);

/** Como "Incremento ou talento, 4º nível". */
const decisoes = ({ decisoes }: SubidaDescrita) => decisoes.map(({ nome, nivel }) => `${nome}, ${nivel}º nível`);

/** A decisão de uma prévia, pelo nome dela, com o que o Mestre escolheu. */
function decidir({ decisoes }: SubidaDescrita, nome: string, ...opcoes: (string | null)[]): Decisao {
  const achada = decisoes.find((decisao) => decisao.nome.startsWith(nome));
  if (!achada) throw new Error(`O nível não pede “${nome}”.`);
  return { ...achada.alvo, opcoes };
}

describe("um nível sem escolhas", () => {
  test("mostra o que muda, com a média nos PV, e só muda ao confirmar", () => {
    const id = criar("fighter", 4);
    const antes = ficha(id);
    const subida = prever(id);
    expect(subida).toMatchObject({ nivel: 5, subclasse: null, decisoes: [], magias: [], pendencias: [] });
    expect(subida.pv).toEqual({ formula: "1d10", faces: 10, media: 6, digitado: null, bonusEscrito: "+2" });
    expect(mudancas(subida)).toEqual(
      expect.arrayContaining([
        "Nível: 4 → 5",
        "PV máximos: 36 → 44",
        "PV atuais: 36 → 44",
        "Bônus de proficiência: +2 → +3",
        "Salvaguarda de Força: +4 → +5",
        "Dados de vida (d10): 4 de 4 → 5 de 5",
      ]),
    );
    expect(mudancas(subida)).not.toContainEqual(expect.stringMatching(/^(Força|CA|Iniciativa):/));
    expect(subida.novidades).toMatchObject([{ titulo: "Guerreiro", itens: [{ nome: "Ataque Extra" }] }]);
    expect(ficha(id)).toEqual(antes);

    subir(id);
    expect(ficha(id).escolhas.nivel).toBe(5);
    expect(valor(id, "pv").escrito).toBe("44");
  });
});

describe("os PV do novo nível", () => {
  const parcelas = (id: string) => valor(id, "pv").parcelas.map(({ origem, escrito }) => `${origem}: ${escrito}`);

  test("podem ser o valor do dado, sem a Constituição, e os outros níveis ficam como estavam", async () => {
    const id = criar("fighter", 2);
    expect(prever(id, { pv: 9 }).pv).toMatchObject({ media: 6, digitado: 9 });
    expect(mudancas(prever(id, { pv: 9 }))).toContain("PV máximos: 20 → 31");
    subir(id, { pv: 9 });
    subir(id);
    subir(id, { pv: 1 });
    expect(valor(id, "pv").escrito).toBe("42"); // 10 + 6 + 9 + 6 + 1, e 2 em cada nível
    expect(parcelas(id)).toEqual([
      "Guerreiro, 1º nível: d10 inteiro: 10",
      "Guerreiro, 2º e 4º níveis: 6 por nível, a média do d10: +12",
      "Guerreiro, valores digitados: 9 no 3º nível, 1 no 5º nível: +10",
      "Modificador de Constituição, +2 em cada nível: +10",
    ]);
    await reabrir();
    expect(valor(id, "pv").escrito).toBe("42");
    expect(arquivo().versaoDoFormato).toBe(18);
    expect(arquivo().personagens[0].fichaCompleta.pvDigitados).toEqual([
      { classe: "classe:fighter", nivel: 3, valor: 9 },
      { classe: "classe:fighter", nivel: 5, valor: 1 },
    ]);
  });

  test("todos digitados não deixam nenhum na média", () => {
    const id = criar("fighter", 1);
    subir(id, { pv: 10 });
    expect(parcelas(id)).toEqual([
      "Guerreiro, 1º nível: d10 inteiro: 10",
      "Guerreiro, valores digitados: 10 no 2º nível: +10",
      "Modificador de Constituição, +2 em cada nível: +4",
    ]);
  });

  test("dão pelo menos 1 em cada nível, mesmo com uma Constituição muito baixa", () => {
    const id = criar("wizard", 1, { atributos: { con: 4 } }); // 6 − 3
    subir(id, { pv: 1 }); // 1 − 3: vale 1
    expect(valor(id, "pv").valor).toBe(4);
    subir(id, { pv: 6 }); // 6 − 3
    expect(valor(id, "pv").valor).toBe(7);
  });

  test.each([0, 11, 2.5, Number.NaN])("%s não serve em um d10, e nada muda", (pv) => {
    const id = criar("fighter", 2);
    const antes = ficha(id);
    expect(mensagem(regras.consultas.subidaDeNivel(id, { pv }))).toBe("O d10 dá um número inteiro de 1 a 10.");
    expect(mensagem(regras.acoes.subirDeNivel(id, { pv }))).toBe("O d10 dá um número inteiro de 1 a 10.");
    expect(ficha(id)).toEqual(antes);
  });

  test("o digitado é da classe e do nível em que foi: volta com eles, e subir de novo o troca", () => {
    const id = criar("fighter", 2);
    subir(id, { pv: 10 });
    expect(valor(id, "pv").valor).toBe(32);
    mudar(id, { classe: "classe:wizard" });
    expect(valor(id, "pv").valor).toBe(20); // 6 + 4 + 4, e 2 em cada nível
    mudar(id, { classe: "classe:fighter", nivel: 2 });
    expect(valor(id, "pv").valor).toBe(20);
    mudar(id, { nivel: 3 });
    expect(valor(id, "pv").valor).toBe(32);
    mudar(id, { nivel: 2 });
    expect(mudancas(prever(id))).toContain("PV máximos: 20 → 28");
    subir(id);
    expect(valor(id, "pv").valor).toBe(28);
  });

  test("quem está ferido continua com os PV que tinha", () => {
    const id = criar("fighter", 4);
    regras.acoes.alterarEstado(id, { pvAtuais: 10 });
    expect(mudancas(prever(id)).filter((mudanca) => mudanca.startsWith("PV"))).toEqual(["PV máximos: 36 → 44"]);
    subir(id);
    expect(ficha(id).estado).toMatchObject({ pvAtuais: 10, pvMaximos: 44 });
  });

  test("sem a Constituição, o nível sobe e o aviso diz o que falta para os PV", () => {
    const id = criar("fighter", 4, { atributos: { con: null } });
    const subida = prever(id, { pv: 3 });
    expect(subida.pv.bonusEscrito).toBe("—");
    expect(subida.avisos).toContain("Ainda não dá para calcular os PV máximos. Falta: o valor de Constituição.");
    subir(id, { pv: 3 });
    mudar(id, { atributos: { con: 10 } });
    expect(valor(id, "pv").valor).toBe(31);
  });

  test("uma Ficha da versão 13 abre com os mesmos PV, também na Lixeira", async () => {
    const id = criar("fighter", 5);
    const antes = ficha(id);
    await regras.acoes.salvarPendencias();
    const versao13 = comInventarioNaFicha(arquivo());
    versao13.versaoDoFormato = 13;
    const [personagem] = versao13.personagens;
    delete personagem.fichaCompleta.pvDigitados;
    versao13.personagens.push({ ...personagem, id: "s", fichaCompleta: null });
    versao13.lixeira = [{ excluidoEm: "2026-01-02T10:00:00.000Z", item: { ...personagem, id: "x" } }];
    disco.colocar(PASTA, "personagens.json", JSON.stringify(versao13));
    await abrir();
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
    expect(regras.acoes.restaurar("x")).toEqual({ ok: true });
    for (const quem of [id, "x"]) expect(ficha(quem)).toEqual(antes);
    expect(regras.consultas.personagem("s")!.fichaCompleta).toBeNull();
    subir("x");
    await regras.acoes.salvarPendencias();
    expect(arquivo().versaoDoFormato).toBe(18);
  });

  const digitado = { classe: "classe:fighter", nivel: 3, valor: 9 };
  test.each<[string, unknown]>([
    ["sem a lista", undefined],
    ["com o 1º nível, que é sempre inteiro", [{ ...digitado, nivel: 1 }]],
    ["com um valor 0", [{ ...digitado, valor: 0 }]],
    ["com o mesmo nível duas vezes", [digitado, { ...digitado, valor: 2 }]],
    ["com algo que não é uma classe", [{ ...digitado, classe: "raca:elf" }]],
  ])("uma Ficha %s é dada como danificada", async (_caso, pvDigitados) => {
    criar("fighter", 5);
    await regras.acoes.salvarPendencias();
    const conteudo = arquivo();
    conteudo.personagens[0].fichaCompleta.pvDigitados = pvDigitados;
    disco.colocar(PASTA, "personagens.json", JSON.stringify(conteudo));
    await abrir();
    expect(mensagem(await regras.acoes.abrirCampanha(PASTA))).toContain("danificado");
  });
});

describe("as escolhas do novo nível", () => {
  test("são só as dele, mesmo que faltem outras de antes, e as de dentro delas vêm em seguida", () => {
    const id = criar("fighter", 3);
    const aumento = prever(id);
    expect(decisoes(aumento)).toEqual(["Incremento ou talento, 4º nível"]);
    expect(aumento.subclasse).toBeNull(); // A do 3º nível falta, mas não é deste.
    expect(aumento.pendencias).toEqual([
      "Guerreiro, Incremento no Valor de Habilidade (4º nível): falta escolher 1.",
    ]);
    expect(aumento.avisos).toEqual(["O que já faltava escolher nesta Ficha continua pendente nela."]);

    const escolhida = decidir(aumento, "Incremento", "ability-scores");
    const atributos = prever(id, { decisoes: [escolhida] });
    expect(decisoes(atributos)).toHaveLength(2);
    expect(atributos.opcoes[atributos.decisoes[1]!.id]![0]).toContainEqual({ valor: "constitution", rotulo: "Constituição" });

    const escolhas = {
      decisoes: [escolhida, decidir(atributos, "Atributos", "constitution", "constitution")],
    };
    const pronta = prever(id, escolhas);
    expect(pronta.pendencias).toEqual([]);
    // A Constituição maior conta em todos os níveis: 6 + 3, e mais 1 em cada um dos 3 de antes.
    expect(mudancas(pronta)).toEqual(
      expect.arrayContaining(["Constituição: 14 → 16", "PV máximos: 28 → 40", "Modificador de Constituição: +2 → +3"]),
    );
    expect(pronta.pv.bonusEscrito).toBe("+3");
    subir(id, escolhas);
    expect(valor(id, "atributo:con").valor).toBe(16);
    expect(ficha(id).pendencias).toContain("Escolha a subclasse (Arquétipo Marcial).");
  });

  test("a subclasse aparece no nível em que a classe a escolhe, e o que ela dá muda a prévia", () => {
    const id = criar("fighter", 2);
    expect(prever(id).subclasse).toEqual({
      nome: "Arquétipo Marcial",
      escolhida: null,
      opcoes: [{ valor: "subclasse:champion", rotulo: "Campeão" }],
    });
    expect(prever(id).pendencias).toEqual(["Escolha a subclasse (Arquétipo Marcial)."]);
    const escolhida = prever(id, { subclasse: "subclasse:champion" });
    expect(escolhida).toMatchObject({ subclasse: { escolhida: "subclasse:champion" }, pendencias: [] });
    expect(escolhida.novidades.map(({ titulo }) => titulo)).toEqual(["Guerreiro", "Campeão"]);
    subir(id, { subclasse: "subclasse:champion" });
    expect(ficha(id).escolhas).toMatchObject({ nivel: 3, subclasse: "subclasse:champion" });
  });

  test("o que falta não impede de subir e fica pendente na Ficha", () => {
    const id = criar("fighter", 2);
    subir(id);
    subir(id);
    expect(ficha(id).pendencias).toEqual(
      expect.arrayContaining([
        "Escolha a subclasse (Arquétipo Marcial).",
        "Guerreiro, Incremento no Valor de Habilidade (4º nível): falta escolher 1.",
      ]),
    );
  });

  test("o que o nível não pede, ou deixou de pedir por outra escolha, não conta", () => {
    const id = criar("fighter", 3);
    const aumento = decidir(prever(id), "Incremento", "ability-scores");
    const atributos = decidir(prever(id, { decisoes: [aumento] }), "Atributos", "strength", "strength");
    const talento = { ...aumento, opcoes: ["feat"] };
    const trocada = prever(id, { decisoes: [talento, atributos], subclasse: "subclasse:champion", magias: ["magia:fireball"] });
    expect(decisoes(trocada)).toEqual(["Incremento ou talento, 4º nível", "Talento, 4º nível"]);
    expect(mudancas(trocada)).not.toContainEqual(expect.stringMatching(/^Força/));
    subir(id, { decisoes: [talento, atributos], subclasse: "subclasse:champion", magias: ["magia:fireball"] });
    expect(ficha(id).escolhas.subclasse).toBeNull();
    const guardada = regras.consultas.personagem(id)!.fichaCompleta!;
    expect(guardada.decisoes).toEqual([talento]);
    expect(guardada.magias).toEqual([]);
  });

  test("uma opção que não existe é recusada, e nada muda", () => {
    const id = criar("fighter", 3);
    const antes = ficha(id);
    const errada = [decidir(prever(id), "Incremento", "voar")];
    expect(mensagem(regras.acoes.subirDeNivel(id, { decisoes: errada }))).toContain("não está entre as opções");
    expect(ficha(id)).toEqual(antes);
  });

  test("as já feitas em um nível que ele perdeu vêm preenchidas, e podem ser desfeitas", () => {
    const id = criar("fighter", 3);
    const escolhida = decidir(prever(id), "Incremento", "feat");
    subir(id, { decisoes: [escolhida] });
    mudar(id, { nivel: 3 });
    expect(prever(id).decisoes[0]!.lugares).toMatchObject([{ opcao: "feat" }]);
    const vazia = { ...escolhida, opcoes: [null] };
    expect(prever(id, { decisoes: [vazia] }).decisoes[0]!.lugares).toMatchObject([{ opcao: null }]);
  });
});

describe("as magias do novo nível", () => {
  const nomes = ({ magias }: SubidaDescrita) => magias.map(({ nome, ganhas }) => `${nome}: ${ganhas}`);

  test("são só as que ele dá, já com as do círculo novo, sem as que estão na Ficha", () => {
    const id = criar("wizard", 4, { magias: { "magia:magic-missile": {} } });
    const subida = prever(id);
    expect(nomes(subida)).toEqual(["Magias no grimório: 2"]);
    expect(subida.magias[0]!.opcoes.map(({ rotulo }) => rotulo)).toEqual([
      "Detectar Magia (1º nível, adivinhação, concentração, ritual)",
      "Passo Nebuloso (2º nível, conjuração)",
      "Bola de Fogo (3º nível, evocação)",
    ]);
    expect(mudancas(subida)).toContain("Espaços de 3º nível: — → 2");
    // Faltam 13 na Ficha, mas só 2 são deste nível.
    expect(subida.pendencias).toEqual(["Mago, Magias no grimório: falta escolher 2."]);

    const magias = ["magia:fireball"];
    const escolhida = prever(id, { magias });
    expect(escolhida.magias[0]).toMatchObject({ ganhas: 2, escolhidas: magias });
    expect(escolhida.magias[0]!.opcoes).toEqual(subida.magias[0]!.opcoes);
    expect(escolhida.pendencias).toEqual(["Mago, Magias no grimório: falta escolher 1."]);
    expect(escolhida.acrescimos).toEqual(["Magia: Bola de Fogo"]);
    subir(id, { magias });
    expect(ficha(id).magias.grupos.flatMap(({ itens }) => itens.map(({ nome }) => nome))).toEqual([
      "Mísseis Mágicos",
      "Bola de Fogo",
    ]);
  });

  test("os truques vêm à parte, e as que passam do que o nível dá não contam", async () => {
    await reabrir(bruxo, magia("chill-touch", "Toque Arrepiante", 0, ["warlock"]), magia("eldritch-blast", "Rajada Mística", 0, ["warlock"]));
    const id = criar("warlock", 3);
    const subida = prever(id, { magias: ["magia:chill-touch", "magia:misty-step", "magia:eldritch-blast"] });
    expect(nomes(subida)).toEqual(["Truques conhecidos: 1", "Magias conhecidas: 1"]);
    expect(subida.magias.map(({ escolhidas }) => escolhidas)).toEqual([["magia:chill-touch"], ["magia:misty-step"]]);
    expect(subida.pendencias).toEqual([]);
  });

  test("sem nenhuma na Biblioteca, a lista vem vazia, e o que falta fica pendente", async () => {
    await reabrir(bruxo);
    const id = criar("warlock", 3);
    expect(prever(id).magias[0]).toMatchObject({ de: "truques", ganhas: 1, opcoes: [] });
    subir(id);
    expect(ficha(id).pendencias).toContain("Bruxo, Truques conhecidos: falta escolher 3.");
  });

  test("quem só prepara não escolhe nenhuma, mas vê o círculo novo e o limite maior", async () => {
    await reabrir(clerigo);
    const id = criar("cleric", 2);
    const subida = prever(id);
    expect(subida).toMatchObject({ magias: [], pendencias: [] });
    expect(mudancas(subida)).toEqual(
      expect.arrayContaining(["Espaços de 1º nível: 3 → 4", "Espaços de 2º nível: — → 2", "Magias preparadas: 2 → 3"]),
    );
  });

  test("as de uma subclasse que conjura aparecem ao escolhê-la", async () => {
    await reabrir(runico);
    const id = criar("fighter", 2);
    expect(prever(id).magias).toEqual([]);
    const subida = prever(id, { subclasse: "subclasse:runic-knight" });
    expect(nomes(subida)).toEqual(["Truques conhecidos: 2", "Magias conhecidas: 3"]);
    expect(mudancas(subida)).toEqual(expect.arrayContaining(["CD de magia (Inteligência): — → 13"]));
  });
});

describe("as características opcionais do novo nível", () => {
  const opcional = (chave: string, nome: string, dados: Objeto) =>
    item("caracteristica-opcional", chave, nome, dados);
  const iniciativa = { tipo: "bonus", em: "iniciativa", valor: 3 };
  const treino = {
    tipo: "escolha",
    chave: "drill",
    nome: "Treino",
    quantidade: 1,
    entre: { de: "pericias", efeito: "proficiencia" },
  };
  const ligar = (...chaves: string[]) => ({
    caracteristicasOpcionais: Object.fromEntries(chaves.map((chave) => [`caracteristica-opcional:${chave}`, true])),
  });
  const nomes = ({ caracteristicasOpcionais }: SubidaDescrita) =>
    caracteristicasOpcionais.map(({ nome, ligada }) => `${nome}: ${ligada ? "ligada" : "desligada"}`);

  test("podem ser ligadas na mesma hora, com as escolhas delas, e não ficam pendentes", async () => {
    await reabrir(
      opcional("drill", "Treino Duro", {
        classes: ["fighter"],
        nivel: 5,
        substitui: ["Ataque Extra"],
        efeitos: [iniciativa, treino],
      }),
      opcional("old", "De Antes", { classes: ["fighter"], efeitos: [iniciativa] }),
      opcional("later", "De Depois", { classes: ["fighter"], nivel: 6 }),
    );
    const id = criar("fighter", 4);
    const antes = prever(id);
    expect([nomes(antes), antes.pendencias]).toEqual([["Treino Duro: desligada"], []]);
    expect(antes.caracteristicasOpcionais[0]).toMatchObject({ nivel: 5, substitui: ["Ataque Extra"] });

    // As que não são deste nível não contam.
    const pedidas = ligar("drill", "old", "later", "sumida");
    const subida = prever(id, pedidas);
    expect(nomes(subida)).toEqual(["Treino Duro: ligada"]);
    expect(mudancas(subida)).toContain("Iniciativa: +1 → +4");
    expect(subida.novidades).toMatchObject([
      { titulo: "Opcionais", itens: [{ nome: "Treino Duro" }] },
    ]);
    expect(subida.pendencias).toEqual(["Treino Duro, Treino: falta escolher 1."]);
    subir(id, { ...pedidas, decisoes: [decidir(subida, "Treino", "acrobacia")] });
    expect(ficha(id).caracteristicasOpcionais.map(({ nome, ligada }) => [nome, ligada])).toEqual([
      ["De Antes", false],
      ["Treino Duro", true],
    ]);
    expect(valor(id, "pericia:acrobacia").escrito).toBe("+4"); // 1 + 3
  });

  test("a de uma subclasse aparece ao escolhê-la", async () => {
    await reabrir(opcional("feint", "Finta", { subclasses: ["champion"], nivel: 3, efeitos: [iniciativa] }));
    const id = criar("fighter", 2);
    expect(nomes(prever(id, ligar("feint")))).toEqual([]);
    const subclasse = "subclasse:champion";
    expect(nomes(prever(id, { subclasse, ...ligar("feint") }))).toEqual(["Finta: ligada"]);
    subir(id, { subclasse, ...ligar("feint") });
    expect(valor(id, "iniciativa").escrito).toBe("+4");
  });
});

describe("os Valores fixados", () => {
  test("permanecem, e a prévia diz o que o cálculo daria", () => {
    const id = criar("fighter", 4);
    mudar(id, { fixados: { pv: 50, proficiencia: 4, ca: 17 } });
    const subida = prever(id, { pv: 10 });
    expect(mudancas(subida)).not.toContainEqual(expect.stringMatching(/^(PV|Bônus de proficiência|CA|Salvaguarda)/));
    expect(subida.avisos).toEqual([
      "“Bônus de proficiência” foi alterado à mão e continua +4. O cálculo passa de +2 para +3.",
      "“PV máximos” foi alterado à mão e continua 50. O cálculo passa de 36 para 48.",
      "O que já faltava escolher nesta Ficha continua pendente nela.",
    ]);
    subir(id, { pv: 10 });
    expect(valor(id, "pv")).toMatchObject({ valor: 50, calculado: { valor: 48 } });
    expect(valor(id, "proficiencia")).toMatchObject({ valor: 4, calculado: { valor: 3 } });
    expect(valor(id, "ca").valor).toBe(17);
    expect(regras.consultas.personagem(id)!.fichaCompleta!.fixados).toEqual({ pv: 50, proficiencia: 4, ca: 17 });
  });

  test("um que ele não tinha volta a valer com o nível", () => {
    const id = criar("fighter", 9);
    mudar(id, { fixados: { "recurso:indomitable": 5 } });
    mudar(id, { nivel: 8 });
    expect(mudancas(prever(id))).toContain("Usos de Indomável: — → 5");
  });
});

describe("quem não pode subir", () => {
  test.each<[string, () => string, string]>([
    ["sem a classe", () => criar(null, 3), "Escolha antes a classe e o nível"],
    ["sem o nível", () => criar("fighter", null), "Escolha antes a classe e o nível"],
    ["no 20º nível", () => criar("fighter", 20), "já está no 20º nível"],
    ["que não existe", () => "nenhum", "não existe mais"],
    [
      "de Ficha simples",
      () => {
        const criacao = regras.acoes.criarPersonagem({ tipo: "npc", nome: "Grak", ficha: { tipo: "simples" } });
        return criacao.ok ? criacao.id : "";
      },
      "não usa uma Ficha completa",
    ],
  ])("%s", (_caso, novo, motivo) => {
    const id = novo();
    expect(mensagem(regras.consultas.subidaDeNivel(id))).toContain(motivo);
    expect(mensagem(regras.acoes.subirDeNivel(id))).toContain(motivo);
  });

  test("com a classe ausente da Biblioteca, porque não há como saber o que o nível dá", async () => {
    await reabrir(bruxo);
    const id = criar("warlock", 3);
    await reabrir();
    expect(mensagem(regras.acoes.subirDeNivel(id))).toContain("Pacote de Teste");
    expect(ficha(id).escolhas.nivel).toBe(3);
  });
});
