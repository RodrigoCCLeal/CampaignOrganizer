import { Colecao, type Formato, type ItensGuardados } from "./colecao";
import type { MudancaNaFicha } from "./combate";
import type { FichaCompletaDescrita } from "./sistemas/dnd5e/descricao-da-ficha";
import {
  descansar,
  ninguemDescansa,
  type DescansoDescrito,
  type PedidoDeDescanso,
  type ResultadoDoDescanso,
} from "./descanso";
import type { FichaCompletaDoSistema, FontesDoResumoDaFicha } from "./definicao-de-sistema";
import { defesasDoInimigo, type Defesa } from "./dano";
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
import type { BibliotecaDaFicha } from "./sistemas/dnd5e/ficha-completa";
import type { FichasCompletas } from "./sistemas/dnd5e/fichas-completas";
import {
  descreverFichaSimples,
  desmontarFichaSimples,
  editarFichaSimples,
  fichaDoZero,
  resumirFichaSimples,
  type FichaSimples,
  type FichaSimplesDescrita,
} from "./ficha-simples";
import type { Rascunho } from "./formulario";
import type { Gravador } from "./gravador";
import { inventarioSemControle, inventarioVazio, semMoedas } from "./inventario";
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
  semFichaCompleta,
  sucesso,
  type Falha,
  type Resultado,
  type ResultadoDaCriacao,
} from "./resultado";
import type { DanoParaRolar, RolagemAchada } from "./rolagens";
import { danosDaFicha, rolagemDaFicha } from "./rolagens-da-ficha";
import { danosDoInimigo, rolagemDoInimigo, rolagensGerais } from "./rolagens-do-inimigo";
import { contem } from "./texto";
import type { TextoFormatado } from "./texto-formatado";
import { mudarGastos, type Gastos } from "./usos";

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

/** O que a tela mostra da Ficha em uso. */
export type FichaDescrita = FichaCompletaDescrita | FichaSimplesDescrita;

/** Copia um Inimigo da Biblioteca. */
export type CopiarInimigo = (
  id: string,
) => { readonly ok: true; readonly ficha: FichaSimples } | Falha;

/** O que as Fichas usam da Biblioteca. */
export interface BibliotecaDasFichas extends BibliotecaDaFicha {
  copiarInimigo: CopiarInimigo;
}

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

/**
 * O que o estado, os descansos e as rolagens usam da Ficha completa do D&D 5e, até também serem do
 * Sistema.
 */
type FichasEmUso = Pick<FichasCompletas, "emUso" | "comFicha" | "descrever">;

/** Os Personagens da Campanha aberta. */
export class Personagens implements GuardaDeInventarios {
  readonly arquivo = ARQUIVO_DOS_PERSONAGENS;
  readonly #colecao: Colecao<Personagem>;

  readonly #daFicha: () => FichaCompletaDoSistema;

  readonly #fontesDoResumo: () => FontesDoResumoDaFicha;

  readonly #biblioteca: BibliotecaDasFichas;

  readonly #completas: FichasEmUso;

