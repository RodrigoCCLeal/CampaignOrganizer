import { basesDoInventario, type BasesDoInventario } from "./descricao-do-inventario";
import type { BibliotecaDaFicha } from "./ficha-completa";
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
import { precosDeVenda, type PrecosDeVenda } from "./precos-de-venda";
import type { Pasta, Portas } from "./portas";
import { falha, type Falha, type Resultado, type ResultadoDaCriacao } from "./resultado";
import { transferir, tudoDe, type OQuePassa, type Transferencia } from "./transferencia";

export interface InventarioLocalizado {
  readonly ok: true;
  readonly inventario: Inventario;
  /** O geral de quem vende, em percentual. */
  readonly ajusteDePrecos: number;
  /** Se o dinheiro pode ficar não controlado. */
  readonly dispensaDinheiro: boolean;
  /** Se uma escolha ou um Valor fixado é desta linha. */
  readonly citada: (linha: string) => boolean;
}

export interface InventarioNovo {
  readonly id: string;
  readonly inventario: Inventario;
}

/** Quem tem Inventários e os grava, todos em um só arquivo: os Personagens ou o grupo. */
export interface GuardaDeInventarios {
  readonly arquivo: string;
  localizarInventario(id: string): InventarioLocalizado | Falha;
  /** Todos de uma vez, em uma só gravação. */
  substituirInventarios(novos: readonly InventarioNovo[]): Resultado;
}

/** O que se faz com um Inventário, igual no de um Personagem e no do grupo. */
export class Inventarios {
  readonly #ids: Portas["ids"];
  readonly #gravador: Gravador;
  /** A da Campanha aberta. */
  readonly #pasta: () => Pasta | null;
  readonly #biblioteca: BibliotecaDaFicha;
  readonly #personagens: GuardaDeInventarios;
  readonly #grupo: GuardaDeInventarios;

  constructor(
    { ids }: Portas,
    gravador: Gravador,
    pasta: () => Pasta | null,
    biblioteca: BibliotecaDaFicha,
    personagens: GuardaDeInventarios,
    grupo: GuardaDeInventarios,
  ) {
    this.#ids = ids;
    this.#gravador = gravador;
    this.#pasta = pasta;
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
    return this.#mudar(id, (inventario, { dispensaDinheiro }) => {
      if (mudanca) return mudarMoedas(inventario, mudanca);
      return dispensaDinheiro ? { ok: true, inventario: { ...inventario, moedas: null } } : sempreControlado;
    });
  }

  /** Vale inteira ou não vale: uma recusa não muda nenhum dos dois. */
  transferir({ de, para, ...passa }: Transferencia): Resultado {
    if (de === para) return mesmoInventario;
    const [daOrigem, doDestino] = [this.#guardaDe(de), this.#guardaDe(para)];
    const origem = daOrigem.localizarInventario(de);
    if (!origem.ok) return origem;
    const destino = doDestino.localizarInventario(para);
    if (!destino.ok) return destino;
    const mudados = transferir(origem.inventario, destino.inventario, passa, {
      citada: destino.citada,
      biblioteca: this.#biblioteca,
      novoId: () => this.#ids.novo(),
    });
    if (!mudados.ok) return mudados;
    const recebeu = { id: para, inventario: mudados.destino };
    const deu = { id: de, inventario: mudados.origem };
    if (daOrigem === doDestino) return daOrigem.substituirInventarios([recebeu, deu]);
    // O destino antes da origem: se o app cair entre as duas gravações, o que passou fica nos dois, o
    // que se vê e se corrige. Ao contrário, não estaria em nenhum.
    doDestino.substituirInventarios([recebeu]);
    const pasta = this.#pasta();
    if (pasta) this.#gravador.ordenar(pasta, doDestino.arquivo, daOrigem.arquivo);
    return daOrigem.substituirInventarios([deu]);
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

const mesmoInventario = falha("dados-invalidos", "Escolha outro Inventário para receber.");
const sempreControlado = falha("dados-invalidos", "Só um NPC pode ter dinheiro não controlado.");
const soPersonagemVende = falha("dados-invalidos", "Só um Personagem pode ter itens À venda.");
const soDePersonagem = falha(
  "dados-invalidos",
  "Só um Personagem pode equipar um item ou se sintonizar com ele.",
);
