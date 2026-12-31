import { Colecao, type Formato, type ItensGuardados } from "./colecao";
import type { DefinicaoDeSistema, FichaSimplesDoSistema, FontesDoResumoDaFicha } from "./definicao-de-sistema";
import type { MudancaNaFicha } from "./combate";
import type { Gravador } from "./gravador";
import { inventarioSemControle, inventarioVazio } from "./inventario";
import type { GuardaDeInventarios, InventarioLocalizado, InventarioNovo } from "./inventarios";
import type { ItensCitados } from "./itens-citados";
import type { ConteudoDoResumo, FonteDeItens } from "./links";
import type { FonteDaLixeira } from "./lixeira";
import { nomeDaCopia } from "./nome-da-copia";
import {
  ARQUIVO_DOS_PERSONAGENS,
  ehTipoDePersonagem,
  fichaSimplesEmUso,
  formatoDosPersonagens,
  nomeDoTipoDePersonagem,
  type Personagem,
  type TipoDePersonagem,
} from "./personagem";
import type { Pasta, Portas } from "./portas";
import { conferirAjuste } from "./precos-de-venda";
import {
  falha,
  sucesso,
  type Falha,
  type Resultado,
  type ResultadoDaCriacao,
} from "./resultado";
import type { RolagemAchada } from "./rolagens";
import { contem } from "./texto";
import type { TextoFormatado } from "./texto-formatado";

export interface NovoPersonagem {
  readonly tipo: TipoDePersonagem;
  readonly nome: string;
  readonly anotacoes?: TextoFormatado;
  /** Só um NPC pode ter a simples. Ausente, a completa. */
  readonly ficha?: NovaFicha;
}

/** Um NPC a quem se pode vender. */
export interface CompradorDaVenda {
  readonly id: string;
  readonly nome: string;
  readonly lojista: boolean;
}

export type NovaFicha =
  | { readonly tipo: "completa" }
  /** `inimigo` é o identificador, na Biblioteca, daquele de que ela é cópia. Ausente, do zero. */
  | { readonly tipo: "simples"; readonly inimigo?: string };

export interface MudancaDePersonagem extends Partial<Omit<NovoPersonagem, "ficha">> {
  /** Só para retirar. Escolher uma imagem é outra ação, porque a copia. */
  readonly imagem?: null;
  /** Um percentual inteiro, como 20 ou -10, somado aos preços da Biblioteca do que ele tem À venda. */
  readonly ajusteDePrecos?: number;
}

export interface FiltroDePersonagens {
  readonly tipo?: TipoDePersonagem;
  /** Qualquer parte do nome. */
  readonly nome?: string;
}

/** Uma Ficha que uma ação do Combate não mudou, ao menos em parte, e por quê. */
export interface FichaQueFicou {
  readonly personagem: string;
  /** Para depois do nome dele: "foi excluído". */
  readonly motivo: string;
}

/** O que é preciso do Sistema. */
type PartesDoSistema = Pick<DefinicaoDeSistema, "fichaCompleta" | "fichaSimples" | "inventario">;

/** Os Personagens da Campanha aberta. */
export class Personagens implements GuardaDeInventarios {
  readonly arquivo = ARQUIVO_DOS_PERSONAGENS;
  readonly #colecao: Colecao<Personagem>;

  readonly #doSistema: () => PartesDoSistema;

  readonly #fontesDoResumo: () => FontesDoResumoDaFicha;

