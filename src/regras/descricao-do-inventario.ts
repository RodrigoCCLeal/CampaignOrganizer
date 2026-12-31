import { origensDaProficiencia } from "./sistemas/dnd5e/ataques";
import type { ValoresDaFicha } from "./sistemas/dnd5e/calculo-da-ficha";
import { armaduras, moedas, type Moeda } from "./dnd5e";
import { origensDe } from "./sistemas/dnd5e/efeitos-da-ficha";
import { escreverPeso } from "./equipamento";
import { chavesDe, maiuscula } from "./escrita";
import {
  acharAusenteDaLinha,
  acharDaLinha,
  baseEscolhida,
  escolherBases,
  nomeDaLinha,
  type AchadoDaLinha,
  type DadosDeArma,
  type DadosDeArmadura,
  type Peca,
} from "./equipados";
import type { BibliotecaDaFicha, FichaCompleta, FichaMontada } from "./sistemas/dnd5e/ficha-completa";
import type { Opcao } from "./formulario";
import { ehSemLimite, type Inventario, type LinhaDoInventario } from "./inventario";

export interface LinhaDescrita {
  readonly id: string;
  /** O identificador na Biblioteca; `null` se é só um texto do Mestre. */
  readonly item: string | null;
  readonly nome: string;
  readonly quantidade: number;
  readonly equipado: boolean;
  readonly sintonizado: boolean;
  readonly precisaDeSintonizacao: boolean;
  /** Os preços vêm em `consultas.precosDeVenda`. */
  readonly aVenda: boolean;
  /** Só do que está À venda: a `quantidade` não vale, e o item não entra na carga. */
  readonly semLimite: boolean;
  /** Só de uma arma ou armadura mágica que não diz qual é: a escolhida, ou `null`. */
  readonly base: string | null;
  /** Já vezes a quantidade, como "1,5 kg"; `null` se não é conhecido ou se ele é sem limite. */
  readonly peso: string | null;
  /** Se a Biblioteca não o diz. */
  readonly podeAnotarPeso: boolean;
  /** O que o Mestre anotou, de uma unidade, em quilogramas. */
  readonly pesoAnotado: number | null;
  /** O que o Mestre precisa saber. Nada disso impede de usar o item. */
  readonly avisos: readonly string[];
}

export interface InventarioDescrito {
  readonly itens: readonly LinhaDescrita[];
  /** Se não, todas as `moedas` vêm em zero, mas não se sabe quanto ele tem. */
  readonly controlaDinheiro: boolean;
  readonly moedas: readonly { readonly moeda: Moeda; readonly nome: string; readonly quantidade: number }[];
  /** A carga, só para consulta: nenhuma Ficha aplica penalidade por ela. */
  readonly peso: {
    /** Do que é conhecido, com as moedas. */
    readonly total: string;
    /** Os nomes do que não entrou nele. */
    readonly semPeso: readonly string[];
  };
}

/** Na Ficha completa, o que está equipado e sintonizado conta. */
export interface InventarioDaFichaCompleta extends InventarioDescrito {
  readonly sintonizacao: {
    readonly usados: number;
    readonly limite: number;
    readonly aviso: string | null;
  };
}

/** Quantas moedas, de qualquer tipo, pesam 1 kg. */
const MOEDAS_POR_QUILOGRAMA = 100;

/** `avisosDaFicha` é o que a Ficha em uso tem a dizer de cada linha. */
export function descreverInventario(
  { itens, moedas: guardadas }: Inventario,
  biblioteca: BibliotecaDaFicha,
  avisosDaFicha: (linha: LinhaDoInventario, achado: AchadoDaLinha) => readonly string[] = () => [],
): InventarioDescrito {
  const moedasGuardadas = chavesDe(moedas).map((moeda) => ({
    moeda,
    nome: maiuscula(moedas[moeda]),
    quantidade: guardadas?.[moeda] ?? 0,
  }));
  const quantasMoedas = moedasGuardadas.reduce((soma, { quantidade }) => soma + quantidade, 0);
  const pesos = itens.map((linha) => ({ linha, gramas: gramasDaLinha(linha, biblioteca) }));
  const total = pesos.reduce(
    (soma, { gramas }) => soma + (gramas ?? 0),
    (quantasMoedas * 1000) / MOEDAS_POR_QUILOGRAMA,
  );
  return {
    itens: pesos.map(({ linha, gramas }) => descreverLinha(linha, gramas)),
    controlaDinheiro: guardadas !== null,
    moedas: moedasGuardadas,
    peso: {
      total: escreverPeso(total / 1000),
      semPeso: pesos.flatMap(({ linha, gramas }) =>
        gramas === null && !ehSemLimite(linha) ? [nomeDaLinha(linha, biblioteca)] : [],
      ),
    },
  };

  function descreverLinha(linha: LinhaDoInventario, gramas: number | null): LinhaDescrita {
    const { id, item, quantidade, equipado, sintonizado, peso } = linha;
    const achado = acharDaLinha(linha, biblioteca);
    return {
      id,
      item,
      nome: nomeDaLinha(linha, biblioteca),
      quantidade,
      equipado,
      sintonizado,
      precisaDeSintonizacao: achado.magico?.dados.sintonizacao !== undefined,
      aVenda: linha.venda !== undefined,
      semLimite: ehSemLimite(linha),
      base: baseEscolhida(linha, biblioteca),
      peso: gramas === null ? null : escreverPeso(gramas / 1000),
      podeAnotarPeso: pesoNaBiblioteca(achado) === undefined,
      pesoAnotado: peso,
      avisos: [...avisosDeAusente(linha), ...avisosDaFicha(linha, achado)],
    };
  }

  function avisosDeAusente(linha: LinhaDoInventario): string[] {
    const ausente = acharAusenteDaLinha(linha, biblioteca);
    if (ausente === null) return [];
    return [
      ausente === linha.item
        ? "Não está na Biblioteca deste computador. Volta a valer quando ela o tiver."
        : `O equipamento que ele é não está na Biblioteca deste computador: ${biblioteca.nomeDoLink(ausente)}.`,
    ];
  }
}

