import { ehOpcionalDe } from "./caracteristica-opcional";
import { comCondicao, lista } from "../../esquema";
import type { BibliotecaDaFicha, FichaCompleta, FichaMudada, ItensDaFicha } from "./ficha-completa";
import { falha } from "../../resultado";
import type { TextoFormatado } from "../../texto-formatado";
import { idNaBiblioteca, identificadorDe } from "../../tipos-da-biblioteca";
import type { ItemDoDnd5e } from "./itens";

export type CaracteristicaOpcional = Extract<ItemDoDnd5e, { tipo: "caracteristica-opcional" }>;

/** Pelo identificador de cada uma: se o Mestre a liga ou a desliga. */
export type MudancaDasOpcionais = Readonly<Record<string, boolean>>;

/** Uma que a classe ou a subclasse do Personagem pode ter. Desligada, não é algo por escolher. */
export interface OpcionalDaFicha {
  /** Vai em `MudancaDaFichaCompleta.caracteristicasOpcionais`. */
  readonly id: string;
  /** De uma que não está na Biblioteca, diz também em qual Pacote ela está. */
  readonly nome: string;
  /** Aquele em que pode ser ligada; `null` se ela não está na Biblioteca. */
  readonly nivel: number | null;
  readonly ligada: boolean;
  /** Os nomes das características que o Personagem deixa de ter com ela. */
  readonly substitui: readonly string[];
  readonly texto: TextoFormatado;
}

export const regraDasOpcionais = comCondicao<readonly string[]>(
  lista(identificadorDe("caracteristica-opcional")),
  (ids) => (new Set(ids).size === ids.length ? [] : ["não pode repetir uma característica"]),
);

export function nivelDaOpcional({ dados }: CaracteristicaOpcional): number {
  return dados.nivel ?? 1;
}

/** Por que o Mestre não pode ligá-la neste Personagem; `null` se pode. */
function impedimento(
  item: CaracteristicaOpcional,
  { nivel }: Pick<FichaCompleta, "nivel">,
  { classe, subclasse }: ItensDaFicha,
): string | null {
  const { nome, dados } = item;
  if (dados.escolha !== undefined) return `“${nome}” é uma opção de uma escolha: escolha-a nela.`;
  if (![classe, subclasse].some((dono) => dono !== null && ehOpcionalDe(dados, dono))) {
    return `“${nome}” não é da classe nem da subclasse deste Personagem.`;
  }
  const desde = nivelDaOpcional(item);
  return desde > (nivel ?? 1) ? `“${nome}” só pode ser ligada a partir do ${desde}º nível.` : null;
}

/** As que o Mestre pode ligar neste Personagem, na ordem dos níveis. */
function opcionaisParaLigar(
  ficha: Pick<FichaCompleta, "nivel">,
  itens: ItensDaFicha,
  biblioteca: BibliotecaDaFicha,
): readonly CaracteristicaOpcional[] {
  return biblioteca
    .doTipo("caracteristica-opcional")
    .filter((item) => impedimento(item, ficha, itens) === null)
    .sort((a, b) => nivelDaOpcional(a) - nivelDaOpcional(b));
}

/** As que valem agora. */
export function opcionaisLigadas(
  ficha: Pick<FichaCompleta, "nivel" | "caracteristicasOpcionais">,
  itens: ItensDaFicha,
  biblioteca: BibliotecaDaFicha,
): readonly CaracteristicaOpcional[] {
  const { caracteristicasOpcionais: ligadas } = ficha;
  return opcionaisParaLigar(ficha, itens, biblioteca).filter((item) => ligadas.includes(idNaBiblioteca(item)));
}

/** Desligar sempre pode, mesmo a que não vale mais ou não está mais na Biblioteca. */
export function ligarOpcionais(
  ficha: FichaCompleta,
  mudancas: MudancaDasOpcionais,
  itens: ItensDaFicha,
  biblioteca: BibliotecaDaFicha,
): FichaMudada {
  let ligadas = ficha.caracteristicasOpcionais;
  for (const [id, liga] of Object.entries(mudancas)) {
    if (liga === ligadas.includes(id)) continue;
    if (liga) {
      const item = biblioteca.conteudo(id);
      if (item?.tipo !== "caracteristica-opcional") return foraDaBiblioteca;
      const motivo = impedimento(item, ficha, itens);
      if (motivo !== null) return falha("dados-invalidos", motivo);
    }
    ligadas = liga ? [...ligadas, id] : ligadas.filter((outra) => outra !== id);
  }
  return { ok: true, ficha: { ...ficha, caracteristicasOpcionais: ligadas } };
}

/** Não se sabe de que classe eram nem o que davam. */
export function opcionaisAusentes(
  { caracteristicasOpcionais }: FichaCompleta,
  biblioteca: BibliotecaDaFicha,
): readonly string[] {
  return caracteristicasOpcionais.filter((id) => biblioteca.conteudo(id) === null);
}

export function descreverOpcionais(
  ficha: FichaCompleta,
  itens: ItensDaFicha,
  biblioteca: BibliotecaDaFicha,
): readonly OpcionalDaFicha[] {
  const { caracteristicasOpcionais: ligadas } = ficha;
  const daClasse = [itens.classe, itens.subclasse].flatMap((dono) =>
    dono === null ? [] : dono.dados.caracteristicas.map(({ nome }) => nome),
  );
  return [
    ...opcionaisAusentes(ficha, biblioteca).map((id) => ({
      id,
      nome: biblioteca.nomeDoLink(id),
      nivel: null,
      ligada: true,
      substitui: [],
      texto: [],
    })),
    ...opcionaisParaLigar(ficha, itens, biblioteca).map((item) => {
      const id = idNaBiblioteca(item);
      const { nome, texto, dados } = item;
      return {
        id,
        nome,
        nivel: nivelDaOpcional(item),
        ligada: ligadas.includes(id),
        substitui: (dados.substitui ?? []).filter((outra) => daClasse.includes(outra)),
        texto,
      };
    }),
  ];
}

const foraDaBiblioteca = falha("item-nao-encontrado", "Este item não está mais na Biblioteca.");
