import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type {
  ModuloDeRegras,
  NovoPersonagem,
  Rascunho,
  Resultado,
  ResultadoDaCriacao,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";

const PASTA = "D:\\Mesas\\Barovia";

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

async function abrir(): Promise<Resultado> {
  regras = montarApp(disco, undefined, [JSON.stringify(srd)]);
  return regras.acoes.iniciar();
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

/** Salva e reabre a Campanha em outro uso do app. */
async function reabrir(): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  expect(await abrir()).toEqual({ ok: true });
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
}

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

const criar = (novo: NovoPersonagem) => idDe(regras.acoes.criarPersonagem(novo));
const criarGrak = () =>
  criar({ tipo: "npc", nome: "Grak", ficha: { tipo: "simples", inimigo: "inimigo:goblin" } });

/** A Ficha simples em uso, com cada dado pelo rótulo. */
function simples(id: string) {
  const ficha = regras.consultas.ficha(id);
  if (ficha?.tipo !== "simples") throw new Error("Não usa a Ficha simples.");
  const dados = Object.fromEntries(ficha.dados.map(({ rotulo, valor }) => [rotulo, valor]));
  return { ...ficha, dados };
}

describe("criar um NPC com Ficha simples", () => {
  test("a partir de um Inimigo, recebe uma cópia de todos os dados de jogo dele", async () => {
    const id = criarGrak();
    const { dados, atributos, secoes, texto, descricao } =
      regras.consultas.itemDaBiblioteca("inimigo:goblin")!;
    const copia = { tipo: "simples", dados, atributos, secoes, texto, descricao };

    expect(regras.consultas.personagem(id)?.nome).toBe("Grak");
    expect(regras.consultas.ficha(id)).toMatchObject(copia);
    expect(simples(id).dados).toMatchObject({
      CA: "15 (armadura de couro, escudo)",
      PV: "7 (2d6)",
      Perícias: "Furtividade +6",
    });
    await reabrir();
    expect(regras.consultas.ficha(id)).toMatchObject(copia);
  });

  test("do zero, recebe os números de uma pessoa comum, para o Mestre mudar o que quiser", async () => {
    const id = criar({ tipo: "npc", nome: "Taverneiro", ficha: { tipo: "simples" } });
    // Os do Plebeu do SRD 5.1, sem o ataque: CA 10, 4 PV (1d8), 9 m, tudo 10 e ND 0.
    const pessoa = {
      descricao: "Humanoide Médio, qualquer tendência",
      dados: {
        CA: "10",
        PV: "4 (1d8)",
        Deslocamento: "9 m",
        Sentidos: "Percepção passiva 10",
        "Nível de desafio": "0 (0 XP)",
      },
      secoes: [],
      texto: [],
      atribuicao: null,
    };
    expect(simples(id)).toMatchObject(pessoa);
    expect(simples(id).atributos.map(({ valor }) => valor)).toEqual([10, 10, 10, 10, 10, 10]);
    await reabrir();
    expect(simples(id)).toMatchObject(pessoa);
  });

  test("sem escolher, ou escolhendo a completa, o NPC tem a Ficha completa, ainda sem conteúdo", () => {
    const sem = criar({ tipo: "npc", nome: "Ireena" });
    const com = criar({ tipo: "npc", nome: "Ismark", ficha: { tipo: "completa" } });
    const pc = criar({ tipo: "pc", nome: "Ezmo" });
    for (const id of [sem, com, pc]) {
      expect(regras.consultas.ficha(id)).toMatchObject({ tipo: "completa" });
    }
    expect(regras.consultas.ficha("nenhum")).toBeNull();
  });

  test("a cópia leva a atribuição que a licença exige e avisa que pode ter mudado", () => {
    const { atribuicao } = regras.consultas.itemDaBiblioteca("inimigo:goblin")!;
    expect(simples(criarGrak()).atribuicao).toContain(atribuicao);
    expect(simples(criarGrak()).atribuicao).toContain("é uma cópia");
  });

  test.each([
    ["um PC", { tipo: "pc", ficha: { tipo: "simples" } }, "dados-invalidos", "PC"],
    [
      "um Inimigo que não está na Biblioteca",
      { tipo: "npc", ficha: { tipo: "simples", inimigo: "inimigo:tarrasque" } },
      "item-nao-encontrado",
      "Biblioteca",
    ],
    [
      "a cópia de um Inimigo ainda não escolhido",
      { tipo: "npc", ficha: { tipo: "simples", inimigo: "" } },
      "dados-invalidos",
      "Escolha o Inimigo",
    ],
    [
      "um item que não é Inimigo",
      { tipo: "npc", ficha: { tipo: "simples", inimigo: "magia:fireball" } },
      "item-nao-encontrado",
      "Biblioteca",
    ],
  ] as const)("%s é recusado, e nada é criado", (_caso, novo, codigo, trecho) => {
    expect(regras.acoes.criarPersonagem({ nome: "X", ...novo })).toMatchObject({
      ok: false,
      erro: { codigo, mensagem: expect.stringContaining(trecho) },
    });
    expect(regras.consultas.personagens()).toEqual([]);
  });
});

describe("PV e condições", () => {
  let id: string;
  beforeEach(() => {
    id = criarGrak();
  });

  const estado = () => simples(id).estado;

  test("começa com todos os PV, sem PV temporários nem condições", () => {
    expect(estado()).toEqual({ pvAtuais: 7, pvMaximos: 7, pvTemporarios: 0, condicoes: [] });
  });

  test("cada um muda sem mexer nos outros nem nos dados, e continua ao reabrir", async () => {
    const { dados } = simples(id);
    expect(regras.acoes.alterarEstado(id, { pvAtuais: 3 })).toEqual({ ok: true });
    expect(regras.acoes.alterarEstado(id, { pvTemporarios: 5 })).toEqual({ ok: true });
    expect(regras.acoes.alterarEstado(id, { condicoes: ["envenenado", "caido"] })).toEqual({
      ok: true,
    });
    const esperado = {
      pvAtuais: 3,
      pvMaximos: 7,
      pvTemporarios: 5,
      condicoes: ["envenenado", "caido"],
    };
    expect(estado()).toEqual(esperado);
    expect(simples(id).dados).toEqual(dados);
    await reabrir();
    expect(estado()).toEqual(esperado);

    regras.acoes.alterarEstado(id, { pvAtuais: 0, condicoes: [] });
    await reabrir();
    expect(estado()).toEqual({ ...esperado, pvAtuais: 0, condicoes: [] });
  });

  test("as condições a escolher são as 15 do Livro do Jogador", () => {
    const condicoes = regras.consultas.condicoes();
    expect(condicoes).toHaveLength(15);
    expect(condicoes).toContainEqual({ valor: "caido", rotulo: "Caído" });
  });
});

describe("valores recusados no estado", () => {
  test.each([
    ["PV atuais acima do máximo", { pvAtuais: 8 }, "de 0 a 7"],
    ["PV atuais negativos", { pvAtuais: -1 }, "de 0 a 7"],
    ["PV atuais que não são um número inteiro", { pvAtuais: 2.5 }, "de 0 a 7"],
    ["PV temporários negativos", { pvTemporarios: -1 }, "PV temporários"],
    ["PV temporários que não são um número", { pvTemporarios: Number.NaN }, "PV temporários"],
    ["uma condição que não existe", { condicoes: ["feliz" as "cego"] }, "condição"],
    ["uma condição repetida", { condicoes: ["cego", "cego"] as const }, "condição"],
  ])("%s", (_caso, mudanca, trecho) => {
    const id = criarGrak();
    regras.acoes.alterarEstado(id, { pvAtuais: 4 });
    const antes = simples(id).estado;
    expect(regras.acoes.alterarEstado(id, mudanca)).toMatchObject({
      ok: false,
      erro: { codigo: "dados-invalidos", mensagem: expect.stringContaining(trecho) },
    });
    expect(simples(id).estado).toEqual(antes);
  });

  test("só a Ficha simples de um Personagem que existe tem estado a mudar", () => {
    const pc = criar({ tipo: "pc", nome: "Ezmo" });
    const npc = criar({ tipo: "npc", nome: "Ireena" });
    for (const id of [pc, npc]) {
      expect(regras.acoes.alterarEstado(id, { pvAtuais: 1 })).toMatchObject({
        ok: false,
        erro: { codigo: "dados-invalidos" },
      });
    }
    expect(regras.acoes.alterarEstado("nenhum", {})).toMatchObject({
      ok: false,
      erro: { codigo: "item-nao-encontrado" },
    });
  });
});

/** Edita `dados` como a tela: parte do que o formulário mostra. */
function editar(id: string, dados: Rascunho, resto: Rascunho = {}): Resultado {
  const rascunho = regras.consultas.rascunhoDaFicha(id)!;
  const novos = { ...(rascunho.dados as Rascunho), ...dados };
  return regras.acoes.alterarFichaSimples(id, { ...rascunho, ...resto, dados: novos });
}

describe("editar a Ficha simples", () => {
  test("modificadores, perícias, salvaguardas e Percepção passiva são recalculados", async () => {
    const id = criarGrak();
    const { atributos } = regras.consultas.rascunhoDaFicha(id)!.dados as Rascunho;
    const mudanca = {
      atributos: { ...(atributos as Rascunho), des: 18, sab: 14 },
      nd: 5,
      salvaguardas: [{ atributo: "des", bonus: null }],
      pericias: [
        { pericia: "furtividade", grau: "especialista", bonus: null },
        { pericia: "percepcao", grau: "proficiente", bonus: null },
      ],
    };
    expect(editar(id, mudanca)).toEqual({ ok: true });
    // Des 18 dá +4, Sab 14 dá +2, e o ND 5 dá proficiência +3.
    const conferir = () => {
      expect(simples(id).dados).toMatchObject({
        "Testes de resistência": "Destreza +7",
        Perícias: "Furtividade +10, Percepção +5",
        Sentidos: "visão no escuro 18 m, Percepção passiva 15",
      });
      expect(simples(id).atributos[1]).toEqual({ nome: "Destreza", valor: 18, modificador: "+4" });
    };
    conferir();
    await reabrir();
    conferir();
  });

  test("o formulário oferece os mesmos campos do Inimigo, menos o que é só da Biblioteca", () => {
    const dadosDe = (campos: readonly { chave: string }[]) =>
      campos.find(({ chave }) => chave === "dados");
    const formulario = regras.consultas.formularioDaFicha();
    expect(dadosDe(formulario)).toEqual(dadosDe(regras.consultas.formularioDaBiblioteca("inimigo")));
    expect(formulario.map(({ chave }) => chave)).toEqual(["dados", "texto"]);
  });

  test("não mexe no estado, e abrir e salvar sem mudar nada deixa a Ficha igual", () => {
    const id = criarGrak();
    regras.acoes.alterarEstado(id, { pvAtuais: 3, pvTemporarios: 2, condicoes: ["cego"] });
    const antes = regras.consultas.ficha(id);
    expect(editar(id, {})).toEqual({ ok: true });
    expect(regras.consultas.ficha(id)).toEqual(antes);
    expect(editar(id, { tendencia: "leal e bom" })).toEqual({ ok: true });
    expect(simples(id)).toMatchObject({
      descricao: "Humanoide Pequeno (goblinoide), leal e bom",
      estado: { pvAtuais: 3, pvMaximos: 7, pvTemporarios: 2, condicoes: ["cego"] },
    });
  });

  test("o que falta ou está errado é recusado, com o nome do campo, e a Ficha não muda", () => {
    const id = criarGrak();
    const antes = regras.consultas.ficha(id);
    const semCa = editar(id, { ca: { valor: null, descricao: "" } });
    expect(semCa).toMatchObject({
      ok: false,
      erro: { codigo: "dados-invalidos", mensagem: expect.stringContaining("CA: falta preencher") },
    });
    expect(editar(id, { pv: { media: 0, formula: "" } })).toMatchObject({
      ok: false,
      erro: { mensagem: expect.stringContaining("PV") },
    });
    expect(regras.consultas.ficha(id)).toEqual(antes);
  });

  test("mudar o máximo mantém sem ferimentos quem tem todos os PV", () => {
    const id = criarGrak();
    editar(id, { pv: { media: 45, formula: "6d8+18" } });
    expect(simples(id).estado).toMatchObject({ pvAtuais: 45, pvMaximos: 45 });
  });

  test("um máximo menor limita os PV atuais, mas não perde o número anotado", () => {
    const id = criarGrak();
    editar(id, { pv: { media: 45, formula: "" } });
    regras.acoes.alterarEstado(id, { pvAtuais: 35 });
    // Como ao apagar o 45 e digitar 52, com a Ficha salva a cada tecla.
    editar(id, { pv: { media: 5, formula: "" } });
    expect(simples(id).estado).toMatchObject({ pvAtuais: 5, pvMaximos: 5 });
    editar(id, { pv: { media: 52, formula: "" } });
    expect(simples(id).estado).toMatchObject({ pvAtuais: 35, pvMaximos: 52 });
  });

  test("não há formulário para quem não usa a Ficha simples", () => {
    const pc = criar({ tipo: "pc", nome: "Ezmo" });
    expect(regras.consultas.rascunhoDaFicha(pc)).toBeNull();
    expect(regras.acoes.alterarFichaSimples(pc, {})).toMatchObject({ ok: false });
  });
});

/** Uma Ficha com algo próprio em cada parte. */
function criarGrakFerido(): string {
  const id = criarGrak();
  editar(id, { tendencia: "leal e mau", pv: { media: 20, formula: "" } });
  regras.acoes.alterarEstado(id, { pvAtuais: 9, pvTemporarios: 4, condicoes: ["caido"] });
  return id;
}

describe("trocar entre PC e NPC", () => {
  test("a Ficha simples de um NPC que vira PC fica guardada e volta inteira com ele", async () => {
    const id = criarGrakFerido();
    const antes = regras.consultas.ficha(id);
    expect(regras.acoes.alterarPersonagem(id, { tipo: "pc" })).toEqual({ ok: true });
    expect(regras.consultas.ficha(id)).toEqual({ tipo: "completa", simplesGuardada: true });
    await reabrir();
    expect(regras.consultas.ficha(id)).toEqual({ tipo: "completa", simplesGuardada: true });
    regras.acoes.alterarPersonagem(id, { tipo: "npc" });
    expect(regras.consultas.ficha(id)).toEqual(antes);
  });

  test("um PC que vira NPC continua com a Ficha completa", () => {
    const id = criar({ tipo: "pc", nome: "Ezmo" });
    regras.acoes.alterarPersonagem(id, { tipo: "npc" });
    expect(regras.consultas.ficha(id)).toEqual({ tipo: "completa", simplesGuardada: false });
  });
});

describe("escolher a Ficha de um NPC que já existe", () => {
  test("a simples nasce do zero ou de um Inimigo", () => {
    const [a, b] = [criar({ tipo: "npc", nome: "A" }), criar({ tipo: "npc", nome: "B" })];
    expect(regras.acoes.escolherFicha(a, { tipo: "simples" })).toEqual({ ok: true });
    expect(simples(a).dados).toMatchObject({ PV: "4 (1d8)" });
    const doLobo = { tipo: "simples", inimigo: "inimigo:wolf" } as const;
    expect(regras.acoes.escolherFicha(b, doLobo)).toEqual({ ok: true });
    expect(simples(b).dados).toMatchObject({ PV: "11 (2d8+2)" });
  });

  test("passar à completa guarda a simples, e voltar a ela a traz como estava", async () => {
    const id = criarGrakFerido();
    const antes = regras.consultas.ficha(id);
    expect(regras.acoes.escolherFicha(id, { tipo: "completa" })).toEqual({ ok: true });
    expect(regras.consultas.ficha(id)).toEqual({ tipo: "completa", simplesGuardada: true });
    // Ir a PC e voltar não troca a que ele usava.
    regras.acoes.alterarPersonagem(id, { tipo: "pc" });
    regras.acoes.alterarPersonagem(id, { tipo: "npc" });
    expect(regras.consultas.ficha(id)).toMatchObject({ tipo: "completa" });
    await reabrir();
    expect(regras.acoes.escolherFicha(id, { tipo: "simples" })).toEqual({ ok: true });
    expect(regras.consultas.ficha(id)).toEqual(antes);
  });

  test("uma Ficha simples que já existe não é trocada pela cópia de um Inimigo", () => {
    const id = criarGrakFerido();
    const doLobo = { tipo: "simples", inimigo: "inimigo:wolf" } as const;
    const recusa = { ok: false, erro: { mensagem: expect.stringContaining("já tem") } };
    const antes = regras.consultas.ficha(id);
    expect(regras.acoes.escolherFicha(id, doLobo)).toMatchObject(recusa);
    regras.acoes.escolherFicha(id, { tipo: "completa" });
    expect(regras.acoes.escolherFicha(id, doLobo)).toMatchObject(recusa);
    regras.acoes.escolherFicha(id, { tipo: "simples" });
    expect(regras.consultas.ficha(id)).toEqual(antes);
  });

  test("a de um PC é sempre a completa", () => {
    const id = criar({ tipo: "pc", nome: "Ezmo" });
    expect(regras.acoes.escolherFicha(id, { tipo: "simples" })).toMatchObject({
      ok: false,
      erro: { codigo: "dados-invalidos", mensagem: expect.stringContaining("PC") },
    });
    expect(regras.consultas.ficha(id)).toEqual({ tipo: "completa", simplesGuardada: false });
  });
});

describe("resumo na barra lateral", () => {
  test("mostra CA, PV e as ações, com o que está acontecendo com o NPC", () => {
    const id = criarGrak();
    const { secoes } = simples(id);
    const resumo = regras.consultas.resumo(id)!;
    expect(resumo.dados).toEqual([
      { rotulo: "Tipo", valor: "NPC" },
      { rotulo: "CA", valor: "15 (armadura de couro, escudo)" },
      { rotulo: "PV", valor: "7 de 7" },
    ]);
    expect(resumo.secoes?.map(({ titulo }) => titulo)).toEqual(["Ações"]);
    expect(resumo.secoes).toEqual(secoes.filter(({ titulo }) => titulo === "Ações"));
    expect(resumo.secoes?.[0]?.itens.map(({ nome }) => nome)).toEqual(["Cimitarra", "Arco Curto"]);

    regras.acoes.alterarEstado(id, {
      pvAtuais: 3,
      pvTemporarios: 5,
      condicoes: ["envenenado", "caido"],
    });
    expect(regras.consultas.resumo(id)?.dados.slice(2)).toEqual([
      { rotulo: "PV", valor: "3 de 7" },
      { rotulo: "PV temporários", valor: "5" },
      { rotulo: "Condições", valor: "envenenado, caído" },
    ]);
  });

  test("traz também reações e ações lendárias, mas não os traços", () => {
    const titulosDe = (inimigo: string) => {
      const id = criar({ tipo: "npc", nome: "X", ficha: { tipo: "simples", inimigo } });
      return regras.consultas.resumo(id)?.secoes?.map(({ titulo }) => titulo);
    };
    expect(titulosDe("inimigo:adult-red-dragon")).toEqual(["Ações", "Ações lendárias"]);
  });

  test("com a Ficha completa, ainda sem conteúdo, mostra só o que já mostrava", () => {
    const id = criarGrak();
    regras.acoes.alterarPersonagem(id, { tipo: "pc" });
    expect(regras.consultas.resumo(id)).toEqual({
      tipo: "personagem",
      id,
      nome: "Grak",
      dados: [{ rotulo: "Tipo", valor: "PC" }],
      imagem: null,
      texto: [],
    });
  });
});

describe("o NPC e o Inimigo de origem são independentes", () => {
  const verInimigo = (id: string) => regras.consultas.itemDaBiblioteca(id);

  test("mudar o NPC não muda o Inimigo, nem outro NPC criado dele", async () => {
    const outro = criarGrak();
    const antes = [verInimigo("inimigo:goblin"), regras.consultas.ficha(outro)];
    criarGrakFerido();
    expect([verInimigo("inimigo:goblin"), regras.consultas.ficha(outro)]).toEqual(antes);
    await reabrir();
    expect([verInimigo("inimigo:goblin"), regras.consultas.ficha(outro)]).toEqual(antes);
  });

  test("com Conteúdo próprio, mudar um não muda o outro, em nenhum dos sentidos", async () => {
    const chefe = idDe(regras.acoes.duplicarNaBiblioteca("inimigo:goblin"));
    const id = criar({ tipo: "npc", nome: "Grak", ficha: { tipo: "simples", inimigo: chefe } });
    const npcAntes = regras.consultas.ficha(id);

    const rascunho = regras.consultas.rascunhoDoItem(chefe)!;
    const dados = { ...(rascunho.dados as Rascunho), ca: { valor: 18, descricao: "" }, acoes: [] };
    expect(regras.acoes.alterarNaBiblioteca(chefe, { ...rascunho, dados })).toEqual({ ok: true });
    expect(regras.consultas.ficha(id)).toEqual(npcAntes);

    const chefeAntes = verInimigo(chefe);
    expect(chefeAntes?.dados[0]).toEqual({ rotulo: "CA", valor: "18" });
    editar(id, { ca: { valor: 12, descricao: "nu" }, tracos: [] });
    regras.acoes.alterarEstado(id, { pvAtuais: 1 });
    expect(verInimigo(chefe)).toEqual(chefeAntes);

    const npcDepois = regras.consultas.ficha(id);
    await reabrir();
    expect(verInimigo(chefe)).toEqual(chefeAntes);
    expect(regras.consultas.ficha(id)).toEqual(npcDepois);
  });

  test("importar outra versão do Inimigo não muda o NPC, e o próximo já nasce com ela", async () => {
    const goblin = srd.itens.find(({ chave }) => chave === "goblin")!;
    const pv = { media: 30, formula: "4d6+16" };
    const livro = {
      versaoDoFormato: 1,
      id: "livro",
      nome: "Livro",
      versao: 1,
      sistema: "dnd5e-2014",
      livro: "Livro de Teste",
      publicadoEm: "2014-09-30",
      itens: [{ ...goblin, dados: { ...goblin.dados, pv } }],
    };
    disco.colocarPacoteNoComputador("C:\\livro.json", JSON.stringify(livro));
    const id = criarGrak();
    const antes = regras.consultas.ficha(id);
    expect(await regras.acoes.importarPacote("C:\\livro.json")).toMatchObject({ ok: true });
    expect(regras.consultas.ficha(id)).toEqual(antes);
    expect(simples(criarGrak()).dados).toMatchObject({ PV: "30 (4d6+16)" });
    await reabrir();
    expect(regras.consultas.ficha(id)).toEqual(antes);
  });

  test("o NPC abre igual mesmo que o Inimigo não esteja mais na Biblioteca", async () => {
    const id = criarGrakFerido();
    const antes = regras.consultas.ficha(id);
    await regras.acoes.salvarPendencias();
    regras = montarApp(disco);
    await regras.acoes.iniciar();
    expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
    expect(verInimigo("inimigo:goblin")).toBeNull();
    expect(regras.consultas.ficha(id)).toEqual(antes);
  });
});

describe("a Ficha acompanha o Personagem", () => {
  test("duplicar leva a Ficha e o estado, e cada um segue o seu caminho", () => {
    const id = criarGrakFerido();
    const antes = regras.consultas.ficha(id);
    const copia = idDe(regras.acoes.duplicarPersonagem(id));
    expect(regras.consultas.ficha(copia)).toEqual(antes);
    editar(copia, { tendencia: "neutro" });
    regras.acoes.alterarEstado(copia, { pvAtuais: 1, condicoes: [] });
    expect(regras.consultas.ficha(id)).toEqual(antes);
  });

  test("excluir e restaurar a traz como estava, também a guardada", async () => {
    const [id, guardada] = [criarGrakFerido(), criarGrakFerido()];
    regras.acoes.alterarPersonagem(guardada, { tipo: "pc" });
    const antes = regras.consultas.ficha(id);
    for (const qual of [id, guardada]) regras.acoes.excluir(qual);
    expect(regras.consultas.ficha(id)).toBeNull();
    expect(regras.acoes.alterarEstado(id, { pvAtuais: 1 })).toMatchObject({ ok: false });
    await reabrir();
    for (const qual of [id, guardada]) expect(regras.acoes.restaurar(qual)).toEqual({ ok: true });
    regras.acoes.alterarPersonagem(guardada, { tipo: "npc" });
    expect(regras.consultas.ficha(id)).toEqual(antes);
    expect(regras.consultas.ficha(guardada)).toEqual(antes);
  });

  test("restaurar uma cópia de segurança traz a Ficha daquele momento", async () => {
    const id = criarGrakFerido();
    const antes = regras.consultas.ficha(id);
    await reabrir();
    regras.acoes.alterarEstado(id, { pvAtuais: 0 });
    await regras.acoes.salvarPendencias();
    const copias = await regras.acoes.listarCopias(PASTA);
    if (!copias.ok) throw new Error(copias.erro.mensagem);
    const [ultima] = copias.copias;
    expect(await regras.acoes.restaurarCopia(PASTA, ultima!.id)).toEqual({ ok: true });
    expect(regras.consultas.ficha(id)).toEqual(antes);
  });
});

describe("abrir o que está no disco", () => {
  const anotacoes = [{ tipo: "paragrafo", trechos: [{ texto: "Olhos " }, { link: "p" }] }];
  const npc = { id: "n", tipo: "npc", nome: "Ireena", anotacoes, imagem: "imagens/a.png" };
  const pc = { id: "p", tipo: "pc", nome: "Ezmo", anotacoes: [], imagem: null };

  async function abrirCom(conteudo: object): Promise<Resultado> {
    disco.colocar(PASTA, "personagens.json", JSON.stringify(conteudo));
    await abrir();
    return regras.acoes.abrirCampanha(PASTA);
  }

  test("Personagens de antes das Fichas, também os da Lixeira, abrem sem perder nada", async () => {
    const excluidoEm = "2026-01-02T10:00:00.000Z";
    const excluido = { ...npc, id: "x", nome: "Izek" };
    const antigo = {
      versaoDoFormato: 3,
      personagens: [npc, pc],
      lixeira: [{ excluidoEm, item: excluido }],
    };
    expect(await abrirCom(antigo)).toEqual({ ok: true });
    const conferir = () => {
      expect(regras.consultas.personagem("n")).toMatchObject(npc);
      expect(regras.consultas.personagem("p")).toMatchObject(pc);
      expect(regras.consultas.lixeira()).toEqual([
        { tipo: "personagem", id: "x", nome: "Izek", excluidoEm },
      ]);
      expect(regras.consultas.ficha("p")).toEqual({ tipo: "completa", simplesGuardada: false });
    };
    conferir();
    expect(regras.consultas.ficha("n")).toEqual({ tipo: "completa", simplesGuardada: false });

    // A primeira mudança regrava o arquivo no formato novo.
    expect(regras.acoes.escolherFicha("n", { tipo: "simples" })).toEqual({ ok: true });
    await reabrir();
    conferir();
    expect(simples("n").dados).toMatchObject({ CA: "10" });
    regras.acoes.restaurar("x");
    expect(regras.consultas.personagem("x")).toMatchObject(excluido);
  });

  const comFicha = (mudar: (npc: Rascunho & { fichaSimples: any }) => void) => {
    const guardado = JSON.parse(disco.conteudo(PASTA, "personagens.json")!);
    mudar(guardado.personagens[0]);
    return guardado;
  };

  test.each<[string, Parameters<typeof comFicha>[0]]>([
    ["sem a Ficha simples que usa", (npc) => (npc.fichaSimples = null)],
    ["com um tipo de Ficha desconhecido", (npc) => ((npc as any).tipoDeFicha = "media")],
    ["com um atributo a menos", (npc) => delete npc.fichaSimples.dados.atributos.des],
    ["sem o estado", (npc) => delete npc.fichaSimples.estado],
    ["com PV que não são um número", (npc) => (npc.fichaSimples.estado.pvAtuais = "7")],
    ["com uma condição desconhecida", (npc) => (npc.fichaSimples.estado.condicoes = ["feliz"])],
  ])("um NPC %s é dado como danificado, e o arquivo não muda", async (_caso, mudar) => {
    criarGrak();
    await regras.acoes.salvarPendencias();
    const conteudo = comFicha(mudar);
    expect(await abrirCom(conteudo)).toMatchObject({
      ok: false,
      erro: { codigo: "arquivo-danificado", mensagem: expect.stringContaining("personagens.json") },
    });
    expect(disco.conteudo(PASTA, "personagens.json")).toBe(JSON.stringify(conteudo));
  });
});
