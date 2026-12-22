import { Colecao, type ItensGuardados } from "./colecao";
import type { Gravador } from "./gravador";
import { copiarParaCampanha, extensaoDe, extensoesDeMapa, nomeSemExtensao } from "./imagens";
import type { ItensCitados } from "./itens-citados";
import type { FonteDeItens } from "./links";
import type { FonteDaLixeira } from "./lixeira";
import { formatoDosMapas, type Mapa } from "./mapa";
import { Marcadores } from "./marcadores";
import { explicarFalha } from "./mensagens";
import { ErroDeArmazenamento, type Pasta, type Portas, type Tamanho } from "./portas";
import { Preparos, type PreparoDoMapa } from "./preparo";
import {
  falha,
  nenhumaCampanhaAberta,
  sucesso,
  type Falha,
  type Resultado,
  type ResultadoDaCriacao,
} from "./resultado";

export interface NovoMapa {
  /** Se ficar vazio, vale o nome do arquivo. */
  readonly nome: string;
  /** O caminho de um arquivo que o Mestre escolheu no diálogo do sistema. */
  readonly imagem: string;
}

export interface MudancaDeMapa {
  readonly nome?: string;
}

/** Em pixels. O maior tamanho experimentado; acima dele, preparar a imagem pede memória demais. */
const LADO_MAXIMO = 16000;

/** Os Mapas da Campanha aberta. */
export class Mapas {
  readonly #colecao: Colecao<Mapa>;
  readonly #preparos: Preparos;
  readonly #portas: Portas;
  readonly marcadores: Marcadores;
  #pasta: Pasta | null = null;

  constructor(
    portas: Portas,
    gravador: Gravador,
    citados: ItensCitados,
    aoMudar: () => void,
  ) {
    this.#preparos = new Preparos(portas, aoMudar);
    this.#colecao = new Colecao(formatoDosMapas, portas, gravador, citados, aoMudar, (id) =>
      this.#preparos.cancelar(id),
    );
    this.#portas = portas;
    this.marcadores = new Marcadores(this.#colecao, portas.ids);
  }

  /** Para os links, as citações e a Lixeira. */
  get fonte(): FonteDeItens & FonteDaLixeira {
    return this.#colecao;
  }

  trocarCampanha(pasta: Pasta | null, itens: ItensGuardados<Mapa>): void {
    this.#preparos.cancelarTodos();
    this.#pasta = pasta;
    this.#colecao.trocarCampanha(pasta, itens);
  }

  achar(id: string): Mapa | null {
    return this.#colecao.achar(id);
  }

  get lista(): readonly Mapa[] {
    return this.#colecao.lista;
  }

  /** A Campanha não pode ser trocada durante a cópia: use pela fila de ações. */
  async criar({ nome, imagem: origem }: NovoMapa): Promise<ResultadoDaCriacao> {
    if (!this.#pasta) return nenhumaCampanhaAberta;
    const escolhido = nome.trim() || nomeSemExtensao(origem).trim();
    if (!escolhido) return nomeObrigatorio;

    const medida = await this.#medir(origem, this.#pasta);
    if (!medida.ok) return medida;
    const { largura, altura } = medida.tamanho;
    const copia = await copiarParaCampanha(this.#portas, origem, this.#pasta);
    if (!copia.ok) return copia;
    const { imagem } = copia;
    const criacao = this.#colecao.acrescentar((id) => ({
      id,
      nome: escolhido,
      imagem,
      largura,
      altura,
      marcadores: [],
    }));
    if (criacao.ok) this.preparar(criacao.id);
    return criacao;
  }

  preparar(id: string, { refazer = false } = {}): Resultado {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    if (!this.#pasta) return nenhumaCampanhaAberta;
    this.#preparos.comecar(this.#pasta, achado.item, refazer);
    return sucesso;
  }

  preparo(id: string): PreparoDoMapa {
    return this.#preparos.de(id);
  }

  /** Confere, antes de copiar, se a imagem serve para um Mapa. */
  async #medir(
    origem: string,
    pasta: Pasta,
  ): Promise<{ readonly ok: true; readonly tamanho: Tamanho } | Falha> {
    if (!extensoesDeMapa.includes(extensaoDe(origem))) return formatoRecusado;
    let tamanho: Tamanho;
    try {
      tamanho = await this.#portas.armazenamento.medirImagemDeMapa(origem);
    } catch (erro) {
      if (erro instanceof ErroDeArmazenamento && erro.codigo === "mapa-invalido") {
        return formatoRecusado;
      }
      return falha(
        "falha-de-leitura",
        `Não foi possível criar o Mapa: ${explicarFalha(erro, pasta)}`,
      );
    }
    const { largura, altura } = tamanho;
    if (Math.max(largura, altura) > LADO_MAXIMO) {
      return falha(
        "dados-invalidos",
        `A imagem tem ${largura} × ${altura} px, e um Mapa aceita até ${LADO_MAXIMO} px de lado. Reduza a imagem em um editor e escolha-a de novo.`,
      );
    }
    return { ok: true, tamanho };
  }

  alterar(id: string, mudanca: MudancaDeMapa): Resultado {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    const nome = (mudanca.nome ?? achado.item.nome).trim();
    if (!nome) return nomeObrigatorio;
    return this.#colecao.trocar({ ...achado.item, nome });
  }
}

const formatoRecusado = falha(
  "dados-invalidos",
  "A imagem de um Mapa precisa ser PNG ou JPEG e não pode estar danificada. Escolha outra ou converta-a em um editor de imagens.",
);
const nomeObrigatorio = falha("dados-invalidos", "Dê um nome ao Mapa.");
