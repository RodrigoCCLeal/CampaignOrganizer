import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import {
  camposVisiveis,
  emBranco,
  valorInicial,
  type Campo,
  type DetalhesDoItem,
  type ModuloDeRegras,
  type Rascunho,
  type TipoDaBiblioteca,
} from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";
import { paragrafo } from "./apoio-da-biblioteca";

type Objeto = Record<string, unknown>;

const texto = [paragrafo("Diz tudo.")];
let regras: ModuloDeRegras;

beforeEach(async () => {
  regras = montarApp(new ArmazenamentoEmMemoria(), undefined, [JSON.stringify(srd)]);
  await regras.acoes.iniciar();
});

/** Preenche como o Mestre: parte do que a tela mostra e só mexe em campos que existem nela. */
function digitar(campos: readonly Campo[], atual: Rascunho, valores: Objeto): Rascunho {
  const novo: Objeto = { ...atual };
  for (const [chave, valor] of Object.entries(valores)) {
    const campo = campos.find((outro) => outro.chave === chave);
    if (!campo) throw new Error(`não há o campo ${chave}`);
    if (campo.tipo === "grupo") {
      const grupo = (atual[chave] ?? valorInicial(campo)) as Rascunho;
      novo[chave] = digitar(campo.campos, grupo, valor as Objeto);
    } else if (campo.tipo === "lista") {
      novo[chave] = (valor as Objeto[]).map((item) =>
        digitar(campo.campos, emBranco(campo.campos), item),
      );
    } else novo[chave] = valor;
  }
  const visiveis = camposVisiveis(campos, novo).map((campo) => campo.chave);
  for (const chave of Object.keys(valores)) expect(visiveis).toContain(chave);
  return novo;
}

function cadastrar(tipo: TipoDaBiblioteca, valores: Objeto) {
  const { formularioDaBiblioteca, rascunhoDaBiblioteca } = regras.consultas;
  const rascunho = digitar(formularioDaBiblioteca(tipo), rascunhoDaBiblioteca(tipo), valores);
  return regras.acoes.cadastrarNaBiblioteca(tipo, rascunho);
}

function cadastrado(tipo: TipoDaBiblioteca, valores: Objeto): DetalhesDoItem {
  const resultado = cadastrar(tipo, valores);
  expect(resultado).toMatchObject({ ok: true });
  return regras.consultas.itemDaBiblioteca(resultado.ok ? resultado.id : "")!;
}

const dadosDe = ({ dados }: DetalhesDoItem) =>
  Object.fromEntries(dados.map(({ rotulo, valor }) => [rotulo, valor]));

test("há formulário para todos os tipos da Biblioteca", () => {
  expect(regras.consultas.tiposDaBiblioteca().map(({ rotulo }) => rotulo)).toEqual([
    "Inimigo", "Raça", "Sub-raça", "Classe", "Subclasse",
    "Antecedente", "Talento", "Magia", "Equipamento", "Item mágico",
  ]);
  for (const { valor } of regras.consultas.tiposDaBiblioteca()) {
    const dados = regras.consultas.formularioDaBiblioteca(valor).find(({ chave }) => chave === "dados");
    expect(dados).toMatchObject({ tipo: "grupo" });
    expect(dados?.tipo === "grupo" && dados.campos.length).toBeGreaterThan(0);
  }
});

/** O que está nos dados e o formulário não saberia mostrar. */
function semCampo(campos: readonly Campo[], valores: Objeto, lugar = ""): string[] {
  return Object.entries(valores).flatMap(([chave, valor]) => {
    const aqui = `${lugar}${chave}`;
    const campo = camposVisiveis(campos, valores).find((outro) => outro.chave === chave);
    if (!campo) return [aqui];
    if (campo.tipo === "grupo") return semCampo(campo.campos, valor as Objeto, `${aqui}.`);
    if (campo.tipo === "lista") {
      return (valor as Objeto[]).flatMap((item) => semCampo(campo.campos, item, `${aqui}.`));
    }
    if (campo.tipo !== "opcao" && campo.tipo !== "opcoes") return [];
    const aceitos = campo.opcoes.map((opcao): unknown => opcao.valor);
    return [valor].flat().filter((escolhido) => !aceitos.includes(escolhido)).map((outro) => `${aqui}=${outro}`);
  });
}

