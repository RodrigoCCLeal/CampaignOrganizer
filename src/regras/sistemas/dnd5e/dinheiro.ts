/** As moedas do D&D 5e. As chaves vão para os Pacotes e os Inventários: não as mude sem migrar os arquivos. */
import { chavesDe, numero } from "../../escrita";
import { Dinheiro } from "../../valor-em-moedas";

export const moedas = {
  pc: { nome: "peças de cobre", sigla: "pc", valor: 1 },
  pp: { nome: "peças de prata", sigla: "pp", valor: 10 },
  pe: { nome: "peças de electro", sigla: "pe", valor: 50 },
  po: { nome: "peças de ouro", sigla: "po", valor: 100 },
  pl: { nome: "peças de platina", sigla: "pl", valor: 1000 },
} as const;
export type Moeda = keyof typeof moedas;

/** Como em um Inventário deste Sistema. */
export type MoedasDoDnd5e = Readonly<Record<Moeda, number>>;

export const dinheiro = new Dinheiro({
  moedas,
  // Electro e platina são raras.
  usuais: ["po", "pp", "pc"],
  demais: (nome) => `tantas ${nome}`,
  escrever(quantas) {
    const partes = chavesDe(moedas)
      .toReversed()
      .filter((moeda) => (quantas[moeda] ?? 0) > 0)
      .map((moeda) => `${numero.format(quantas[moeda] ?? 0)} ${moedas[moeda].sigla}`);
    return partes.length === 0 ? "0 po" : new Intl.ListFormat("pt-BR").format(partes);
  },
});
