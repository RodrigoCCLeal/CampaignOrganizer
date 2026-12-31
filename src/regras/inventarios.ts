import type { InventarioDoSistema, ItensDoInventario } from "./definicao-de-sistema";
import {
  basesDoInventario,
  descreverInventario,
  type BasesDoInventario,
  type InventarioDescrito,
} from "./descricao-do-inventario";
import {
  prepararCompra,
  type Compra,
  type CompraPreparada,
  type ModoDaCompra,
  type PreviaDaCompra,
  type ValoresDasLinhas,
} from "./compra";
import { dividirMoedas, type PreviaDaDivisao } from "./divisao-do-dinheiro";
import { semRepetir } from "./escrita";
import type { Gravador } from "./gravador";
import {
  acrescentarAoInventario,
  inventarioVazio,
  mudarMoedas,
  mudarNoInventario,
  retirarDoInventario,
  type Inventario,
  type InventarioMudado,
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
import type { Moedas } from "./valor-em-moedas";
import { valoresSugeridos, type VendaALojista } from "./venda";

export interface InventarioLocalizado {
  readonly ok: true;
  readonly inventario: Inventario;
  /** O geral de quem vende, em percentual. */
  readonly ajusteDePrecos: number;
  /** De quem é. Só um NPC pode ter dinheiro não controlado. */
  readonly tipo: TipoDePersonagem | "grupo";
  /** A completa, se é a que ele usa; `null` se não, ou se nada foi preenchido. */
  readonly fichaCompleta: object | null;
  /** O que a Ficha completa guarda desta linha, na forma do Sistema; `null` se nada. */
  readonly guardadoDaLinha: (linha: string) => object | null;
}

export interface InventarioNovo {
  readonly id: string;
  readonly inventario: Inventario;
  /** O que a Ficha completa guardava das linhas que voltam a ele. */
  readonly voltam?: readonly object[];
}

/** Quem tem Inventários e os grava, todos em um só arquivo: os Personagens ou o grupo. */
export interface GuardaDeInventarios {
  readonly arquivo: string;
  localizarInventario(id: string): InventarioLocalizado | Falha;
  /** Todos de uma vez, em uma só gravação. */
  substituirInventarios(novos: readonly InventarioNovo[]): Resultado;
}

/** Entre quem foi uma Transferência: o `id` de um Personagem ou `INVENTARIO_DO_GRUPO`. */
export type TransferenciaADesfazer = Pick<Transferencia, "de" | "para"> | DivisaoADesfazer;

/** A divisão do dinheiro do grupo, em que um Inventário deu e vários receberam. */
export interface DivisaoADesfazer {
  readonly de: typeof INVENTARIO_DO_GRUPO;
  /** Os PCs que receberam. */
  readonly entre: readonly string[];
}

/** O que basta para desfazer uma Transferência ou divisão, só na memória. */
interface Registro {
  /** De `CampanhaAberta.abertura`: em outra, nada do que está aqui vale. */
  readonly abertura: number;
  readonly transferencia: TransferenciaADesfazer;
  /** Os Inventários que mudaram. Quem deu vem antes: ao desfazer, é ele quem recebe de volta. */
  readonly mudados: readonly MudancaRegistrada[];
}

interface MudancaRegistrada {
  readonly era: InventarioNovo;
  readonly ficou: Inventario;
}

interface DivisaoPreparada {
  readonly ok: true;
  readonly cada: Moedas;
  readonly sobra: Moedas;
  /** O do grupo, que dá, vem antes. */
  readonly mudados: readonly MudancaRegistrada[];
}

/** O que se faz com um Inventário, igual no de um Personagem e no do grupo. */
export class Inventarios {
  readonly #ids: Portas["ids"];
  readonly #gravador: Gravador;
  /** A da Campanha aberta. */
  readonly #pasta: () => Pasta | null;
  readonly #abertura: () => number;
  readonly #doSistema: () => InventarioDoSistema;
  readonly #itens: () => ItensDoInventario;
  readonly #personagens: GuardaDeInventarios;
  readonly #grupo: GuardaDeInventarios;
  /** Só a última pode ser desfeita. Continua aqui depois de não valer mais, para dizer por quê. */
  #ultima: Registro | null = null;

  /** `doSistema` e `itens` são os da Campanha aberta. Nunca os guarde: eles mudam com ela. */
  constructor(
    { ids }: Portas,
    gravador: Gravador,
    pasta: () => Pasta | null,
    abertura: () => number,
    doSistema: () => InventarioDoSistema,
    itens: () => ItensDoInventario,
    personagens: GuardaDeInventarios,
    grupo: GuardaDeInventarios,
  ) {
    this.#ids = ids;
    this.#gravador = gravador;
    this.#pasta = pasta;
    this.#abertura = abertura;
    this.#doSistema = doSistema;
    this.#itens = itens;
    this.#personagens = personagens;
    this.#grupo = grupo;
  }

  /** `null` se não há quem o tenha. */
  descrever(id: string): InventarioDescrito | null {
    const achado = this.#guardaDe(id).localizarInventario(id);
    return achado.ok ? descreverInventario(achado.inventario, this.#doSistema(), this.#itens()) : null;
  }

  /** O que cada linha pode ser. */
  bases(id: string): BasesDoInventario {
    const achado = this.#guardaDe(id).localizarInventario(id);
    return achado.ok ? basesDoInventario(achado.inventario, this.#itens()) : {};
  }

  precosDeVenda(id: string): PrecosDeVenda {
    const achado = this.#guardaDe(id).localizarInventario(id);
    return achado.ok ? this.#precosDeVenda(achado) : {};
  }

  #precosDeVenda({ inventario, ajusteDePrecos }: InventarioLocalizado): PrecosDeVenda {
    return precosDeVenda(inventario, ajusteDePrecos, this.#doSistema().dinheiro, this.#itens());
  }

  precosNaBiblioteca(id: string): PrecosNaBiblioteca {
    const achado = this.#guardaDe(id).localizarInventario(id);
    return achado.ok ? precosNaBiblioteca(achado.inventario, this.#doSistema().dinheiro, this.#itens()) : {};
  }

  tudoParaTransferir(id: string): Required<OQuePassa> {
    const achado = this.#guardaDe(id).localizarInventario(id);
    return achado.ok ? tudoDe(achado.inventario) : { linhas: {}, moedas: {} };
  }

  /** O `id` da criação é o da linha. */
  acrescentar(id: string, novo: NovoItemDoInventario): ResultadoDaCriacao {
    const linha = this.#ids.novo();
    const mudanca = this.#mudar(id, (inventario) =>
      acrescentarAoInventario(inventario, novo, linha, this.#doSistema(), this.#itens()),
    );
    return mudanca.ok ? { ok: true, id: linha } : mudanca;
  }

  alterar(id: string, linha: string, mudanca: MudancaNoInventario): Resultado {
    if (id === INVENTARIO_DO_GRUPO) {
      if (mudanca.equipado || mudanca.sintonizado) return soDePersonagem;
      if (mudanca.aVenda) return soPersonagemVende;
    }
    return this.#mudar(id, (inventario) =>
      mudarNoInventario(inventario, linha, mudanca, this.#doSistema(), this.#itens()),
    );
  }

  retirar(id: string, linha: string): Resultado {
    return this.#mudar(id, (inventario) => retirarDoInventario(inventario, linha));
  }

  /** Com `null`, o dinheiro deixa de ser controlado. */
  alterarMoedas(id: string, mudanca: Moedas | null): Resultado {
    return this.#mudar(id, (inventario, { tipo }) => {
      if (mudanca) return mudarMoedas(inventario, mudanca, this.#doSistema().dinheiro);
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
    const precos = origem.ok ? this.#precosDeVenda(origem) : {};
    const valores = Object.entries(precos).map(([linha, { valor }]): [string, number | null] => [
      linha,
      valor === null ? null : valor * (compra.linhas[linha] ?? 0),
    ]);
    const fichaCompleta = destino.ok ? destino.fichaCompleta : null;
    return this.#preparar(compra, origem, destino, Object.fromEntries(valores), {
      verbo: "comprar",
      quantoDescontar: (valor) => this.#doSistema().descontoDaCompra({ valor, fichaCompleta }),
    });
  }

  /** Uma compra com o valor que o Sistema sugere, seja o item À venda ou não. */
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
    const valores = origem.ok ? valoresSugeridos(origem.inventario, venda.linhas, this.#itens()) : {};
    const quemVende = origem.ok && origem.tipo === "npc" ? npcNaoVende : origem;
    const quemCompra = destino.ok && destino.tipo !== "npc" ? soNpcCompra : destino;
    return this.#preparar(venda, quemVende, quemCompra, valores, {
      verbo: "vender",
      quantoDescontar: (valor) => valor,
    });
  }

  #preparar(
    compra: Compra,
    origem: InventarioLocalizado | Falha,
    destino: InventarioLocalizado | Falha,
    valores: ValoresDasLinhas,
    modo: ModoDaCompra,
  ): CompraPreparada {
    const deQuemVende = origem.ok ? origem.inventario : inventarioVazio(this.#doSistema().dinheiro);
    const deQuemCompra = origem.ok ? destino : origem;
    return prepararCompra(compra, deQuemVende, valores, deQuemCompra, this.#apoio(destino), modo);
  }

  /** O dinheiro do grupo em partes iguais entre os PCs. Vale inteira ou não vale. */
  dividirDinheiro(pcs: readonly string[]): Resultado {
    const preparada = this.#prepararDivisao(pcs);
    if (!preparada.ok) return preparada;
    return this.#registrar({ de: INVENTARIO_DO_GRUPO, entre: [...pcs] }, preparada.mudados);
  }

  previaDaDivisao(pcs: readonly string[]): PreviaDaDivisao {
    const preparada = this.#prepararDivisao(pcs);
    if (!preparada.ok) return preparada;
    const { dinheiro } = this.#doSistema();
    return {
      ok: true,
      cada: dinheiro.escreverMoedas(preparada.cada),
      sobra: dinheiro.escreverSeHa(preparada.sobra),
    };
  }

  #prepararDivisao(pcs: readonly string[]): DivisaoPreparada | Falha {
    const grupo = this.#grupo.localizarInventario(INVENTARIO_DO_GRUPO);
    if (!grupo.ok) return grupo;
    if (pcs.length === 0) return nenhumMarcado;
    if (semRepetir(pcs).length < pcs.length) return repetido;
    const { dinheiro } = this.#doSistema();
    const { cada, sobra } = dividirMoedas(grupo.inventario.moedas ?? dinheiro.nenhum, pcs.length, dinheiro);
    const mudados = [
      comoEra(grupo, { id: INVENTARIO_DO_GRUPO, inventario: { ...grupo.inventario, moedas: sobra } }),
    ];
    for (const id of pcs) {
      const pc = this.#guardaDe(id).localizarInventario(id);
      if (!pc.ok) return pc;
      if (pc.tipo !== "pc") return soPcRecebe;
      const tinha = pc.inventario.moedas ?? dinheiro.nenhum;
      const ficam = dinheiro.cadaMoeda((moeda) => tinha[moeda]! + cada[moeda]!);
      const demais = dinheiro.moedas.find((moeda) => !Number.isSafeInteger(ficam[moeda]));
      if (demais) return moedasDemais(dinheiro.demaisDe(demais));
      mudados.push(comoEra(pc, { id, inventario: { ...pc.inventario, moedas: ficam } }));
    }
    if (Object.values(cada).every((quantas) => quantas === 0)) return poucoDinheiro;
    return { ok: true, cada, sobra, mudados };
  }

  #apoio(destino: InventarioLocalizado | Falha): ApoioDaTransferencia {
    return {
      citada: (linha) => destino.ok && destino.guardadoDaLinha(linha) !== null,
      dinheiro: this.#doSistema().dinheiro,
      itens: this.#itens(),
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
    return this.#registrar({ de, para }, [
      comoEra(origem, { id: de, inventario: mudados.origem }),
      comoEra(destino, { id: para, inventario: mudados.destino }),
    ]);
  }

  /** Muda todos de uma vez e guarda como eram. Quem dá vem antes de quem recebe. */
  #registrar(transferencia: TransferenciaADesfazer, mudados: readonly MudancaRegistrada[]): Resultado {
    this.#ultima = { abertura: this.#abertura(), transferencia, mudados };
    return this.#substituir(mudados.map(({ era, ficou }) => ({ id: era.id, inventario: ficou })).reverse());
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
  "Não é mais possível desfazer: um dos Personagens foi excluído.",
);
const mudouDepois = falha(
  "dados-invalidos",
  "Não é mais possível desfazer: um dos Inventários mudou depois.",
);
const ganhouEscolha = falha(
  "dados-invalidos",
  "Não é mais possível desfazer: um item que chegou ganhou uma escolha ou um Valor fixado.",
);
const mesmoInventario = falha("dados-invalidos", "Escolha outro Inventário para receber.");
const nenhumMarcado = falha("dados-invalidos", "Marque ao menos um PC.");
const repetido = falha("dados-invalidos", "O mesmo PC foi marcado mais de uma vez.");
const soPcRecebe = falha("dados-invalidos", "Só os PCs dividem o dinheiro do grupo.");
const poucoDinheiro = falha(
  "dados-invalidos",
  "O dinheiro do grupo não dá ao menos uma moeda para cada um: troque as moedas ou marque menos PCs.",
);
/** `tantas` como em `Dinheiro.demaisDe`. */
const moedasDemais = (tantas: string) =>
  falha("dados-invalidos", `Um dos PCs não pode guardar ${tantas}.`);
const sempreControlado = falha("dados-invalidos", "Só um NPC pode ter dinheiro não controlado.");
const npcNaoVende = falha("dados-invalidos", "Quem vende deve ser um PC ou o grupo.");
const soNpcCompra = falha("dados-invalidos", "Quem compra deve ser um NPC.");
const soPersonagemVende = falha("dados-invalidos", "Só um Personagem pode ter itens À venda.");
const soDePersonagem = falha(
  "dados-invalidos",
  "Só um Personagem pode equipar um item ou se sintonizar com ele.",
);
