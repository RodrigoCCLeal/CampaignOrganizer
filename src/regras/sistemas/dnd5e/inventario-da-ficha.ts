import { armaduras } from "../../dnd5e";
import { descreverInventario, type InventarioDescrito } from "../../descricao-do-inventario";
import type { LinhaDoInventario } from "../../inventario";
import { origensDaProficiencia } from "./ataques";
import type { ValoresDaFicha } from "./calculo-da-ficha";
import { origensDe } from "./efeitos-da-ficha";
import { acharDaLinha, type AchadoDaLinha, type DadosDeArma, type DadosDeArmadura, type Peca } from "./equipados";
import type { BibliotecaDaFicha, FichaCompleta, FichaMontada } from "./ficha-completa";
import { inventario as doSistema, itensDoInventario } from "./inventario";

/** Na Ficha completa, o que está equipado e sintonizado conta. */
export interface InventarioDaFichaCompleta extends InventarioDescrito {
  readonly sintonizacao: {
    readonly usados: number;
    readonly limite: number;
    readonly aviso: string | null;
  };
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
  const descrito = descreverInventario(inventario, doSistema, itensDoInventario(biblioteca));
  return {
    ...descrito,
    itens: descrito.itens.map((descrita, indice) => {
      const linha = inventario.itens[indice]!;
      // De uma linha fora de uso, a Ficha não tem o que dizer.
      if (!linha.equipado && !linha.sintonizado) return descrita;
      const achado = acharDaLinha(linha, biblioteca);
      return {
        ...descrita,
        avisos: [
          ...descrita.avisos,
          ...avisosDeSintonizacao(linha, achado),
          ...(linha.equipado ? avisosDeEquipado(linha.id, achado) : []),
        ],
      };
    }),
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
