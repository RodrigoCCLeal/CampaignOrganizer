import type { Mapa } from "./mapa";
import { explicarFalha } from "./mensagens";
import { ErroDeArmazenamento, type Pasta, type Portas, type Preparacao } from "./portas";
import { falha, type Erro } from "./resultado";

/** Em que ponto está a imagem de um Mapa, que precisa ser dividida em pedaços para ir à tela. */
export type PreparoDoMapa =
  /** Ainda não conferida desde que a Campanha abriu: peça com `acoes.prepararMapa`. */
  | { readonly situacao: "pendente" }
  /** `andamento` vai de 0 a 1; é `null` enquanto não se sabe se há algo a refazer. */
  | { readonly situacao: "preparando"; readonly andamento: number | null }
  | { readonly situacao: "pronto" }
  | { readonly situacao: "falhou"; readonly erro: Erro };

const pendente: PreparoDoMapa = { situacao: "pendente" };

/**
 * A preparação das imagens dos Mapas da Campanha aberta. Demora, por isso corre
 * fora da fila de ações: fechar ou trocar de Campanha a cancela em vez de esperar.
 */
export class Preparos {
  readonly #portas: Portas;
  readonly #aoMudar: () => void;
  readonly #preparos = new Map<string, PreparoDoMapa>();
  readonly #emAndamento = new Map<string, Preparacao>();

  constructor(portas: Portas, aoMudar: () => void) {
    this.#portas = portas;
    this.#aoMudar = aoMudar;
  }

  de(id: string): PreparoDoMapa {
    return this.#preparos.get(id) ?? pendente;
  }

  /** Confere e, se preciso, refaz os pedaços. Se já estiver em andamento, não faz nada. */
  comecar(pasta: Pasta, mapa: Mapa, refazer: boolean): void {
    const { id, imagem, largura, altura } = mapa;
    if (this.#emAndamento.has(id)) return;

    // Depois de cancelar, o que ainda chegar desta preparação não vale mais.
    const mudar = (preparo: PreparoDoMapa) => {
      if (this.#emAndamento.get(id) !== preparacao) return;
      if (preparo.situacao !== "preparando") this.#emAndamento.delete(id);
      this.#preparos.set(id, preparo);
      this.#aoMudar();
    };
    const preparacao = this.#portas.armazenamento.prepararMapa(
      pasta,
      { imagem, largura, altura },
      refazer,
      (andamento) => mudar({ situacao: "preparando", andamento }),
    );
    this.#emAndamento.set(id, preparacao);
    mudar({ situacao: "preparando", andamento: null });
    preparacao.fim.then(
      () => mudar({ situacao: "pronto" }),
      (motivo) => mudar({ situacao: "falhou", erro: explicar(motivo, pasta, imagem) }),
    );
  }

  cancelar(id: string): void {
    this.#emAndamento.get(id)?.cancelar();
    this.#emAndamento.delete(id);
    this.#preparos.delete(id);
  }

  cancelarTodos(): void {
    for (const id of [...this.#preparos.keys()]) this.cancelar(id);
  }
}

function explicar(motivo: unknown, pasta: Pasta, imagem: string): Erro {
  const semOriginal =
    motivo instanceof ErroDeArmazenamento &&
    (motivo.codigo === "original-ausente" || motivo.codigo === "mapa-invalido");
  return falha(
    semOriginal ? "falha-de-leitura" : "falha-de-gravacao",
    `Não foi possível preparar a imagem do Mapa (${imagem}): ${explicarFalha(motivo, pasta)}`,
  ).erro;
}
