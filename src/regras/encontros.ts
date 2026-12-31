import { Colecao, type Formato, type ItensGuardados } from "./colecao";
import type { EncontroDoSistema } from "./definicao-de-sistema";
import { nomearAdversarios, resumirEncontro, type FontesDoEncontro } from "./descricao-do-encontro";
import {
  ehQuantidade,
  formatoDosEncontros,
  quantidadeInvalida,
  quemEstaEm,
  type Encontro,
} from "./encontro";
import type { Gravador } from "./gravador";
import type { ItensCitados } from "./itens-citados";
import type { FonteDeItens, ItemParaLigar } from "./links";
import type { FonteDaLixeira } from "./lixeira";
import type { Pasta, Portas } from "./portas";
import {
  falha,
  itemNaoEncontrado,
  sucesso,
  type Resultado,
  type ResultadoDaCriacao,
} from "./resultado";
import type { EncontroNoSistema } from "./sistemas";
import type { TextoFormatado } from "./texto-formatado";

export interface NovoEncontro {
  readonly nome: string;
  readonly anotacoes?: TextoFormatado;
}

/** Quem está nele muda por ações próprias. */
export type MudancaDeEncontro = Partial<NovoEncontro>;

/** De um Inimigo ou NPC que está no Encontro. Só o que for dado muda. */
export interface MudancaNoEncontro {
  /** Só de um Inimigo. */
  readonly quantidade?: number;
  /** Só de um NPC: se luta ao lado dos PCs. */
  readonly aliado?: boolean;
  /** Se o XP dele deve entrar na conta sem aumentar o multiplicador, `false`. */
  readonly contaNoMultiplicador?: boolean;
}

/** Os Encontros da Campanha aberta. */
export class Encontros {
  readonly #colecao: Colecao<Encontro>;
  readonly #doSistema: () => EncontroDoSistema;
  readonly #fontes: FontesDoEncontro;

