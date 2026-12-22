import type { Colecao } from "./colecao";
import type { Posicao } from "./enquadramento";
import type { Mapa } from "./mapa";
import { estaNaImagem, novoMarcador, type Marcador, type TipoDeMarcador } from "./marcador";
import type { GeradorDeIds } from "./portas";
import { falha, type Falha, type Resultado, type ResultadoDaCriacao } from "./resultado";

/** `posicao` move o Marcador. */
export type MudancaDeMarcador = Partial<Omit<Marcador, "id">>;

export interface FiltroDeMarcadores {
  /** Um ou vários. Sem nenhum, todos aparecem. */
  readonly tipos: readonly TipoDeMarcador[];
  /** O que o Mestre está lendo: aparece mesmo que o Tipo dele esteja escondido. */
  readonly aberto?: string | null;
}

export interface MarcadorNoMapa {
  readonly mapa: Mapa;
  readonly marcador: Marcador;
}

/** Os Marcadores dos Mapas da Campanha aberta. */
export class Marcadores {
  readonly #mapas: Colecao<Mapa>;
  readonly #ids: GeradorDeIds;

  constructor(mapas: Colecao<Mapa>, ids: GeradorDeIds) {
    this.#mapas = mapas;
    this.#ids = ids;
  }

  achar(id: string): MarcadorNoMapa | null {
    for (const mapa of this.#mapas.lista) {
      const marcador = mapa.marcadores.find((candidato) => candidato.id === id);
      if (marcador) return { mapa, marcador };
    }
    return null;
  }

  listar(idDoMapa: string, filtro?: FiltroDeMarcadores): readonly Marcador[] {
    const marcadores = this.#mapas.achar(idDoMapa)?.marcadores ?? [];
    if (!filtro?.tipos.length) return marcadores;
    return marcadores.filter(
      ({ id, tipo }) => filtro.tipos.includes(tipo) || id === filtro.aberto,
    );
  }

  criar(idDoMapa: string, posicao: Posicao): ResultadoDaCriacao {
    const achado = this.#mapas.localizar(idDoMapa);
    if (!achado.ok) return achado;
    if (!estaNaImagem(posicao)) return foraDaImagem;
    const { item: mapa } = achado;
    const id = this.#ids.novo();
    const gravacao = this.#guardar(mapa, [...mapa.marcadores, novoMarcador(id, posicao)]);
    return gravacao.ok ? { ok: true, id } : gravacao;
  }

  alterar(id: string, mudanca: MudancaDeMarcador): Resultado {
    const achado = this.#localizar(id);
    if (!achado.ok) return achado;
    const { mapa, marcador } = achado;
    const novo = { ...marcador, ...mudanca, id };
    novo.titulo = novo.titulo.trim();
    if (!novo.titulo) return tituloObrigatorio;
    if (!estaNaImagem(novo.posicao)) return foraDaImagem;
    return this.#guardar(
      mapa,
      mapa.marcadores.map((outro) => (outro.id === id ? novo : outro)),
    );
  }

  excluir(id: string): Resultado {
    const achado = this.#localizar(id);
    if (!achado.ok) return achado;
    const { mapa } = achado;
    return this.#guardar(
      mapa,
      mapa.marcadores.filter((outro) => outro.id !== id),
    );
  }

  /** Como `achar`, para as ações: a falha já explica por que não dá para mudar o Marcador. */
  #localizar(id: string): ({ readonly ok: true } & MarcadorNoMapa) | Falha {
    const achado = this.achar(id);
    return achado ? { ok: true, ...achado } : naoEncontrado;
  }

  #guardar(mapa: Mapa, marcadores: readonly Marcador[]): Resultado {
    return this.#mapas.trocar({ ...mapa, marcadores });
  }
}

const naoEncontrado = falha("item-nao-encontrado", "Este Marcador não existe mais.");
const tituloObrigatorio = falha("dados-invalidos", "Dê um título ao Marcador.");
const foraDaImagem = falha("dados-invalidos", "Escolha um ponto dentro da imagem do Mapa.");
