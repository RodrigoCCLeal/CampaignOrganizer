/**
 * O que o Mestre faz e vê na Ficha em uso do D&D 5e, completa ou simples: o que a tela mostra, o estado
 * (PV, condições e o que foi gasto), dano, cura e descansos.
 */
import type { MudancaNaFicha } from "../../combate";
import type { Personagem } from "../../personagem";
import type { Personagens } from "../../personagens";
import { falha, semFichaCompleta, type Falha, type Resultado } from "../../resultado";
import { condicoesDescritas, type CondicaoDescrita } from "./condicoes";
import { defesasDoInimigo, type Defesa } from "./dano";
import {
  descansar,
  ninguemDescansa,
  type DescansoDescrito,
  type PedidoDeDescanso,
  type ResultadoDoDescanso,
} from "./descanso";
import type { FichaCompletaDescrita } from "./descricao-da-ficha";
import {
  compararEstados,
  descreverEstado,
  mudarEstado,
  receberCura,
  receberDano,
  trocarEstado,
  type EstadoAtual,
  type EstadoDescrito,
  type MudancaDoEstado,
  type MudarEstado,
} from "./estado-atual";
import type { FichaSimplesDescrita } from "./ficha-simples";
import type { FichasCompletas } from "./fichas-completas";
import type { FichasSimples } from "./fichas-simples";
import { mudarGastos, type Gastos } from "./usos";

/** O que a tela mostra da Ficha em uso. */
export type FichaDescrita = FichaCompletaDescrita | FichaSimplesDescrita;

/** Uma Ficha que não mudou, ao menos em parte, e por quê. */
export interface FichaQueFicou {
  readonly personagem: string;
  /** Para depois do nome dele: "foi excluído". */
  readonly motivo: string;
}

/** O que uma mudança no estado de uma Ficha faria. */
export interface MudancaPrevistaNaFicha {
  readonly ok: true;
  /** Como o estado está agora. */
  readonly atual: EstadoDescrito;
  /** `null` se nada mudaria. */
  readonly mudanca: MudancaNaFicha | null;
}

/** O que protege alguém de dano. */
export interface DefesasConhecidas {
  readonly defesas: readonly Defesa[];
  /** Por que podem faltar algumas; `null` se estão todas. */
  readonly aviso: string | null;
}

export interface AcoesDaFichaEmUso {
  /** PV atuais, PV temporários, condições e nível de exaustão da Ficha em uso. Só o que for dado muda. */
  alterarEstado(id: string, mudanca: MudancaDoEstado): Resultado;
  /** Tira o `dano`, já com resistências e metades, dos PV temporários e, depois, dos atuais. */
  receberDano(id: string, dano: number): Resultado;
  /** Soma a `cura` aos PV atuais, até o máximo. Os temporários não mudam. */
  receberCura(id: string, cura: number): Resultado;
  /**
   * Aplica o descanso a todos os do pedido de uma vez, ou a nenhum se algo estiver errado. Quem tem um
   * impedimento fica como estava. Antes, mostre `consultas.descanso` ao Mestre.
   */
  descansar(pedido: PedidoDeDescanso): Resultado;
}

export interface ConsultasDaFichaEmUso {
  /** A Ficha em uso, pronta para a tela; `null` se o Personagem não existir. */
  ficha(id: string): FichaDescrita | null;
  /** Todas as que podem ser marcadas em uma Ficha, com o texto de cada uma. */
  condicoes(): readonly CondicaoDescrita[];
  /** O que `acoes.descansar` faria com o mesmo pedido, na ordem dele, sem mudar nada. */
  descanso(pedido: PedidoDeDescanso): ResultadoDoDescanso;
}

/** Onde os Personagens da Campanha aberta estão. */
type GuardaDosPersonagens = Pick<Personagens, "achar" | "localizar" | "trocar" | "trocarSemAvisar">;

export class FichasEmUso implements AcoesDaFichaEmUso, ConsultasDaFichaEmUso {
  readonly #personagens: GuardaDosPersonagens;
  readonly #completas: FichasCompletas;
  readonly #simples: FichasSimples;

