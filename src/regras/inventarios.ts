import { basesDoInventario, type BasesDoInventario } from "./descricao-do-inventario";
import {
  prepararCompra,
  type Compra,
  type CompraPreparada,
  type PreviaDaCompra,
  type ValoresDasLinhas,
} from "./compra";
import type { BibliotecaDaFicha, GuardadoDaLinha } from "./ficha-completa";
import type { Gravador } from "./gravador";
import {
  acrescentarAoInventario,
  inventarioVazio,
  mudarMoedas,
  mudarNoInventario,
  retirarDoInventario,
  type Inventario,
  type InventarioMudado,
  type Moedas,
  type MudancaNoInventario,
  type NovoItemDoInventario,
} from "./inventario";
import { INVENTARIO_DO_GRUPO } from "./inventario-do-grupo";
import { precosDeVenda, precosNaBiblioteca, type PrecosDeVenda, type PrecosNaBiblioteca } from "./precos-de-venda";
import type { TipoDePersonagem } from "./personagem";
import type { Pasta, Portas } from "./portas";
import {
  falha,
  nenhumaCampanhaAberta,
  sucesso,
  type Falha,
  type Resultado,
  type ResultadoDaCriacao,
} from "./resultado";
import {
  transferir,
  tudoDe,
  type ApoioDaTransferencia,
  type InventariosTransferidos,
  type OQuePassa,
  type Transferencia,
} from "./transferencia";
import { valoresSugeridos, type VendaALojista } from "./venda";

export interface InventarioLocalizado {
  readonly ok: true;
  readonly inventario: Inventario;
  /** O geral de quem vende, em percentual. */
  readonly ajusteDePrecos: number;
  /** De quem é. Só um NPC pode ter dinheiro não controlado. */
  readonly tipo: TipoDePersonagem | "grupo";
  /** As escolhas e os Valores fixados desta linha; `null` se não há. */
  readonly guardadoDaLinha: (linha: string) => GuardadoDaLinha | null;
}

export interface InventarioNovo {
  readonly id: string;
  readonly inventario: Inventario;
  /** O que a Ficha completa guardava das linhas que voltam a ele. */
  readonly voltam?: readonly GuardadoDaLinha[];
}

/** Quem tem Inventários e os grava, todos em um só arquivo: os Personagens ou o grupo. */
export interface GuardaDeInventarios {
  readonly arquivo: string;
  localizarInventario(id: string): InventarioLocalizado | Falha;
  /** Todos de uma vez, em uma só gravação. */
  substituirInventarios(novos: readonly InventarioNovo[]): Resultado;
}

/** Entre quem foi uma Transferência: o `id` de um Personagem ou `INVENTARIO_DO_GRUPO`. */
export type TransferenciaADesfazer = Pick<Transferencia, "de" | "para">;

/** O que basta para desfazer uma Transferência, só na memória. */
interface Registro {
  /** De `CampanhaAberta.abertura`: em outra, nada do que está aqui vale. */
  readonly abertura: number;
  readonly transferencia: TransferenciaADesfazer;
  /** Os Inventários que mudaram. Quem recebe itens de volta vem antes. */
  readonly mudados: readonly MudancaRegistrada[];
}

interface MudancaRegistrada {
  readonly era: InventarioNovo;
  readonly ficou: Inventario;
}

/** O que se faz com um Inventário, igual no de um Personagem e no do grupo. */
export class Inventarios {
  readonly #ids: Portas["ids"];
  readonly #gravador: Gravador;
  /** A da Campanha aberta. */
  readonly #pasta: () => Pasta | null;
  readonly #abertura: () => number;
  readonly #biblioteca: BibliotecaDaFicha;
  readonly #personagens: GuardaDeInventarios;
  readonly #grupo: GuardaDeInventarios;
  /** Só a última pode ser desfeita. Continua aqui depois de não valer mais, para dizer por quê. */
  #ultima: Registro | null = null;

