import { Colecao, type ItensGuardados } from "./colecao";
import { mudarEstado, type MudancaDoEstado } from "./estado-atual";
import {
  descreverFichaSimples,
  desmontarFichaSimples,
  editarFichaSimples,
  fichaDoZero,
  type FichaSimples,
  type FichaSimplesDescrita,
} from "./ficha-simples";
import type { Rascunho } from "./formulario";
import type { Gravador } from "./gravador";
import type { ItensCitados } from "./itens-citados";
import type { FonteDeItens } from "./links";
import type { FonteDaLixeira } from "./lixeira";
import { nomeDaCopia } from "./nome-da-copia";
import {
  ehTipoDePersonagem,
  fichaSimplesEmUso,
  formatoDosPersonagens,
  type Personagem,
  type TipoDePersonagem,
} from "./personagem";
import type { Pasta, Portas } from "./portas";
import { falha, sucesso, type Falha, type Resultado, type ResultadoDaCriacao } from "./resultado";
import { contem } from "./texto";
import type { TextoFormatado } from "./texto-formatado";

export interface NovoPersonagem {
  readonly tipo: TipoDePersonagem;
  readonly nome: string;
  readonly anotacoes?: TextoFormatado;
  /** Só um NPC pode ter a simples. Ausente, a completa. */
  readonly ficha?: NovaFicha;
}

export type NovaFicha =
  | { readonly tipo: "completa" }
  /** `inimigo` é o identificador, na Biblioteca, daquele de que ela é cópia. Ausente, do zero. */
  | { readonly tipo: "simples"; readonly inimigo?: string };

export interface FichaCompletaDescrita {
  readonly tipo: "completa";
  /** Há também uma Ficha simples, fora de uso, que um NPC pode voltar a usar. */
  readonly simplesGuardada: boolean;
}

/** O que a tela mostra da Ficha em uso. */
export type FichaDescrita = FichaCompletaDescrita | FichaSimplesDescrita;

/** Copia um Inimigo da Biblioteca. */
export type CopiarInimigo = (
  id: string,
) => { readonly ok: true; readonly ficha: FichaSimples } | Falha;

export interface MudancaDePersonagem extends Partial<Omit<NovoPersonagem, "ficha">> {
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

  readonly #copiarInimigo: CopiarInimigo;