test("o formulário mostra tudo o que os itens do SRD têm", () => {
  const faltas = srd.itens.flatMap(({ chave: _, nomeOriginal: __, tipo, ...item }) =>
    semCampo(regras.consultas.formularioDaBiblioteca(tipo as TipoDaBiblioteca), item, `${tipo}: `),
  );
  expect([...new Set(faltas)]).toEqual([]);
});

describe("cadastrar do zero", () => {
  test("um Inimigo", () => {
    const item = cadastrado("inimigo", {
      nome: "Lobisomem",
      dados: {
        tamanho: "medio",
        tipoDeCriatura: "humanoide",
        subtipo: "metamorfo",
        tendencia: "caótico e mau",
        ca: { valor: 11 },
        pv: { media: 58, formula: "9d8+18" },
        deslocamento: [{ metros: 9 }],
        atributos: { for: 15, des: 13, con: 14 },
        salvaguardas: [{ atributo: "con" }],
        pericias: [{ pericia: "percepcao", grau: "especialista" }],
        imunidades: [{ tipos: ["perfurante", "concussao"], condicao: "de ataques não mágicos" }],
        imunidadesACondicoes: ["enfeiticado"],
        sentidos: [{ sentido: "visao-no-escuro", metros: 18 }],
        nd: 3,
        xp: 700,
        acoes: [{ nome: "Mordida", texto, ataque: 4, danos: [{ formula: "1d8+2", tipo: "perfurante" }] }],
        acoesLendarias: { quantidade: 3, opcoes: [{ nome: "Uivo", custo: 2, texto }] },
      },
    });
    expect(item.descricao).toBe("Humanoide Médio (metamorfo), caótico e mau");
    expect(dadosDe(item)).toEqual({
      CA: "11",
      PV: "58 (9d8+18)",
      Deslocamento: "9 m",
      "Testes de resistência": "Constituição +4",
      Perícias: "Percepção +4",
      "Imunidade a dano": "perfurante, concussão de ataques não mágicos",
      "Imunidade a condições": "enfeitiçado",
      Sentidos: "visão no escuro 18 m, Percepção passiva 14",
      Idiomas: "—",
      "Nível de desafio": "3 (700 XP)",
    });
    expect(item.secoes.map(({ titulo, itens }) => [titulo, itens.map(({ nome }) => nome)])).toEqual([
      ["Ações", ["Mordida"]],
      ["Ações lendárias", ["Uivo (custa 2 ações)"]],
    ]);
  });

  test("uma magia, com uma classe própria na lista", () => {
    const classe = cadastrado("classe", { nome: "Cronista", texto, dados: { dadoDeVida: 8 } });
    const item = cadastrado("magia", {
      nome: "Sussurro",
      texto,
      dados: {
        nivel: 0,
        escola: "ilusao",
        tempoDeConjuracao: "1 ação",
        alcance: "9 metros",
        componentes: { verbal: true, material: "um sino" },
        concentracao: true,
        duracao: "até 1 minuto",
        classes: ["wizard", classe.id.replace("classe:", "")],
      },
    });
    expect(item.descricao).toBe("Truque de ilusão");
    expect(dadosDe(item)).toEqual({
      "Tempo de conjuração": "1 ação",
      Alcance: "9 metros",
      Componentes: "V, M (um sino)",
      Duração: "Concentração, até 1 minuto",
      Classes: "Mago, Cronista",
    });
  });

  test("um equipamento só pede o que a categoria e as propriedades exigem", () => {
    const arma = cadastrado("equipamento", {
      nome: "Lança de Caça",
      dados: {
        categoria: "arma",
        grupo: "marcial",
        alcance: "corpo-a-corpo",
        dano: { formula: "1d6", tipo: "perfurante" },
        propriedades: ["arremesso", "versatil"],
        danoComDuasMaos: "1d8",
        distancia: { normal: 6, maxima: 18 },
        preco: { quantidade: 3, moeda: "po" },
        peso: 1.5,
      },
    });
    expect(dadosDe(arma)).toEqual({
      Dano: "1d6 perfurante",
      Propriedades: "arremesso (distância 6/18 m), versátil (1d8)",
      Preço: "3 po",
      Peso: "1,5 kg",
    });

    // Quem troca de ideia não precisa apagar o que não aparece mais.
    const id = arma.id;
    const rascunho = regras.consultas.rascunhoDoItem(id)!;
    const campos = regras.consultas.formularioDaBiblioteca("equipamento");
    const armadura = digitar(campos, rascunho, {
      dados: { categoria: "armadura", armadura: "pesada", ca: 16, forcaMinima: 13 },
    });
    expect(regras.acoes.alterarNaBiblioteca(id, armadura)).toEqual({ ok: true });
    expect(dadosDe(regras.consultas.itemDaBiblioteca(id)!)).toEqual({
      CA: "16",
      "Força mínima": "13",
      Preço: "3 po",
      Peso: "1,5 kg",
    });

    expect(
      cadastrar("equipamento", {
        nome: "Bastarda",
        dados: { categoria: "arma", grupo: "marcial", alcance: "corpo-a-corpo", propriedades: ["versatil"] },
      }),
    ).toMatchObject({ erro: { mensagem: "Dano com duas mãos: falta preencher." } });
  });

  test("um item mágico, ligado ao equipamento que ele é", () => {
    const item = cadastrado("item-magico", {
      nome: "Lâmina da Aurora",
      texto,
      dados: {
        tipoDeItem: "arma",
        raridade: "lendario",
        sintonizacao: { requisito: "por um paladino" },
        equipamento: "longsword",
      },
    });
    expect(item.descricao).toBe("Arma, lendário");
    expect(dadosDe(item)).toEqual({
      Sintonização: "necessária, por um paladino",
      Equipamento: "Espada Longa",
    });
  });
  test("uma raça e a sub-raça dela", () => {
    const raca = cadastrado("raca", {
      nome: "Povo-corvo",
      dados: {
        tamanho: "medio",
        deslocamento: [{ metros: 9 }, { modo: "voo", metros: 15, observacao: "sem armadura" }],
        caracteristicas: [
          { nome: "Mímica", texto },
          { nome: "Rajada", nivel: 5, texto },
        ],
      },
    });
    expect(dadosDe(raca)).toEqual({ Tamanho: "Médio", Deslocamento: "9 m, voo 15 m (sem armadura)" });
    expect(raca.secoes[0]?.itens.map(({ nome }) => nome)).toEqual(["Mímica", "Rajada (5º nível)"]);

    const subRaca = cadastrado("sub-raca", {
      nome: "Corvo da Névoa",
      dados: { raca: raca.id.replace("raca:", ""), caracteristicas: [{ nome: "Bruma", texto }] },
    });
    expect(subRaca.detalhe).toBe("Sub-raça de Povo-corvo");
  });

  test("uma classe conjuradora e a subclasse dela", () => {
    const vinteVezes = (valor: unknown) => Array.from({ length: 20 }, () => valor);
    const classe = cadastrado("classe", {
      nome: "Cronista",
      dados: {
        dadoDeVida: 8,
        subclasse: { nome: "Tradição Oral", niveis: [6, 3] },
        caracteristicas: [
          { nome: "Memória", nivel: 1, texto },
          { nome: "Incremento", nivel: 4, tambemEm: [12, 8], texto },
        ],
        conjuracao: {
          atributo: "car",
          lista: "bard",
          preparadas: "nivel",
          espacos: [[2, null, 0], [3], ...vinteVezes([4, 2]).slice(2)],
          truques: [2, ...vinteVezes(3).slice(1)],
          conhecidas: { quantidades: vinteVezes(4) },
        },
        equipamentoInicial: [
          { opcoes: [{ texto: "uma adaga", itens: [{ equipamento: "dagger" }] }, { texto: "um cajado" }] },
          { opcoes: [{ texto: "uma bolsa", moedas: { quantidade: 10 } }] },
        ],
      },
    });
    expect(dadosDe(classe)).toMatchObject({
      "Dado de vida": "1d8 por nível",
      "Tradição Oral": "3º e 6º níveis",
      "Habilidade de conjuração": "Carisma",
      "Lista de magias": "Bardo",
      "Espaços de magia": "voltam no descanso longo",
    });
    expect(classe.tabela?.colunas.slice(3)).toEqual(["Truques", "Magias conhecidas", "1º", "2º"]);
    expect(classe.tabela?.linhas[0]).toEqual(["1º", "+2", "Memória", "2", "4", "2", "—"]);
    expect(classe.tabela?.linhas[7]?.[2]).toBe("Incremento");
    expect(classe.secoes.find(({ titulo }) => titulo === "Equipamento inicial")?.texto).toHaveLength(2);

    const subclasse = cadastrado("subclasse", {
      nome: "Griô",
      dados: {
        classe: classe.id.replace("classe:", ""),
        caracteristicas: [{ nome: "Canto", nivel: 3, texto }],
      },
    });
    expect(subclasse.detalhe).toBe("Subclasse de Cronista");
  });

  test("um antecedente", () => {
    const item = cadastrado("antecedente", {
      nome: "Andarilho da Bruma",
      dados: {
        idiomas: "um à sua escolha",
        caracteristicas: [{ nome: "Rotas Secretas", texto }],
        equipamentoInicial: [{ opcoes: [{ texto: "uma lanterna" }] }],
      },
    });
    expect(dadosDe(item)).toEqual({ Idiomas: "um à sua escolha" });
    expect(item.secoes.map(({ titulo }) => titulo)).toEqual(["Equipamento inicial", "Características"]);
  });

  test("o que falta dentro de uma lista é dito com a posição e os rótulos", () => {
    const resultado = cadastrar("raca", {
      nome: "Povo-corvo",
      dados: {
        tamanho: "medio",
        deslocamento: [{ metros: 9 }],
        caracteristicas: [{ nome: "Mímica", texto }, { texto }],
      },
    });
    expect(resultado).toMatchObject({
      ok: false,
      erro: { mensagem: "Traços raciais, 2º, Nome: falta preencher." },
    });
  });

  test("uma lista obrigatória sem nada e um texto em branco também são apontados", () => {
    const resultado = cadastrar("raca", {
      nome: "Povo-corvo",
      texto,
      dados: { tamanho: "medio", deslocamento: [], caracteristicas: [{ nome: "Mímica" }] },
    });
    expect(resultado).toMatchObject({
      erro: {
        mensagem:
          "Deslocamento: não pode ser uma lista vazia; Traços raciais, 1º, Texto: não pode ficar em branco.",
      },
    });
  });
});