  constructor(
    { ids }: Portas,
    gravador: Gravador,
    pasta: () => Pasta | null,
    abertura: () => number,
    biblioteca: BibliotecaDaFicha,
    personagens: GuardaDeInventarios,
    grupo: GuardaDeInventarios,
  ) {
    this.#ids = ids;
    this.#gravador = gravador;
    this.#pasta = pasta;
    this.#abertura = abertura;
    this.#biblioteca = biblioteca;
    this.#personagens = personagens;
    this.#grupo = grupo;
  }

  /** O que cada linha pode ser. */
  bases(id: string): BasesDoInventario {
    const achado = this.#guardaDe(id).localizarInventario(id);
    return achado.ok ? basesDoInventario(achado.inventario, this.#biblioteca) : {};
  }

  precosDeVenda(id: string): PrecosDeVenda {
    const achado = this.#guardaDe(id).localizarInventario(id);
    return achado.ok ? precosDeVenda(achado.inventario, achado.ajusteDePrecos, this.#biblioteca) : {};
  }

  precosNaBiblioteca(id: string): PrecosNaBiblioteca {
    const achado = this.#guardaDe(id).localizarInventario(id);
    return achado.ok ? precosNaBiblioteca(achado.inventario, this.#biblioteca) : {};
  }

  tudoParaTransferir(id: string): Required<OQuePassa> {
    const achado = this.#guardaDe(id).localizarInventario(id);
    return tudoDe(achado.ok ? achado.inventario : inventarioVazio);
  }

  /** O `id` da criação é o da linha. */
  acrescentar(id: string, novo: NovoItemDoInventario): ResultadoDaCriacao {
    const linha = this.#ids.novo();
    const mudanca = this.#mudar(id, (inventario) =>
      acrescentarAoInventario(inventario, novo, linha, this.#biblioteca),
    );
    return mudanca.ok ? { ok: true, id: linha } : mudanca;
  }

  alterar(id: string, linha: string, mudanca: MudancaNoInventario): Resultado {
    if (id === INVENTARIO_DO_GRUPO) {
      if (mudanca.equipado || mudanca.sintonizado) return soDePersonagem;
      if (mudanca.aVenda) return soPersonagemVende;
    }
    return this.#mudar(id, (inventario) => mudarNoInventario(inventario, linha, mudanca, this.#biblioteca));
  }

  retirar(id: string, linha: string): Resultado {
    return this.#mudar(id, (inventario) => retirarDoInventario(inventario, linha));
  }

  /** Com `null`, o dinheiro deixa de ser controlado. */
  alterarMoedas(id: string, mudanca: Partial<Moedas> | null): Resultado {
    return this.#mudar(id, (inventario, { tipo }) => {
      if (mudanca) return mudarMoedas(inventario, mudanca);
      return tipo === "npc" ? { ok: true, inventario: { ...inventario, moedas: null } } : sempreControlado;
    });
  }

  /** Vale inteira ou não vale: uma recusa não muda nenhum dos dois. */
  transferir({ de, para, ...passa }: Transferencia): Resultado {
    return this.#passar(de, para, (origem, destino) =>
      transferir(origem.inventario, destino.inventario, passa, this.#apoio(destino)),
    );
  }

  /** Uma Transferência com pagamento: vale inteira ou não vale, e se desfaz do mesmo jeito. */
  comprar(compra: Compra): Resultado {
    return this.#passar(
      compra.de,
      compra.para,
      (origem, destino) => this.#prepararCompra(compra, origem, destino).mudados,
    );
  }

  previaDaCompra(compra: Compra): PreviaDaCompra {
    const { origem, destino } = this.#localizarOsDois(compra.de, compra.para);
    return this.#prepararCompra(compra, origem, destino).previa;
  }