/** Pelo `id` da linha, qual equipamento cada arma ou armadura mágica pode ser. Só as que não o dizem. */
export type BasesDoInventario = Readonly<Record<string, readonly Opcao<string>[]>>;

export function basesDoInventario({ itens }: Inventario, biblioteca: BibliotecaDaFicha): BasesDoInventario {
  return Object.fromEntries(
    itens.flatMap((linha) => {
      const bases = escolherBases(linha, biblioteca);
      return bases.length > 0 ? [[linha.id, bases]] : [];
    }),
  );
}

export function descreverInventarioDaFicha(
  { inventario }: FichaCompleta,
  montada: FichaMontada,
  valores: ValoresDaFicha,
  sabeAsProficiencias: boolean,
  biblioteca: BibliotecaDaFicha,
): InventarioDaFichaCompleta {
  const usados = inventario.itens.filter((linha) => ocupaSintonizacao(linha, biblioteca)).length;
  const limite = valores.limiteDeSintonizacao;
  return {
    ...descreverInventario(inventario, biblioteca, (linha, achado) => [
      ...avisosDeSintonizacao(linha, achado),
      ...(linha.equipado ? avisosDeEquipado(linha.id, achado) : []),
    ]),
    sintonizacao: {
      usados,
      limite,
      aviso: usados > limite ? `São ${usados} itens sintonizados, e o limite é ${limite}.` : null,
    },
  };

  function avisosDeSintonizacao(linha: LinhaDoInventario, { magico }: AchadoDaLinha): string[] {
    const { equipado, sintonizado } = linha;
    if (!magico?.dados.sintonizacao) return [];
    if (!sintonizado) return equipado ? ["Sem sintonização, os benefícios mágicos não valem."] : [];
    const primeira = inventario.itens.find((outra) => outra.sintonizado && outra.item === linha.item);
    return [
      ...(equipado ? [] : ["Sintonizado, mas não equipado: os benefícios mágicos não valem."]),
      ...(primeira === linha
        ? []
        : ["Já há uma cópia dele sintonizada, e ninguém se sintoniza com duas."]),
    ];
  }

  function avisosDeEquipado(linha: string, { equipamento }: AchadoDaLinha): string[] {
    const dados = equipamento?.dados;
    if (dados?.categoria === "armadura") return avisosDaArmadura(linha, dados);
    const arma = montada.emUso.armas.find((outra) => outra.linha === linha);
    return arma ? avisosDaArma(arma) : [];
  }

  function avisosDaArma(arma: Peca<DadosDeArma>): string[] {
    return [
      ...(sabeAsProficiencias && origensDaProficiencia(arma, montada.efeitos).length === 0
        ? ["Sem proficiência com esta arma: o ataque não soma o bônus de proficiência."]
        : []),
      ...(arma.dados.propriedades.includes("duas-maos") && montada.emUso.escudo
        ? ["Pede as duas mãos, mas há um escudo equipado."]
        : []),
    ];
  }

  function avisosDaArmadura(
    linha: string,
    { armadura: tipo, forcaMinima = 0 }: DadosDeArmadura,
  ): string[] {
    const { armadura, escudo, foraDeUso } = montada.emUso;
    if (foraDeUso.has(linha)) {
      return [
        tipo === "escudo"
          ? `Não conta: só um escudo vale por vez, e o que dá a maior CA é “${escudo!.nome}”.`
          : `Não conta: só uma armadura vale por vez, e a que dá a maior CA é “${armadura!.nome}”.`,
      ];
    }
    const forca = valores.atributos.find(({ atributo }) => atributo === "for")!.valor.valor;
    return [
      ...(sabeAsProficiencias && origensDe(montada.efeitos, "proficiencia", "armaduras", tipo).length === 0
        ? [
            `Sem proficiência em ${armaduras[tipo][1]}: há desvantagem em ataques, testes de habilidade e testes de resistência de Força e Destreza, e não dá para conjurar magias.`,
          ]
        : []),
      ...(forca !== null && forca < forcaMinima
        ? [
            `Pede Força ${forcaMinima}. Com menos, o deslocamento cai 3 m, salvo se uma característica disser o contrário. A Ficha não desconta.`,
          ]
        : []),
    ];
  }
}

/** De um ausente não se sabe se ainda pede sintonização: conta como antes. */
function ocupaSintonizacao(linha: LinhaDoInventario, biblioteca: BibliotecaDaFicha): boolean {
  if (!linha.sintonizado) return false;
  const { magico } = acharDaLinha(linha, biblioteca);
  return magico === null || magico.dados.sintonizacao !== undefined;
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
