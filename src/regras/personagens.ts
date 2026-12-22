import { Colecao, type ItensGuardados } from "./colecao";
import type { Gravador } from "./gravador";
import type { FonteDeItens } from "./links";
import type { FonteDaLixeira } from "./lixeira";
import {
  ehTipoDePersonagem,
  formatoDosPersonagens,
  type Personagem,
  type TipoDePersonagem,
} from "./personagem";
import type { Pasta, Portas } from "./portas";
import { falha, type Resultado, type ResultadoDaCriacao } from "./resultado";
import { contem } from "./texto";
import type { TextoFormatado } from "./texto-formatado";

export interface NovoPersonagem {
  readonly tipo: TipoDePersonagem;
  readonly nome: string;
  readonly anotacoes?: TextoFormatado;
}

export interface MudancaDePersonagem extends Partial<NovoPersonagem> {
  /** Só para retirar. Escolher uma imagem é outra ação, porque a copia. */
  readonly imagem?: null;
}

export interface FiltroDePersonagens {
  readonly tipo?: TipoDePersonagem;
  /** Qualquer parte do nome. */
  readonly nome?: string;
}

/** Os Personagens da Campanha aberta. */
export class Personagens {
  readonly #colecao: Colecao<Personagem>;

  constructor(portas: Portas, gravador: Gravador, aoMudar: () => void) {
    this.#colecao = new Colecao(formatoDosPersonagens, portas, gravador, aoMudar);
  }

  /** Para os links, as citações e a Lixeira. */
  get fonte(): FonteDeItens & FonteDaLixeira {
    return this.#colecao;
  }

  trocarCampanha(pasta: Pasta | null, itens: ItensGuardados<Personagem>): void {
    this.#colecao.trocarCampanha(pasta, itens);
  }

  achar(id: string): Personagem | null {
    return this.#colecao.achar(id);
  }

  listar({ tipo, nome = "" }: FiltroDePersonagens = {}): readonly Personagem[] {
    return this.#colecao.lista.filter(
      (personagem) =>
        (tipo === undefined || personagem.tipo === tipo) && contem(personagem.nome, nome),
    );
  }

  criar({ tipo, nome, anotacoes = [] }: NovoPersonagem): ResultadoDaCriacao {
    if (!nome.trim()) return nomeObrigatorio;
    if (!ehTipoDePersonagem(tipo)) return tipoObrigatorio;
    return this.#colecao.acrescentar((id) => ({
      id,
      tipo,
      nome: nome.trim(),
      anotacoes,
      imagem: null,
    }));
  }

  alterar(id: string, mudanca: MudancaDePersonagem): Resultado {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    const atual = achado.item;
    const nome = (mudanca.nome ?? atual.nome).trim();
    const tipo = mudanca.tipo ?? atual.tipo;
    if (!nome) return nomeObrigatorio;
    if (!ehTipoDePersonagem(tipo)) return tipoObrigatorio;

    return this.#colecao.trocar({
      ...atual,
      tipo,
      nome,
      anotacoes: mudanca.anotacoes ?? atual.anotacoes,
      imagem: mudanca.imagem === null ? null : atual.imagem,
    });
  }

  /** A imagem é o mesmo arquivo, que nunca é alterado: trocar a de um não afeta a do outro. */
  duplicar(id: string): ResultadoDaCriacao {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    const original = achado.item;
    return this.#colecao.acrescentar((novoId) => ({
      ...original,
      id: novoId,
      nome: this.#nomeDaCopia(original.nome),
    }));
  }

  /** "Guarda (cópia)", "Guarda (cópia 2)"…, o primeiro livre. */
  #nomeDaCopia(nome: string): string {
    const base = nome.replace(/ \(cópia(?: \d+)?\)$/, "");
    const usados = new Set(this.#colecao.lista.map((personagem) => personagem.nome));
    let copia = `${base} (cópia)`;
    for (let numero = 2; usados.has(copia); numero++) copia = `${base} (cópia ${numero})`;
    return copia;
  }

  escolherImagem(id: string, origem: string): Promise<Resultado> {
    return this.#colecao.escolherImagem(id, origem);
  }
}

const nomeObrigatorio = falha("dados-invalidos", "Dê um nome ao Personagem.");
const tipoObrigatorio = falha("dados-invalidos", "Escolha se o Personagem é PC ou NPC.");
