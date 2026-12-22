import { ordemAlfabetica } from "./colecao";
import { ehImagemCopiada } from "./imagens";
import type { ItemDaCampanha, TipoDeItem } from "./links";
import { explicarFalha } from "./mensagens";
import type { Armazenamento, Pasta } from "./portas";
import {
  foraDaLixeira,
  itemNaoEncontrado,
  nenhumaCampanhaAberta,
  type Falha,
  type Resultado,
} from "./resultado";

export interface ItemNaLixeira extends ItemDaCampanha {
  /** Em ISO 8601. */
  readonly excluidoEm: string;
}

/** `aviso` diz ao Mestre o que sobrou na pasta da Campanha; `null` se nada sobrou. */
export type ResultadoDeApagar = { readonly ok: true; readonly aviso: string | null } | Falha;

/** O item já não existe em disco; `imagem` é a que ele usava. */
export interface ItemApagado {
  readonly ok: true;
  readonly imagem: string | null;
}

/** Os itens de um tipo, dentro e fora da Lixeira. `Colecao` é uma. */
export interface FonteDaLixeira {
  /** Só fora da Lixeira. */
  item(id: string): ItemDaCampanha | null;
  excluidos(): readonly ItemNaLixeira[];
  excluir(id: string): Resultado;
  restaurar(id: string): Resultado;
  apagarDeVez(id: string): Promise<ItemApagado | Falha>;
  /** Conta também o que está na Lixeira. */
  usaImagem(imagem: string): boolean;
}

/**
 * A Lixeira da Campanha aberta, com itens de todos os tipos. O que está nela não
 * existe para o resto da Campanha: nem os links dele contam como citação.
 */
export class Lixeira {
  readonly #porTipo: Readonly<Record<TipoDeItem, FonteDaLixeira>>;
  readonly #fontes: readonly FonteDaLixeira[];
  readonly #armazenamento: Armazenamento;
  readonly #pastaAberta: () => Pasta | null;

  /** Uma por tipo, para nenhum ficar de fora ao ser criado. */
  constructor(
    fontes: Readonly<Record<TipoDeItem, FonteDaLixeira>>,
    armazenamento: Armazenamento,
    pastaAberta: () => Pasta | null,
  ) {
    this.#porTipo = fontes;
    this.#fontes = Object.values(fontes);
    this.#armazenamento = armazenamento;
    this.#pastaAberta = pastaAberta;
  }

  /** Do excluído por último para o mais antigo. */
  get lista(): readonly ItemNaLixeira[] {
    return this.#fontes
      .flatMap((fonte) => fonte.excluidos())
      .sort(
        (a, b) =>
          Date.parse(b.excluidoEm) - Date.parse(a.excluidoEm) ||
          ordemAlfabetica.compare(a.nome, b.nome),
      );
  }

  excluir(id: string): Resultado {
    if (!this.#pastaAberta()) return nenhumaCampanhaAberta;
    const fonte = this.#fontes.find((candidata) => candidata.item(id));
    return fonte ? fonte.excluir(id) : itemNaoEncontrado;
  }

  restaurar(id: string): Resultado {
    if (!this.#pastaAberta()) return nenhumaCampanhaAberta;
    return this.#fonteDoExcluido(id)?.restaurar(id) ?? foraDaLixeira;
  }

  /**
   * Apaga também a imagem, se nenhum outro item a usar. Primeiro o item sai do
   * disco: se algo falhar no meio, sobra um arquivo sem uso, e nunca um item sem
   * imagem. Use pela fila de ações.
   */
  async apagarDeVez(id: string): Promise<ResultadoDeApagar> {
    const pasta = this.#pastaAberta();
    if (!pasta) return nenhumaCampanhaAberta;
    const fonte = this.#fonteDoExcluido(id);
    if (!fonte) return foraDaLixeira;
    const apagado = await fonte.apagarDeVez(id);
    if (!apagado.ok) return apagado;
    const { imagem } = apagado;
    if (imagem === null) return { ok: true, aviso: null };
    return { ok: true, aviso: await this.#apagarImagem(pasta, imagem, fonte) };
  }

  async #apagarImagem(pasta: Pasta, imagem: string, fonte: FonteDaLixeira): Promise<string | null> {
    const { mapa } = this.#porTipo;
    const semUso = !this.#fontes.some((outra) => outra.usaImagem(imagem));
    const pedacosSemUso = fonte === mapa && !mapa.usaImagem(imagem);
    if (!semUso && !pedacosSemUso) return null;
    if (!ehImagemCopiada(imagem)) {
      return `O item foi apagado. A imagem dele ficou como estava, porque "${imagem}" não é uma cópia feita pelo aplicativo.`;
    }
    // Primeiro o original: sem ele, nenhuma preparação consegue refazer os pedaços.
    const daImagem = semUso && (await this.#tentar((disco) => disco.apagarImagem(pasta, imagem), pasta));
    const dosPedacos =
      pedacosSemUso && (await this.#tentar((disco) => disco.apagarPedacos(pasta, imagem), pasta));
    if (daImagem) {
      return `O item foi apagado, mas a imagem dele não (${imagem}): ${daImagem} Se quiser liberar o espaço, apague-a você mesmo.`;
    }
    if (dosPedacos) {
      return `O item foi apagado, mas parte dos arquivos do Mapa ficou na subpasta "pedacos": ${dosPedacos} Se quiser liberar o espaço, apague essa subpasta: os outros Mapas a refazem.`;
    }
    return null;
  }

  /** Devolve a explicação da falha, ou `null` se deu certo. */
  async #tentar(
    apagar: (disco: Armazenamento) => Promise<void>,
    pasta: Pasta,
  ): Promise<string | null> {
    try {
      await apagar(this.#armazenamento);
      return null;
    } catch (erro) {
      return explicarFalha(erro, pasta);
    }
  }

  #fonteDoExcluido(id: string): FonteDaLixeira | undefined {
    return this.#fontes.find((fonte) => fonte.excluidos().some((excluido) => excluido.id === id));
  }
}
