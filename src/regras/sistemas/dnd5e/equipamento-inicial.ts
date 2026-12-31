import { moedas, type Moeda } from "../../dnd5e";
import { chave, inteiro, lista, objeto, texto, umaChaveDe } from "../../esquema";
import { camposDasMoedas } from "../../equipamento";
import type { Campo } from "../../formulario";
import type { ItensParaCitar, SecaoDoItem } from "../../tipos-da-biblioteca";

/** O que a classe ou o antecedente dá ao Personagem novo: de cada linha, uma das opções. */
export type EquipamentoInicial = readonly { readonly opcoes: readonly OpcaoDeEquipamento[] }[];

interface OpcaoDeEquipamento {
  /** Diz tudo o que se recebe, como "uma arma marcial e um escudo". */
  readonly texto: string;
  /**
   * O que dela o aplicativo pode pôr no inventário, pelas chaves de equipamentos.
   * O que o Mestre ainda precisa escolher fica só no texto.
   */
  readonly itens?: readonly { readonly equipamento: string; readonly quantidade?: number }[];
  readonly moedas?: { readonly quantidade: number; readonly moeda: Moeda };
}

export const regraDoEquipamentoInicial = lista(
  objeto({
    opcoes: lista(
      objeto(
        { texto },
        {
          itens: lista(objeto({ equipamento: chave }, { quantidade: inteiro(1) }), { minimo: 1 }),
          moedas: objeto({ quantidade: inteiro(1), moeda: umaChaveDe(moedas) }),
        },
      ),
      { minimo: 1 },
    ),
  }),
);

export function campoDoEquipamentoInicial(citar: ItensParaCitar): Campo {
  return {
    tipo: "lista",
    chave: "equipamentoInicial",
    rotulo: "Equipamento inicial",
    item: "Escolha",
    ajuda: "De cada escolha, o Personagem recebe uma das opções.",
    opcional: true,
    campos: [
      {
        tipo: "lista",
        chave: "opcoes",
        rotulo: "Opções",
        item: "Opção",
        campos: [
          {
            tipo: "texto",
            chave: "texto",
            rotulo: "O que recebe",
            ajuda: "Tudo, como “uma arma marcial e um escudo”.",
          },
          {
            tipo: "lista",
            chave: "itens",
            rotulo: "O que vai para o inventário",
            item: "Equipamento",
            opcional: true,
            campos: [
              {
                tipo: "opcao",
                chave: "equipamento",
                rotulo: "Equipamento",
                opcoes: citar("equipamento"),
              },
              { tipo: "numero", chave: "quantidade", rotulo: "Quantidade", opcional: true },
            ],
          },
          {
            tipo: "grupo",
            chave: "moedas",
            rotulo: "Moedas",
            opcional: true,
            campos: camposDasMoedas,
          },
        ],
      },
    ],
  };
}

/** Uma linha de lista por escolha: "(a) cota de malha ou (b) armadura de couro". */
export function secaoDoEquipamento(equipamento: EquipamentoInicial = []): SecaoDoItem[] {
  if (equipamento.length === 0) return [];
  const linhas = equipamento.map(({ opcoes }) =>
    opcoes.length === 1
      ? opcoes[0]!.texto
      : opcoes
          .map(({ texto }, indice) => `(${String.fromCharCode(97 + indice)}) ${texto}`)
          .join(" ou "),
  );
  return [
    {
      titulo: "Equipamento inicial",
      texto: linhas.map((texto) => ({ tipo: "lista", trechos: [{ texto }] })),
      itens: [],
    },
  ];
}
