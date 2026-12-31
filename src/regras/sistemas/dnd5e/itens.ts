/** Os tipos de item da Biblioteca do D&D 5e. */
import {
  camposDoAntecedente,
  descreverAntecedente,
  periciasDoAntecedente,
  regraDoAntecedente,
  type DadosDeAntecedente,
} from "./antecedente";
import {
  camposDaCaracteristicaOpcional,
  descreverCaracteristicaOpcional,
  donosDe,
  regraDaCaracteristicaOpcional,
  resumirCaracteristicaOpcional,
  type DadosDeCaracteristicaOpcional,
} from "../../caracteristica-opcional";
import {
  camposDaClasse,
  descreverClasse,
  destacarClasse,
  camposDaSubclasse,
  descreverSubclasse,
  destacarSubclasse,
  regraDaClasse,
  regraDaSubclasse,
  resumirClasse,
  type DadosDeClasse,
  type DadosDeSubclasse,
} from "../../classe";
import {
  escreverNivelDeDesafio,
  pericias,
  raridades,
  tamanhos,
  tiposDeItemMagico,
  type Pericia,
} from "../../dnd5e";
import { definirTipos, type FiltroDoTipo } from "../../definicao-de-sistema";
import {
  categoriasDeEquipamento,
  camposDoEquipamento,
  descreverEquipamento,
  identificarEquipamento,
  regraDoEquipamento,
  type DadosDeEquipamento,
} from "../../equipamento";
import {
  camposDoInimigo,
  descreverInimigo,
  destacarInimigo,
  regraDoInimigo,
  resumirInimigo,
  type DadosDeInimigo,
} from "../../inimigo";
import {
  camposDoItemMagico,
  descreverItemMagico,
  regraDoItemMagico,
  resumirItemMagico,
  type DadosDeItemMagico,
} from "./item-magico";
import {
  camposDaMagia,
  descreverMagia,
  escreverNivelDaMagia,
  regraDaMagia,
  resumirMagia,
  type DadosDeMagia,
} from "../../magia";
import {
  camposDaRaca,
  descreverRaca,
  camposDaSubRaca,
  descreverSubRaca,
  regraDaRaca,
  regraDaSubRaca,
  type DadosDeRaca,
  type DadosDeSubRaca,
} from "./raca";
import { maiuscula } from "../../escrita";
import { rolagemDoInimigo } from "../../rolagens-do-inimigo";
import { comEfeitos } from "./cadastro";
import { camposDoTalento, descreverTalento, regraDoTalento, type DadosDeTalento } from "./talento";
import {
  chaveNaBiblioteca,
  idNaBiblioteca,
  itensCitadosEm,
  type ItemGuardado,
} from "../../tipos-da-biblioteca";

export interface DadosPorTipo {
  readonly inimigo: DadosDeInimigo;
  readonly raca: DadosDeRaca;
  readonly "sub-raca": DadosDeSubRaca;
  readonly classe: DadosDeClasse;
  readonly subclasse: DadosDeSubclasse;
  readonly "caracteristica-opcional": DadosDeCaracteristicaOpcional;
  readonly antecedente: DadosDeAntecedente;
  readonly talento: DadosDeTalento;
  readonly magia: DadosDeMagia;
  readonly equipamento: DadosDeEquipamento;
  readonly "item-magico": DadosDeItemMagico;
}

export type TipoDoDnd5e = keyof DadosPorTipo;

interface Item<Nome extends TipoDoDnd5e> extends ItemGuardado {
  readonly tipo: Nome;
  readonly dados: DadosPorTipo[Nome];
}

export type ItemDoDnd5e = { [Nome in TipoDoDnd5e]: Item<Nome> }[TipoDoDnd5e];

/**
 * O único ponto em que um item da Biblioteca volta a ter os tipos do D&D 5e. Só para os da Biblioteca
 * dele: cada um passou pela `regra` do seu tipo ao entrar nela, e é ela que garante os dados.
 */
export function comoItemDoDnd5e(item: ItemGuardado): ItemDoDnd5e {
  return item as ItemDoDnd5e;
}

/** Pela forma e pelo tipo, mesmo que o item não esteja na Biblioteca. */
export function ehIdDoDnd5e(id: string): boolean {
  return Object.hasOwn(tipos, id.split(":")[0]!) && chaveNaBiblioteca(id) !== null;
}

