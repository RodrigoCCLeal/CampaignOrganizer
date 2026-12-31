import type { Evolucao } from "./campanha";
import { Colecao, type Formato, type ItensGuardados } from "./colecao";
import type { MudancaNaFicha } from "./combate";
import {
  descreverFichaCompleta,
  opcoesDaFicha,
  resumirFichaCompleta,
  type FichaCompletaDescrita,
  type OpcoesDaFicha,
} from "./descricao-da-ficha";
import {
  procurarMagias,
  type FiltroDeMagias,
  type MagiaParaAFicha,
} from "./descricao-das-magias";
import {
  descansar,
  ninguemDescansa,
  type DescansoDescrito,
  type PedidoDeDescanso,
  type ResultadoDoDescanso,
} from "./descanso";
import { defesasDoInimigo, type Defesa } from "./dano";
import type { Atributo } from "./dnd5e";
import { reabrirEquipamentoInicial, receberEquipamentoInicial } from "./equipamento-recebido";
import { numero, semRepetir } from "./escrita";
import { problemasDe } from "./esquema";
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
import {
  acharItens,
  comLinha,
  fichaEmBranco,
  guardadoDaLinha,
  mudarFichaCompleta,
  semLinha,
  type BibliotecaDaFicha,
  type FichaCompleta,
  type FichaGuardada,
  type FichaMudada,
  type MudancaDaFichaCompleta,
} from "./ficha-completa";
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
import {
  descreverDistribuicao,
  distribuirAtributo,
  type DistribuicaoDeAtributos,
  type MetodoDeDistribuicao,
} from "./metodos-de-atributos";
import { nomeDaCopia } from "./nome-da-copia";
import {
  ehTipoDePersonagem,
  fichaSimplesEmUso,
  formatoDosPersonagens,
  nomeDoTipoDePersonagem,
  type Personagem,
  type TipoDePersonagem,
} from "./personagem";
import type { Pasta, Portas } from "./portas";
import { conferirAjuste } from "./precos-de-venda";
import { falha, sucesso, type Falha, type Resultado, type ResultadoDaCriacao } from "./resultado";
import type { DanoParaRolar, RolagemAchada } from "./rolagens";
import { danosDaFicha, rolagemDaFicha } from "./rolagens-da-ficha";
import { danosDoInimigo, rolagemDoInimigo, rolagensGerais } from "./rolagens-do-inimigo";
import {
  subirDeNivel,
  type EscolhasDaSubida,
  type ResultadoDaPreviaDaSubida,
} from "./subida-de-nivel";
import { contem } from "./texto";
import type { TextoFormatado } from "./texto-formatado";
import { mudarGastos, type Gastos } from "./usos";
import {
  descreverXp,
  dividirXp,
  MAXIMO_DE_XP,
  regraDoXp,
  somarXp,
  xpDePartida,
  type MudancaDeXp,
  type MudancaPrevistaDeXp,
  type ResultadoDaDivisaoDeXp,
  type XpDescrito,
} from "./xp";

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

/** Os Personagens da Campanha aberta. */
export class Personagens implements GuardaDeInventarios {
  readonly arquivo = formatoDosPersonagens.arquivo;
  readonly #colecao: Colecao<Personagem>;

  readonly #biblioteca: BibliotecaDasFichas;

  readonly #ids: Portas["ids"];

  readonly #evolucao: () => Evolucao | null;