  /** `doSistema` é o da Campanha aberta. Nunca o guarde: ele muda com a Campanha. */
  constructor(
    portas: Portas,
    gravador: Gravador,
    citados: ItensCitados,
    doSistema: () => PartesDoSistema,
    fontesDoResumo: () => FontesDoResumoDaFicha,
    aoMudar: () => void,
  ) {
    this.#doSistema = doSistema;
    this.#fontesDoResumo = fontesDoResumo;
    const formato: Formato<Personagem> = {
      ...formatoDosPersonagens(doSistema),
      resumir: (personagem) => this.#resumir(personagem),
    };
    this.#colecao = new Colecao(formato, portas, gravador, citados, aoMudar);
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

  /** Como `achar`, para as ações: a falha já explica por que não dá para mudá-lo. */
  localizar(id: string): { readonly ok: true; readonly item: Personagem } | Falha {
    return this.#colecao.localizar(id);
  }

  /** Substitui os de mesmo identificador, todos de uma vez. */
  trocar(...novos: readonly Personagem[]): Resultado {
    return this.#colecao.trocar(...novos);
  }

  /** Como `trocar`, para o que muda neles como consequência de outra coisa. */
  trocarSemAvisar(...novos: readonly Personagem[]): Resultado {
    return this.#colecao.trocarSemAvisar(...novos);
  }

  /**
   * Leva as Fichas, todas de uma vez, a como ficaram `depois` de uma ação do Combate ou a como
   * eram `antes` dela. O que não está como a ação deixou ou encontrou não muda.
   */
  trocarEstados(mudancas: readonly MudancaNaFicha[], para: "antes" | "depois"): readonly FichaQueFicou[] {
    const { fichaSimples, fichaCompleta } = this.#doSistema();
    const trocados: Personagem[] = [];
    const queFicaram: FichaQueFicou[] = [];
    for (const { personagem, ficha, antes, depois } of mudancas) {
      const troca = para === "antes" ? { de: depois, para: antes } : { de: antes, para: depois };
      const ficou = (motivo: string) => queFicaram.push({ personagem, motivo });
      const item = this.achar(personagem);
      if (!item) {
        ficou("foi excluído");
        continue;
      }
      const simples = fichaSimplesEmUso(item);
      if (ficha !== (simples ? "simples" : "completa")) {
        ficou("passou a usar outra Ficha");
        continue;
      }
      const trocada = simples
        ? fichaSimples.trocarEstado(simples, troca)
        : fichaCompleta.trocarEstado(item.fichaCompleta, troca);
      trocados.push({ ...item, [simples ? "fichaSimples" : "fichaCompleta"]: trocada.ficha });
      if (trocada.ficaram.length > 0) {
        ficou(`ficou como está o que mudou depois dela (${trocada.ficaram.join(", ")})`);
      }
    }
    if (trocados.length > 0) this.trocarSemAvisar(...trocados);
    return queFicaram;
  }

  listar({ tipo, nome = "" }: FiltroDePersonagens = {}): readonly Personagem[] {
    return this.#colecao.lista.filter(
      (personagem) =>
        (tipo === undefined || personagem.tipo === tipo) && contem(personagem.nome, nome),
    );
  }

  ehLojista(id: string): boolean {
    const personagem = this.achar(id);
    return personagem !== null && ehLojista(personagem);
  }

  /** Todos os NPCs, com os Lojistas antes. */
  compradoresDaVenda(): readonly CompradorDaVenda[] {
    const npcs = this.listar({ tipo: "npc" }).map((npc) => ({
      id: npc.id,
      nome: npc.nome,
      lojista: ehLojista(npc),
    }));
    return [...npcs.filter(({ lojista }) => lojista), ...npcs.filter(({ lojista }) => !lojista)];
  }

  /** Uma da Ficha em uso; `null` se o Personagem não existir. */
  rolagem(id: string, chave: string): RolagemAchada | null {
    const personagem = this.achar(id);
    if (!personagem) return null;
    const { fichaSimples, fichaCompleta } = this.#doSistema();
    const simples = fichaSimplesEmUso(personagem);
    return simples
      ? fichaSimples.rolagem(simples, personagem.nome, chave)
      : fichaCompleta.rolagem(personagem, chave, this.#fontesDoResumo());
  }

  /** O resumo dele com tudo o que a Ficha em uso pode rolar. */
  resumoParaRolar(id: string): ConteudoDoResumo | null {
    const personagem = this.achar(id);
    return personagem && this.#resumir(personagem, true);
  }

  #resumir(personagem: Personagem, paraRolar = false): ConteudoDoResumo {
    const { tipo, imagem, anotacoes } = personagem;
    const simples = fichaSimplesEmUso(personagem);
    const { dados, secoes, ...daFicha }: Partial<ConteudoDoResumo> = simples
      ? this.#doSistema().fichaSimples.resumir(simples, paraRolar)
      : this.#doSistema().fichaCompleta.resumir(personagem, this.#fontesDoResumo(), paraRolar);
    return {
      ...daFicha,
      dados: [
        { rotulo: "Tipo", valor: nomeDoTipoDePersonagem(tipo) },
        ...(dados ?? []),
      ],
      imagem,
      ...(secoes && { secoes, tituloDoTexto: "Anotações" }),
      texto: anotacoes,
    };
  }