/** Um filtro por um dos termos de `dnd5e.ts`, na ordem em que estão lá. */
function filtroPorTermo<Dados>(
  chave: string,
  rotulo: string,
  termos: Readonly<Record<string, string>>,
  valor: (dados: Dados) => string,
): FiltroDoTipo<Dados> {
  return {
    chave,
    rotulo,
    valores: (dados) => [valor(dados)],
    escrever: (termo) => maiuscula(termos[termo] ?? String(termo)),
    ordem: Object.keys(termos),
  };
}

function filtroSimOuNao<Dados>(
  chave: string,
  rotulo: string,
  sim: string,
  nao: string,
  tem: (dados: Dados) => boolean,
): FiltroDoTipo<Dados> {
  return filtroPorTermo(chave, rotulo, { sim, nao }, (dados) => (tem(dados) ? "sim" : "nao"));
}

const temCaracteristicas = ({ caracteristicas }: { readonly caracteristicas: readonly unknown[] }) =>
  caracteristicas.length > 0;

/** Um tipo novo entra aqui e em `DadosPorTipo`. Na ordem em que aparecem no filtro. */
export const tipos = definirTipos<DadosPorTipo>({
  inimigo: {
    singular: "Inimigo",
    plural: "Inimigos",
    regra: regraDoInimigo,
    resumir: resumirInimigo,
    descrever: descreverInimigo,
    destacar: destacarInimigo,
    campos: comEfeitos("inimigo", camposDoInimigo),
    temTexto: ({ tracos, acoes }) => Boolean(tracos?.length || acoes?.length),
    rolagem: rolagemDoInimigo,
    filtros: [
      {
        chave: "nd",
        rotulo: "Nível de desafio",
        valores: ({ nd }) => [nd],
        escrever: (nd) => escreverNivelDeDesafio(Number(nd)),
      },
    ],
  },
  raca: {
    singular: "Raça",
    plural: "Raças",
    regra: regraDaRaca,
    resumir: () => "Raça",
    descrever: descreverRaca,
    campos: comEfeitos("raca", camposDaRaca),
    temTexto: temCaracteristicas,
    filtros: [
      filtroPorTermo(
        "tamanho",
        "Tamanho",
        Object.fromEntries(Object.entries(tamanhos).map(([chave, [nome]]) => [chave, nome])),
        ({ tamanho }) => tamanho,
      ),
    ],
  },
  "sub-raca": {
    singular: "Sub-raça",
    plural: "Sub-raças",
    regra: regraDaSubRaca,
    resumir: ({ raca }, nomear) => `Sub-raça de ${nomear("raca", raca)}`,
    descrever: descreverSubRaca,
    campos: comEfeitos("sub-raca", camposDaSubRaca),
    temTexto: temCaracteristicas,
    filtros: [
      {
        chave: "raca",
        rotulo: "Raça",
        valores: ({ raca }) => [raca],
        escrever: (raca, nomear) => nomear("raca", String(raca)),
      },
    ],
  },
  classe: {
    singular: "Classe",
    plural: "Classes",
    regra: regraDaClasse,
    resumir: resumirClasse,
    descrever: descreverClasse,
    destacar: destacarClasse,
    campos: comEfeitos("classe", camposDaClasse),
    temTexto: temCaracteristicas,
    filtros: [
      filtroSimOuNao("conjuracao", "Conjuração", "Conjura magias", "Não conjura magias", (classe) =>
        Boolean(classe.conjuracao),
      ),
    ],
  },
  subclasse: {
    singular: "Subclasse",
    plural: "Subclasses",
    regra: regraDaSubclasse,
    resumir: ({ classe }, nomear) => `Subclasse de ${nomear("classe", classe)}`,
    descrever: descreverSubclasse,
    destacar: destacarSubclasse,
    campos: comEfeitos("subclasse", camposDaSubclasse),
    temTexto: temCaracteristicas,
    filtros: [
      {
        chave: "classe",
        rotulo: "Classe",
        valores: ({ classe }) => [classe],
        escrever: (classe, nomear) => nomear("classe", String(classe)),
      },
    ],
  },
  "caracteristica-opcional": {
    singular: "Característica opcional",
    plural: "Características opcionais",
    regra: regraDaCaracteristicaOpcional,
    resumir: resumirCaracteristicaOpcional,
    descrever: descreverCaracteristicaOpcional,
    campos: comEfeitos("caracteristica-opcional", camposDaCaracteristicaOpcional),
    temTexto: () => false,
    filtros: [
      {
        chave: "donoDaOpcional",
        rotulo: "Classe ou subclasse",
        valores: (dados) => donosDe(dados).map(idNaBiblioteca),
        escrever: (dono, nomear) => {
          const [tipo, chave] = String(dono).split(":") as [TipoDoDnd5e, string];
          return nomear(tipo, chave);
        },
      },
      filtroSimOuNao(
        "usoDaOpcional",
        "Na Ficha",
        "Opção de uma escolha",
        "Ligada pelo Mestre",
        ({ escolha }) => escolha !== undefined,
      ),
    ],
  },
  antecedente: {
    singular: "Antecedente",
    plural: "Antecedentes",
    regra: regraDoAntecedente,
    resumir: () => "Antecedente",
    descrever: descreverAntecedente,
    campos: comEfeitos("antecedente", camposDoAntecedente),
    temTexto: temCaracteristicas,
    filtros: [
      {
        chave: "pericia",
        rotulo: "Perícia",
        valores: periciasDoAntecedente,
        escrever: (pericia) => pericias[pericia as Pericia].nome,
      },
    ],
  },
  talento: {
    singular: "Talento",
    plural: "Talentos",
    regra: regraDoTalento,
    resumir: () => "Talento",
    descrever: descreverTalento,
    campos: comEfeitos("talento", camposDoTalento),
    temTexto: () => false,
    filtros: [
      filtroSimOuNao("preRequisito", "Pré-requisito", "Tem", "Não tem", (talento) =>
        Boolean(talento.preRequisito),
      ),
    ],
  },
  magia: {
    singular: "Magia",
    plural: "Magias",
    regra: regraDaMagia,
    resumir: resumirMagia,
    descrever: descreverMagia,
    campos: comEfeitos("magia", camposDaMagia),
    temTexto: () => false,
    filtros: [
      {
        chave: "nivel",
        rotulo: "Nível da magia",
        valores: ({ nivel }) => [nivel],
        escrever: (nivel) => escreverNivelDaMagia(Number(nivel)),
      },
    ],
  },
  equipamento: {
    singular: "Equipamento",
    plural: "Equipamentos",
    regra: regraDoEquipamento,
    resumir: identificarEquipamento,
    descrever: descreverEquipamento,
    campos: comEfeitos("equipamento", camposDoEquipamento),
    // De muitas armas e ferramentas, o livro só traz a linha da tabela.
    temTexto: () => true,
    filtros: [
      filtroPorTermo("categoria", "Categoria", categoriasDeEquipamento, ({ categoria }) => categoria),
    ],
  },
  "item-magico": {
    singular: "Item mágico",
    plural: "Itens mágicos",
    regra: regraDoItemMagico,
    resumir: resumirItemMagico,
    descrever: descreverItemMagico,
    campos: comEfeitos("item-magico", camposDoItemMagico),
    temTexto: () => false,
    filtros: [
      filtroPorTermo("tipoDeItem", "Tipo de item", tiposDeItemMagico, ({ tipoDeItem }) => tipoDeItem),
      filtroPorTermo("raridade", "Raridade", raridades, ({ raridade }) => raridade),
      filtroSimOuNao("sintonizacao", "Sintonização", "Necessária", "Não precisa", (item) =>
        Boolean(item.sintonizacao),
      ),
    ],
  },
});

/** Os campos em que os dados de um item citam outros, só pela chave, e o tipo do citado. */
export const camposQueCitam: Readonly<Record<string, TipoDoDnd5e>> = {
  raca: "raca",
  classe: "classe",
  classes: "classe",
  subclasse: "subclasse",
  subclasses: "subclasse",
  lista: "classe",
  magia: "magia",
  magias: "magia",
  equipamento: "equipamento",
  armas: "equipamento",
  ferramentas: "equipamento",
};

/** Para a ferramenta de conversão, que ainda só conhece livros do D&D 5e. */
export function itensCitadosNosDados(dados: unknown): readonly string[] {
  return itensCitadosEm(dados, camposQueCitam);
}
