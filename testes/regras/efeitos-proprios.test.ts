import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import {
  mudarCampo,
  type Campo,
  type ModuloDeRegras,
  type MudancaDaFichaCompleta,
  type Rascunho,
  type TipoDaBiblioteca,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { paragrafo, type Objeto } from "./apoio-da-biblioteca";
import { fichaCompletaDe, valoresPorChave } from "./apoio-da-ficha";
import { cadastrado, cadastrar, digitar, editar } from "./apoio-do-formulario";

const texto = [paragrafo("Diz tudo.")];
const PASTA = "D:\\Mesas\\Barovia";
let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

async function abrir(): Promise<void> {
  regras = montarApp(disco, undefined, [JSON.stringify(srd)]);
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
async function reabrir(): Promise<void> {
  expect(await regras.acoes.salvarPendencias()).toEqual({ ok: true });
  await abrir();
  expect(await regras.acoes.abrirCampanha(PASTA)).toEqual({ ok: true });
}

/** O que a tela do item diz dos Efeitos dele, depois de cadastrado pelo formulário. */
function efeitosDe(tipo: TipoDaBiblioteca, dados: Objeto) {
  const item = cadastrado(regras, tipo, { nome: "Teste", texto, dados });
  return item.secoes.flatMap(({ efeitos = [] }) => efeitos);
}

type CampoDe<Tipo extends Campo["tipo"]> = Extract<Campo, { tipo: Tipo }>;
type Citavel = CampoDe<"item" | "itens">;

function comoCitavel(campo: Campo): Citavel {
  if (campo.tipo !== "item" && campo.tipo !== "itens") throw new Error(`${campo.chave} não cita itens`);
  return campo;
}

function campoDosEfeitosDe(tipo: TipoDaBiblioteca, rascunho?: Rascunho): CampoDe<"lista"> {
  const dentro = (campos: readonly Campo[], qual: string) => campos.find((campo) => campo.chave === qual);
  const dados = dentro(regras.consultas.formularioDaBiblioteca(tipo, rascunho), "dados");
  const efeitos = dados?.tipo === "grupo" ? dentro(dados.campos, "efeitos") : undefined;
  if (efeitos?.tipo !== "lista") throw new Error("não tem Efeitos");
  return efeitos;
}

function campoDoEfeito(tipo: TipoDaBiblioteca, chave: string, rascunho?: Rascunho): Campo {
  return campoDosEfeitosDe(tipo, rascunho).campos.find((campo) => campo.chave === chave)!;
}

function rotulosDe(tipo: TipoDaBiblioteca, chave: string): string[] {
  const campo = campoDoEfeito(tipo, chave);
  return campo.tipo === "opcao" ? campo.opcoes.map(({ rotulo }) => rotulo) : [];
}

describe("o formulário oferece todos os Efeitos, com os campos de cada um", () => {
  test.each<[string, Objeto, string]>([
    ["bônus na CA", { tipo: "bonus", em: "ca", valor: { numero: 1 } }, "+1 na CA"],
    [
      "bônus em uma situação e a partir de um nível",
      { tipo: "bonus", nivel: 7, em: "ca", valor: { numero: 2 }, quando: "sem-armadura" },
      "A partir do 7º nível: +2 na CA, sem armadura",
    ],
    [
      "bônus em atributo",
      { tipo: "bonus", em: "atributo", atributo: "con", maximo: 24, valor: { numero: 4 } },
      "+4 em Constituição (máximo 24)",
    ],
    [
      "bônus que acompanha o nível",
      { tipo: "bonus", em: "pv", valor: { de: "nivel", vezes: 2 } },
      "+2 por nível nos PV máximos",
    ],
    [
      "bônus no deslocamento, que pode não ser inteiro",
      { tipo: "bonus", em: "deslocamento", modo: "natacao", valor: { numero: 4.5 } },
      "+4,5 m no deslocamento de natação",
    ],
    [
      "bônus que acompanha a proficiência",
      { tipo: "bonus", em: "iniciativa", valor: { de: "proficiencia" } },
      "+ bônus de proficiência na iniciativa",
    ],
    [
      "bônus no limite de sintonização",
      { tipo: "bonus", em: "sintonizacao", valor: { numero: 1 } },
      "+1 no limite de itens sintonizados",
    ],
    [
      "bônus no ataque",
      { tipo: "bonus", em: "ataque", com: "armas-a-distancia", valor: { numero: 2 } },
      "+2 nas jogadas de ataque com armas à distância",
    ],
    [
      "bônus no dano",
      { tipo: "bonus", em: "dano", com: "desarmado", valor: { numero: 1 } },
      "+1 nas jogadas de dano com golpes desarmados",
    ],
    [
      "bônus em perícia",
      { tipo: "bonus", em: "pericia", pericia: "todas", valor: { numero: -1 } },
      "−1 em todas as perícias",
    ],
    [
      "bônus em salvaguarda, que acompanha um atributo",
      { tipo: "bonus", em: "salvaguarda", atributo: "todas", valor: { de: "car", minimo: 1 } },
      "+ modificador de Carisma (mínimo 1) em todos os testes de resistência",
    ],
    [
      "fórmula de CA",
      { tipo: "formula-de-ca", base: 13, atributos: ["des"], escudo: true },
      "CA sem armadura: 13 + Destreza; pode usar escudo",
    ],
    [
      "proficiência",
      {
        tipo: "proficiencia",
        pericias: ["intuicao"],
        salvaguardas: ["for"],
        armaduras: ["leve"],
        categoriasDeArmas: ["simples"],
        armas: ["longsword"],
        ferramentas: ["smiths-tools"],
      },
      "Proficiência em Intuição, testes de resistência de Força, armaduras leves, armas simples, Espada Longa, Ferramentas de Ferreiro",
    ],
    [
      "especialização",
      { tipo: "especializacao", pericias: ["furtividade"] },
      "Especialização (dobro do bônus de proficiência) em Furtividade",
    ],
    [
      "resistência",
      { tipo: "resistencia", danos: ["veneno", "fogo"], condicao: "de ataques não mágicos" },
      "Resistência a dano: veneno, fogo de ataques não mágicos",
    ],
    ["vulnerabilidade", { tipo: "vulnerabilidade", danos: ["frio"] }, "Vulnerabilidade a dano: frio"],
    [
      "imunidade só a uma condição",
      { tipo: "imunidade", condicoes: ["envenenado"] },
      "Imunidade a condições: envenenado",
    ],
    [
      "magia à vontade",
      { tipo: "magia", magia: "fire-bolt", atributo: "car", usos: { forma: "a-vontade" } },
      "Magia concedida: Raio de Fogo, à vontade, com Carisma",
    ],
    [
      "magia com usos e sempre preparada",
      {
        tipo: "magia",
        magia: "fire-bolt",
        usos: { forma: "por-descanso", quantidade: 2, recupera: "curto" },
        preparada: true,
      },
      "Magia concedida: Raio de Fogo, 2 usos por descanso curto ou longo sem gastar espaço, sempre preparada",
    ],
    [
      "magias a mais na lista da classe",
      { tipo: "lista-de-magias", magias: ["fire-bolt", "magic-missile"] },
      "Magias acrescentadas à lista da classe: Raio de Fogo, Mísseis Mágicos",
    ],
    [
      "recurso",
      { tipo: "recurso", nome: "Fúria", usos: { numero: 2 } },
      "Recurso: Fúria, 2 usos por descanso longo",
    ],
    [
      "recurso de usos variáveis",
      { tipo: "recurso", nome: "Inspiração", usos: { de: "car", minimo: 1 }, recupera: "curto" },
      "Recurso: Inspiração, usos por descanso curto ou longo iguais a modificador de Carisma (mínimo 1)",
    ],
    [
      "recurso com um número somado ao que varia",
      { tipo: "recurso", nome: "Faro", usos: { de: "car", mais: 1 } },
      "Recurso: Faro, usos por descanso longo iguais a 1 + modificador de Carisma",
    ],
    [
      "escolha entre perícias",
      { tipo: "escolha", nome: "Perícias", quantidade: 2, entre: { de: "pericias", pericias: ["arcanismo", "historia", "natureza"] } },
      "Perícias: escolha 2 entre Arcanismo, História, Natureza (proficiência)",
    ],
    [
      "escolha entre quaisquer perícias, para especialização",
      { tipo: "escolha", nome: "Perito", entre: { de: "pericias", efeito: "especializacao" } },
      "Perito: escolha 1 perícia qualquer (especialização)",
    ],
    [
      "escolha entre magias",
      {
        tipo: "escolha",
        nome: "Truque",
        entre: { de: "magias", classe: "wizard", nivelDaMagia: 0, atributo: "int", usos: { forma: "a-vontade" } },
      },
      "Truque: escolha 1 entre as magias de Mago (truque), à vontade, com Inteligência",
    ],
    [
      "escolha entre talentos, que pode repetir",
      { tipo: "escolha", nome: "Talento", quantidade: 2, repetir: true, entre: { de: "talentos" } },
      "Talento: escolha 2 entre os talentos (pode repetir)",
    ],
  ])("%s", (_caso, efeito, escrito) => {
    expect(efeitosDe("talento", { efeitos: [efeito] })).toEqual([{ texto: escrito, opcoes: [] }]);
  });

  test("escolha entre opções, com texto e Efeitos dentro de cada uma, até outra escolha", () => {
    const [estilo] = efeitosDe("talento", {
      efeitos: [
        {
          tipo: "escolha",
          nome: "Estilo",
          entre: {
            de: "opcoes",
            opcoes: [
              { nome: "Defesa", efeitos: [{ tipo: "bonus", em: "ca", valor: { numero: 1 } }] },
              {
                nome: "Erudito",
                texto,
                efeitos: [{ tipo: "escolha", nome: "Saber", entre: { de: "pericias" } }],
              },
            ],
          },
        },
      ],
    });
    expect(estilo).toEqual({
      texto: "Estilo: escolha 1",
      opcoes: [
        { nome: "Defesa", texto: [], efeitos: [{ texto: "+1 na CA", opcoes: [] }] },
        {
          nome: "Erudito",
          texto,
          efeitos: [{ texto: "Saber: escolha 1 perícia qualquer (proficiência)", opcoes: [] }],
        },
      ],
    });
  });

  test("“esta arma” só aparece no formulário de um item mágico", () => {
    const naArma = { tipo: "bonus", em: "dano", com: "esta-arma", valor: { numero: 1 } };
    const dados = { tipoDeItem: "arma", raridade: "raro", efeitos: [naArma] };
    expect(efeitosDe("item-magico", dados)).toEqual([
      { texto: "+1 nas jogadas de dano com esta arma", opcoes: [] },
    ]);
    expect(rotulosDe("talento", "com")).not.toContain("Esta arma");
    expect(rotulosDe("item-magico", "com")).toContain("Esta arma");
  });

  test.each<[TipoDaBiblioteca, string]>([
    ["subclasse", "Vale a partir do nível da classe"],
    ["caracteristica-opcional", "Vale a partir do nível da classe"],
    ["raca", "Vale a partir do nível do Personagem"],
  ])("o nível é o que vale para %s", (tipo, rotulo) => {
    expect(campoDoEfeito(tipo, "nivel").rotulo).toBe(rotulo);
  });
});

/** Os atributos dão modificadores +2, +2, +2, +0, +1 e −1, sem raça que os mude. */
const guerreiro: MudancaDaFichaCompleta = {
  classe: "classe:fighter",
  antecedente: "antecedente:acolyte",
  nivel: 3,
  atributos: { for: 15, des: 14, con: 14, int: 10, sab: 12, car: 8 },
};

function criar(mudanca: MudancaDaFichaCompleta = {}): string {
  const criacao = regras.acoes.criarPersonagem({ tipo: "pc", nome: "Ismark" });
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  mudar(criacao.id, { ...guerreiro, ...mudanca });
  return criacao.id;
}

function mudar(id: string, mudanca: MudancaDaFichaCompleta): void {
  expect(regras.acoes.alterarFichaCompleta(id, mudanca)).toEqual({ ok: true });
}

const ficha = (id: string) => fichaCompletaDe(regras, id);
const escrito = (id: string, chave: string) => valoresPorChave(ficha(id))[chave]?.escrito;
const decisao = (id: string, nome: string) => ficha(id).decisoes.find((outra) => outra.nome === nome)!;
const recurso = (id: string, nome: string) => ficha(id).recursos.find((outro) => outro.nome === nome);

/** Escolhe pelo que está escrito em cada opção, como o Mestre. */
function escolher(id: string, nome: string, ...rotulos: string[]): void {
  const { id: qual, alvo } = decisao(id, nome);
  const lugares = regras.consultas.opcoesDaFichaCompleta(id)!.decisoes[qual]!;
  const opcoes = rotulos.map((rotulo, lugar) => {
    const opcao = lugares[lugar]!.find((outra) => outra.rotulo === rotulo);
    if (!opcao) throw new Error(`não oferece ${rotulo}`);
    return opcao.valor;
  });
  mudar(id, { decisoes: [{ ...alvo, opcoes }] });
}

const bonusFixo = (em: string, numero: number, outros: Objeto = {}) => ({
  tipo: "bonus",
  em,
  ...outros,
  valor: { numero },
});

const postura = {
  tipo: "escolha",
  nome: "Postura",
  entre: {
    de: "opcoes",
    opcoes: [
      { nome: "Muralha", efeitos: [bonusFixo("ca", 1)] },
      { nome: "Vigília", efeitos: [bonusFixo("iniciativa", 5)] },
    ],
  },
};

const subclasse = (nivel: number, efeitos: Objeto[]) => ({
  nome: "Guarda de Barovia",
  dados: { classe: "fighter", caracteristicas: [{ nome: "Guarda", nivel, texto, efeitos }] },
});

/** A característica única das subclasses daqui, dentro de um rascunho. */
function naCaracteristica(rascunho: Rascunho, trocar: (efeitos: Rascunho[]) => unknown): Rascunho {
  const dados = rascunho.dados as Rascunho;
  const [unica] = dados.caracteristicas as Rascunho[];
  const nova = { ...unica, efeitos: trocar(unica!.efeitos as Rascunho[]) };
  return { ...rascunho, dados: { ...dados, caracteristicas: [nova] } };
}

describe("o que a Ficha guarda não depende de nome nem de ordem", () => {
  test("mudar os nomes e a ordem mantém o que foi escolhido e o Valor fixado", async () => {
    const { id: guarda } = cadastrado(
      regras,
      "subclasse",
      subclasse(3, [{ tipo: "recurso", nome: "Brado", usos: { numero: 2 } }, postura]),
    );
    const id = criar({ subclasse: guarda });
    escolher(id, "Postura", "Vigília");
    mudar(id, { fixados: { [recurso(id, "Brado")!.usos.chave]: 4 } });
    expect(escrito(id, "iniciativa")).toBe("+7"); // 2 + 5

    editar(regras, guarda, (rascunho) =>
      naCaracteristica(rascunho, ([brado, escolha]) => {
        const entre = escolha!.entre as Rascunho;
        const [muralha, vigilia] = entre.opcoes as Rascunho[];
        const opcoes = [{ ...vigilia, nome: "Sentinela" }, muralha];
        return [
          { ...escolha, nome: "Guarda", entre: { ...entre, opcoes } },
          { ...brado, nome: "Grito" },
        ];
      }),
    );
    await reabrir();
    expect(decisao(id, "Guarda").lugares).toMatchObject([{ nome: "Sentinela" }]);
    expect(escrito(id, "iniciativa")).toBe("+7");
    expect(recurso(id, "Grito")!.usos.escrito).toBe("4");
    expect(ficha(id).fixadosSemUso).toEqual([]);
  });

  test("duas escolhas de mesmo nome são escolhas à parte", () => {
    const { id: guarda } = cadastrado(regras, "subclasse", subclasse(3, [postura, postura]));
    const id = criar({ subclasse: guarda });
    expect(ficha(id).decisoes.filter(({ nome }) => nome === "Postura")).toHaveLength(2);
    escolher(id, "Postura", "Vigília");
    expect(ficha(id).decisoes.filter(({ nome }) => nome === "Postura").map(({ faltam }) => faltam)).toEqual([0, 1]);
  });

  test("um Efeito acrescentado na tela fica com a mesma chave a cada vez que é salvo", () => {
    const { id: guarda } = cadastrado(regras, "subclasse", subclasse(3, []));
    const id = criar({ subclasse: guarda });
    const campos = regras.consultas.formularioDaBiblioteca("subclasse");
    // A tela fica com o rascunho aberto entre uma gravação e outra.
    const aberto = regras.acoes.completarRascunho(
      "subclasse",
      digitar(campos, regras.consultas.rascunhoDoItem(guarda)!, subclasse(3, [postura])),
    );
    expect(regras.acoes.alterarNaBiblioteca(guarda, aberto)).toEqual({ ok: true });
    escolher(id, "Postura", "Muralha");
    const depois = regras.acoes.completarRascunho("subclasse", { ...aberto, nome: "Vigias" });
    expect(regras.acoes.alterarNaBiblioteca(guarda, depois)).toEqual({ ok: true });
    expect(decisao(id, "Postura")).toMatchObject({ faltam: 0, lugares: [{ nome: "Muralha" }], avisos: [] });
    // O editor de texto recomeçaria se o texto dele virasse outro objeto.
    expect((depois.dados as Rascunho).caracteristicas).toBe((aberto.dados as Rascunho).caracteristicas);
  });
});

/** Os rótulos e os valores que um campo de um Efeito oferece com o que já está no formulário. */
function oferecidas(tipo: TipoDaBiblioteca, rascunho: Rascunho, chave: "substitui" | "escolha") {
  const campo =
    chave === "substitui"
      ? campoDoEfeito(tipo, chave, rascunho)
      : campoDoEfeito(tipo, "entre", rascunho);
  const dentro = campo.tipo === "grupo" ? campo.campos.find((outro) => outro.chave === chave)! : campo;
  if (dentro.tipo !== "opcao") throw new Error(`${chave} não é uma opção`);
  return Object.fromEntries(dentro.opcoes.map(({ valor, rotulo }) => [rotulo, valor]));
}

describe("um Efeito que se refere a outro", () => {
  const brado = (nivel: number, numero: number) => ({ tipo: "recurso", nivel, nome: "Brado", usos: { numero } });

  test("um recurso toma o lugar de outro do item a partir do nível dele", async () => {
    const { id: guarda } = cadastrado(regras, "subclasse", subclasse(3, [brado(3, 1), brado(7, 3)]));
    const id = criar({ subclasse: guarda, nivel: 7 });
    expect(ficha(id).recursos.filter(({ nome }) => nome === "Brado")).toHaveLength(2);

    editar(regras, guarda, (rascunho) =>
      naCaracteristica(rascunho, ([primeiro, segundo]) => [
        primeiro,
        { ...segundo, substitui: oferecidas("subclasse", rascunho, "substitui")["Brado (3º nível)"] },
      ]),
    );
    const usos = () =>
      ficha(id).recursos.filter(({ nome }) => nome === "Brado").map(({ usos }) => usos.escrito);
    expect(usos()).toEqual(["3"]);
    mudar(id, { nivel: 3 });
    expect(usos()).toEqual(["1"]);

    // Reaberto, o formulário diz qual substitui qual, e só oferece os que não substituem outro.
    await reabrir();
    const rascunho = regras.consultas.rascunhoDoItem(guarda)!;
    const doItem = Object.entries(oferecidas("subclasse", rascunho, "substitui")).filter(
      ([rotulo]) => rotulo.startsWith("Brado"),
    );
    expect(doItem.map(([rotulo]) => rotulo)).toEqual(["Brado (3º nível)"]);
    naCaracteristica(rascunho, ([primeiro, segundo]) => {
      expect(primeiro!.substitui).toBeNull();
      expect(segundo!.substitui).toBe(doItem[0]![1]);
      return [];
    });
  });

  test("retirar o recurso de nível menor não solta o Valor fixado do que o substituía", () => {
    const { id: guarda } = cadastrado(regras, "subclasse", subclasse(3, [brado(3, 1), brado(7, 3)]));
    editar(regras, guarda, (rascunho) =>
      naCaracteristica(rascunho, ([primeiro, segundo]) => [
        primeiro,
        { ...segundo, substitui: primeiro!.chave },
      ]),
    );
    const id = criar({ subclasse: guarda, nivel: 7 });
    mudar(id, { fixados: { [recurso(id, "Brado")!.usos.chave]: 9 } });
    editar(regras, guarda, (rascunho) => {
      const sem = naCaracteristica(rascunho, ([, segundo]) => [segundo]);
      // O campo continua a dizer algo que se entenda, e não a chave.
      const chave = naoNulo(efeitosNoRascunho(sem)[0]!.substitui);
      const rotulos = Object.entries(oferecidas("subclasse", sem, "substitui"));
      expect(rotulos.find(([, valor]) => valor === chave)?.[0]).toBe("Um recurso que não está mais aqui");
      return sem;
    });
    expect(recurso(id, "Brado")!.usos.escrito).toBe("9");
  });

  test("uma subclasse melhora um recurso da classe dela", () => {
    const { id: guarda } = cadastrado(
      regras,
      "subclasse",
      subclasse(3, [{ tipo: "recurso", nome: "Surto Maior", usos: { numero: 5 } }]),
    );
    const id = criar({ subclasse: guarda });
    expect(recurso(id, "Surto de Ação")!.usos.escrito).toBe("1");
    editar(regras, guarda, (rascunho) =>
      naCaracteristica(rascunho, ([surto]) => [
        { ...surto, substitui: oferecidas("subclasse", rascunho, "substitui")["Surto de Ação (Guerreiro)"] },
      ]),
    );
    expect(recurso(id, "Surto de Ação")).toBeUndefined();
    expect(recurso(id, "Surto Maior")!.usos.escrito).toBe("5");
    const reaberto = regras.consultas.rascunhoDoItem(guarda)!;
    expect(efeitosNoRascunho(reaberto)[0]!.substitui).toBe("action-surge");
  });

  test("uma escolha usa as opções de outra, do item ou da classe dele", () => {
    const { id: guarda } = cadastrado(
      regras,
      "subclasse",
      subclasse(3, [postura]),
    );
    const outra = (rotulo: string) => (rascunho: Rascunho) =>
      naCaracteristica(rascunho, ([primeira]) => {
        const escolha = oferecidas("subclasse", rascunho, "escolha")[rotulo];
        expect(escolha).toBeTruthy();
        const nova = { tipo: "escolha", nome: "Outra", quantidade: 1, entre: { de: "escolha", escolha } };
        return [primeira, nova];
      });
    editar(regras, guarda, outra("Postura (3º nível)"));
    const id = criar({ subclasse: guarda });
    escolher(id, "Postura", "Muralha");
    escolher(id, "Outra", "Vigília"); // a já escolhida não é oferecida
    expect([escrito(id, "ca"), escrito(id, "iniciativa")]).toEqual(["13", "+7"]);

    editar(regras, guarda, outra("Estilo de Luta (Guerreiro)"));
    escolher(id, "Estilo de Luta", "Defesa");
    escolher(id, "Outra", "Arquearia");
    expect(decisao(id, "Outra").faltam).toBe(0);
  });

  test("um talento pode usar as opções de uma escolha de qualquer classe", () => {
    const rascunho = regras.consultas.rascunhoDaBiblioteca("talento");
    expect(oferecidas("talento", rascunho, "escolha")).toMatchObject({
      "Estilo de Luta (Guerreiro)": "fighting-style",
      "Perícias (Guerreiro, Mago)": "skills",
    });
    expect(oferecidas("raca", regras.consultas.rascunhoDaBiblioteca("raca"), "escolha")).toEqual({});
  });

  test("um item pode dizer de qual classe é a escolha, e então oferece as dela", () => {
    const daClasse = (escolha: string) => ({
      tipo: "escolha",
      nome: "Estilo",
      quantidade: 1,
      entre: { de: "escolha", classe: "fighter", escolha },
    });
    const { id } = cadastrado(regras, "raca", {
      nome: "Vistani",
      texto,
      dados: {
        tamanho: "medio",
        deslocamento: [{ modo: "caminhada", metros: 9 }],
        caracteristicas: [{ nome: "Treino", texto }],
      },
    });
    const comEfeito = (efeito: Objeto) => (rascunho: Rascunho) => naCaracteristica(rascunho, () => [efeito]);
    const rascunho = comEfeito(daClasse(""))(regras.consultas.rascunhoDoItem(id)!);
    expect(oferecidas("raca", rascunho, "escolha")).toMatchObject({
      "Estilo de Luta (Guerreiro)": "fighting-style",
    });
    editar(regras, id, comEfeito(daClasse("fighting-style")));
    const secoes = regras.consultas.itemDaBiblioteca(id)!.secoes;
    expect(JSON.stringify(secoes)).toContain("Estilo: escolha 1 entre as opções de Estilo de Luta (Guerreiro)");
  });
});

const efeitosNoRascunho = (rascunho: Rascunho) => {
  const [unica] = (rascunho.dados as Rascunho).caracteristicas as Rascunho[];
  return unica!.efeitos as Rascunho[];
};

function naoNulo<T>(valor: T): NonNullable<T> {
  if (valor === null || valor === undefined) throw new Error("não tem valor");
  return valor;
}

describe("um item duplicado", () => {
  const todos = srd.itens.map(({ tipo, chave }) => `${tipo}:${chave}`);

  test.each(todos)("%s: abrir e salvar sem mudar nada grava os mesmos dados", async (original) => {
    const copia = regras.acoes.duplicarNaBiblioteca(original);
    const id = copia.ok ? copia.id : "";
    // Uma mudança em outro campo prova que os dados foram mesmo regravados.
    editar(regras, id, (rascunho) => ({ ...rascunho, nome: "Outro nome" }));
    await regras.acoes.salvarPendencias();
    const gravado = JSON.parse(disco.conteudo("dados", "conteudo-proprio-dnd5e-2014.json")!);
    const [item] = gravado.itens;
    expect(item.nome).toBe("Outro nome");
    const { chave: _, nome: __, referencia: ___, ...doOriginal } = srd.itens.find(
      ({ tipo, chave }) => `${tipo}:${chave}` === original,
    )!;
    expect(item).toMatchObject(doOriginal);
    expect(item.dados).toEqual(doOriginal.dados);
    expect(item.texto).toEqual(doOriginal.texto);
  });
});

describe("o que está errado em um Efeito é dito com o lugar dele e os rótulos do formulário", () => {
  const erroDe = (efeito: Objeto): string => {
    const resultado = cadastrar(regras, "subclasse", subclasse(3, [bonusFixo("ca", 1), efeito]));
    return resultado.ok ? "" : resultado.erro.mensagem;
  };
  const aqui = "Características, 1º, Efeitos, 2º";

  test.each<[string, Objeto, string]>([
    ["sem o tipo", {}, `${aqui}, Tipo de Efeito: falta preencher.`],
    ["bônus sem dizer em quê", { tipo: "bonus" }, `${aqui}, Bônus em: falta preencher.`],
    ["bônus sem número", { tipo: "bonus", em: "ca" }, `${aqui}, Valor, Número: falta preencher.`],
    [
      "bônus de zero",
      bonusFixo("ca", 0),
      `${aqui}, Valor: deve ser um número inteiro de -20 a 40, menos 0, ou depender do nível, da proficiência ou de um atributo.`,
    ],
    ["proficiência em nada", { tipo: "proficiencia" }, `${aqui}: não diz em quê.`],
    ["resistência a nada", { tipo: "resistencia" }, `${aqui}, Tipos de dano: não pode ser uma lista vazia.`],
    [
      "magia que não diz como é conjurada",
      { tipo: "magia", magia: "fireball" },
      `${aqui}: não diz como é conjurada: com usos sem gastar espaços ou sempre preparada.`,
    ],
    [
      "nível antes do da característica",
      { ...bonusFixo("ca", 1), nivel: 2 },
      `${aqui}, Vale a partir do nível da classe: é antes do nível da característica.`,
    ],
    [
      "escolha com menos opções do que pede",
      { ...postura, quantidade: 3 },
      `${aqui}: a escolha “Postura” tem menos opções do que pede.`,
    ],
    [
      "algo dentro de uma opção",
      {
        tipo: "escolha",
        nome: "Postura",
        entre: { de: "opcoes", opcoes: [{ nome: "Muralha", efeitos: [{ tipo: "bonus", em: "pericia", valor: { numero: 1 } }] }] },
      },
      `${aqui}, Opções, 1º, Efeitos, 1º, Perícia: falta preencher.`,
    ],
  ])("%s", (_caso, efeito, mensagem) => {
    expect(erroDe(efeito)).toBe(mensagem);
  });
});

describe("trocar de ideia no formulário", () => {
  test("um campo que passa a ser outro começa em branco se o que havia não serve a ele", () => {
    const efeitos = campoDosEfeitosDe("talento");
    let efeito = digitar(efeitos.campos, {}, { tipo: "bonus", em: "salvaguarda", atributo: "todas", valor: { numero: 2 } });
    efeito = mudarCampo(efeitos.campos, efeito, "em", "atributo");
    expect(efeito.atributo).toBeNull();
    expect(efeito.valor).toMatchObject({ numero: 2 });

    // O que serve aos dois passa de um ao outro, e o que se escondeu volta.
    efeito = mudarCampo(efeitos.campos, efeito, "atributo", "for");
    efeito = mudarCampo(efeitos.campos, efeito, "em", "ca");
    efeito = mudarCampo(efeitos.campos, efeito, "em", "salvaguarda");
    expect(efeito.atributo).toBe("for");
  });

  test("os usos de um recurso não viram os de uma magia", () => {
    const efeitos = campoDosEfeitosDe("talento");
    let efeito = digitar(efeitos.campos, {}, { tipo: "recurso", nome: "Brado", usos: { numero: 3 } });
    efeito = mudarCampo(efeitos.campos, efeito, "tipo", "magia");
    efeito = mudarCampo(efeitos.campos, efeito, "magia", "fireball");
    efeito = mudarCampo(efeitos.campos, efeito, "preparada", true);
    const rascunho = regras.consultas.rascunhoDaBiblioteca("talento");
    const dados = { ...(rascunho.dados as Rascunho), efeitos: [efeito] };
    const criacao = regras.acoes.cadastrarNaBiblioteca("talento", { ...rascunho, nome: "Mago", texto, dados });
    expect(criacao).toMatchObject({ ok: true });
  });
});

describe("mudar ou retirar um Efeito em uso", () => {
  test("a Ficha acompanha, sem nada do que saiu", () => {
    const { id: guarda } = cadastrado(regras, "subclasse", subclasse(3, [bonusFixo("ca", 1), postura]));
    const id = criar({ subclasse: guarda });
    expect(escrito(id, "ca")).toBe("13"); // 10 + 2 + 1
    editar(regras, guarda, (rascunho) =>
      naCaracteristica(rascunho, ([ca, escolha]) => [{ ...ca, valor: { de: "fixo", numero: 3 } }, escolha]),
    );
    expect(escrito(id, "ca")).toBe("15");
    editar(regras, guarda, (rascunho) => naCaracteristica(rascunho, ([, escolha]) => [escolha]));
    expect(escrito(id, "ca")).toBe("12");
  });

  test("retirar a opção escolhida é apontado, sem mostrar a chave, e as outras escolhas ficam", () => {
    const { id: guarda } = cadastrado(regras, "subclasse", subclasse(3, [postura]));
    const id = criar({ subclasse: guarda });
    escolher(id, "Postura", "Vigília");
    escolher(id, "Estilo de Luta", "Defesa");
    editar(regras, guarda, (rascunho) =>
      naCaracteristica(rascunho, ([escolha]) => {
        const entre = escolha!.entre as Rascunho;
        return [{ ...escolha, entre: { ...entre, opcoes: (entre.opcoes as Rascunho[]).slice(0, 1) } }];
      }),
    );
    expect(escrito(id, "iniciativa")).toBe("+2");
    expect(decisao(id, "Postura").avisos).toEqual(["A opção escolhida não existe mais nesta escolha."]);
    const oferecidos = regras.consultas.opcoesDaFichaCompleta(id)!.decisoes[decisao(id, "Postura").id]![0]!;
    expect(oferecidos.map(({ rotulo }) => rotulo)).toEqual(["Opção que não existe mais", "Muralha"]);
    expect(decisao(id, "Estilo de Luta").lugares).toMatchObject([{ nome: "Defesa" }]);
  });

  test("um Valor fixado de um recurso retirado é mostrado sem a chave", () => {
    const efeito = { tipo: "recurso", nome: "Brado", usos: { numero: 2 } };
    const { id: guarda } = cadastrado(regras, "subclasse", subclasse(3, [efeito]));
    const id = criar({ subclasse: guarda });
    mudar(id, { fixados: { [recurso(id, "Brado")!.usos.chave]: 4 } });
    editar(regras, guarda, (rascunho) => naCaracteristica(rascunho, () => []));
    expect(ficha(id).recursos.map(({ nome }) => nome)).not.toContain("Brado");
    expect(ficha(id).fixadosSemUso).toMatchObject([
      { rotulo: "Usos de um recurso que não existe mais", escrito: "4" },
    ]);
  });
});

describe("escolher os itens citados", () => {
  test("a busca acha pelo nome, só do tipo e dos filtros do campo, sem os já escolhidos", () => {
    const { sugestoesParaCitar } = regras.consultas;
    const armas = comoCitavel(campoDoEfeito("talento", "armas"));
    const ferramentas = comoCitavel(campoDoEfeito("talento", "ferramentas"));
    const magia = comoCitavel(campoDoEfeito("talento", "magia"));
    const nomes = (campo: Citavel, busca: string, escolhidas: string[] = []) =>
      sugestoesParaCitar(campo, busca, escolhidas).map(({ nome }) => nome);
    expect(nomes(armas, "espada longa")).toEqual(["Espada Longa"]);
    expect(nomes(armas, "espada longa", ["longsword"])).toEqual([]);
    expect(nomes(ferramentas, "espada")).toEqual([]);
    expect(nomes(ferramentas, "ferreiro")).toEqual(["Ferramentas de Ferreiro"]);
    expect(nomes(magia, "fireball")).toEqual(["Bola de Fogo"]);
    expect(nomes(magia, "").length).toBeLessThanOrEqual(8);
  });

  test("o nome do escolhido aparece, e um que não está na Biblioteca é avisado", () => {
    expect(regras.consultas.itemCitado("magia", "fireball")).toEqual({ nome: "Bola de Fogo", ausente: false });
    expect(regras.consultas.itemCitado("magia", "wish")).toEqual({ nome: "wish", ausente: true });
  });
});

describe("um item cadastrado à mão muda a Ficha como um do SRD", () => {
  /** O que a Ficha mostra, sem os nomes e as chaves do item, que são de cada um. */
  const semAOrigem = (id: string) => {
    const { decisoes, recursos, pendencias } = ficha(id);
    return {
      valores: Object.fromEntries(
        Object.entries(valoresPorChave(ficha(id)))
          .filter(([chave]) => !chave.startsWith("recurso:"))
          .map(([chave, { escrito, ressalvas }]) => [chave, [escrito, ressalvas]]),
      ),
      decisoes: decisoes.map(({ nome, nivel, lugares, faltam, avisos }) => [
        nome,
        nivel,
        lugares.map((lugar) => lugar.nome),
        faltam,
        avisos,
      ]),
      recursos: recursos.map(({ nome, usos }) => [nome, usos.escrito]),
      pendencias,
    };
  };

  test("uma subclasse igual ao Campeão, digitada do zero", async () => {
    const { itens } = srd;
    const campeao = itens.find(({ chave }) => chave === "champion")!;
    const caracteristicas = (campeao.dados as Objeto).caracteristicas as Objeto[];
    // Tudo como no SRD, menos o Efeito, que o Mestre põe escolhendo na tela.
    const guarda = cadastrado(regras, "subclasse", {
      nome: "Meu Campeão",
      texto,
      dados: {
        classe: "fighter",
        caracteristicas: caracteristicas.map(({ nome, nivel, texto }) => ({ nome, nivel, texto })),
      },
    }).id;
    editar(regras, guarda, (rascunho) => {
      const dados = rascunho.dados as Rascunho;
      const opcoes = oferecidas("subclasse", rascunho, "escolha");
      const efeitos = digitar(
        [campoDosEfeitosDe("subclasse", rascunho)],
        { efeitos: [] },
        {
          efeitos: [
            {
              tipo: "escolha",
              nome: "Estilo de Luta",
              entre: { de: "escolha", escolha: opcoes["Estilo de Luta (Guerreiro)"] },
            },
          ],
        },
      );
      return {
        ...rascunho,
        dados: {
          ...dados,
          caracteristicas: (dados.caracteristicas as Rascunho[]).map((uma) =>
            uma.nivel === 10 ? { ...uma, ...efeitos } : uma,
          ),
        },
      };
    });
    const deles = ["subclasse:champion", guarda].map((subclasse) => criar({ subclasse, nivel: 10 }));
    for (const id of deles) {
      const [primeiro, segundo] = ficha(id).decisoes.filter(({ nome }) => nome === "Estilo de Luta");
      mudar(id, { decisoes: [{ ...primeiro!.alvo, opcoes: ["defense"] }] });
      mudar(id, { decisoes: [{ ...segundo!.alvo, opcoes: ["archery"] }] });
    }
    await reabrir();
    for (let nivel = 1; nivel <= 20; nivel++) {
      const [doSrd, minha] = deles.map((id) => {
        mudar(id, { nivel });
        return semAOrigem(id);
      });
      expect(minha).toEqual(doSrd);
    }
  });

  test("uma subclasse com todo tipo de Efeito muda cada parte da Ficha no nível de cada um", () => {
    const guarda = cadastrado(
      regras,
      "subclasse",
      subclasse(3, [
        { tipo: "bonus", em: "iniciativa", valor: { de: "nivel" } },
        { tipo: "bonus", em: "deslocamento", modo: "voo", valor: { numero: 9 } },
        { tipo: "formula-de-ca", nivel: 5, base: 13, atributos: ["des", "con"], escudo: true },
        { tipo: "proficiencia", pericias: ["furtividade"], ferramentas: ["smiths-tools"] },
        { tipo: "especializacao", nivel: 7, pericias: ["furtividade"] },
        { tipo: "resistencia", danos: ["fogo"] },
        { tipo: "imunidade", condicoes: ["amedrontado"] },
        { tipo: "recurso", nome: "Brado", usos: { de: "proficiencia" }, recupera: "curto" },
        { tipo: "magia", magia: "fireball", atributo: "car", preparada: true },
      ]),
    ).id;
    const id = criar({ subclasse: guarda });
    const listas = () =>
      Object.fromEntries(ficha(id).listas.map(({ titulo, itens }) => [titulo, itens.map(({ nome }) => nome)]));
    expect(escrito(id, "iniciativa")).toBe("+5"); // 2 + 3
    expect(escrito(id, "deslocamento:voo")).toBe("9 m");
    expect(escrito(id, "ca")).toBe("12");
    expect(escrito(id, "pericia:furtividade")).toBe("+4");
    expect(listas()).toMatchObject({
      "Proficiência em ferramentas": ["Ferramentas de Ferreiro"],
      "Resistência a dano": ["fogo"],
      "Imunidade a condições": ["amedrontado"],
    });
    expect(recurso(id, "Brado")!.usos.escrito).toBe("2");
    expect(ficha(id).magiasConcedidas.map(({ nome }) => nome)).toEqual(["Bola de Fogo"]);
    mudar(id, { nivel: 7 });
    expect(escrito(id, "ca")).toBe("17"); // 13 + 2 + 2
    expect(escrito(id, "pericia:furtividade")).toBe("+8"); // 2 + 3 + 3
    mudar(id, { nivel: 2 });
    expect(escrito(id, "iniciativa")).toBe("+2");
    expect(recurso(id, "Brado")).toBeUndefined();
  });

  test("raça, sub-raça, antecedente e talento", () => {
    const traco = (nome: string, efeitos: Objeto[]) => ({ nome, texto, efeitos });
    const raca = cadastrado(regras, "raca", {
      nome: "Vistani",
      texto,
      dados: {
        tamanho: "medio",
        deslocamento: [{ modo: "caminhada", metros: 9 }],
        caracteristicas: [traco("Sangue", [bonusFixo("atributo", 2, { atributo: "car" })])],
      },
    }).id;
    const subRaca = cadastrado(regras, "sub-raca", {
      nome: "Do Vale",
      texto,
      dados: {
        raca: raca.split(":")[1],
        caracteristicas: [traco("Sorte", [bonusFixo("salvaguarda", 1, { atributo: "todas" })])],
      },
    }).id;
    const antecedente = cadastrado(regras, "antecedente", {
      nome: "Viajante",
      texto,
      dados: {
        efeitos: [
          { tipo: "proficiencia", pericias: ["sobrevivencia"] },
          { tipo: "escolha", nome: "Dom", entre: { de: "talentos" } },
        ],
      },
    }).id;
    cadastrado(regras, "talento", {
      nome: "Pés leves",
      texto,
      dados: { efeitos: [bonusFixo("iniciativa", 5)] },
    });
    const id = criar({ raca, subRaca, antecedente });
    expect(escrito(id, "atributo:car")).toBe("10");
    expect(escrito(id, "salvaguarda:des")).toBe("+3");
    expect(escrito(id, "pericia:sobrevivencia")).toBe("+3"); // Sab +1, proficiência +2
    expect(escrito(id, "iniciativa")).toBe("+2");
    escolher(id, "Dom", "Pés leves (Conteúdo próprio)");
    expect(escrito(id, "iniciativa")).toBe("+7");
  });

  test("item mágico, só em uso", () => {
    const manto = cadastrado(regras, "item-magico", {
      nome: "Manto do Vale",
      texto,
      dados: { tipoDeItem: "maravilhoso", raridade: "raro", efeitos: [bonusFixo("ca", 2)] },
    }).id;
    const id = criar();
    const posto = regras.acoes.acrescentarAoInventario(id, { item: manto });
    if (!posto.ok) throw new Error(posto.erro.mensagem);
    expect(escrito(id, "ca")).toBe("12");
    expect(regras.acoes.alterarNoInventario(id, posto.id, { equipado: true })).toEqual({ ok: true });
    expect(escrito(id, "ca")).toBe("14");
    editar(regras, manto, (rascunho) => ({
      ...rascunho,
      dados: { ...(rascunho.dados as Rascunho), efeitos: [] },
    }));
    expect(escrito(id, "ca")).toBe("12");
  });
});

describe("o que a mudança de um item deixa para trás aparece na Ficha", () => {
  const saber = (nivel: number, quantidade: number) => ({
    tipo: "escolha",
    nivel,
    nome: "Saber",
    quantidade,
    entre: { de: "pericias" },
  });

  function comSaber() {
    const { id: guarda } = cadastrado(regras, "subclasse", subclasse(3, [saber(3, 2)]));
    const id = criar({ subclasse: guarda, nivel: 7 });
    escolher(id, "Saber", "Arcanismo", "Natureza");
    expect(ficha(id).decisoesSemUso).toEqual([]);
    return { guarda, id };
  }

  test("a escolha que passou a outro nível, até o Mestre a retirar", async () => {
    const { guarda, id } = comSaber();
    editar(regras, guarda, (rascunho) =>
      naCaracteristica(rascunho, ([escolha]) => [{ ...escolha, nivel: 5 }]),
    );
    await reabrir();
    expect(decisao(id, "Saber")).toMatchObject({ nivel: 5, faltam: 2 });
    const [solta, ...outras] = ficha(id).decisoesSemUso;
    expect(outras).toEqual([]);
    expect(solta).toMatchObject({
      rotulo: "Guarda de Barovia, Saber (3º nível)",
      escrito: "Arcanismo, Natureza",
    });
    mudar(id, { decisoes: [{ ...solta!.alvo, opcoes: [] }] });
    expect(ficha(id).decisoesSemUso).toEqual([]);
  });

  test("a escolha que o item deixou de pedir, sem a chave dela", () => {
    const { guarda, id } = comSaber();
    editar(regras, guarda, (rascunho) => naCaracteristica(rascunho, () => []));
    expect(ficha(id).decisoesSemUso).toMatchObject([
      { rotulo: "Guarda de Barovia, uma escolha que não existe mais (3º nível)" },
    ]);
    // Com outra subclasse não há o que resolver: a escolha só espera por esta.
    mudar(id, { subclasse: "subclasse:champion" });
    expect(ficha(id).decisoesSemUso).toEqual([]);
  });

  test("a opção que sobra quando a escolha pede menos", () => {
    const { guarda, id } = comSaber();
    editar(regras, guarda, (rascunho) =>
      naCaracteristica(rascunho, ([escolha]) => [{ ...escolha, quantidade: 1 }]),
    );
    expect(decisao(id, "Saber")).toMatchObject({
      faltam: 0,
      avisos: ["Não conta mais, porque a escolha agora pede menos: Natureza."],
    });
    escolher(id, "Saber", "Arcanismo");
    expect(decisao(id, "Saber").avisos).toEqual([]);
  });

  test("uma escolha dentro de uma opção trocada continua só guardada", () => {
    const opcoes = [{ nome: "A", efeitos: [saber(3, 1)] }, { nome: "B" }];
    const { id: guarda } = cadastrado(
      regras,
      "subclasse",
      subclasse(3, [{ tipo: "escolha", nome: "Caminho", entre: { de: "opcoes", opcoes } }]),
    );
    const id = criar({ subclasse: guarda });
    escolher(id, "Caminho", "A");
    escolher(id, "Saber", "Arcanismo");
    escolher(id, "Caminho", "B");
    expect(ficha(id).decisoesSemUso).toEqual([]);
    escolher(id, "Caminho", "A");
    expect(decisao(id, "Saber").faltam).toBe(0);
  });
});

test("um recurso só toma o lugar de um que vem antes dele", () => {
  const recursos = [
    { tipo: "recurso", nome: "Base", usos: { numero: 1 } },
    { tipo: "recurso", nome: "Melhor", usos: { numero: 5 } },
  ];
  const { id: guarda } = cadastrado(regras, "subclasse", subclasse(3, recursos));
  const comSubstitui = (qual: 0 | 1): Rascunho =>
    naCaracteristica(regras.consultas.rascunhoDoItem(guarda)!, (efeitos) =>
      efeitos.map((efeito, indice) =>
        indice === qual ? { ...efeito, substitui: efeitos[1 - qual]!.chave } : efeito,
      ),
    );
  expect(regras.acoes.alterarNaBiblioteca(guarda, comSubstitui(0))).toMatchObject({
    ok: false,
    erro: {
      mensagem:
        "Características, 1º, Efeitos, 1º, Toma o lugar de outro recurso: o outro deve ser de um nível menor ou, no mesmo nível, vir antes deste.",
    },
  });
  expect(regras.acoes.alterarNaBiblioteca(guarda, comSubstitui(1))).toEqual({ ok: true });
  const reabertos = efeitosNoRascunho(regras.consultas.rascunhoDoItem(guarda)!);
  expect(reabertos.map(({ nome, substitui }) => [nome, Boolean(substitui)])).toEqual([
    ["Base", false],
    ["Melhor", true],
  ]);
});

test("a cópia de um item próprio tem recursos à parte, e as referências dentro dela continuam", () => {
  const { id: original } = cadastrado(regras, "item-magico", {
    nome: "Cajado",
    texto,
    dados: {
      tipoDeItem: "cajado",
      raridade: "raro",
      efeitos: [{ tipo: "recurso", nome: "Cargas", usos: { numero: 3 } }, postura],
    },
  });
  const noRascunho = (id: string) =>
    (regras.consultas.rascunhoDoItem(id)!.dados as Rascunho).efeitos as Rascunho[];
  editar(regras, original, (rascunho) => {
    const dados = rascunho.dados as Rascunho;
    const [cargas, escolha] = dados.efeitos as Rascunho[];
    const outra = {
      tipo: "escolha",
      nome: "Outra",
      quantidade: 1,
      entre: { de: "escolha", escolha: escolha!.chave },
    };
    return { ...rascunho, dados: { ...dados, efeitos: [cargas, escolha, outra] } };
  });
  const copia = regras.acoes.duplicarNaBiblioteca(original);
  if (!copia.ok) throw new Error(copia.erro.mensagem);
  const [, escolha, outra] = noRascunho(copia.id);
  expect(escolha!.chave).not.toBe(noRascunho(original)[1]!.chave);
  expect((outra!.entre as Rascunho).escolha).toBe(escolha!.chave);

  const id = criar();
  for (const item of [original, copia.id]) {
    const posto = regras.acoes.acrescentarAoInventario(id, { item });
    if (!posto.ok) throw new Error(posto.erro.mensagem);
    expect(regras.acoes.alterarNoInventario(id, posto.id, { equipado: true })).toEqual({ ok: true });
  }
  expect(ficha(id).recursos.filter(({ nome }) => nome === "Cargas")).toHaveLength(2);
});