  constructor(personagens: GuardaDosPersonagens, completas: FichasCompletas, simples: FichasSimples) {
    this.#personagens = personagens;
    this.#completas = completas;
    this.#simples = simples;
  }

  ficha(id: string): FichaDescrita | null {
    const personagem = this.#personagens.achar(id);
    return personagem && (this.#simples.descrever(personagem) ?? this.#completas.descrever(personagem));
  }

  condicoes(): readonly CondicaoDescrita[] {
    return condicoesDescritas;
  }

  /** O que protege de dano quem usa a Ficha. */
  defesas(id: string): DefesasConhecidas {
    const personagem = this.#personagens.achar(id);
    const simples = personagem && this.#simples.emUso(personagem);
    if (simples) return { defesas: defesasDoInimigo(simples.dados), aviso: null };
    const completa = personagem && this.#completas.descrever(personagem);
    if (!completa) return { defesas: [], aviso: null };
    const { defesas, defesasIncompletas } = completa;
    return {
      defesas,
      aviso: defesasIncompletas
        ? "Falta na Biblioteca deste computador algo da Ficha: as defesas podem estar incompletas."
        : null,
    };
  }

  alterarEstado(id: string, { gastos, ...mudanca }: MudancaDoEstado): Resultado {
    return this.#mudarEstado(id, (estado, pvMaximos) => mudarEstado(estado, pvMaximos, mudanca), gastos);
  }

  receberDano(id: string, dano: number): Resultado {
    return this.#mudarEstado(id, (estado, pvMaximos) => receberDano(estado, pvMaximos, dano));
  }

  receberCura(id: string, cura: number): Resultado {
    return this.#mudarEstado(id, (estado, pvMaximos) => receberCura(estado, pvMaximos, cura));
  }

  /** O que `mudar` faria no estado da Ficha em uso, sem gravar nada: quem grava é `trocarEstados`. */
  preverMudanca(id: string, mudar: MudarEstado): MudancaPrevistaNaFicha | Falha {
    const achado = this.#personagens.localizar(id);
    if (!achado.ok) return achado;
    const simples = this.#simples.emUso(achado.item);
    const emUso = simples ? { ok: true as const, ficha: simples } : this.#completas.emUso(achado.item);
    if (!emUso.ok) return emUso;
    const { estado } = emUso.ficha;
    const pvMaximos = simples
      ? simples.dados.pv.media
      : (this.#completas.descrever(achado.item)?.estado.pvMaximos ?? null);
    const mudado = mudar<EstadoAtual>(estado, pvMaximos);
    if (!mudado.ok) return mudado;
    const troca = compararEstados(estado, mudado.estado);
    return {
      ok: true,
      atual: descreverEstado(estado, pvMaximos),
      mudanca: troca && { personagem: id, ficha: simples ? "simples" : "completa", ...troca },
    };
  }

  /** O da Ficha em uso, simples ou completa. */
  #mudarEstado(id: string, mudar: MudarEstado, gastos?: Gastos): Resultado {
    const achado = this.#personagens.localizar(id);
    if (!achado.ok) return achado;
    const { item } = achado;
    const simples = this.#simples.emUso(item);
    if (simples) {
      if (gastos) return semFichaCompleta;
      const mudado = mudar(simples.estado, simples.dados.pv.media);
      if (!mudado.ok) return mudado;
      return this.#personagens.trocar({ ...item, fichaSimples: { ...simples, estado: mudado.estado } });
    }
    const emUso = this.#completas.emUso(item);
    const descrita = this.#completas.descrever(item);
    if (!emUso.ok || !descrita) return semFichaCompleta;
    const { ficha } = emUso;
    const { pv, usos } = descrita;
    const gastou = mudarGastos(ficha.estado.gastos, gastos ?? {}, usos);
    if (!gastou.ok) return gastou;
    const mudado = mudar({ ...ficha.estado, gastos: gastou.gastos }, pv.valor);
    if (!mudado.ok) return mudado;
    return this.#personagens.trocar(this.#completas.comFicha(item, { ...ficha, estado: mudado.estado }));
  }

  /**
   * Leva as Fichas, todas de uma vez, a como ficaram `depois` de uma ação do Combate ou a como
   * eram `antes` dela. O que não está como a ação deixou ou encontrou não muda.
   */
  trocarEstados(mudancas: readonly MudancaNaFicha[], para: "antes" | "depois"): readonly FichaQueFicou[] {
    const trocados: Personagem[] = [];
    const queFicaram: FichaQueFicou[] = [];
    for (const { personagem, ficha, antes, depois } of mudancas) {
      const troca = para === "antes" ? { de: depois, para: antes } : { de: antes, para: depois };
      const ficou = (motivo: string) => queFicaram.push({ personagem, motivo });
      const item = this.#personagens.achar(personagem);
      if (!item) {
        ficou("foi excluído");
        continue;
      }
      const simples = this.#simples.emUso(item);
      const completa = this.#completas.emUso(item);
      let ficaram: readonly string[];
      if (ficha === "simples" && simples) {
        const trocado = trocarEstado(simples.estado, troca);
        trocados.push({ ...item, fichaSimples: { ...simples, estado: trocado.estado } });
        ficaram = trocado.ficaram;
      } else if (ficha === "completa" && completa.ok) {
        const trocado = trocarEstado(completa.ficha.estado, troca);
        trocados.push(this.#completas.comFicha(item, { ...completa.ficha, estado: trocado.estado }));
        ficaram = trocado.ficaram;
      } else {
        ficou("passou a usar outra Ficha");
        continue;
      }
      if (ficaram.length > 0) {
        ficou(`ficou como está o que mudou depois dela (${ficaram.join(", ")})`);
      }
    }
    if (trocados.length > 0) this.#personagens.trocarSemAvisar(...trocados);
    return queFicaram;
  }

  descanso(pedido: PedidoDeDescanso): ResultadoDoDescanso {
    const calculado = this.#calcularDescanso(pedido);
    if (!calculado.ok) return calculado;
    return { ok: true, descansos: calculado.descansos.map(({ descricao }) => descricao) };
  }

  /** Quem está impedido fica como estava; se todos estão, a ação é recusada. */
  descansar(pedido: PedidoDeDescanso): Resultado {
    const calculado = this.#calcularDescanso(pedido);
    if (!calculado.ok) return calculado;
    const { descansos } = calculado;
    const descansados = descansos.filter(({ descricao }) => descricao.impedimento === null);
    if (descansados.length === 0) {
      const motivos = descansos.map(({ descricao: { nome, impedimento } }) => `${nome}: ${impedimento}`);
      return falha("dados-invalidos", motivos.join(" "));
    }
    return this.#personagens.trocar(...descansados.map(({ item }) => item));
  }

  /** Cada um como fica depois do descanso, sem gravar nada. */
  #calcularDescanso({ tipo, de, dadosDeVida = {} }: PedidoDeDescanso):
    | {
        readonly ok: true;
        readonly descansos: readonly { readonly item: Personagem; readonly descricao: DescansoDescrito }[];
      }
    | Falha {
    if (de.length === 0) return ninguemDescansa;
    const descansos = [];
    for (const id of new Set(de)) {
      const achado = this.#personagens.localizar(id);
      if (!achado.ok) return achado;
      const { item } = achado;
      const { nome } = item;
      const emUso = this.#completas.emUso(item);
      const descrita = this.#completas.descrever(item);
      if (!emUso.ok || !descrita) return semFichaCompleta;
      const { ficha } = emUso;
      const valores = dadosDeVida[id] ?? [];
      const descansado = descansar(nome, ficha.estado, descrita, { tipo, valores });
      if (!descansado.ok) return descansado;
      descansos.push({
        item: this.#completas.comFicha(item, { ...ficha, estado: descansado.estado }),
        descricao: { id, nome, ...descansado.descricao },
      });
    }
    return { ok: true, descansos };
  }
}