  /** `doSistema` é o da Campanha aberta. Nunca o guarde: ele muda com a Campanha. */
  constructor(
    portas: Portas,
    gravador: Gravador,
    citados: ItensCitados,
    doSistema: () => EncontroDoSistema,
    fontes: FontesDoEncontro,
    aoMudar: () => void,
  ) {
    this.#doSistema = doSistema;
    this.#fontes = fontes;
    const formato: Formato<Encontro> = {
      ...formatoDosEncontros,
      distinguir: (encontro) => nomearAdversarios(encontro, fontes.participantes),
      resumir: (encontro) => resumirEncontro(encontro, this.#doSistema(), this.#fontes),
    };
    this.#colecao = new Colecao(formato, portas, gravador, citados, aoMudar);
  }

  /** Para os links, as citações e a Lixeira. */
  get fonte(): FonteDeItens & FonteDaLixeira {
    return this.#colecao;
  }

  trocarCampanha(pasta: Pasta | null, itens: ItensGuardados<Encontro>): void {
    this.#colecao.trocarCampanha(pasta, itens);
  }

  achar(id: string): Encontro | null {
    return this.#colecao.achar(id);
  }

  get lista(): readonly Encontro[] {
    return this.#colecao.lista;
  }

  descrever(id: string): EncontroNoSistema | null {
    const encontro = this.achar(id);
    const { participantes, pcs } = this.#fontes;
    return encontro && this.#doSistema().descrever({ ...encontro, pcs: pcs() }, participantes);
  }

  criar({ nome, anotacoes = [] }: NovoEncontro): ResultadoDaCriacao {
    if (!nome.trim()) return nomeObrigatorio;
    return this.#colecao.acrescentar((id) => ({
      id,
      nome: nome.trim(),
      anotacoes,
      inimigos: [],
      npcs: [],
      pcsDeFora: [],
      imagem: null,
    }));
  }

  alterar(id: string, mudanca: MudancaDeEncontro): Resultado {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    const nome = (mudanca.nome ?? achado.item.nome).trim();
    if (!nome) return nomeObrigatorio;
    return this.#colecao.trocar({
      ...achado.item,
      nome,
      anotacoes: mudanca.anotacoes ?? achado.item.anotacoes,
    });
  }

  /** Se o item pode entrar em um Encontro, ou em um Combate além dos PCs. */
  readonly aceita = (item: ItemParaLigar): boolean =>
    item.tipo === "inimigo" ||
    (item.tipo === "personagem" && this.#fontes.participantes.personagem(item.id)?.tipo === "npc");

  /** `item` é `null` quando não existe. */
  acrescentar(id: string, item: ItemParaLigar | null): Resultado {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    const encontro = achado.item;
    if (!item) return itemNaoEncontrado;
    if (!this.aceita(item)) return soInimigosENpcs;
    if (quemEstaEm(encontro).includes(item.id)) return sucesso;
    return this.#colecao.trocar(
      item.tipo === "inimigo"
        ? {
            ...encontro,
            inimigos: [
              ...encontro.inimigos,
              { inimigo: item.id, quantidade: 1, contaNoMultiplicador: true },
            ],
          }
        : {
            ...encontro,
            npcs: [...encontro.npcs, { npc: item.id, aliado: false, contaNoMultiplicador: true }],
          },
    );
  }

  /** Vale também para um item que não existe mais. */
  mudarQuemEsta(id: string, item: string, mudanca: MudancaNoEncontro): Resultado {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    const encontro = achado.item;
    const { quantidade, aliado, contaNoMultiplicador } = mudanca;
    if (encontro.inimigos.some(({ inimigo }) => inimigo === item)) {
      if (aliado !== undefined) return soNpcEAliado;
      if (quantidade !== undefined && !ehQuantidade(quantidade)) return quantidadeInvalida;
      const inimigos = encontro.inimigos.map((atual) =>
        atual.inimigo === item
          ? {
              ...atual,
              quantidade: quantidade ?? atual.quantidade,
              contaNoMultiplicador: contaNoMultiplicador ?? atual.contaNoMultiplicador,
            }
          : atual,
      );
      return this.#colecao.trocar({ ...encontro, inimigos });
    }
    if (!encontro.npcs.some(({ npc }) => npc === item)) return foraDoEncontro;
    if (quantidade !== undefined) return npcEUmSo;
    const npcs = encontro.npcs.map((atual) =>
      atual.npc === item
        ? {
            ...atual,
            aliado: aliado ?? atual.aliado,
            contaNoMultiplicador: contaNoMultiplicador ?? atual.contaNoMultiplicador,
          }
        : atual,
    );
    return this.#colecao.trocar({ ...encontro, npcs });
  }

  /** `pc` precisa existir e ser PC. */
  escolherPc(id: string, pc: string, participa: boolean): Resultado {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    if (this.#fontes.participantes.personagem(pc)?.tipo !== "pc") return pcNaoEncontrado;
    const outros = achado.item.pcsDeFora.filter((deFora) => deFora !== pc);
    return this.#colecao.trocar({
      ...achado.item,
      pcsDeFora: participa ? outros : [...outros, pc],
    });
  }

  /** Vale também para um item que não existe mais. */
  retirar(id: string, item: string): Resultado {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    const encontro = achado.item;
    return this.#colecao.trocar({
      ...encontro,
      inimigos: encontro.inimigos.filter(({ inimigo }) => inimigo !== item),
      npcs: encontro.npcs.filter(({ npc }) => npc !== item),
    });
  }
}

const nomeObrigatorio = falha("dados-invalidos", "Dê um nome ao Encontro.");
const soInimigosENpcs = falha(
  "dados-invalidos",
  "Só Inimigos e NPCs entram em um Encontro. Os PCs já aparecem nele, para você escolher quem participa.",
);
const foraDoEncontro = falha("item-nao-encontrado", "Este item não está mais no Encontro.");
const pcNaoEncontrado = falha("item-nao-encontrado", "Este PC não existe mais na Campanha.");
const npcEUmSo = falha("dados-invalidos", "Um NPC é um indivíduo: ele não tem quantidade no Encontro.");
const soNpcEAliado = falha("dados-invalidos", "Só um NPC pode ser aliado dos PCs.");