describe("Efeitos", () => {
  test("o formulário de uma cópia mostra os Efeitos, que não se perdem ao mudar o resto", () => {
    const copia = regras.acoes.duplicarNaBiblioteca("raca:dwarf");
    const id = copia.ok ? copia.id : "";
    const efeitos = () =>
      regras.consultas.itemDaBiblioteca(id)!.secoes.flatMap((secao) => [
        ...(secao.efeitos ?? []),
        ...secao.itens.flatMap((item) => item.efeitos ?? []),
      ]);
    const antes = efeitos();
    expect(antes.length).toBeGreaterThan(0);

    const rascunho = regras.consultas.rascunhoDoItem(id)!;
    const dados = rascunho.dados as Objeto;
    const caracteristicas = dados.caracteristicas as Objeto[];
    const mostrados = [dados, ...caracteristicas].flatMap((onde) =>
      regras.consultas.efeitosDescritos(onde.efeitos),
    );
    expect(mostrados.map((efeito) => efeito.texto).sort()).toEqual(
      antes.map((efeito) => efeito.texto).sort(),
    );

    const mudado = { ...rascunho, nome: "Anão do Vale", dados: { ...dados, tamanho: "pequeno" } };
    expect(regras.acoes.alterarNaBiblioteca(id, mudado)).toEqual({ ok: true });
    expect(efeitos()).toEqual(antes);
  });
});