  criar({ tipo, nome, anotacoes = [], ficha }: NovoPersonagem): ResultadoDaCriacao {
    if (!nome.trim()) return nomeObrigatorio;
    if (!ehTipoDePersonagem(tipo)) return tipoObrigatorio;
    let fichaSimples: object | null = null;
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
      fichaCompleta: null,
      inventario: tipo === "pc" ? inventarioVazio(this.#doSistema().inventario.dinheiro) : inventarioSemControle,
      ajusteDePrecos: 0,
      xp: null,
      imagem: null,
    }));
  }

  #fichaNova(inimigo: string | undefined): ReturnType<FichaSimplesDoSistema["copiar"]> {
    const { doZero, copiar } = this.#doSistema().fichaSimples;
    if (inimigo === undefined) return { ok: true, ficha: doZero };
    return inimigo === "" ? inimigoObrigatorio : copiar(inimigo, this.#fontesDoResumo().biblioteca);
  }

  alterar(id: string, mudanca: MudancaDePersonagem): Resultado {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    const atual = achado.item;
    const nome = (mudanca.nome ?? atual.nome).trim();
    const tipo = mudanca.tipo ?? atual.tipo;
    if (!nome) return nomeObrigatorio;
    if (!ehTipoDePersonagem(tipo)) return tipoObrigatorio;
    const ajusteDePrecos = mudanca.ajusteDePrecos ?? atual.ajusteDePrecos;
    const ajuste = conferirAjuste(ajusteDePrecos);
    if (!ajuste.ok) return ajuste;

    const { itens, moedas } = atual.inventario;
    return this.#colecao.trocar({
      ...atual,
      tipo,
      // O dinheiro de um PC é sempre controlado.
      inventario: { itens, moedas: tipo === "pc" ? (moedas ?? this.#doSistema().inventario.dinheiro.nenhum) : moedas },
      nome,
      anotacoes: mudanca.anotacoes ?? atual.anotacoes,
      imagem: mudanca.imagem === null ? null : atual.imagem,
      ajusteDePrecos,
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

  localizarInventario(id: string): InventarioLocalizado | Falha {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    const { tipo, inventario, ajusteDePrecos, fichaCompleta } = achado.item;
    return {
      ok: true,
      inventario,
      ajusteDePrecos,
      tipo,
      fichaCompleta: fichaSimplesEmUso(achado.item) ? null : fichaCompleta,
      guardadoDaLinha: (linha) =>
        fichaCompleta && this.#doSistema().fichaCompleta.guardadoDaLinha(fichaCompleta, linha),
    };
  }

  /** O que a Ficha completa guarda de uma linha sai e volta com ela, mesmo que não seja a que está em uso. */
  substituirInventarios(novos: readonly InventarioNovo[]): Resultado {
    const { semLinha, comLinha } = this.#doSistema().fichaCompleta;
    const trocados: Personagem[] = [];
    for (const { id, inventario, voltam = [] } of novos) {
      const achado = this.#colecao.localizar(id);
      if (!achado.ok) return achado;
      const { item } = achado;
      const ficaram = new Set(inventario.itens.map((linha) => linha.id));
      const sairam = item.inventario.itens.filter((linha) => !ficaram.has(linha.id));
      const semElas =
        item.fichaCompleta && sairam.reduce((ficha, linha) => semLinha(ficha, linha.id), item.fichaCompleta);
      const fichaCompleta = semElas && voltam.reduce(comLinha, semElas);
      trocados.push({ ...item, inventario, fichaCompleta });
    }
    return this.#colecao.trocar(...trocados);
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

function ehLojista({ tipo, inventario }: Personagem): boolean {
  return tipo === "npc" && inventario.itens.some(({ venda }) => venda);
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
const tipoObrigatorio = falha("dados-invalidos", "Escolha se o Personagem é PC ou NPC.");