  constructor(
    portas: Portas,
    gravador: Gravador,
    citados: ItensCitados,
    copiarInimigo: CopiarInimigo,
    aoMudar: () => void,
  ) {
    this.#copiarInimigo = copiarInimigo;
    this.#colecao = new Colecao(formatoDosPersonagens, portas, gravador, citados, aoMudar);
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

  ficha(id: string): FichaDescrita | null {
    const personagem = this.achar(id);
    if (!personagem) return null;
    const simples = fichaSimplesEmUso(personagem);
    return simples
      ? descreverFichaSimples(simples)
      : { tipo: "completa", simplesGuardada: personagem.fichaSimples !== null };
  }

  criar({ tipo, nome, anotacoes = [], ficha }: NovoPersonagem): ResultadoDaCriacao {
    if (!nome.trim()) return nomeObrigatorio;
    if (!ehTipoDePersonagem(tipo)) return tipoObrigatorio;
    let fichaSimples: FichaSimples | null = null;
    if (ficha?.tipo === "simples") {
      if (tipo === "pc") return simplesSoDeNpc;
      const nova = this.#fichaNova(ficha.inimigo);
      if (!nova.ok) return nova;
      fichaSimples = nova.ficha;
    }
    return this.#colecao.acrescentar((id) => ({
      id,
      tipo,
      nome: nome.trim(),
      anotacoes,
      tipoDeFicha: ficha?.tipo ?? "completa",
      fichaSimples,
      imagem: null,
    }));
  }

  #fichaNova(inimigo: string | undefined): ReturnType<CopiarInimigo> {
    if (inimigo === undefined) return { ok: true, ficha: fichaDoZero };
    return inimigo === "" ? inimigoObrigatorio : this.#copiarInimigo(inimigo);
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

  /**
   * De um NPC. A simples que ele já tiver fica guardada ao passar à completa e volta a ser
   * usada ao passar à simples; por isso, não pode ser trocada pela cópia de um Inimigo.
   */
  escolherFicha(id: string, ficha: NovaFicha): Resultado {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    const { item } = achado;
    if (item.tipo === "pc") return ficha.tipo === "completa" ? sucesso : simplesSoDeNpc;
    let { fichaSimples } = item;
    if (ficha.tipo === "simples") {
      if (fichaSimples && ficha.inimigo !== undefined) return jaTemFichaSimples;
      if (!fichaSimples) {
        const nova = this.#fichaNova(ficha.inimigo);
        if (!nova.ok) return nova;
        fichaSimples = nova.ficha;
      }
    }
    return this.#colecao.trocar({ ...item, tipoDeFicha: ficha.tipo, fichaSimples });
  }

  /** `null` se a Ficha em uso não for simples. */
  rascunhoDaFicha(id: string): Rascunho | null {
    const achado = this.#comFichaSimples(id);
    return achado.ok ? desmontarFichaSimples(achado.ficha) : null;
  }

  alterarFichaSimples(id: string, rascunho: Rascunho): Resultado {
    const achado = this.#comFichaSimples(id);
    if (!achado.ok) return achado;
    const editada = editarFichaSimples(achado.ficha, rascunho);
    if (!editada.ok) return editada;
    return this.#colecao.trocar({ ...achado.item, fichaSimples: editada.ficha });
  }

  alterarEstado(id: string, mudanca: MudancaDoEstado): Resultado {
    const achado = this.#comFichaSimples(id);
    if (!achado.ok) return achado;
    const { item, ficha } = achado;
    const mudado = mudarEstado(ficha.estado, ficha.dados.pv.media, mudanca);
    if (!mudado.ok) return mudado;
    return this.#colecao.trocar({ ...item, fichaSimples: { ...ficha, estado: mudado.estado } });
  }

  /** Para as ações que mudam a Ficha simples, que precisa ser a que está em uso. */
  #comFichaSimples(
    id: string,
  ): { readonly ok: true; readonly item: Personagem; readonly ficha: FichaSimples } | Falha {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    const ficha = fichaSimplesEmUso(achado.item);
    return ficha ? { ok: true, item: achado.item, ficha } : semFichaSimples;
  }

  /** A imagem é o mesmo arquivo, que nunca é alterado: trocar a de um não afeta a do outro. */
  duplicar(id: string): ResultadoDaCriacao {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    const original = achado.item;
    return this.#colecao.acrescentar((novoId) => ({
      ...original,
      id: novoId,
      nome: nomeDaCopia(
        original.nome,
        this.#colecao.lista.map((personagem) => personagem.nome),
      ),
    }));
  }

  escolherImagem(id: string, origem: string): Promise<Resultado> {
    return this.#colecao.escolherImagem(id, origem);
  }
}

const nomeObrigatorio = falha("dados-invalidos", "Dê um nome ao Personagem.");
const simplesSoDeNpc = falha(
  "dados-invalidos",
  "A Ficha de um PC é sempre a completa. Só um NPC pode ter a simples.",
);
const inimigoObrigatorio = falha("dados-invalidos", "Escolha o Inimigo de que a Ficha será cópia.");
const jaTemFichaSimples = falha(
  "dados-invalidos",
  "Este NPC já tem uma Ficha simples. Para partir de um Inimigo, crie outro NPC.",
);
const semFichaSimples = falha("dados-invalidos", "Este Personagem não usa uma Ficha simples.");
const tipoObrigatorio = falha("dados-invalidos", "Escolha se o Personagem é PC ou NPC.");
