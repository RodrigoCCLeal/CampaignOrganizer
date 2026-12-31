/** O Inventário do D&D 5e: o que as linhas são, o que pesam e quanto valem. */
import type { InventarioDoSistema, ItensDoInventario } from "../../definicao-de-sistema";
import type { CargaDoInventario, LinhaDoSistema } from "../../descricao-do-inventario";
import { definirInventario, ehSemLimite, type Inventario, type LinhaDoInventario } from "../../inventario";
import { falha } from "../../resultado";
import { bibliotecaDasFichas } from "./biblioteca-da-ficha";
import { dinheiro } from "./dinheiro";
import {
  acharAusenteDaLinha,
  acharDaLinha,
  baseEscolhida,
  escolherBases,
  nomeDaLinha,
  type AchadoDaLinha,
} from "./equipados";
import { escreverPeso } from "./equipamento";
import type { BibliotecaDaFicha } from "./ficha-completa";
import { DESARMADO } from "./valores-fixaveis";

/** Quantas moedas, de qualquer tipo, pesam 1 kg. */
const MOEDAS_POR_QUILOGRAMA = 100;

export const inventario: InventarioDoSistema = definirInventario({
  dinheiro,
  tipos: { equipamento: "equipamentos", "item-magico": "itens mágicos" },
  tiposDeBase: ["equipamento"],
  idsReservados: [DESARMADO],
  medidaDeCarga: "O peso",
  // A Biblioteca não distingue o que vale o preço inteiro: fica dito, para o Mestre mudar o valor.
  regraDaVenda:
    "Sugestão do Livro do Jogador, página 146: metade do preço da Biblioteca. Gemas, joias, obras de arte e " +
    "bens comerciais valem o preço inteiro: mude o valor final.",
  descontoDaCompra: ({ valor }) => valor,
  naTela: {
    carga: {
      total: "Peso total",
      comDinheiro: "com as moedas",
      semDinheiro: "sem o dinheiro, que não é controlado",
      desconhecida: "Fora do total, sem peso conhecido",
      deUm: "Peso de um, em kg",
    },
    moedas: "Moedas",
    moedasApagadas: "As moedas registradas deste NPC serão apagadas.",
    sintonizado: "Sintonizado",
    base: "Equipamento que ele é",
    acrescentar: {
      rotulo: "Acrescentar um equipamento ou item mágico",
      semNome: "Nenhum equipamento ou item mágico com esse nome.",
      semItens: "Não há equipamentos nem itens mágicos na Biblioteca.",
    },
    aoTransferir:
      "O que passa chega desequipado, sem sintonização e fora de venda. Ao sair um item inteiro, saem " +
      "também as escolhas e os Valores fixados dele.",
  },
  comBiblioteca: ({ biblioteca, nomeDoLink }) =>
    itensDoInventario(bibliotecaDasFichas(() => biblioteca, nomeDoLink)),
});

export function itensDoInventario(biblioteca: BibliotecaDaFicha): ItensDoInventario {
  return {
    tipoDoItem: (item) => biblioteca.conteudo(item)?.tipo ?? null,
    nomeDaLinha: (linha) => nomeDaLinha(linha, biblioteca),
    precoDaLinha: (linha) => precoDaLinha(linha, biblioteca),
    // O Livro do Jogador, na página 146, manda pagar metade do preço por equipamento. O arredondamento é de
    // toda a linha, e não de cada unidade.
    valorSugerido(linha, quantidade) {
      const preco = precoDaLinha(linha, biblioteca);
      return preco === null ? null : Math.floor((preco * quantidade) / 2);
    },
    basesDaLinha: (linha) => escolherBases(linha, biblioteca),
    recusaDoUso(nova, atual) {
      if (nova.sintonizado && !atual.sintonizado) {
        const item = nova.item === null ? null : biblioteca.conteudo(nova.item);
        if (item?.tipo !== "item-magico" || !item.dados.sintonizacao) return semSintonizacao;
      }
      if (nova.base !== null && nova.base !== atual.base) {
        if (!escolherBases(atual, biblioteca).some(({ valor }) => valor === nova.base)) return baseInvalida;
      }
      return null;
    },
    descreverLinha: (linha) => descreverLinha(linha, biblioteca),
    medirCarga: (inventario) => medirPeso(inventario, biblioteca),
  };
}

/** O de um item mágico não é o do equipamento que ele é: a Biblioteca não o diz. */
function precoDaLinha(linha: LinhaDoInventario, biblioteca: BibliotecaDaFicha): number | null {
  const { magico, equipamento } = acharDaLinha(linha, biblioteca);
  const preco = magico ? undefined : equipamento?.dados.preco;
  return preco ? dinheiro.valorDe(preco) : null;
}

function descreverLinha(linha: LinhaDoInventario, biblioteca: BibliotecaDaFicha): LinhaDoSistema {
  const achado = acharDaLinha(linha, biblioteca);
  return {
    nome: nomeDaLinha(linha, biblioteca),
    precisaDeSintonizacao: achado.magico?.dados.sintonizacao !== undefined,
    base: baseEscolhida(linha, biblioteca),
    podeAnotarPeso: pesoNaBiblioteca(achado) === undefined,
    avisos: avisosDeAusente(linha, biblioteca),
  };
}

function avisosDeAusente(linha: LinhaDoInventario, biblioteca: BibliotecaDaFicha): string[] {
  const ausente = acharAusenteDaLinha(linha, biblioteca);
  if (ausente === null) return [];
  return [
    ausente === linha.item
      ? "Não está na Biblioteca deste computador. Volta a valer quando ela o tiver."
      : `O equipamento que ele é não está na Biblioteca deste computador: ${biblioteca.nomeDoLink(ausente)}.`,
  ];
}

/** Com as moedas. */
function medirPeso({ itens, moedas }: Inventario, biblioteca: BibliotecaDaFicha): CargaDoInventario {
  const pesos = itens.map((linha) => ({ linha, gramas: gramasDaLinha(linha, biblioteca) }));
  const quantasMoedas = Object.values(moedas ?? {}).reduce((soma, quantas) => soma + quantas, 0);
  const total = pesos.reduce(
    (soma, { gramas }) => soma + (gramas ?? 0),
    (quantasMoedas * 1000) / MOEDAS_POR_QUILOGRAMA,
  );
  return {
    total: escreverPeso(total / 1000),
    semPeso: pesos.flatMap(({ linha, gramas }) =>
      gramas === null && !ehSemLimite(linha) ? [nomeDaLinha(linha, biblioteca)] : [],
    ),
    porLinha: pesos.map(({ gramas }) => (gramas === null ? null : escreverPeso(gramas / 1000))),
  };
}

/**
 * Em gramas inteiros, para a soma não ter erro de ponto flutuante; `null` se não é conhecido, como o do
 * que é sem limite: não se sabe quantos há.
 */
function gramasDaLinha(linha: LinhaDoInventario, biblioteca: BibliotecaDaFicha): number | null {
  if (ehSemLimite(linha)) return null;
  const peso = pesoNaBiblioteca(acharDaLinha(linha, biblioteca)) ?? linha.peso;
  return peso === null ? null : Math.round(peso * 1000 * linha.quantidade);
}

/** O do item mágico ou, se ele não diz, o do equipamento que ele é. */
function pesoNaBiblioteca({ magico, equipamento }: AchadoDaLinha): number | undefined {
  return magico?.dados.peso ?? equipamento?.dados.peso;
}

const semSintonizacao = falha("dados-invalidos", "Este item não precisa de sintonização.");
const baseInvalida = falha("dados-invalidos", "Este item não pode ser o equipamento escolhido.");
