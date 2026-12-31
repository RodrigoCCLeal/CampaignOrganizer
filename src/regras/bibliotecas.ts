import { Biblioteca } from "./biblioteca";
import type { Gravador } from "./gravador";
import { Pacotes } from "./pacotes";
import type { Portas } from "./portas";
import { falha, juntar, type Resultado, type ResultadoComMensagem } from "./resultado";
import { definicoes } from "./sistemas";

/**
 * Uma Biblioteca para cada Sistema, com o Conteúdo base e o próprio só dele. Os Pacotes de todos são
 * lidos uma vez, ao abrir o aplicativo, e cada Biblioteca fica com os seus: trocar de Campanha não
 * relê nem confere nada.
 */
export class Bibliotecas {
  readonly #pacotes: Pacotes;
  readonly #porSistema: ReadonlyMap<string, Biblioteca>;
  readonly #sistemaAberto: () => string | null;

  /** `sistemaAberto` é o da Campanha aberta; `null` sem nenhuma. */
  constructor(
    portas: Portas,
    gravador: Gravador,
    sistemaAberto: () => string | null,
    aoMudar: () => void,
  ) {
    this.#pacotes = new Pacotes(portas);
    this.#sistemaAberto = sistemaAberto;
    this.#porSistema = new Map(
      definicoes.map((definicao) => [
        definicao.sistema.id,
        new Biblioteca(portas, gravador, definicao, aoMudar),
      ]),
    );
  }

  /** A da Campanha aberta. Sem nenhuma, a do primeiro Sistema. Nunca a guarde: ela muda com a Campanha. */
  get atual(): Biblioteca {
    return this.de(this.#sistemaAberto() ?? definicoes[0]!.sistema.id);
  }

  /** Só para um Sistema que o aplicativo conhece, como o de qualquer Campanha que abriu. */
  de(sistema: string): Biblioteca {
    return this.#porSistema.get(sistema)!;
  }

  /** Um Pacote recusado não impede os outros, nem o Conteúdo próprio. */
  async carregar(): Promise<Resultado> {
    const proprios: Resultado[] = [];
    for (const biblioteca of this.#porSistema.values()) proprios.push(await biblioteca.carregarProprio());
    const pacotes = await this.#pacotes.carregar();
    this.#distribuir();
    return juntar(...proprios, pacotes);
  }

  /**
   * Na ordem das `origens`, e de qualquer Sistema, seja qual for o da Campanha aberta. Um Pacote
   * recusado não impede os outros.
   */
  async importar(origens: readonly string[]): Promise<readonly ResultadoComMensagem[]> {
    const resultados: ResultadoComMensagem[] = [];
    for (const origem of origens) resultados.push(await this.#pacotes.importar(origem));
    this.#distribuir();
    if (origens.length === 1) return resultados;
    return resultados.map((resultado, indice) =>
      resultado.ok
        ? resultado
        : falha(resultado.erro.codigo, `${nomeDoArquivo(origens[indice]!)}: ${resultado.erro.mensagem}`),
    );
  }

  #distribuir(): void {
    for (const [sistema, biblioteca] of this.#porSistema) {
      biblioteca.receberPacotes(this.#pacotes.doSistema(sistema));
    }
  }
}

function nomeDoArquivo(caminho: string): string {
  return caminho.split(/[\\/]/).at(-1)!;
}