  /** `daFicha` é a do Sistema da Campanha aberta. Nunca a guarde: ela muda com a Campanha. */
  constructor(
    portas: Portas,
    gravador: Gravador,
    citados: ItensCitados,
    daFicha: () => FichaCompletaDoSistema,
    fontesDoResumo: () => FontesDoResumoDaFicha,
    biblioteca: BibliotecaDasFichas,
    completas: FichasEmUso,
    aoMudar: () => void,
  ) {
    this.#daFicha = daFicha;
    this.#fontesDoResumo = fontesDoResumo;
    this.#biblioteca = biblioteca;
    this.#completas = completas;
    const formato: Formato<Personagem> = {
      ...formatoDosPersonagens(daFicha),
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

  ficha(id: string): FichaDescrita | null {
    const personagem = this.achar(id);
    if (!personagem) return null;
    const simples = fichaSimplesEmUso(personagem);
    return simples
      ? descreverFichaSimples(simples, personagem.inventario, this.#biblioteca)
      : this.#completas.descrever(personagem);
  }

  /** `null` se o Personagem não existir. */
  rolagem(id: string, chave: string): RolagemAchada | null {
    const personagem = this.achar(id);
    if (!personagem) return null;
    const { nome } = personagem;
    const simples = fichaSimplesEmUso(personagem);
    if (simples) return rolagemDoInimigo(simples.dados, nome, chave);
    const completa = this.#completas.descrever(personagem);
    return completa && rolagemDaFicha(completa, nome, chave);
  }

  /** Os danos que ele pode rolar. */
  danos(id: string): readonly DanoParaRolar[] {
    const ficha = this.#emUso(id);
    if (!ficha) return [];
    return ficha.tipo === "simples" ? danosDoInimigo(ficha.dados) : danosDaFicha(ficha);
  }

  defesas(id: string): DefesasConhecidas {
    const ficha = this.#emUso(id);
    if (!ficha) return { defesas: [], aviso: null };
    if (ficha.tipo === "simples") return { defesas: defesasDoInimigo(ficha.dados), aviso: null };
    const { defesas, defesasIncompletas } = ficha;
    return {
      defesas,
      aviso: defesasIncompletas
        ? "Falta na Biblioteca deste computador algo da Ficha: as defesas podem estar incompletas."
        : null,
    };
  }

  #emUso(
    id: string,
  ): FichaCompletaDescrita | { readonly tipo: "simples"; readonly dados: FichaSimples["dados"] } | null {
    const personagem = this.achar(id);
    if (!personagem) return null;
    const simples = fichaSimplesEmUso(personagem);
    if (simples) return { tipo: "simples", dados: simples.dados };
    return this.#completas.descrever(personagem);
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
      ? { ...resumirFichaSimples(simples), ...(paraRolar && { rolagens: rolagensGerais(simples.dados) }) }
      : this.#daFicha().resumir(personagem, this.#fontesDoResumo(), paraRolar);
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
      fichaCompleta: null,
      inventario: tipo === "pc" ? inventarioVazio : inventarioSemControle,
      ajusteDePrecos: 0,
      xp: null,
      imagem: null,
    }));
  }

  #fichaNova(inimigo: string | undefined): ReturnType<CopiarInimigo> {
    if (inimigo === undefined) return { ok: true, ficha: fichaDoZero };
    return inimigo === "" ? inimigoObrigatorio : this.#biblioteca.copiarInimigo(inimigo);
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
      inventario: { itens, moedas: tipo === "pc" ? (moedas ?? semMoedas) : moedas },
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

  localizarInventario(id: string): InventarioLocalizado | Falha {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    const { tipo, inventario, ajusteDePrecos, fichaCompleta } = achado.item;
    return {
      ok: true,
      inventario,
      ajusteDePrecos,
      tipo,
      guardadoDaLinha: (linha) => fichaCompleta && this.#daFicha().guardadoDaLinha(fichaCompleta, linha),
    };
  }

  /** O que a Ficha completa guarda de uma linha sai e volta com ela, mesmo que não seja a que está em uso. */
  substituirInventarios(novos: readonly InventarioNovo[]): Resultado {
    const { semLinha, comLinha } = this.#daFicha();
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
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    const simples = fichaSimplesEmUso(achado.item);
    const emUso = simples ? { ok: true as const, ficha: simples } : this.#completas.emUso(achado.item);
    if (!emUso.ok) return emUso;
    const { estado } = emUso.ficha;
    const pvMaximos = simples ? simples.dados.pv.media : (this.ficha(id)?.estado.pvMaximos ?? null);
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
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    const { item } = achado;
    const simples = fichaSimplesEmUso(item);
    if (simples) {
      if (gastos) return semFichaCompleta;
      const mudado = mudar(simples.estado, simples.dados.pv.media);
      if (!mudado.ok) return mudado;
      return this.#colecao.trocar({ ...item, fichaSimples: { ...simples, estado: mudado.estado } });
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
    return this.#colecao.trocar(this.#completas.comFicha(item, { ...ficha, estado: mudado.estado }));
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
      const item = this.achar(personagem);
      if (!item) {
        ficou("foi excluído");
        continue;
      }
      const simples = fichaSimplesEmUso(item);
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
    if (trocados.length > 0) this.#colecao.trocarSemAvisar(...trocados);
    return queFicaram;
  }

  /** O que `descansar` faria com o mesmo pedido. */
  preverDescanso(pedido: PedidoDeDescanso): ResultadoDoDescanso {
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
    return this.#colecao.trocar(...descansados.map(({ item }) => item));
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
      const achado = this.#colecao.localizar(id);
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
const semFichaSimples = falha("dados-invalidos", "Este Personagem não usa uma Ficha simples.");
const tipoObrigatorio = falha("dados-invalidos", "Escolha se o Personagem é PC ou NPC.");
