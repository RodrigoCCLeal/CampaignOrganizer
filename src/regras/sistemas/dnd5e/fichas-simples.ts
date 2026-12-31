/** O que o Mestre faz e vê só na Ficha simples do D&D 5e: preenchê-la. */
import type { Campo, Rascunho } from "../../formulario";
import type { Personagem } from "../../personagem";
import type { Personagens } from "../../personagens";
import { falha, type Falha, type Resultado } from "../../resultado";
import type { BibliotecaDoDnd5e } from "./biblioteca-da-ficha";
import { fichaSimplesDe } from "./ficha-do-personagem";
import {
  camposDaFichaSimples,
  descreverFichaSimples,
  desmontarFichaSimples,
  editarFichaSimples,
  type FichaSimples,
  type FichaSimplesDescrita,
} from "./ficha-simples";

export interface AcoesDaFichaSimples {
  /**
   * Os dados da Ficha simples em uso; o estado não muda. O `rascunho` parte de
   * `consultas.rascunhoDaFicha`.
   */
  alterarFichaSimples(id: string, rascunho: Rascunho): Resultado;
}

export interface ConsultasDaFichaSimples {
  /** O que pedir em uma Ficha simples, como `formularioDaBiblioteca`. */
  formularioDaFicha(): readonly Campo[];
  /** Os valores do formulário; `null` se o Personagem não usa uma Ficha simples. */
  rascunhoDaFicha(id: string): Rascunho | null;
}

export class FichasSimples implements AcoesDaFichaSimples, ConsultasDaFichaSimples {
  readonly #biblioteca: BibliotecaDoDnd5e;
  readonly #personagens: Pick<Personagens, "localizar" | "trocar">;

  constructor(biblioteca: BibliotecaDoDnd5e, personagens: Pick<Personagens, "localizar" | "trocar">) {
    this.#biblioteca = biblioteca;
    this.#personagens = personagens;
  }

  /** A do Personagem; `null` se não é a que ele usa. */
  emUso(personagem: Personagem): FichaSimples | null {
    return this.#biblioteca.ehDoDnd5e() ? fichaSimplesDe(personagem) : null;
  }

  /** `null` se não é a que ele usa. */
  descrever(personagem: Personagem): FichaSimplesDescrita | null {
    const ficha = this.emUso(personagem);
    return ficha && descreverFichaSimples(ficha, personagem.inventario, this.#biblioteca);
  }

  formularioDaFicha(): readonly Campo[] {
    return camposDaFichaSimples;
  }

  rascunhoDaFicha(id: string): Rascunho | null {
    const achado = this.#comFichaSimples(id);
    return achado.ok ? desmontarFichaSimples(achado.ficha) : null;
  }

  alterarFichaSimples(id: string, rascunho: Rascunho): Resultado {
    const achado = this.#comFichaSimples(id);
    if (!achado.ok) return achado;
    const editada = editarFichaSimples(achado.ficha, rascunho);
    if (!editada.ok) return editada;
    return this.#personagens.trocar({ ...achado.item, fichaSimples: editada.ficha });
  }

  /** Para as ações que mudam a Ficha simples, que precisa ser a que está em uso. */
  #comFichaSimples(
    id: string,
  ): { readonly ok: true; readonly item: Personagem; readonly ficha: FichaSimples } | Falha {
    const achado = this.#personagens.localizar(id);
    if (!achado.ok) return achado;
    const ficha = this.emUso(achado.item);
    return ficha ? { ok: true, item: achado.item, ficha } : semFichaSimples;
  }
}

const semFichaSimples = falha("dados-invalidos", "Este Personagem não usa uma Ficha simples.");
