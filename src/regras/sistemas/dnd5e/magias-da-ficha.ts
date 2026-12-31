import { acharConjuracao, temGrimorio } from "./conjuracao";
import { chavesDe } from "../../escrita";
import { comCondicao, lista, logico, objeto } from "../../esquema";
import {
  acharItens,
  type BibliotecaDaFicha,
  type FichaCompleta,
  type FichaMudada,
} from "./ficha-completa";
import { falha } from "../../resultado";
import { identificadorDe } from "../../tipos-da-biblioteca";

/**
 * Uma magia que o Mestre pôs na Ficha. Não diz a classe: ao trocar de classe, continua aqui, e as
 * que não são da nova são apontadas.
 */
export interface MagiaEscolhida {
  /** O identificador na Biblioteca, que pode não a ter mais. */
  readonly magia: string;
  /** Só conta em uma classe que prepara magias. Falso em um truque. */
  readonly preparada: boolean;
}

/**
 * Pelo identificador de cada magia. Uma que não está na Ficha entra nela; `null` a retira. Sem
 * `preparada`, uma nova já entra preparada, menos em um grimório, de onde ainda se escolhe.
 */
export type MudancaDasMagias = Readonly<Record<string, { readonly preparada?: boolean } | null>>;

export const regraDasMagias = comCondicao<readonly MagiaEscolhida[]>(
  lista(objeto({ magia: identificadorDe("magia"), preparada: logico })),
  (magias) =>
    new Set(magias.map(({ magia }) => magia)).size === magias.length ? [] : ["não pode repetir uma magia"],
);

export function mudarMagias(
  ficha: FichaCompleta,
  mudancas: MudancaDasMagias,
  biblioteca: BibliotecaDaFicha,
): FichaMudada {
  const conjuracao = acharConjuracao(acharItens(ficha, biblioteca), ficha.nivel)?.conjuracao;
  const jaPreparada = !conjuracao || !temGrimorio(conjuracao);
  let { magias } = ficha;
  for (const magia of chavesDe(mudancas)) {
    const mudanca = mudancas[magia];
    const atual = magias.find((outra) => outra.magia === magia);
    if (!mudanca) {
      magias = magias.filter((outra) => outra !== atual);
      continue;
    }
    // A que já estava pode ter saído da Biblioteca; uma nova, não.
    const item = biblioteca.conteudo(magia);
    if (!item && !atual) return foraDaBiblioteca;
    if (item && item.tipo !== "magia") return naoEMagia;
    const truque = item?.dados.nivel === 0;
    if (truque && mudanca.preparada) return truqueNaoSePrepara;
    const preparada = mudanca.preparada ?? atual?.preparada ?? (jaPreparada && !truque);
    const nova = { magia, preparada };
    magias = atual ? magias.map((outra) => (outra === atual ? nova : outra)) : [...magias, nova];
  }
  return { ok: true, ficha: { ...ficha, magias } };
}

const foraDaBiblioteca = falha("item-nao-encontrado", "Este item não está mais na Biblioteca.");
const naoEMagia = falha("dados-invalidos", "Só uma magia pode entrar aqui.");
const truqueNaoSePrepara = falha(
  "dados-invalidos",
  "Um truque não é preparado: está sempre disponível.",
);
