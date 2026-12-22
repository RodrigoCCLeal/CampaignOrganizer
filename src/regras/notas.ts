import { Colecao, ordemAlfabetica, type ItensGuardados } from "./colecao";
import { arrumarEtiquetas, mesmaEtiqueta } from "./etiquetas";
import type { Gravador } from "./gravador";
import type { ItensCitados } from "./itens-citados";
import type { FonteDeItens } from "./links";
import type { FonteDaLixeira } from "./lixeira";
import { formatoDasNotas, type Nota } from "./nota";
import type { Pasta, Portas } from "./portas";
import { falha, type Resultado, type ResultadoDaCriacao } from "./resultado";
import type { TextoFormatado } from "./texto-formatado";

export interface NovaNota {
  readonly titulo: string;
  readonly texto?: TextoFormatado;
  readonly etiquetas?: readonly string[];
}

export interface MudancaDeNota extends Partial<NovaNota> {
  /** Só para retirar. Escolher uma imagem é outra ação, porque a copia. */
  readonly imagem?: null;
}

export interface FiltroDeNotas {
  readonly etiqueta?: string;
}

/** As Notas da Campanha aberta. */
export class Notas {
  readonly #colecao: Colecao<Nota>;

  constructor(
    portas: Portas,
    gravador: Gravador,
    citados: ItensCitados,
    aoMudar: () => void,
  ) {
    this.#colecao = new Colecao(formatoDasNotas, portas, gravador, citados, aoMudar);
  }

  /** Para os links, as citações e a Lixeira. */
  get fonte(): FonteDeItens & FonteDaLixeira {
    return this.#colecao;
  }

  trocarCampanha(pasta: Pasta | null, itens: ItensGuardados<Nota>): void {
    this.#colecao.trocarCampanha(pasta, itens);
  }

  achar(id: string): Nota | null {
    return this.#colecao.achar(id);
  }

  listar({ etiqueta }: FiltroDeNotas = {}): readonly Nota[] {
    const { lista } = this.#colecao;
    if (etiqueta === undefined) return lista;
    return lista.filter((nota) => nota.etiquetas.some((sua) => mesmaEtiqueta(sua, etiqueta)));
  }

  /** Todas as etiquetas em uso. */
  etiquetas(): readonly string[] {
    const todas = this.#colecao.lista.flatMap((nota) => nota.etiquetas);
    return arrumarEtiquetas(todas).sort(ordemAlfabetica.compare);
  }

  criar({ titulo, texto = [], etiquetas = [] }: NovaNota): ResultadoDaCriacao {
    if (!titulo.trim()) return tituloObrigatorio;
    return this.#colecao.acrescentar((id) => ({
      id,
      titulo: titulo.trim(),
      texto,
      etiquetas: arrumarEtiquetas(etiquetas),
      imagem: null,
    }));
  }

  alterar(id: string, mudanca: MudancaDeNota): Resultado {
    const achada = this.#colecao.localizar(id);
    if (!achada.ok) return achada;
    const atual = achada.item;
    const titulo = (mudanca.titulo ?? atual.titulo).trim();
    if (!titulo) return tituloObrigatorio;

    return this.#colecao.trocar({
      ...atual,
      titulo,
      texto: mudanca.texto ?? atual.texto,
      etiquetas: arrumarEtiquetas(mudanca.etiquetas ?? atual.etiquetas),
      imagem: mudanca.imagem === null ? null : atual.imagem,
    });
  }

  escolherImagem(id: string, origem: string): Promise<Resultado> {
    return this.#colecao.escolherImagem(id, origem);
  }
}

const tituloObrigatorio = falha("dados-invalidos", "Dê um título à Nota.");
