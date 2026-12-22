import type { Colecao } from "./colecao";
import type { Posicao } from "./enquadramento";
import type { ItemDaCampanha } from "./links";
import type { Mapa } from "./mapa";
import { estaNaImagem, novoMarcador, type Marcador, type TipoDeMarcador } from "./marcador";
import type { GeradorDeIds } from "./portas";
import { falha, sucesso, type Falha, type Resultado, type ResultadoDaCriacao } from "./resultado";

/** `posicao` move o Marcador. Os links mudam por ações próprias. */
export type MudancaDeMarcador = Partial<Omit<Marcador, "id" | "links">>;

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
    return this.#substituir(mapa, novo);
  }

  /** `item` é `null` quando não existe na Campanha. */
  ligar(id: string, item: ItemDaCampanha | null): Resultado {
    const achado = this.#localizar(id);
    if (!achado.ok) return achado;
    const { mapa, marcador } = achado;
    if (!item) return itemNaoEncontrado;
    if (item.id === mapa.id) return proprioMapa;
    if (marcador.links.includes(item.id)) return sucesso;
    return this.#substituir(mapa, { ...marcador, links: [...marcador.links, item.id] });
  }

  /** Vale também para um item que não existe mais. */
  desligar(id: string, item: string): Resultado {
    const achado = this.#localizar(id);
    if (!achado.ok) return achado;
    const { mapa, marcador } = achado;
    const links = marcador.links.filter((link) => link !== item);
    return this.#substituir(mapa, { ...marcador, links });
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

  #substituir(mapa: Mapa, novo: Marcador): Resultado {
    return this.#guardar(
      mapa,
      mapa.marcadores.map((outro) => (outro.id === novo.id ? novo : outro)),
    );
  }

  #guardar(mapa: Mapa, marcadores: readonly Marcador[]): Resultado {
    return this.#mapas.trocar({ ...mapa, marcadores });
  }
}

const naoEncontrado = falha("item-nao-encontrado", "Este Marcador não existe mais.");
const itemNaoEncontrado = falha("item-nao-encontrado", "Este item não existe mais na Campanha.");
const proprioMapa = falha("dados-invalidos", "O Marcador já está neste Mapa. Ligue-o a outro item.");
const tituloObrigatorio = falha("dados-invalidos", "Dê um título ao Marcador.");
const foraDaImagem = falha("dados-invalidos", "Escolha um ponto dentro da imagem do Mapa.");
