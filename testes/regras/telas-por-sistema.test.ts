import { beforeEach, describe, expect, test } from "vitest";
import srd from "../../pacotes/srd-5.1.json";
import { INVENTARIO_DO_GRUPO, type ModuloDeRegras, type ResultadoDaCriacao } from "../../src/regras";
import { ArmazenamentoEmMemoria, montarApp } from "./apoio";

const BAROVIA = "D:\\Mesas\\Barovia";
const FANDALIN = "D:\\Mesas\\Fandalin";

let disco: ArmazenamentoEmMemoria;
let regras: ModuloDeRegras;

beforeEach(async () => {
  disco = new ArmazenamentoEmMemoria();
  disco.criarPasta(BAROVIA);
  disco.criarPasta(FANDALIN);
  regras = montarApp(disco, undefined, [JSON.stringify(srd)]);
  expect(await regras.acoes.iniciar()).toEqual({ ok: true });
  await criarCampanha("Barovia", BAROVIA);
});

async function criarCampanha(nome: string, pasta: string): Promise<void> {
  const nova = { nome, sistema: "dnd5e-2014", evolucao: "marco", pasta } as const;
  expect(await regras.acoes.criarCampanha(nova)).toEqual({ ok: true });
}

function idDe(criacao: ResultadoDaCriacao): string {
  if (!criacao.ok) throw new Error(criacao.erro.mensagem);
  return criacao.id;
}

describe("O que a tela chama pelo nome que o Sistema dá", () => {
  test("no D&D 5e, um d20 pode ser rolado com vantagem ou desvantagem", () => {
    expect(regras.consultas.modosDaRolagem()).toEqual({
      legenda: "Próximas rolagens de d20",
      opcoes: [
        {
          valor: "vantagem",
          rotulo: "Vantagem",
          noResultado: "Com vantagem",
          semEfeito: "Sem vantagem: ela vale só para um d20.",
        },
        {
          valor: "desvantagem",
          rotulo: "Desvantagem",
          noResultado: "Com desvantagem",
          semEfeito: "Sem desvantagem: ela vale só para um d20.",
        },
      ],
    });
  });

  test("no D&D 5e, a carga do Inventário é o peso, em kg", () => {
    expect(regras.consultas.inventarioNaTela().carga).toEqual({
      total: "Peso total",
      comDinheiro: "com as moedas",
      semDinheiro: "sem o dinheiro, que não é controlado",
      desconhecida: "Fora do total, sem peso conhecido",
      deUm: "Peso de um, em kg",
    });
  });

  test("no D&D 5e, a ordem dos turnos é a da iniciativa, e os PCs dizem a deles", () => {
    const { ordem } = regras.consultas.combateNaTela();
    expect(ordem).toMatchObject({ nome: "Iniciativa", obterAsQueFaltam: "Rolar as que faltam, menos PCs" });
    expect(ordem.pcsDizem).toBe(true);
    expect(ordem.de("Aria")).toBe("Iniciativa de Aria");
    expect(ordem.rolar?.("Aria")).toBe("Rolar a iniciativa de Aria");
  });
});

describe("O Inventário de qualquer um", () => {
  test("é o mesmo que a Ficha e a tela do grupo mostram", () => {
    const { acoes, consultas } = regras;
    const pc = idDe(acoes.criarPersonagem({ nome: "Aria", tipo: "pc" }));
    acoes.acrescentarAoInventario(pc, { nome: "Diário rasgado" });
    acoes.acrescentarAoInventario(INVENTARIO_DO_GRUPO, { nome: "Baú" });

    expect(consultas.inventario(pc)?.itens.map(({ nome }) => nome)).toEqual(["Diário rasgado"]);
    expect(consultas.inventario(pc)).toMatchObject({ controlaDinheiro: true, peso: { total: "0 kg" } });
    expect(consultas.inventario(INVENTARIO_DO_GRUPO)).toEqual(consultas.inventarioDoGrupo());
    expect(consultas.inventario("sumiu")).toBeNull();
  });
});

describe("Trocar de Campanha", () => {
  test("ninguém é avisado com uma parte de cada uma", async () => {
    const { acoes, consultas } = regras;
    const daVelha = idDe(acoes.criarPersonagem({ nome: "Aria", tipo: "pc" }));
    acoes.criarNota({ titulo: "Sessão 1" });
    await acoes.salvarPendencias();
    await criarCampanha("Fandalin", FANDALIN);
    const daNova = idDe(acoes.criarPersonagem({ nome: "Gundren", tipo: "npc" }));
    await acoes.salvarPendencias();

    const vistos = new Set<string>();
    const parar = regras.observar(() => {
      const nome = consultas.campanhaAberta()?.nome ?? "nenhuma";
      vistos.add(`${nome}: ${consultas.personagens().map(({ id }) => id).join()}, ${consultas.notas().length}`);
    });
    expect(await acoes.abrirCampanha(BAROVIA)).toEqual({ ok: true });
    parar();
    expect([...vistos].filter((visto) => visto.startsWith("Barovia"))).toEqual([`Barovia: ${daVelha}, 1`]);
    expect([...vistos].every((visto) => visto.startsWith("Barovia") || visto === `Fandalin: ${daNova}, 0`)).toBe(true);
  });
});