  constructor(
    portas: Portas,
    gravador: Gravador,
    citados: ItensCitados,
    biblioteca: BibliotecaDasFichas,
    evolucao: () => Evolucao | null,
    aoMudar: () => void,
  ) {
    this.#biblioteca = biblioteca;
    this.#evolucao = evolucao;
    this.#ids = portas.ids;
    const formato: Formato<Personagem> = {
      ...formatoDosPersonagens,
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
      : descreverFichaCompleta(
          comInventario(personagem),
          this.#biblioteca,
          personagem.fichaSimples !== null,
        );
  }

  /** `null` se o Personagem não existir. */
  rolagem(id: string, chave: string): RolagemAchada | null {
    const personagem = this.achar(id);
    if (!personagem) return null;
    const { nome } = personagem;
    const simples = fichaSimplesEmUso(personagem);
    if (simples) return rolagemDoInimigo(simples.dados, nome, chave);
    const completa = descreverFichaCompleta(comInventario(personagem), this.#biblioteca, false);
    return rolagemDaFicha(completa, nome, chave);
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
    return descreverFichaCompleta(comInventario(personagem), this.#biblioteca, false);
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
      : resumirFichaCompleta(comInventario(personagem), this.#biblioteca, paraRolar);
    const xp = this.xp(personagem.id);
    return {
      ...daFicha,
      dados: [
        { rotulo: "Tipo", valor: nomeDoTipoDePersonagem(tipo) },
        ...(xp ? [{ rotulo: "XP", valor: xp.escrito }] : []),
        ...(dados ?? []),
      ],
      imagem,
      ...(secoes && { secoes, tituloDoTexto: "Anotações" }),
      texto: anotacoes,
    };
  }

  /** `null` se o Personagem não usa a Ficha completa. */
  opcoesDaFichaCompleta(id: string): OpcoesDaFicha | null {
    const achado = this.#comFichaCompleta(id);
    return achado.ok ? opcoesDaFicha(achado.ficha, this.#biblioteca) : null;
  }

  /** `null` se o Personagem não usa a Ficha completa. */
  distribuicaoDeAtributos(id: string, metodo: MetodoDeDistribuicao): DistribuicaoDeAtributos | null {
    const achado = this.#comFichaCompleta(id);
    return achado.ok ? descreverDistribuicao(achado.ficha, metodo) : null;
  }

  procurarMagias(id: string, filtro: FiltroDeMagias): readonly MagiaParaAFicha[] {
    const achado = this.#comFichaCompleta(id);
    return achado.ok ? procurarMagias(achado.ficha, filtro, this.#biblioteca) : [];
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

  alterarFichaCompleta(id: string, mudanca: MudancaDaFichaCompleta): Resultado {
    return this.#mudarFichaCompleta(id, (ficha) => mudarFichaCompleta(ficha, mudanca, this.#biblioteca));
  }

  distribuirAtributo(
    id: string,
    metodo: MetodoDeDistribuicao,
    atributo: Atributo,
    valor: number | null,
  ): Resultado {
    return this.#mudarFichaCompleta(id, (ficha) => distribuirAtributo(ficha, metodo, atributo, valor));
  }

  receberEquipamentoInicial(
    id: string,
    origem: string,
    opcoes: readonly (number | null)[] | null,
  ): Resultado {
    const biblioteca = this.#biblioteca;
    return this.#mudarFichaCompleta(id, (ficha) =>
      receberEquipamentoInicial(ficha, origem, opcoes, acharItens(ficha, biblioteca), biblioteca, () =>
        this.#ids.novo(),
      ),
    );
  }

  reabrirEquipamentoInicial(id: string, origem: string): Resultado {
    return this.#mudarFichaCompleta(id, (ficha) => reabrirEquipamentoInicial(ficha, origem));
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
      guardadoDaLinha: (linha) => fichaCompleta && guardadoDaLinha(fichaCompleta, linha),
    };
  }

  /** O que a Ficha completa guarda de uma linha sai e volta com ela, mesmo que não seja a que está em uso. */
  substituirInventarios(novos: readonly InventarioNovo[]): Resultado {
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

  #mudarFichaCompleta(
    id: string,
    mudar: (ficha: FichaCompleta) => FichaMudada,
  ): Resultado {
    const achado = this.#comFichaCompleta(id);
    if (!achado.ok) return achado;
    const mudada = mudar(achado.ficha);
    if (!mudada.ok) return mudada;
    const { inventario, ...fichaCompleta } = mudada.ficha;
    return this.#colecao.trocar({ ...achado.item, inventario, fichaCompleta });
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
    const { estado } = simples ?? fichaGuardadaDe(achado.item);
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
    const completa = fichaGuardadaDe(item);
    const { pv, usos } = descreverFichaCompleta(comInventario(item), this.#biblioteca, false);
    const gastou = mudarGastos(completa.estado.gastos, gastos ?? {}, usos);
    if (!gastou.ok) return gastou;
    const mudado = mudar({ ...completa.estado, gastos: gastou.gastos }, pv.valor);
    if (!mudado.ok) return mudado;
    return this.#colecao.trocar({ ...item, fichaCompleta: { ...completa, estado: mudado.estado } });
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
      if (ficha !== (simples ? "simples" : "completa")) {
        ficou("passou a usar outra Ficha");
        continue;
      }
      const emUso = simples ?? fichaGuardadaDe(item);
      const { estado, ficaram } = trocarEstado(emUso.estado, troca);
      const campo = simples ? "fichaSimples" : "fichaCompleta";
      trocados.push({ ...item, [campo]: { ...emUso, estado } });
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
      const achado = this.#comFichaCompleta(id);
      if (!achado.ok) return achado;
      const { item, ficha } = achado;
      const { nome } = item;
      const descrita = descreverFichaCompleta(ficha, this.#biblioteca, false);
      const valores = dadosDeVida[id] ?? [];
      const descansado = descansar(nome, ficha.estado, descrita, { tipo, valores });
      if (!descansado.ok) return descansado;
      descansos.push({
        item: {
          ...item,
          fichaCompleta: { ...fichaGuardadaDe(item), estado: descansado.estado },
        },
        descricao: { id, nome, ...descansado.descricao },
      });
    }
    return { ok: true, descansos };
  }

  /** O que `subirDeNivel` faria com as mesmas escolhas. */
  preverSubidaDeNivel(id: string, escolhas?: EscolhasDaSubida): ResultadoDaPreviaDaSubida {
    const achado = this.#comFichaCompleta(id);
    if (!achado.ok) return achado;
    const calculada = subirDeNivel(achado.ficha, escolhas, this.#biblioteca);
    return calculada.ok ? { ok: true, subida: calculada.subida } : calculada;
  }

  subirDeNivel(id: string, escolhas?: EscolhasDaSubida): Resultado {
    return this.#mudarFichaCompleta(id, (ficha) => subirDeNivel(ficha, escolhas, this.#biblioteca));
  }

  /** `null` se ele não existir ou não evoluir por XP. */
  xp(id: string): XpDescrito | null {
    const achado = this.#comXp(id);
    return achado.ok ? descreverXp(achado.item.xp, nivelDe(achado.item)) : null;
  }

  /** Para o que usa XP: só os PCs, e só em uma Campanha que evolui assim. */
  #comXp(id: string): { readonly ok: true; readonly item: Personagem } | Falha {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    if (this.#evolucao() === "marco") return porMarco;
    const { tipo, nome } = achado.item;
    if (tipo !== "pc") return falha("dados-invalidos", `Só um PC recebe XP, e ${nome} é NPC.`);
    return achado;
  }

  /** O total, no lugar do que houver. */
  definirXp(id: string, xp: number | null): Resultado {
    const achado = this.#comXp(id);
    if (!achado.ok) return achado;
    if (xp !== null && problemasDe(regraDoXp, xp).length > 0) return xpInvalido;
    return this.#colecao.trocar({ ...achado.item, xp });
  }

  /**
   * O que cada um ganha, pelo identificador dele. Valem todos ou nenhum. `antes` é o que fazer
   * primeiro, só se todos puderem receber.
   */
  darXp(valores: Readonly<Record<string, number>>, antes: () => void = () => undefined): Resultado {
    const somados = this.#somarXp(valores);
    if (!somados.ok) return somados;
    antes();
    return this.#colecao.trocar(...somados.itens);
  }

  /** O que `darXp` faria com o total dividido por igual entre eles. */
  dividirXp(total: number, entre: readonly string[]): ResultadoDaDivisaoDeXp {
    const pcs = semRepetir(entre);
    if (pcs.length === 0) return ninguemRecebe;
    if (!Number.isInteger(total) || total < 1) return totalInvalido;
    const { cada, sobra } = dividirXp(total, pcs.length);
    if (cada === 0) return poucoXp;
    const valores = Object.fromEntries(pcs.map((id) => [id, cada]));
    const somados = this.#somarXp(valores);
    if (!somados.ok) return somados;
    return { ok: true, cada, sobra, valores, mudancas: somados.itens.map((item) => this.#compararXp(item)) };
  }

  /** O que `darXp` faria com um só. */
  preverXp(id: string, valor: number): MudancaPrevistaDeXp | Falha {
    const somados = this.#somarXp({ [id]: valor });
    return somados.ok ? { ok: true, ...this.#compararXp(somados.itens[0]!) } : somados;
  }

  /** Do que está guardado para `item`. */
  #compararXp(item: Personagem): MudancaDeXp {
    const { id, nome, xp } = item;
    const nivel = nivelDe(item);
    return {
      id,
      nome,
      antes: xpDePartida(this.achar(id)!.xp, nivel),
      depois: xpDePartida(xp, nivel),
      aviso: descreverXp(xp, nivel).aviso,
    };
  }

  /** Cada um como fica, sem gravar nada. */
  #somarXp(
    valores: Readonly<Record<string, number>>,
  ): { readonly ok: true; readonly itens: readonly Personagem[] } | Falha {
    const itens: Personagem[] = [];
    for (const [id, valor] of Object.entries(valores)) {
      const achado = this.#comXp(id);
      if (!achado.ok) return achado;
      const { nome, xp } = achado.item;
      const somado = somarXp(nome, xp, nivelDe(achado.item), valor);
      if (!somado.ok) return somado;
      itens.push({ ...achado.item, xp: somado.xp });
    }
    return itens.length > 0 ? { ok: true, itens } : ninguemRecebe;
  }

  /** Para as ações que mudam a Ficha completa, que precisa ser a que está em uso. */
  #comFichaCompleta(
    id: string,
  ): { readonly ok: true; readonly item: Personagem; readonly ficha: FichaCompleta } | Falha {
    const achado = this.#colecao.localizar(id);
    if (!achado.ok) return achado;
    const { item } = achado;
    if (fichaSimplesEmUso(item)) return semFichaCompleta;
    return { ok: true, item, ficha: comInventario(item) };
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

function fichaGuardadaDe({ fichaCompleta }: Personagem): FichaGuardada {
  return fichaCompleta ?? fichaEmBranco;
}

/** A Ficha completa como as contas a usam. */
function comInventario(personagem: Personagem): FichaCompleta {
  return { ...fichaGuardadaDe(personagem), inventario: personagem.inventario };
}

function nivelDe({ fichaCompleta }: Personagem): number | null {
  return fichaCompleta?.nivel ?? null;
}

function ehLojista({ tipo, inventario }: Personagem): boolean {
  return tipo === "npc" && inventario.itens.some(({ venda }) => venda);
}

const porMarco = falha("dados-invalidos", "Esta Campanha evolui por marco, sem XP.");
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
const xpInvalido = falha(
  "dados-invalidos",
  `O XP deve ser um número inteiro de 0 a ${numero.format(MAXIMO_DE_XP)}.`,
);
const totalInvalido = falha("dados-invalidos", "O XP a dividir deve ser um número inteiro, de pelo menos 1.");
const poucoXp = falha("dados-invalidos", "Não dá nem 1 de XP para cada um.");
const ninguemRecebe = falha("dados-invalidos", "Escolha quem recebe o XP.");
const semFichaCompleta = falha("dados-invalidos", "Este Personagem não usa uma Ficha completa.");
const semFichaSimples = falha("dados-invalidos", "Este Personagem não usa uma Ficha simples.");
const tipoObrigatorio = falha("dados-invalidos", "Escolha se o Personagem é PC ou NPC.");