  #prepararCompra(
    compra: Compra,
    origem: InventarioLocalizado | Falha,
    destino: InventarioLocalizado | Falha,
  ): CompraPreparada {
    const precos = origem.ok ? precosDeVenda(origem.inventario, origem.ajusteDePrecos, this.#biblioteca) : {};
    const valores = Object.entries(precos).map(([linha, { valor }]): [string, number | null] => [
      linha,
      valor === null ? null : valor * (compra.linhas[linha] ?? 0),
    ]);
    return this.#preparar(compra, origem, destino, Object.fromEntries(valores), "comprar");
  }

  /** Uma compra com a sugestão de valor do livro, seja o item À venda ou não. */
  vender(venda: VendaALojista): Resultado {
    return this.#passar(
      venda.de,
      venda.para,
      (origem, destino) => this.#prepararVenda(venda, origem, destino).mudados,
    );
  }

  previaDaVenda(venda: VendaALojista): PreviaDaCompra {
    const { origem, destino } = this.#localizarOsDois(venda.de, venda.para);
    return this.#prepararVenda(venda, origem, destino).previa;
  }

  #prepararVenda(
    venda: VendaALojista,
    origem: InventarioLocalizado | Falha,
    destino: InventarioLocalizado | Falha,
  ): CompraPreparada {
    const valores = origem.ok ? valoresSugeridos(origem.inventario, venda.linhas, this.#biblioteca) : {};
    const quemVende = origem.ok && origem.tipo === "npc" ? npcNaoVende : origem;
    const quemCompra = destino.ok && destino.tipo !== "npc" ? soNpcCompra : destino;
    return this.#preparar(venda, quemVende, quemCompra, valores, "vender");
  }

  #preparar(
    compra: Compra,
    origem: InventarioLocalizado | Falha,
    destino: InventarioLocalizado | Falha,
    valores: ValoresDasLinhas,
    verbo: "comprar" | "vender",
  ): CompraPreparada {
    const deQuemVende = origem.ok ? origem.inventario : inventarioVazio;
    const deQuemCompra = origem.ok ? destino : origem;
    return prepararCompra(compra, deQuemVende, valores, deQuemCompra, this.#apoio(destino), verbo);
  }

  #apoio(destino: InventarioLocalizado | Falha): ApoioDaTransferencia {
    return {
      citada: (linha) => destino.ok && destino.guardadoDaLinha(linha) !== null,
      biblioteca: this.#biblioteca,
      novoId: () => this.#ids.novo(),
    };
  }

  #localizarOsDois(de: string, para: string) {
    return {
      origem: this.#guardaDe(de).localizarInventario(de),
      destino: de === para ? mesmoInventario : this.#guardaDe(para).localizarInventario(para),
    };
  }

  /** O que uma Transferência de qualquer tipo muda nos dois, com o registro para a desfazer. */
  #passar(
    de: string,
    para: string,
    mudar: (origem: InventarioLocalizado, destino: InventarioLocalizado) => InventariosTransferidos,
  ): Resultado {
    const { origem, destino } = this.#localizarOsDois(de, para);
    if (!origem.ok) return origem;
    if (!destino.ok) return destino;
    const mudados = mudar(origem, destino);
    if (!mudados.ok) return mudados;
    const recebeu = { id: para, inventario: mudados.destino };
    const deu = { id: de, inventario: mudados.origem };
    this.#ultima = {
      abertura: this.#abertura(),
      transferencia: { de, para },
      mudados: [comoEra(origem, deu), comoEra(destino, recebeu)],
    };
    return this.#substituir([recebeu, deu]);
  }

  /** `null` se não há o que desfazer ou se já não dá. */
  aDesfazer(): TransferenciaADesfazer | null {
    const achada = this.#conferirUltima();
    return achada.ok ? achada.ultima.transferencia : null;
  }

  /** Nem ela nem a anterior podem ser desfeitas depois. */
  desfazer(): Resultado {
    const achada = this.#conferirUltima();
    if (!achada.ok) return achada;
    this.#ultima = null;
    return this.#substituir(achada.ultima.mudados.map(({ era }) => era));
  }

  #conferirUltima(): { readonly ok: true; readonly ultima: Registro } | Falha {
    if (!this.#pasta()) return nenhumaCampanhaAberta;
    const ultima = this.#ultima;
    if (ultima?.abertura !== this.#abertura()) return nadaADesfazer;
    for (const { era, ficou } of ultima.mudados) {
      const agora = this.#guardaDe(era.id).localizarInventario(era.id);
      if (!agora.ok) return foiExcluido;
      if (JSON.stringify(agora.inventario) !== JSON.stringify(ficou)) return mudouDepois;
      // Uma escolha ou um Valor fixado depois, em uma linha que vai sair, sairia com ela.
      const vaoSair = linhasSoDe(ficou, era.inventario);
      if (vaoSair.some((linha) => agora.guardadoDaLinha(linha) !== null)) return ganhouEscolha;
    }
    return { ok: true, ultima };
  }

  /**
   * Quem recebe os itens vem antes de quem os deu, mesmo que este receba o dinheiro de uma compra: se o
   * app cair entre as gravações de dois arquivos, eles ficam nos dois Inventários, o que se vê e se
   * corrige. Ao contrário, não estariam em nenhum.
   */
  #substituir(novos: readonly InventarioNovo[]): Resultado {
    const pasta = this.#pasta();
    let anterior: GuardaDeInventarios | null = null;
    for (const guarda of new Set(novos.map(({ id }) => this.#guardaDe(id)))) {
      if (pasta && anterior) this.#gravador.ordenar(pasta, anterior.arquivo, guarda.arquivo);
      const resultado = guarda.substituirInventarios(novos.filter(({ id }) => this.#guardaDe(id) === guarda));
      if (!resultado.ok) return resultado;
      anterior = guarda;
    }
    return sucesso;
  }

  #guardaDe(id: string): GuardaDeInventarios {
    return id === INVENTARIO_DO_GRUPO ? this.#grupo : this.#personagens;
  }

  #mudar(
    id: string,
    mudar: (inventario: Inventario, localizado: InventarioLocalizado) => InventarioMudado,
  ): Resultado {
    const guarda = this.#guardaDe(id);
    const achado = guarda.localizarInventario(id);
    if (!achado.ok) return achado;
    const mudado = mudar(achado.inventario, achado);
    if (!mudado.ok) return mudado;
    return guarda.substituirInventarios([{ id, inventario: mudado.inventario }]);
  }
}

/** O primeiro é o de antes da mudança. */
function comoEra(
  { inventario, guardadoDaLinha }: InventarioLocalizado,
  { id, inventario: ficou }: InventarioNovo,
): MudancaRegistrada {
  const voltam = linhasSoDe(inventario, ficou)
    .map(guardadoDaLinha)
    .filter((guardado) => guardado !== null);
  return { era: { id, inventario, voltam }, ficou };
}

/** O `id` das que estão só no primeiro. */
function linhasSoDe({ itens }: Inventario, outro: Inventario): string[] {
  const doOutro = new Set(outro.itens.map(({ id }) => id));
  return itens.map(({ id }) => id).filter((id) => !doOutro.has(id));
}

const nadaADesfazer = falha("dados-invalidos", "Não há Transferência a desfazer.");
const foiExcluido = falha(
  "item-nao-encontrado",
  "Não é mais possível desfazer a Transferência: um dos Personagens foi excluído.",
);
const mudouDepois = falha(
  "dados-invalidos",
  "Não é mais possível desfazer a Transferência: um dos Inventários mudou depois dela.",
);
const ganhouEscolha = falha(
  "dados-invalidos",
  "Não é mais possível desfazer a Transferência: um item que chegou ganhou uma escolha ou um Valor fixado.",
);
const mesmoInventario = falha("dados-invalidos", "Escolha outro Inventário para receber.");
const sempreControlado = falha("dados-invalidos", "Só um NPC pode ter dinheiro não controlado.");
const npcNaoVende = falha("dados-invalidos", "Quem vende deve ser um PC ou o grupo.");
const soNpcCompra = falha("dados-invalidos", "Quem compra deve ser um NPC.");
const soPersonagemVende = falha("dados-invalidos", "Só um Personagem pode ter itens À venda.");
const soDePersonagem = falha(
  "dados-invalidos",
  "Só um Personagem pode equipar um item ou se sintonizar com ele.",
);
