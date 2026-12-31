import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import type {
  ModuloDeRegras,
  Moedas,
  MudancaDaFichaCompleta,
  MudancaNoInventario,
  Resultado,
  ResultadoDaCriacao,
} from "../../src/regras";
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

const mensagem = (resultado: Resultado) => (resultado.ok ? "" : resultado.erro.mensagem);

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

const mudar = (id: string, mudanca: MudancaDaFichaCompleta): Resultado =>
  regras.acoes.alterarFichaCompleta(id, mudanca);

function criar(mudanca: MudancaDaFichaCompleta = guerreiro): string {
  const id = idDe(regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ismark" }));
  expect(mudar(id, mudanca)).toEqual({ ok: true });
  return id;
}

/** Põe um item da Biblioteca no inventário, já com esta mudança, e devolve a linha dele. */
function por(id: string, qual: string, mudanca: MudancaNoInventario = {}): string {
  const linha = idDe(regras.acoes.acrescentarAoInventario(id, { item: qual }));
  expect(alterar(id, linha, mudanca)).toEqual({ ok: true });
  return linha;
}
const equipar = (id: string, qual: string, mudanca: MudancaNoInventario = {}) =>
  por(id, qual, { equipado: true, ...mudanca });
const alterar = (id: string, linha: string, mudanca: MudancaNoInventario) =>
  regras.acoes.alterarNoInventario(id, linha, mudanca);

const ficha = (id: string) => fichaCompletaDe(regras, id);
const linhas = (id: string) => ficha(id).inventario.itens;
const linha = (id: string, qual: string) => linhas(id).find((outra) => outra.id === qual)!;
const valor = (id: string, chave: string) => valoresPorChave(ficha(id))[chave]!;
const escrito = (id: string, chave: string) => valor(id, chave).escrito;
const parcelas = (id: string, chave: string) =>
  valor(id, chave).parcelas.map(({ origem, escrito }) => `${origem}: ${escrito}`);
const arquivo = () => JSON.parse(disco.conteudo(PASTA, "personagens.json")!);
const gravada = async () => {
  await regras.acoes.salvarPendencias();
  return arquivo().personagens[0].fichaCompleta;
};
const mudarMoedas = (id: string, moedas: Partial<Moedas>) => regras.acoes.alterarMoedas(id, moedas);

/** Anão: Constituição 14 + 2. Modificadores: Força +3, Destreza +2, Constituição +3. */
const guerreiro: MudancaDaFichaCompleta = {
  raca: "raca:dwarf",
  subRaca: "sub-raca:hill-dwarf",
  classe: "classe:fighter",
  antecedente: "antecedente:acolyte",
  nivel: 1,
  atributos: { for: 16, des: 14, con: 14, int: 10, sab: 12, car: 8 },
};

const escolherEstilo = (id: string, estilo: string) =>
  mudar(id, {
    decisoes: [{ origem: "classe:fighter", chave: "fighting-style", nivel: 1, vez: 1, opcoes: [estilo] }],
  });

/** O guerreiro com um antecedente que dá estes Efeitos. */
async function comEfeitos(...efeitos: Objeto[]): Promise<string> {
  await reabrir(
    item("antecedente", "training", "Treino", {
      caracteristicas: [{ nome: "Treino", texto: [paragrafo("Um texto.")] }],
      efeitos,
    }),
  );
  return criar({ ...guerreiro, antecedente: "antecedente:training" });
}

describe("o que o Personagem carrega", () => {
  test("itens da Biblioteca e só de texto têm quantidade, podem ser equipados e continuam ao reabrir", async () => {
    const id = criar();
    const flechas = por(id, "equipamento:arrows", { quantidade: 3 });
    const carta = idDe(regras.acoes.acrescentarAoInventario(id, { nome: "  Carta de Strahd " }));
    expect(alterar(id, carta, { equipado: true })).toEqual({ ok: true });
    const conferir = () =>
      expect(linhas(id)).toMatchObject([
        { id: flechas, item: "equipamento:arrows", nome: "Flechas (20)", quantidade: 3, equipado: false, avisos: [] },
        { id: carta, item: null, nome: "Carta de Strahd", quantidade: 1, equipado: true, avisos: [] },
      ]);
    conferir();
    await reabrir();
    conferir();
    expect(regras.acoes.retirarDoInventario(id, flechas)).toEqual({ ok: true });
    expect(linhas(id).map(({ nome }) => nome)).toEqual(["Carta de Strahd"]);
    expect(alterar(id, carta, { nome: "Carta queimada" })).toEqual({ ok: true });
    expect(linhas(id)[0]!.nome).toBe("Carta queimada");
  });

  test("o mesmo item pode estar em duas linhas, e cada uma é à parte", () => {
    const id = criar();
    const [uma, outra] = [por(id, "equipamento:dagger"), por(id, "equipamento:dagger")];
    alterar(id, outra, { quantidade: 4 });
    expect(linha(id, uma).quantidade).toBe(1);
    expect(linha(id, outra).quantidade).toBe(4);
  });

  test("o arquivo guarda a referência e o que é do Personagem, nunca o que se calcula", async () => {
    const id = criar();
    const espada = equipar(id, "equipamento:longsword");
    await regras.acoes.salvarPendencias();
    expect(arquivo().personagens[0].inventario).toEqual({
      itens: [
        {
          id: espada,
          item: "equipamento:longsword",
          nome: null,
          base: null,
          peso: null,
          quantidade: 1,
          equipado: true,
          sintonizado: false,
        },
      ],
      moedas: { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 },
    });
  });

  test("o que não serve é recusado, e nada muda", () => {
    const id = criar();
    const flechas = por(id, "equipamento:arrows");
    const carta = idDe(regras.acoes.acrescentarAoInventario(id, { nome: "Carta" }));
    const antes = ficha(id);
    const { acrescentarAoInventario, retirarDoInventario } = regras.acoes;
    expect(mensagem(acrescentarAoInventario(id, { item: "magia:fireball" }))).toContain("não pode ir para o inventário");
    expect(mensagem(acrescentarAoInventario(id, { item: "equipamento:sumiu" }))).toContain("não está mais na Biblioteca");
    expect(mensagem(acrescentarAoInventario(id, { nome: "  " }))).toBe("Dê um nome ao item.");
    for (const quantidade of [0, 1.5, -1, Number.NaN, 100_000]) {
      expect(mensagem(alterar(id, flechas, { quantidade }))).toBe(
        "A quantidade deve ser um número inteiro de 1 a 99.999.",
      );
    }
    expect(mensagem(alterar(id, flechas, { nome: "Outra" }))).toContain("nome da Biblioteca");
    expect(mensagem(alterar(id, carta, { nome: "" }))).toBe("Dê um nome ao item.");
    expect(mensagem(alterar(id, flechas, { sintonizado: true }))).toContain("não precisa de sintonização");
    expect(mensagem(alterar(id, "outra", { quantidade: 2 }))).toBe("Este item não está mais no inventário.");
    expect(mensagem(retirarDoInventario(id, "outra"))).toBe("Este item não está mais no inventário.");
    expect(ficha(id)).toEqual(antes);
  });

  test("a busca só oferece equipamentos e itens mágicos", () => {
    const nomes = (busca: string) =>
      regras.consultas.sugestoesParaInventario(busca).map(({ nome }) => nome);
    expect(nomes("escudo")).toEqual(["Escudo"]);
    expect(nomes("longsword")).toEqual(["Espada Longa"]);
    expect(nomes("manto")).toEqual(["Manto de Proteção"]);
    expect(nomes("goblin")).toEqual([]);
    expect(nomes("Ismark")).toEqual([]);
  });
});

describe("o Inventário de um NPC de Ficha simples", () => {
  const criarNpc = () =>
    idDe(
      regras.acoes.criarPersonagem({
        tipo: "npc",
        nome: "Bildrath",
        ficha: { tipo: "simples", inimigo: "inimigo:goblin" },
      }),
    );
  const usar = (id: string, tipo: "simples" | "completa") =>
    expect(regras.acoes.escolherFicha(id, { tipo })).toEqual({ ok: true });
  const simples = (id: string) => {
    const emUso = regras.consultas.ficha(id);
    if (emUso?.tipo !== "simples") throw new Error("Não usa a Ficha simples.");
    return emUso;
  };
  const inventario = (id: string) => regras.consultas.ficha(id)!.inventario;

  test("recebe itens da Biblioteca, itens só com nome e dinheiro, e continua ao reabrir", async () => {
    const id = criarNpc();
    expect(inventario(id)).toMatchObject({ itens: [], peso: { total: "0 kg", semPeso: [] } });
    const cota = por(id, "equipamento:chain-mail", { quantidade: 2 }); // 27,5 kg cada
    const carta = idDe(regras.acoes.acrescentarAoInventario(id, { nome: "Livro-caixa" }));
    expect(alterar(id, carta, { peso: 0.5 })).toEqual({ ok: true });
    expect(regras.acoes.alterarMoedas(id, { po: 150 })).toEqual({ ok: true });
    expect(mensagem(regras.acoes.alterarMoedas(id, { po: -1 }))).toContain("a partir de 0");
    const conferir = () => {
      expect(inventario(id).itens).toMatchObject([
        { id: cota, nome: "Cota de Malha", quantidade: 2, peso: "55 kg" },
        { id: carta, item: null, nome: "Livro-caixa", peso: "0,5 kg" },
      ]);
      expect(inventario(id).moedas.find(({ moeda }) => moeda === "po")).toMatchObject({ quantidade: 150 });
      expect(inventario(id).peso).toEqual({ total: "57 kg", semPeso: [] });
    };
    conferir();
    await reabrir();
    conferir();
    expect(regras.acoes.retirarDoInventario(id, cota)).toEqual({ ok: true });
    expect(inventario(id).itens.map(({ nome }) => nome)).toEqual(["Livro-caixa"]);
  });

  test("é o mesmo ao passar à Ficha completa e de volta, e o que muda em uma aparece na outra", () => {
    const id = criarNpc();
    const escudo = por(id, "equipamento:shield", { equipado: true });
    mudarMoedas(id, { pp: 8 });
    const naSimples = inventario(id);
    usar(id, "completa");
    expect(ficha(id).inventario).toMatchObject(naSimples);
    expect(escrito(id, "ca")).toBe("—"); // falta a Destreza
    mudar(id, { atributos: { des: 14 } });
    expect(parcelas(id, "ca")).toEqual(["Base: 10", "Modificador de Destreza: +2", "Escudo: +2"]);
    alterar(id, escudo, { quantidade: 2 });
    usar(id, "simples");
    expect(inventario(id).itens).toMatchObject([{ id: escudo, quantidade: 2, equipado: true }]);
    expect(inventario(id).moedas.find(({ moeda }) => moeda === "pp")!.quantidade).toBe(8);
  });

  test("nada nele muda os números da Ficha simples, nem traz avisos das regras da completa", () => {
    const id = criarNpc();
    const numeros = () => {
      const { inventario: _, ...resto } = simples(id);
      return resto;
    };
    const antes = numeros();
    const resumo = regras.consultas.resumo(id);
    const manto = por(id, "item-magico:cloak-of-protection", { equipado: true });
    por(id, "equipamento:chain-mail", { equipado: true, quantidade: 1000 });
    expect(inventario(id).itens.map(({ avisos }) => avisos)).toEqual([[], []]);
    expect(alterar(id, manto, { sintonizado: true })).toEqual({ ok: true });
    expect(numeros()).toEqual(antes);
    expect(regras.consultas.resumo(id)).toEqual(resumo);
  });

  test("uma arma mágica pode ser escolhida nela, e retirá-la leva o que a Ficha completa guardava dela", async () => {
    const id = criarNpc();
    const arma = por(id, "item-magico:weapon-1-2-or-3");
    expect(regras.consultas.basesDoInventario(id)[arma]).toContainEqual({
      valor: "equipamento:longsword",
      rotulo: "Espada Longa",
    });
    expect(alterar(id, arma, { base: "equipamento:longsword", equipado: true })).toEqual({ ok: true });
    expect(inventario(id).itens[0]).toMatchObject({ nome: "Espada Longa (Arma +1, +2 ou +3)", peso: "1,5 kg" });
    usar(id, "completa");
    mudar(id, guerreiro);
    const { alvo } = ficha(id).decisoes.find(({ alvo }) => alvo.linha === arma)!;
    expect(mudar(id, { decisoes: [{ ...alvo, opcoes: ["plus-1"] }] })).toEqual({ ok: true });
    expect(mudar(id, { fixados: { [`ataque:${arma}`]: 9 } })).toEqual({ ok: true });
    usar(id, "simples");
    expect(regras.acoes.retirarDoInventario(id, arma)).toEqual({ ok: true });
    expect(await gravada()).toMatchObject({ decisoes: [], fixados: {} });
  });

  test("“onde é citado” mostra quem tem o item, com as duas Fichas, também na que está fora de uso", () => {
    const [npc, pc] = [criarNpc(), criar()];
    por(npc, "item-magico:weapon-1-2-or-3", { base: "equipamento:longsword" });
    por(pc, "equipamento:longsword");
    const quemTem = () => regras.consultas.citacoes("equipamento:longsword").map(({ nome }) => nome);
    expect(quemTem()).toEqual(["Bildrath", "Ismark"]);
    usar(npc, "completa");
    expect(quemTem()).toEqual(["Bildrath", "Ismark"]);
  });

  test("um item que saiu da Biblioteca continua nele, avisado", async () => {
    const lampiao = item("equipamento", "lamp", "Lampião Azul", { categoria: "equipamento", peso: 1 });
    await reabrir(lampiao);
    const id = criarNpc();
    por(id, "equipamento:lamp");
    await reabrir();
    expect(inventario(id).itens).toMatchObject([
      {
        nome: "Lampião Azul (ausente: Pacote “Pacote de Teste”)",
        avisos: ["Não está na Biblioteca deste computador. Volta a valer quando ela o tiver."],
      },
    ]);
  });
});

describe("CA com o que está vestido", () => {
  const ca = (id: string) => valor(id, "ca");

  test("sem armadura; leve, com toda a Destreza; média, até +2; pesada, sem Destreza", () => {
    const id = criar({ ...guerreiro, atributos: { ...guerreiro.atributos, des: 18 } });
    expect(ca(id)).toMatchObject({ rotulo: "CA", escrito: "14" });
    const couro = equipar(id, "equipamento:leather");
    expect(parcelas(id, "ca")).toEqual(["Armadura de Couro: 11", "Modificador de Destreza: +4"]);
    expect(escrito(id, "ca")).toBe("15");
    alterar(id, couro, { equipado: false });
    expect(escrito(id, "ca")).toBe("14");
    const camisao = equipar(id, "equipamento:chain-shirt");
    expect(escrito(id, "ca")).toBe("15"); // 13 + 2
    expect(parcelas(id, "ca")).toEqual(["Camisão de Malha: 13", "Modificador de Destreza, até +2: +2"]);
    regras.acoes.retirarDoInventario(id, camisao);
    equipar(id, "equipamento:chain-mail");
    expect(parcelas(id, "ca")).toEqual(["Cota de Malha: 16"]);
  });

  test("Destreza negativa pesa na armadura média e não na pesada", () => {
    const id = criar({ ...guerreiro, atributos: { ...guerreiro.atributos, des: 8 } });
    const camisao = equipar(id, "equipamento:chain-shirt");
    expect(escrito(id, "ca")).toBe("12");
    alterar(id, camisao, { equipado: false });
    equipar(id, "equipamento:chain-mail");
    expect(escrito(id, "ca")).toBe("16");
  });

  test("o escudo se soma, com e sem armadura; carregado sem equipar, não conta", () => {
    const id = criar();
    const escudo = por(id, "equipamento:shield");
    expect(escrito(id, "ca")).toBe("12");
    alterar(id, escudo, { equipado: true });
    expect(parcelas(id, "ca")).toEqual(["Base: 10", "Modificador de Destreza: +2", "Escudo: +2"]);
    equipar(id, "equipamento:chain-mail");
    expect(escrito(id, "ca")).toBe("18");
  });

  test("o que vale só com armadura passa a contar com ela, e volta a ser lembrado sem ela", () => {
    const id = criar();
    escolherEstilo(id, "defense");
    // Escudo não é armadura.
    equipar(id, "equipamento:shield");
    expect(escrito(id, "ca")).toBe("14");
    expect(ca(id).situacionais).toHaveLength(1);
    const cota = equipar(id, "equipamento:chain-mail");
    expect(escrito(id, "ca")).toBe("19"); // 16 + 2 + 1
    expect(ca(id).situacionais).toEqual([]);
    alterar(id, cota, { equipado: false });
    expect(escrito(id, "ca")).toBe("14");
  });

  test("cada bônus de deslocamento conta conforme a armadura vestida", async () => {
    const id = await comEfeitos(
      { tipo: "bonus", em: "deslocamento", valor: 3, quando: "sem-armadura-nem-escudo", modo: "caminhada" },
      { tipo: "bonus", em: "deslocamento", valor: 1.5, quando: "sem-armadura-pesada", modo: "caminhada" },
    );
    const caminhada = () => escrito(id, "deslocamento:caminhada");
    expect(caminhada()).toBe("12 m"); // 7,5 do anão
    const escudo = equipar(id, "equipamento:shield");
    expect(caminhada()).toBe("9 m");
    alterar(id, escudo, { equipado: false });
    const couro = equipar(id, "equipamento:leather");
    expect(caminhada()).toBe("9 m");
    alterar(id, couro, { equipado: false });
    equipar(id, "equipamento:chain-mail");
    expect(caminhada()).toBe("7,5 m");
    expect(valor(id, "deslocamento:caminhada").situacionais).toHaveLength(2);
  });

  test("uma fórmula de CA vale só sem armadura e, se não aceita escudo, também sem ele", async () => {
    const id = await comEfeitos(
      { tipo: "formula-de-ca", base: 10, atributos: ["des", "con"], escudo: false },
      { tipo: "formula-de-ca", base: 13, atributos: [], escudo: true },
    );
    expect(escrito(id, "ca")).toBe("15"); // 10 + 2 + 3
    const escudo = equipar(id, "equipamento:shield");
    expect(parcelas(id, "ca")).toEqual(["Base (Treino): 13", "Escudo: +2"]);
    expect(ca(id).situacionais).toEqual([
      "CA sem armadura: 10 + Destreza + Constituição; não pode usar escudo (Treino)",
    ]);
    alterar(id, escudo, { equipado: false });
    equipar(id, "equipamento:leather");
    expect(parcelas(id, "ca")).toEqual(["Armadura de Couro: 11", "Modificador de Destreza: +2"]);
    expect(ca(id).situacionais).toHaveLength(2);
  });

  test("de duas armaduras ou dois escudos equipados, vale o de maior CA, e o outro avisa", async () => {
    await reabrir(
      item("equipamento", "buckler", "Broquel", { categoria: "armadura", armadura: "escudo", ca: 1 }),
    );
    const id = criar();
    const couro = equipar(id, "equipamento:leather"); // 11 + 2
    const camisao = equipar(id, "equipamento:chain-shirt"); // 13 + 2
    const broquel = equipar(id, "equipamento:buckler");
    const escudo = equipar(id, "equipamento:shield");
    expect(parcelas(id, "ca")).toEqual([
      "Camisão de Malha: 13",
      "Modificador de Destreza, até +2: +2",
      "Escudo: +2",
    ]);
    expect(linha(id, couro).avisos).toEqual([
      "Não conta: só uma armadura vale por vez, e a que dá a maior CA é “Camisão de Malha”.",
    ]);
    expect(linha(id, broquel).avisos).toEqual([
      "Não conta: só um escudo vale por vez, e o que dá a maior CA é “Escudo”.",
    ]);
    expect([...linha(id, camisao).avisos, ...linha(id, escudo).avisos]).toEqual([]);
  });

  test("falta de proficiência, de Força e a desvantagem em Furtividade são avisadas, sem bloquear", () => {
    const id = criar({
      ...guerreiro,
      classe: "classe:wizard",
      atributos: { ...guerreiro.atributos, for: 12 },
    });
    const cota = equipar(id, "equipamento:chain-mail");
    expect(escrito(id, "ca")).toBe("16");
    expect(linha(id, cota).avisos).toEqual([
      "Sem proficiência em armaduras pesadas: há desvantagem em ataques, testes de habilidade e testes de resistência de Força e Destreza, e não dá para conjurar magias.",
      "Pede Força 13. Com menos, o deslocamento cai 3 m, salvo se uma característica disser o contrário. A Ficha não desconta.",
    ]);
    expect(valor(id, "pericia:furtividade").situacionais).toEqual(["desvantagem, por Cota de Malha"]);
    alterar(id, cota, { equipado: false });
    expect(linha(id, cota).avisos).toEqual([]);
    expect(valor(id, "pericia:furtividade").situacionais).toEqual([]);
    alterar(id, cota, { equipado: true });
    mudar(id, { classe: "classe:fighter", atributos: { for: 13 } });
    expect(linha(id, cota).avisos).toEqual([]);
  });

  test("uma escolha pendente só deixa a CA parcial se puder mudá-la com o que ele veste", () => {
    const id = criar();
    expect(ca(id).ressalvas).toEqual([]);
    equipar(id, "equipamento:leather");
    expect(ca(id).ressalvas).toEqual(["Falta escolher: Guerreiro, Estilo de Luta."]);
  });
});

describe("ataques", () => {
  const ataque = (id: string, linha = "desarmado") =>
    ficha(id).ataques.find((outro) => outro.id === linha)!;
  /** Como "+5, 1d8+3 cortante; 1d10+3 cortante". */
  const resumo = (id: string, linha?: string) => {
    const { ataque: acerto, danos } = ataque(id, linha);
    return `${acerto.escrito}, ${danos.map(({ valor, tipo }) => `${valor.escrito} ${tipo}`).join("; ")}`;
  };
  const nomes = (id: string) => ficha(id).ataques.map(({ nome }) => nome);

  test("o desarmado está sempre disponível, com proficiência e 1 de dano mais a Força", () => {
    const id = criar();
    expect(nomes(id)).toEqual(["Ataque desarmado"]);
    expect(resumo(id)).toBe("+5, 4 concussão");
    expect(parcelas(id, "ataque:desarmado")).toEqual([
      "Modificador de Força: +3",
      "Bônus de proficiência (Ataque desarmado): +2",
    ]);
    expect(parcelas(id, "dano:desarmado")).toEqual(["Golpe desarmado: 1", "Modificador de Força: +3"]);
    expect(ataque(id).danos[0]!.dado).toBeNull();
    mudar(id, { atributos: { for: 6 } });
    // O dano nunca é negativo.
    expect(resumo(id)).toBe("+0, 0 concussão");
  });

  test("cada arma equipada é um ataque: Força, corpo a corpo; Destreza, à distância; a maior, com acuidade", () => {
    const id = criar({ ...guerreiro, atributos: { ...guerreiro.atributos, for: 12, des: 16 } });
    const machadinha = equipar(id, "equipamento:handaxe");
    const arco = equipar(id, "equipamento:longbow");
    const adaga = equipar(id, "equipamento:dagger");
    por(id, "equipamento:greatsword");
    equipar(id, "equipamento:arrows");
    expect(nomes(id)).toEqual(["Machadinha", "Arco Longo", "Adaga", "Ataque desarmado"]);
    expect(resumo(id, machadinha)).toBe("+3, 1d6+1 cortante");
    expect(resumo(id, arco)).toBe("+5, 1d8+3 perfurante");
    expect(resumo(id, adaga)).toBe("+5, 1d4+3 perfurante");
    expect(ataque(id, machadinha).detalhe).toBe(
      "Arma simples corpo a corpo, leve, arremesso (distância 6/18 m)",
    );
    expect(ataque(id, arco).danos[0]).toMatchObject({ dado: "1d8", tipo: "perfurante", valor: { valor: 3 } });
    mudar(id, { atributos: { for: 18 } });
    expect(resumo(id, adaga)).toBe("+6, 1d4+4 perfurante");
    expect(parcelas(id, `ataque:${adaga}`)[0]).toBe("Modificador de Força: +4");
  });

  test("um dardo é arma à distância com acuidade", () => {
    const id = criar(); // Força +3, Destreza +2
    escolherEstilo(id, "archery");
    const dardo = equipar(id, "equipamento:dart");
    expect(resumo(id, dardo)).toBe("+7, 1d4+3 perfurante"); // 3 + 2 + 2 da Arquearia
  });

  test("a versátil tem o dano com uma e com duas mãos; a parcela de cada um diz de onde vem", () => {
    const id = criar();
    const espada = equipar(id, "equipamento:longsword");
    expect(resumo(id, espada)).toBe("+5, 1d8+3 cortante; 1d10+3 cortante");
    expect(ataque(id, espada).danos.map(({ rotulo }) => rotulo)).toEqual(["Dano", "Dano com duas mãos"]);
    expect(parcelas(id, `dano:${espada}`)).toEqual(["Espada Longa: 1d8", "Modificador de Força: +3"]);
    expect(parcelas(id, `ataque:${espada}`)).toEqual([
      "Modificador de Força: +3",
      "Bônus de proficiência (Guerreiro): +2",
    ]);
    mudar(id, { atributos: { for: 8 } });
    expect(resumo(id, espada)).toBe("+1, 1d8−1 cortante; 1d10−1 cortante");
    mudar(id, { atributos: { for: 10 } });
    expect(resumo(id, espada)).toBe("+2, 1d8 cortante; 1d10 cortante");
  });

  test("a proficiência só entra com a arma certa, e a falta dela é avisada", () => {
    const id = criar({ ...guerreiro, raca: "raca:elf", subRaca: "sub-raca:high-elf", classe: "classe:wizard" });
    // O mago é proficiente com adaga; o alto elfo, com espada longa; nenhum dos dois, com a machadinha.
    const adaga = equipar(id, "equipamento:dagger");
    const espada = equipar(id, "equipamento:longsword");
    const machadinha = equipar(id, "equipamento:handaxe");
    expect(resumo(id, adaga)).toBe("+5, 1d4+3 perfurante");
    expect(ataque(id, espada).ataque.escrito).toBe("+5");
    expect(resumo(id, machadinha)).toBe("+3, 1d6+3 cortante");
    expect(linha(id, machadinha).avisos).toEqual([
      "Sem proficiência com esta arma: o ataque não soma o bônus de proficiência.",
    ]);
    expect([...linha(id, adaga).avisos, ...linha(id, espada).avisos]).toEqual([]);
  });

  test("Arquearia vale só para armas à distância, e não para uma corpo a corpo arremessada", () => {
    const id = criar();
    escolherEstilo(id, "archery");
    const arco = equipar(id, "equipamento:longbow");
    const machadinha = equipar(id, "equipamento:handaxe");
    expect(ataque(id, arco).ataque.escrito).toBe("+6"); // 2 + 2 + 2
    expect(ataque(id, machadinha).ataque.escrito).toBe("+5");
    // O que já entrou em um ataque não é repetido à parte.
    expect(ficha(id).listas.map(({ titulo }) => titulo)).not.toContain("Bônus em ataques e dano");
  });

  test("Duelismo pede uma arma corpo a corpo em uma mão e nenhuma outra; um escudo não atrapalha", () => {
    const id = criar();
    escolherEstilo(id, "dueling");
    const espada = equipar(id, "equipamento:longsword");
    equipar(id, "equipamento:shield");
    expect(resumo(id, espada)).toBe("+5, 1d8+5 cortante; 1d10+3 cortante");
    const adaga = equipar(id, "equipamento:dagger");
    expect(resumo(id, espada)).toBe("+5, 1d8+3 cortante; 1d10+3 cortante");
    expect(valor(id, `dano:${espada}`).situacionais).toEqual([
      "+2 nas jogadas de dano com uma arma corpo a corpo em uma das mãos e nenhuma outra arma (Guerreiro, Estilo de Luta, Duelismo)",
    ]);
    alterar(id, adaga, { equipado: false });
    alterar(id, espada, { equipado: false });
    const grande = equipar(id, "equipamento:greatsword");
    expect(resumo(id, grande)).toBe("+5, 2d6+3 cortante");
    expect(linha(id, grande).avisos).toEqual(["Pede as duas mãos, mas há um escudo equipado."]);
  });

  test("cada bônus vai para as armas de que fala; o desarmado tem os dele", async () => {
    const bonus = (em: string, com: string, valor: number) => ({ tipo: "bonus", em, com, valor });
    const id = await comEfeitos(
      bonus("ataque", "armas", 1),
      bonus("dano", "armas-corpo-a-corpo", 2),
      bonus("dano", "desarmado", 4),
      bonus("ataque", "magias", 8),
    );
    const espada = equipar(id, "equipamento:shortsword");
    const arco = equipar(id, "equipamento:shortbow");
    expect(resumo(id, espada)).toBe("+6, 1d6+5 perfurante");
    expect(resumo(id, arco)).toBe("+5, 1d6+2 perfurante");
    expect(resumo(id)).toBe("+5, 8 concussão");
    expect(ficha(id).listas.find(({ titulo }) => titulo === "Bônus em ataques e dano")?.itens).toEqual([
      { nome: "+8 nas jogadas de ataque com magias", origem: "Treino" },
    ]);
  });

  test("uma arma sem dano, como a rede, só tem o ataque", async () => {
    await reabrir(
      item("equipamento", "net", "Rede", {
        categoria: "arma", grupo: "marcial", alcance: "a-distancia",
        propriedades: ["especial", "arremesso"], distancia: { normal: 1.5, maxima: 4.5 },
      }),
    );
    const id = criar();
    const rede = equipar(id, "equipamento:net");
    expect(ataque(id, rede)).toMatchObject({ ataque: { escrito: "+4" }, danos: [] });
  });

  test("o que falta deixa o ataque sem valor ou parcial, e diz o quê", () => {
    const id = criar({ ...guerreiro, atributos: { ...guerreiro.atributos, for: null } });
    const espada = equipar(id, "equipamento:longsword");
    const adaga = equipar(id, "equipamento:dagger");
    const arco = equipar(id, "equipamento:longbow");
    expect(valor(id, `ataque:${espada}`)).toMatchObject({ escrito: "—", faltam: ["o valor de Força"] });
    expect(valor(id, `dano:${espada}`).escrito).toBe("—");
    // Sem a Força, não dá para saber qual das duas é a maior.
    expect(valor(id, `ataque:${adaga}`).valor).toBeNull();
    // O estilo de luta ainda por escolher pode mudar o ataque com o arco e o dano com uma espada só.
    const falta = ["Falta escolher: Guerreiro, Estilo de Luta."];
    expect(valor(id, `ataque:${arco}`)).toMatchObject({ escrito: "+4", ressalvas: falta });
    expect(valor(id, `dano:${arco}`).ressalvas).toEqual([]);
    mudar(id, { atributos: { for: 16 } });
    alterar(id, adaga, { equipado: false });
    alterar(id, arco, { equipado: false });
    expect(valor(id, `dano:${espada}`).ressalvas).toEqual(falta);
    expect(valor(id, `ataque:${espada}`).ressalvas).toEqual([]);
    mudar(id, { classe: null });
    expect(valor(id, `ataque:${espada}`).ressalvas).toContain("Falta escolher a classe.");
    expect(linha(id, espada).avisos).toEqual([]);
  });

  test("ataque e dano podem ser fixados, um por linha, e só aquela arma muda", async () => {
    const id = criar();
    const [uma, outra] = [equipar(id, "equipamento:longsword"), equipar(id, "equipamento:longsword")];
    const fixados = { [`ataque:${uma}`]: 9, [`dano:${uma}`]: 6, [`dano-duas-maos:${uma}`]: 0, "dano:desarmado": 7 };
    expect(mudar(id, { fixados })).toEqual({ ok: true });
    const conferir = () => {
      expect(resumo(id, uma)).toBe("+9, 1d8+6 cortante; 1d10 cortante");
      expect(resumo(id, outra)).toBe("+5, 1d8+3 cortante; 1d10+3 cortante");
      expect(resumo(id)).toBe("+5, 7 concussão");
      expect(valor(id, `dano:${uma}`).calculado).toMatchObject({ valor: 3, escrito: "1d8+3" });
    };
    conferir();
    await reabrir();
    conferir();
    mudar(id, { fixados: { "modificador:for": 5 } });
    expect(resumo(id, outra)).toBe("+7, 1d8+5 cortante; 1d10+5 cortante");
    // Guardada, ela volta com o que foi fixado; retirada, leva os dela.
    alterar(id, uma, { equipado: false });
    expect(ficha(id).fixadosSemUso).toEqual([
      { chave: `ataque:${uma}`, rotulo: "Ataque com Espada Longa", escrito: "+9" },
      { chave: `dano:${uma}`, rotulo: "Dano com Espada Longa", escrito: "+6" },
      { chave: `dano-duas-maos:${uma}`, rotulo: "Dano com Espada Longa, com duas mãos", escrito: "+0" },
    ]);
    alterar(id, uma, { equipado: true });
    expect(ficha(id).fixadosSemUso).toEqual([]);
    regras.acoes.retirarDoInventario(id, uma);
    expect(ficha(id).fixadosSemUso).toEqual([]);
    expect((await gravada()).fixados).toEqual({ "dano:desarmado": 7, "modificador:for": 5 });
    expect(mensagem(mudar(id, { fixados: { [`ataque:${uma}`]: 1 } }))).toContain("não tem este valor");
    expect(resumo(id, outra)).toBe("+7, 1d8+5 cortante; 1d10+5 cortante");
  });
});

describe("itens mágicos e sintonização", () => {
  const manto = "item-magico:cloak-of-protection";
  const cinto = "item-magico:belt-of-dwarvenkind";
  const armaMais = "item-magico:weapon-1-2-or-3";
  /** Escolhe esta opção na primeira escolha que a linha pede. */
  const escolher = (id: string, qual: string, opcao: string) => {
    const { alvo } = ficha(id).decisoes.find(({ alvo }) => alvo.linha === qual)!;
    expect(mudar(id, { decisoes: [{ ...alvo, opcoes: [opcao] }] })).toEqual({ ok: true });
  };

  test("um que pede sintonização só dá Efeitos equipado e sintonizado", () => {
    const id = criar();
    const qual = por(id, manto);
    expect(escrito(id, "ca")).toBe("12");
    expect(linha(id, qual)).toMatchObject({ precisaDeSintonizacao: true, avisos: [] });
    alterar(id, qual, { equipado: true });
    expect(escrito(id, "ca")).toBe("12");
    expect(linha(id, qual).avisos).toEqual(["Sem sintonização, os benefícios mágicos não valem."]);
    alterar(id, qual, { equipado: false, sintonizado: true });
    expect(escrito(id, "ca")).toBe("12");
    expect(linha(id, qual).avisos).toEqual(["Sintonizado, mas não equipado: os benefícios mágicos não valem."]);
    alterar(id, qual, { equipado: true });
    expect(parcelas(id, "ca")).toEqual(["Base: 10", "Modificador de Destreza: +2", "Manto de Proteção: +1"]);
    expect(escrito(id, "salvaguarda:sab")).toBe("+2"); // Sabedoria +1
    expect(linha(id, qual).avisos).toEqual([]);
    regras.acoes.retirarDoInventario(id, qual);
    expect(escrito(id, "ca")).toBe("12");
  });

  test("um que não pede vale só por estar equipado, e o texto dele entra nas características", async () => {
    await reabrir(
      item("item-magico", "lucky-boots", "Botas Leves", {
        tipoDeItem: "maravilhoso", raridade: "comum",
        efeitos: [{ tipo: "bonus", em: "iniciativa", valor: 2 }],
      }),
    );
    const id = criar();
    const botas = por(id, "item-magico:lucky-boots");
    const grupos = () => ficha(id).caracteristicas.map(({ titulo }) => titulo);
    expect(linha(id, botas).precisaDeSintonizacao).toBe(false);
    expect(escrito(id, "iniciativa")).toBe("+2");
    expect(grupos()).not.toContain("Itens mágicos");
    alterar(id, botas, { equipado: true });
    expect(escrito(id, "iniciativa")).toBe("+4");
    expect(ficha(id).caracteristicas.at(-1)).toMatchObject({
      titulo: "Itens mágicos",
      itens: [{ nome: "Botas Leves" }],
    });
  });

  test("os sintonizados e o limite de 3 ficam à vista; passar dele avisa, sem impedir", () => {
    const id = criar();
    const sintonia = () => ficha(id).inventario.sintonizacao;
    expect(sintonia()).toEqual({ usados: 0, limite: 3, aviso: null });
    for (const qual of [manto, cinto, "item-magico:bracers-of-defense"]) {
      equipar(id, qual, { sintonizado: true });
    }
    expect(sintonia()).toEqual({ usados: 3, limite: 3, aviso: null });
    expect(escrito(id, "ca")).toBe("15"); // 12 + 1 + 2
    equipar(id, "item-magico:ring-of-resistance", { sintonizado: true });
    expect(sintonia()).toEqual({
      usados: 4,
      limite: 3,
      aviso: "São 4 itens sintonizados, e o limite é 3.",
    });
  });

  test("um Efeito aumenta o limite de sintonizados", async () => {
    await reabrir(
      item("item-magico", "knot-of-many-bonds", "Nó dos Muitos Laços", {
        tipoDeItem: "maravilhoso", raridade: "raro",
        efeitos: [{ tipo: "bonus", em: "sintonizacao", valor: 1 }],
      }),
    );
    const id = criar();
    const sintonia = () => ficha(id).inventario.sintonizacao;
    const laco = por(id, "item-magico:knot-of-many-bonds");
    for (const qual of [manto, cinto, "item-magico:bracers-of-defense", "item-magico:ring-of-resistance"]) {
      equipar(id, qual, { sintonizado: true });
    }
    expect(sintonia()).toMatchObject({ usados: 4, limite: 3 });
    alterar(id, laco, { equipado: true });
    expect(sintonia()).toEqual({ usados: 4, limite: 4, aviso: null });
    equipar(id, manto, { sintonizado: true });
    expect(sintonia().aviso).toBe("São 5 itens sintonizados, e o limite é 4.");
  });

  test("duas cópias do mesmo item sintonizadas são avisadas", () => {
    const id = criar();
    const [um, outro] = [
      equipar(id, manto, { sintonizado: true }),
      equipar(id, manto, { sintonizado: true }),
    ];
    expect(linha(id, um).avisos).toEqual([]);
    expect(linha(id, outro).avisos).toEqual([
      "Já há uma cópia dele sintonizada, e ninguém se sintoniza com duas.",
    ]);
  });

  test("o aumento de atributo de um item vem depois dos outros e respeita o limite dele", async () => {
    await reabrir(
      item("antecedente", "training", "Treino", {
        caracteristicas: [{ nome: "Treino", texto: [paragrafo("Um texto.")] }],
        // Passa de 20, como só alguns aumentos: aplicado antes do cinto, o cinto não dá nada.
        efeitos: [{ tipo: "bonus", em: "atributo", atributo: "con", valor: 4, maximo: 24, nivel: 4 }],
      }),
    );
    const atributos = { ...guerreiro.atributos, con: 17 };
    const id = criar({ ...guerreiro, antecedente: "antecedente:training", atributos });
    equipar(id, cinto, { sintonizado: true });
    expect(parcelas(id, "atributo:con")).toEqual([
      "Valor digitado: 17",
      "Anão, Aumento no Valor de Habilidade: +2",
      "Cinto dos Anões: +1",
    ]);
    mudar(id, { nivel: 4 });
    expect(escrito(id, "atributo:con")).toBe("23"); // 17 + 2 + 4; com o cinto antes, daria 24
  });

  test("a arma +1 vale só para ela, depois de o Mestre dizer qual arma e qual bônus", async () => {
    const id = criar();
    const comum = equipar(id, "equipamento:longsword");
    const magica = equipar(id, armaMais);
    expect(ficha(id).pendencias).toEqual(
      expect.arrayContaining([
        "Escolha qual arma é “Arma +1, +2 ou +3”.",
        "Arma +1, +2 ou +3, Bônus da arma: falta escolher 1.",
      ]),
    );
    expect(ficha(id).ataques.map(({ id: qual }) => qual)).toEqual([comum, "desarmado"]);
    const bases = regras.consultas.basesDoInventario(id);
    expect(Object.keys(bases)).toEqual([magica]);
    expect(bases[magica]).toContainEqual({ valor: "equipamento:longsword", rotulo: "Espada Longa" });
    expect(bases[magica]).not.toContainEqual(expect.objectContaining({ valor: "equipamento:shield" }));
    expect(mensagem(alterar(id, magica, { base: "equipamento:shield" }))).toContain("não pode ser");
    expect(mensagem(alterar(id, comum, { base: "equipamento:dagger" }))).toContain("não pode ser");

    expect(alterar(id, magica, { base: "equipamento:longsword" })).toEqual({ ok: true });
    // O bônus por escolher só deixa parcial o ataque dela.
    const falta = "Falta escolher: Espada Longa (Arma +1, +2 ou +3), Bônus da arma.";
    expect(valor(id, `ataque:${magica}`).ressalvas).toEqual([falta]);
    expect(valor(id, `ataque:${comum}`).ressalvas).toEqual([]);
    escolher(id, magica, "plus-2");
    const conferir = () => {
      expect(linha(id, magica).nome).toBe("Espada Longa (Arma +1, +2 ou +3)");
      expect(escrito(id, `ataque:${magica}`)).toBe("+7");
      expect(escrito(id, `dano:${magica}`)).toBe("1d8+5");
      expect(parcelas(id, `ataque:${magica}`).at(-1)).toBe(
        "Espada Longa (Arma +1, +2 ou +3), Bônus da arma, +2 (rara): +2",
      );
      expect(escrito(id, `ataque:${comum}`)).toBe("+5");
      expect(escrito(id, `dano:${comum}`)).toBe("1d8+3");
    };
    conferir();
    await reabrir();
    conferir();
  });

  test("duas armas mágicas iguais têm cada uma a sua escolha, que sai com ela", async () => {
    const id = criar();
    const [uma, outra] = [
      equipar(id, armaMais, { base: "equipamento:shortsword" }),
      equipar(id, armaMais, { base: "equipamento:shortsword" }),
    ];
    escolher(id, uma, "plus-1");
    escolher(id, outra, "plus-1");
    expect(ficha(id).decisoes.filter(({ alvo }) => alvo.linha).map(({ avisos }) => avisos)).toEqual([[], []]);
    escolher(id, outra, "plus-3");
    expect([uma, outra].map((qual) => escrito(id, `ataque:${qual}`))).toEqual(["+6", "+8"]);
    regras.acoes.retirarDoInventario(id, uma);
    expect(escrito(id, `ataque:${outra}`)).toBe("+8");
    expect((await gravada()).decisoes).toEqual([expect.objectContaining({ linha: outra, opcoes: ["plus-3"] })]);
  });

  test("uma escolha feita com o item guardado já vale quando ele é equipado", () => {
    const id = criar();
    const anel = por(id, "item-magico:ring-of-resistance");
    escolher(id, anel, "fire");
    const resistencias = () =>
      ficha(id)
        .listas.find(({ titulo }) => titulo === "Resistência a dano")!
        .itens.map(({ nome }) => nome);
    expect(resistencias()).not.toContain("fogo");
    alterar(id, anel, { equipado: true, sintonizado: true });
    expect(resistencias()).toContain("fogo");
  });

  test("uma armadura mágica usa a CA da armadura que ela é; sem sintonia, só a parte mágica não vale", async () => {
    await reabrir(
      item("item-magico", "guard-mail", "Cota da Guarda", {
        tipoDeItem: "armadura", raridade: "raro", equipamento: "chain-mail", sintonizacao: {},
        efeitos: [{ tipo: "bonus", em: "ca", valor: 1 }],
      }),
    );
    const id = criar({ ...guerreiro, nivel: null });
    const cota = equipar(id, "item-magico:guard-mail");
    expect(parcelas(id, "ca")).toEqual(["Cota da Guarda: 16"]);
    alterar(id, cota, { sintonizado: true });
    expect(escrito(id, "ca")).toBe("17");
    // Com outra armadura melhor, a mágica fica fora com o bônus dela.
    await reabrir(
      item("item-magico", "guard-mail", "Cota da Guarda", {
        tipoDeItem: "armadura", raridade: "raro", equipamento: "leather", sintonizacao: {},
        efeitos: [{ tipo: "bonus", em: "ca", valor: 1 }],
      }),
    );
    equipar(id, "equipamento:chain-mail");
    expect(parcelas(id, "ca")).toEqual(["Cota de Malha: 16"]);
  });

  test("um recurso de item mágico fixado mantém o nome depois de guardado", async () => {
    await reabrir(
      item("item-magico", "horn", "Trompa", {
        tipoDeItem: "maravilhoso", raridade: "raro",
        efeitos: [{ tipo: "recurso", chave: "blow", nome: "Soprar", usos: 1, recupera: "longo" }],
      }),
    );
    const id = criar();
    const trompa = equipar(id, "item-magico:horn");
    expect(mudar(id, { fixados: { "recurso:blow": 3 } })).toEqual({ ok: true });
    alterar(id, trompa, { equipado: false });
    expect(ficha(id).fixadosSemUso).toEqual([
      { chave: "recurso:blow", rotulo: "Usos de Soprar", escrito: "3" },
    ]);
  });
});

describe("moedas e peso", () => {
  const peso = (id: string) => ficha(id).inventario.peso;

  test("os cinco tipos de moeda são guardados, e só números inteiros servem", async () => {
    const id = criar();
    expect(mudarMoedas(id, { po: 15, pc: 3 })).toEqual({ ok: true });
    expect(mudarMoedas(id, { pl: 1 })).toEqual({ ok: true });
    for (const po of [-1, 1.5, Number.NaN]) {
      expect(mensagem(mudarMoedas(id, { po }))).toBe(
        "“Peças de ouro” deve ser um número inteiro a partir de 0.",
      );
    }
    await reabrir();
    expect(ficha(id).inventario.moedas).toEqual([
      { moeda: "pc", nome: "Peças de cobre", quantidade: 3 },
      { moeda: "pp", nome: "Peças de prata", quantidade: 0 },
      { moeda: "pe", nome: "Peças de electro", quantidade: 0 },
      { moeda: "po", nome: "Peças de ouro", quantidade: 15 },
      { moeda: "pl", nome: "Peças de platina", quantidade: 1 },
    ]);
  });

  test("uma moeda que não é do Sistema é recusada, e nada muda", () => {
    const id = criar();
    const antes = ficha(id).inventario.moedas;
    const estranha: Record<string, number> = { po: 5, ed: 1 };
    expect(mensagem(regras.acoes.alterarMoedas(id, estranha))).toBe("Esta moeda não é do Sistema da Campanha.");
    expect(ficha(id).inventario.moedas).toEqual(antes);
  });

  test("o total soma o que ele carrega, vezes a quantidade, e as moedas: 100 por quilograma", () => {
    const id = criar();
    expect(peso(id)).toEqual({ total: "0 kg", semPeso: [] });
    const cota = equipar(id, "equipamento:chain-mail"); // 27,5 kg
    por(id, "equipamento:arrows", { quantidade: 3 }); // 0,5 kg cada
    expect(linhas(id).map(({ peso }) => peso)).toEqual(["27,5 kg", "1,5 kg"]);
    mudarMoedas(id, { po: 120, pp: 30 });
    expect(peso(id)?.total).toBe("30,5 kg");
    const antes = escrito(id, "deslocamento:caminhada");
    alterar(id, cota, { equipado: false, quantidade: 1000 });
    expect(peso(id)?.total).toBe("27.503 kg");
    // Sem penalidade por peso.
    expect(escrito(id, "deslocamento:caminhada")).toBe(antes);
  });

  test("a soma não acumula o erro de ponto flutuante, nem com muitas unidades", async () => {
    await reabrir(
      item("equipamento", "um", "Um", { categoria: "equipamento", peso: 0.1 }),
      item("equipamento", "dois", "Dois", { categoria: "equipamento", peso: 0.2 }),
    );
    const id = criar();
    por(id, "equipamento:um", { quantidade: 3 });
    por(id, "equipamento:dois", { quantidade: 3 });
    expect(peso(id)?.total).toBe("0,9 kg");
    expect(linhas(id).map(({ peso }) => peso)).toEqual(["0,3 kg", "0,6 kg"]);
    // Só a linha é arredondada, e não cada unidade.
    const po = idDe(regras.acoes.acrescentarAoInventario(id, { nome: "Pó" }));
    alterar(id, po, { peso: 0.0006, quantidade: 10_000 });
    expect(linha(id, po).peso).toBe("6 kg");
  });

  test("o que não tem peso conhecido é listado, e o Mestre pode anotar o dele", async () => {
    const id = criar();
    const carta = idDe(regras.acoes.acrescentarAoInventario(id, { nome: "Carta" }));
    const pacoteDeViagem = por(id, "equipamento:explorers-pack");
    const cota = por(id, "equipamento:chain-mail");
    expect(peso(id)).toEqual({ total: "27,5 kg", semPeso: ["Carta", linha(id, pacoteDeViagem).nome] });
    expect(linha(id, carta)).toMatchObject({ peso: null, pesoAnotado: null, podeAnotarPeso: true });
    expect(linha(id, cota)).toMatchObject({ peso: "27,5 kg", podeAnotarPeso: false });
    expect(alterar(id, carta, { peso: 0.25, quantidade: 2 })).toEqual({ ok: true });
    expect(alterar(id, pacoteDeViagem, { peso: 0 })).toEqual({ ok: true });
    await reabrir();
    expect(peso(id)).toEqual({ total: "28 kg", semPeso: [] });
    expect(linha(id, carta)).toMatchObject({ peso: "0,5 kg", pesoAnotado: 0.25 });
    expect(mensagem(alterar(id, carta, { peso: -1 }))).toBe("O peso deve ser um número a partir de 0.");
    alterar(id, carta, { peso: null });
    expect(peso(id)?.semPeso).toEqual(["Carta"]);
  });

  test("um item mágico pesa o que ele diz ou o que pesa o equipamento que ele é", () => {
    const id = criar();
    por(id, "item-magico:bag-of-holding");
    const arma = por(id, "item-magico:weapon-1-2-or-3");
    expect(peso(id)).toEqual({ total: "7,5 kg", semPeso: ["Arma +1, +2 ou +3"] });
    alterar(id, arma, { base: "equipamento:longsword" });
    expect(peso(id)).toEqual({ total: "9 kg", semPeso: [] });
  });
});

describe("o inventário no resto do app", () => {
  test("um item que saiu da Biblioteca continua no inventário, avisado, e volta a valer com ela", async () => {
    const escudoForte = item("equipamento", "tower", "Escudo Torre", {
      categoria: "armadura", armadura: "escudo", ca: 3, peso: 5,
    });
    await reabrir(escudoForte);
    const id = criar();
    const escudo = equipar(id, "equipamento:tower");
    expect(escrito(id, "ca")).toBe("15");
    await reabrir();
    const nome = "Escudo Torre (ausente: Pacote “Pacote de Teste”)";
    expect(linha(id, escudo)).toMatchObject({
      nome,
      equipado: true,
      avisos: ["Não está na Biblioteca deste computador. Volta a valer quando ela o tiver."],
    });
    expect(valor(id, "ca")).toMatchObject({
      escrito: "12",
      ressalvas: [`O item equipado “${nome}” não está na Biblioteca.`],
    });
    expect(ficha(id).inventario.peso?.semPeso).toEqual([nome]);
    expect(alterar(id, escudo, { quantidade: 2 })).toEqual({ ok: true });
    alterar(id, escudo, { equipado: false });
    expect(valor(id, "ca").ressalvas).toEqual([]);
    alterar(id, escudo, { equipado: true });
    await reabrir(escudoForte);
    expect(escrito(id, "ca")).toBe("15");
  });

  test("o arquivo cita o item e a arma que ele é, e o que os cita aparece neles", () => {
    const id = criar();
    por(id, "item-magico:weapon-1-2-or-3", { base: "equipamento:longsword" });
    for (const citado of ["item-magico:weapon-1-2-or-3", "equipamento:longsword"]) {
      expect(regras.consultas.citacoes(citado)).toEqual([expect.objectContaining({ nome: "Ismark" })]);
    }
  });

  test("a cópia de um Personagem leva o inventário, e mudar um não muda o outro", () => {
    const id = criar();
    const espada = equipar(id, "equipamento:longsword");
    mudar(id, { fixados: { [`ataque:${espada}`]: 9 } });
    const copia = idDe(regras.acoes.duplicarPersonagem(id));
    expect(ficha(copia).inventario).toEqual(ficha(id).inventario);
    expect(escrito(copia, `ataque:${espada}`)).toBe("+9");
    regras.acoes.retirarDoInventario(copia, espada);
    expect(linhas(id)).toHaveLength(1);
  });

  test("a barra lateral mostra a CA certa e um dado por arma equipada", () => {
    const id = criar();
    escolherEstilo(id, "defense");
    equipar(id, "equipamento:chain-mail");
    const espada = equipar(id, "equipamento:longsword");
    equipar(id, "equipamento:shortbow");
    const dados = () => regras.consultas.resumo(id)!.dados;
    expect(dados()).toEqual(
      expect.arrayContaining([
        { rotulo: "CA", valor: "17" },
        { rotulo: "Espada Longa", valor: "+5, 1d8+3 cortante (1d10+3 com duas mãos)" },
        { rotulo: "Arco Curto", valor: "+4, 1d6+2 perfurante" },
      ]),
    );
    expect(dados().map(({ rotulo }) => rotulo)).not.toContain("Ataque desarmado");
    mudar(id, { fixados: { [`ataque:${espada}`]: 9 } });
    expect(dados()).toContainEqual({
      rotulo: "Espada Longa",
      valor: "+9, 1d8+3 cortante (1d10+3 com duas mãos; alterado à mão)",
    });
    mudar(id, { atributos: { for: null } });
    mudar(id, { fixados: { [`ataque:${espada}`]: null } });
    expect(dados().map(({ rotulo }) => rotulo)).not.toContain("Espada Longa");
  });
});

describe("o arquivo", () => {
  async function abrirCom(conteudo: object): Promise<Resultado> {
    disco.colocar(PASTA, "personagens.json", JSON.stringify(conteudo));
    await abrir();
    return regras.acoes.abrirCampanha(PASTA);
  }

  test("uma Ficha da versão 8 abre como estava, com os fixados e sem nada no inventário, também na Lixeira", async () => {
    const id = criar();
    mudar(id, { fixados: { ca: 18 } });
    const antes = ficha(id);
    await regras.acoes.salvarPendencias();
    const versao8 = comInventarioNaFicha(arquivo());
    versao8.versaoDoFormato = 8;
    const [personagem] = versao8.personagens;
    delete personagem.fichaCompleta.inventario;
    delete personagem.fichaCompleta.moedas;
    delete personagem.fichaCompleta.magias;
    versao8.personagens.push({ ...personagem, id: "s", fichaCompleta: null });
    versao8.lixeira = [
      { excluidoEm: "2026-01-02T10:00:00.000Z", item: { ...personagem, id: "x", nome: "Izek" } },
    ];
    expect(await abrirCom(versao8)).toEqual({ ok: true });
    expect(ficha(id)).toEqual(antes);
    expect(escrito(id, "ca")).toBe("18");
    expect(regras.consultas.personagem("s")!.fichaCompleta).toBeNull();
    expect(regras.acoes.restaurar("x")).toEqual({ ok: true });
    equipar("x", "equipamento:dagger");
    await reabrir();
    expect(linhas("x")).toHaveLength(1);
    expect(arquivo().versaoDoFormato).toBe(18);
  });

  const espada = {
    id: "a", item: "equipamento:longsword", nome: null, base: null, peso: null,
    quantidade: 1, equipado: true, sintonizado: false,
  };
  test.each<[string, Objeto]>([
    ["sem os itens", { itens: undefined }],
    ["com uma linha sem identificador", { itens: [{ ...espada, id: "" }] }],
    ["com uma linha chamada desarmado", { itens: [{ ...espada, id: "desarmado" }] }],
    ["com duas linhas iguais", { itens: [espada, espada] }],
    ["com um item que não vai no inventário", { itens: [{ ...espada, item: "magia:light" }] }],
    ["com item e nome", { itens: [{ ...espada, nome: "Espada" }] }],
    ["sem item nem nome", { itens: [{ ...espada, item: null }] }],
    ["com quantidade 0", { itens: [{ ...espada, quantidade: 0 }] }],
    ["com peso negativo", { itens: [{ ...espada, peso: -1 }] }],
    ["sem um tipo de moeda", { moedas: { pc: 0, pp: 0, pe: 0, po: 0 } }],
    ["com moedas quebradas", { moedas: { pc: 0, pp: 0, pe: 0, po: 0.5, pl: 0 } }],
  ])("um Inventário %s é dado como danificado, e o arquivo não muda", async (_caso, errado) => {
    criar();
    await regras.acoes.salvarPendencias();
    const conteudo = arquivo();
    Object.assign(conteudo.personagens[0].inventario, errado);
    expect(await abrirCom(conteudo)).toMatchObject({ ok: false, erro: { codigo: "arquivo-danificado" } });
    expect(disco.conteudo(PASTA, "personagens.json")).toBe(JSON.stringify(conteudo));
  });

  test("um Inventário na Ficha completa só serve até a versão 16, e tem de estar inteiro nela", async () => {
    criar();
    await regras.acoes.salvarPendencias();
    const versao16 = { ...comInventarioNaFicha(arquivo()), versaoDoFormato: 16 };
    const [{ inventario: _itens, ...semItens }, danificado] = [
      versao16.personagens[0].fichaCompleta,
      { ok: false, erro: { codigo: "arquivo-danificado" } },
    ];
    const com = (fichaCompleta: object) => [{ ...versao16.personagens[0], fichaCompleta }];
    expect(await abrirCom({ ...versao16, personagens: com(semItens) })).toMatchObject(danificado);
    expect(await abrirCom({ ...versao16, versaoDoFormato: 17 })).toMatchObject(danificado);
    expect(await abrirCom(versao16)).toEqual({ ok: true });
  });

  test("ao abrir uma Campanha da versão 16, a exaustão e a Ficha simples em uso ficam como estavam", async () => {
    const id = criar();
    const npc = idDe(
      regras.acoes.criarPersonagem({ tipo: "npc", nome: "Bildrath", ficha: { tipo: "completa" } }),
    );
    expect(mudar(npc, guerreiro)).toEqual({ ok: true });
    const escudo = equipar(npc, "equipamento:shield");
    expect(regras.acoes.escolherFicha(npc, { tipo: "simples" })).toEqual({ ok: true });
    for (const quem of [id, npc]) {
      expect(regras.acoes.alterarEstado(quem, { exaustao: 3, condicoes: ["cego"] })).toEqual({ ok: true });
    }
    const antes = [id, npc].map((quem) => regras.consultas.ficha(quem));
    await regras.acoes.salvarPendencias();
    const versao16 = { ...comInventarioNaFicha(arquivo()), versaoDoFormato: 16 };
    expect(await abrirCom(versao16)).toEqual({ ok: true });
    expect([id, npc].map((quem) => regras.consultas.ficha(quem))).toEqual(antes);
    expect(antes[1]!.estado.exaustao).toBe(3);
    expect(antes[1]!.inventario.itens).toMatchObject([{ id: escudo, equipado: true }]);
  });

  test("uma Campanha da versão 16 abre com os mesmos itens, moedas, escolhas e Valores fixados", async () => {
    const linhaDoArquivo = { nome: null, base: null, peso: null, quantidade: 1, equipado: true, sintonizado: false };
    const doArquivo = {
      raca: "raca:dwarf", subRaca: "sub-raca:hill-dwarf", classe: "classe:fighter", subclasses: {},
      antecedente: "antecedente:acolyte", nivel: 1, pvDigitados: [], caracteristicasOpcionais: [], magias: [],
      atributos: { for: 16, des: 14, con: 14, int: 10, sab: 12, car: 8 },
      decisoes: [
        { origem: "item-magico:weapon-1-2-or-3", chave: "bonus", nivel: 1, vez: 1, linha: "magica", opcoes: ["plus-2"] },
      ],
      inventario: [
        { ...linhaDoArquivo, id: "magica", item: "item-magico:weapon-1-2-or-3", base: "equipamento:longsword" },
        { ...linhaDoArquivo, id: "manto", item: "item-magico:cloak-of-protection", sintonizado: true },
        { ...linhaDoArquivo, id: "machado", item: "equipamento:handaxe" },
        { ...linhaDoArquivo, id: "carta", item: null, nome: "Carta", quantidade: 3, peso: 0.1, equipado: false },
      ],
      moedas: { pc: 7, pp: 0, pe: 0, po: 120, pl: 1 },
      equipamentosRecebidos: [],
      fixados: { "ataque:machado": 9 },
      estado: { pvAtuais: null, pvTemporarios: 0, condicoes: [], exaustao: 0, gastos: {} },
    };
    const doPersonagem = {
      tipo: "npc", nome: "Ismark", anotacoes: [], tipoDeFicha: "completa", fichaSimples: null,
      fichaCompleta: doArquivo, xp: null, imagem: null,
    };
    const aberta = await abrirCom({
      versaoDoFormato: 16,
      personagens: [
        { ...doPersonagem, id: "a" },
        { ...doPersonagem, id: "s", fichaCompleta: null },
      ],
      lixeira: [{ excluidoEm: "2026-01-02T10:00:00.000Z", item: { ...doPersonagem, id: "x" } }],
      citados: [],
    });
    expect(aberta).toEqual({ ok: true });
    expect(regras.acoes.restaurar("x")).toEqual({ ok: true });
    const conferir = () => {
      for (const id of ["a", "x"]) {
        expect(linhas(id)).toMatchObject([
          { id: "magica", nome: "Espada Longa (Arma +1, +2 ou +3)", equipado: true },
          { id: "manto", nome: "Manto de Proteção", equipado: true, sintonizado: true },
          { id: "machado", nome: "Machadinha", equipado: true },
          { id: "carta", nome: "Carta", quantidade: 3, equipado: false, peso: "0,3 kg" },
        ]);
        expect(ficha(id).inventario.moedas.map(({ quantidade }) => quantidade)).toEqual([7, 0, 0, 120, 1]);
        expect(escrito(id, "ataque:magica")).toBe("+7"); // 3 + 2 + 2
        expect(escrito(id, "ataque:machado")).toBe("+9");
        expect(escrito(id, "ca")).toBe("13"); // 10 + 2 + 1
        expect([ficha(id).decisoesSemUso, ficha(id).fixadosSemUso]).toEqual([[], []]);
      }
      expect(linhas("s")).toEqual([]);
    };
    conferir();
    await reabrir();
    conferir();
    expect(arquivo().versaoDoFormato).toBe(18);
    expect(arquivo().personagens[0].fichaCompleta).not.toHaveProperty("inventario");
    expect(arquivo().personagens[0].fichaCompleta).not.toHaveProperty("moedas");
  });
});

describe("itens que mudam na Biblioteca e escolhas que não valem", () => {
  const magico = (dados: Objeto) =>
    item("item-magico", "relic", "Relíquia", { tipoDeItem: "maravilhoso", raridade: "raro", ...dados });
  const deTalento = (chave: string, nome: string) =>
    item("item-magico", chave, nome, {
      tipoDeItem: "maravilhoso",
      raridade: "raro",
      efeitos: [
        { tipo: "escolha", chave: "gift", nome: "Dom", quantidade: 1, entre: { de: "talentos" } },
      ],
    });
  const casca = item("talento", "bark", "Casca", {
    efeitos: [{ tipo: "bonus", em: "ca", valor: 1 }],
  });
  const escolherDom = (id: string, qual: string) => {
    const { alvo } = ficha(id).decisoes.find(({ alvo }) => alvo.linha === qual)!;
    expect(mudar(id, { decisoes: [{ ...alvo, opcoes: ["talento:bark"] }] })).toEqual({ ok: true });
  };

  test("o que deixou de ser arma não ataca mais, e o que virou armadura pede a dela", async () => {
    await reabrir(magico({ tipoDeItem: "arma" }));
    const id = criar();
    const qual = equipar(id, "item-magico:relic", { base: "equipamento:longsword" });
    expect(ficha(id).ataques).toHaveLength(2);

    await reabrir(magico({ tipoDeItem: "anel" }));
    expect(ficha(id).ataques.map(({ id: ataque }) => ataque)).toEqual(["desarmado"]);
    expect(linha(id, qual)).toMatchObject({ nome: "Relíquia", base: null, peso: null });

    await reabrir(magico({ tipoDeItem: "armadura" }));
    expect(ficha(id).ataques).toHaveLength(1);
    expect(linha(id, qual).base).toBeNull();
    expect(ficha(id).pendencias).toContain("Escolha qual armadura é “Relíquia”.");
    const opcoes = regras.consultas.basesDoInventario(id)[qual]!;
    expect(opcoes.map(({ valor }) => valor)).not.toContain("equipamento:longsword");
    expect(alterar(id, qual, { base: "equipamento:leather" })).toEqual({ ok: true });
    expect(escrito(id, "ca")).toBe("13");

    // A escolha anterior volta com o item como era.
    alterar(id, qual, { base: null });
    await reabrir(magico({ tipoDeItem: "arma" }));
    alterar(id, qual, { base: "equipamento:longsword" });
    expect(ficha(id).ataques).toHaveLength(2);
  });

  test("um item sintonizado que deixou de pedir isso não ocupa lugar", async () => {
    await reabrir(magico({ sintonizacao: {} }));
    const id = criar();
    equipar(id, "item-magico:relic", { sintonizado: true });
    equipar(id, "item-magico:cloak-of-protection", { sintonizado: true });
    expect(ficha(id).inventario.sintonizacao.usados).toBe(2);
    await reabrir(magico({}));
    expect(ficha(id).inventario.sintonizacao.usados).toBe(1);
    // De um ausente não se sabe: continua ocupando.
    await reabrir();
    expect(ficha(id).inventario.sintonizacao.usados).toBe(2);
  });

  test("a escolha de um item guardado não toma a de um equipado", async () => {
    await reabrir(casca, deTalento("coffer", "Cofre"), deTalento("crown", "Coroa"));
    const id = criar();
    const guardado = por(id, "item-magico:coffer");
    const equipado = equipar(id, "item-magico:crown");
    escolherDom(id, guardado);
    const { decisoes } = regras.consultas.opcoesDaFichaCompleta(id)!;
    const daCoroa = ficha(id).decisoes.find(({ alvo }) => alvo.linha === equipado)!;
    expect(decisoes[daCoroa.id]![0]).toContainEqual({ valor: "talento:bark", rotulo: "Casca" });
    escolherDom(id, equipado);
    expect(escrito(id, "ca")).toBe("13");
    // Com os dois em uso, só um conta.
    alterar(id, guardado, { equipado: true });
    expect(escrito(id, "ca")).toBe("13");
  });

  test("o talento ausente de um item só deixa valores parciais com o item em uso", async () => {
    const cofre = deTalento("coffer", "Cofre");
    await reabrir(casca, cofre);
    const id = criar();
    const qual = por(id, "item-magico:coffer");
    escolherDom(id, qual);
    await reabrir(cofre);
    expect(ficha(id).ausentes).toHaveLength(1);
    expect(valor(id, "ca").ressalvas).toEqual([]);
    alterar(id, qual, { equipado: true });
    expect(valor(id, "ca").ressalvas).toEqual(["O talento escolhido não está na Biblioteca."]);
  });

  test("uma arma mágica sem dizer qual é deixa parcial o que depende de ser a única", () => {
    const id = criar();
    const espada = equipar(id, "equipamento:longsword");
    const outra = equipar(id, "item-magico:weapon-1-2-or-3");
    const falta = "Falta escolher qual arma é “Arma +1, +2 ou +3”.";
    escolherEstilo(id, "defense");
    expect(valor(id, `dano:${espada}`).ressalvas).toEqual([]);
    escolherEstilo(id, "dueling");
    expect(valor(id, `dano:${espada}`)).toMatchObject({ escrito: "1d8+5", ressalvas: [falta] });
    expect(valor(id, `ataque:${espada}`).ressalvas).toEqual([]);
    alterar(id, outra, { equipado: false });
    expect(valor(id, `dano:${espada}`).ressalvas).toEqual([]);
  });

  test("a falta de proficiência só é afirmada quando nada por escolher a daria", () => {
    const id = criar({ ...guerreiro, classe: "classe:wizard", raca: null, subRaca: null });
    const espada = equipar(id, "equipamento:longsword");
    expect(linha(id, espada).avisos).toEqual([]);
    mudar(id, { raca: "raca:elf" });
    expect(linha(id, espada).avisos).toEqual([]); // o alto elfo a tem
    mudar(id, { subRaca: "sub-raca:high-elf" });
    expect(linha(id, espada).avisos).toEqual([]);
    mudar(id, { raca: "raca:dwarf", subRaca: "sub-raca:hill-dwarf" });
    expect(linha(id, espada).avisos).toHaveLength(1);
  });

  test("o dano com duas mãos lembra do escudo", () => {
    const id = criar();
    const espada = equipar(id, "equipamento:longsword");
    const comDuasMaos = () => valor(id, `dano-duas-maos:${espada}`).situacionais;
    expect(comDuasMaos()).toEqual([]);
    equipar(id, "equipamento:shield");
    expect(comDuasMaos()).toEqual(["pede as duas mãos, mas há um escudo equipado"]);
    expect(linha(id, espada).avisos).toEqual([]);
  });
});
