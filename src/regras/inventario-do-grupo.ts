import {
  basesDoInventario,
  descreverInventario,
  type BasesDoInventario,
  type InventarioDescrito,
} from "./descricao-do-inventario";
import type { BibliotecaDaFicha } from "./ficha-completa";
import { interpretar, serializar, type Lido } from "./formato";
import type { Gravador } from "./gravador";
import {
  acrescentarAoInventario,
  ehInventario,
  inventarioVazio,
  linksDoInventario,
  mudarMoedas,
  mudarNoInventario,
  retirarDoInventario,
  type Inventario,
  type InventarioMudado,
  type Moedas,
  type MudancaNoInventario,
  type NovoItemDoInventario,
} from "./inventario";
import { ehItemCitado, type ItemCitado, type ItensCitados } from "./itens-citados";
import type { Citacao, FonteDeCitacoes } from "./links";
import type { Pasta, Portas } from "./portas";
import {
  falha,
  nenhumaCampanhaAberta,
  sucesso,
  type Resultado,
  type ResultadoDaCriacao,
} from "./resultado";

/** Toma o lugar do identificador de um Personagem onde se diz de quem é um Inventário. */
export const INVENTARIO_DO_GRUPO = "inventario-do-grupo";

export const ARQUIVO_DO_INVENTARIO_DO_GRUPO = "inventario-do-grupo.json";
const VERSAO_DO_FORMATO = 1;

/** O que há no arquivo, que só existe depois da primeira mudança. */
export interface InventarioDoGrupoGuardado {
  readonly inventario: Inventario;
  /** Os itens da Biblioteca que estão nele: um pode não estar neste computador. */
  readonly citados: readonly ItemCitado[];
}

export const inventarioDoGrupoVazio: InventarioDoGrupoGuardado = { inventario: inventarioVazio, citados: [] };

export function interpretarInventarioDoGrupo(texto: string): Lido<InventarioDoGrupoGuardado> {
  const lido = interpretar(texto, VERSAO_DO_FORMATO);
  if (lido.situacao !== "valido") return lido;
  const { inventario, citados } = lido.conteudo;
  const serve = ehInventario(inventario) && Array.isArray(citados) && citados.every(ehItemCitado);
  return serve ? { situacao: "valido", conteudo: { inventario, citados } } : { situacao: "danificado" };
}

/** O Inventário do grupo da Campanha aberta. Não é um item dela: não tem Lixeira nem lugar nas listas. */
export class InventarioDoGrupo implements FonteDeCitacoes {
  readonly #ids: Portas["ids"];
  readonly #gravador: Gravador;
  readonly #citados: ItensCitados;
  readonly #biblioteca: BibliotecaDaFicha;
  readonly #aoMudar: () => void;
  #pasta: Pasta | null = null;
  /** O que está no arquivo ou a caminho dele. */
  #guardado = inventarioDoGrupoVazio;

  constructor(
    { ids }: Portas,
    gravador: Gravador,
    citados: ItensCitados,
    biblioteca: BibliotecaDaFicha,
    aoMudar: () => void,
  ) {
    this.#ids = ids;
    this.#gravador = gravador;
    this.#citados = citados;
    this.#biblioteca = biblioteca;
    this.#aoMudar = aoMudar;
  }

  /** Passa a cuidar do de outra Campanha; `null` quando nenhuma fica aberta. */
  trocarCampanha(pasta: Pasta | null, guardado: InventarioDoGrupoGuardado): void {
    this.#pasta = pasta;
    this.#citados.lembrar(guardado.citados);
    this.#guardado = guardado;
    this.#aoMudar();
    this.atualizarCitados();
  }

  atualizarCitados(): void {
    const { inventario, citados } = this.#guardado;
    if (!this.#pasta || JSON.stringify(this.#citar(inventario)) === JSON.stringify(citados)) return;
    this.#gravar(this.#pasta, inventario);
  }

  queCitam(id: string): readonly Citacao[] {
    const cita = linksDoInventario(this.#guardado.inventario).includes(id);
    return cita ? [{ tipo: INVENTARIO_DO_GRUPO, id: INVENTARIO_DO_GRUPO, nome: "Inventário do grupo" }] : [];
  }

  descrever(): InventarioDescrito {
    return descreverInventario(this.#guardado.inventario, this.#biblioteca);
  }

  /** O que cada linha pode ser. */
  bases(): BasesDoInventario {
    return basesDoInventario(this.#guardado.inventario, this.#biblioteca);
  }

  /** O `id` da criação é o da linha. */
  acrescentar(novo: NovoItemDoInventario): ResultadoDaCriacao {
    const linha = this.#ids.novo();
    const mudanca = this.#mudar((inventario) =>
      acrescentarAoInventario(inventario, novo, linha, this.#biblioteca),
    );
    return mudanca.ok ? { ok: true, id: linha } : mudanca;
  }

  alterar(linha: string, mudanca: MudancaNoInventario): Resultado {
    if (mudanca.equipado || mudanca.sintonizado) return soDePersonagem;
    return this.#mudar((inventario) => mudarNoInventario(inventario, linha, mudanca, this.#biblioteca));
  }

  retirar(linha: string): Resultado {
    return this.#mudar((inventario) => retirarDoInventario(inventario, linha));
  }

  alterarMoedas(mudanca: Partial<Moedas>): Resultado {
    return this.#mudar((inventario) => mudarMoedas(inventario, mudanca));
  }

  #mudar(mudar: (inventario: Inventario) => InventarioMudado): Resultado {
    if (!this.#pasta) return nenhumaCampanhaAberta;
    const mudado = mudar(this.#guardado.inventario);
    if (!mudado.ok) return mudado;
    this.#gravar(this.#pasta, mudado.inventario);
    return sucesso;
  }

  #citar(inventario: Inventario): readonly ItemCitado[] {
    return this.#citados.entre(linksDoInventario(inventario));
  }

  #gravar(pasta: Pasta, inventario: Inventario): void {
    this.#guardado = { inventario, citados: this.#citar(inventario) };
    this.#aoMudar();
    this.#gravador.agendar({
      pasta,
      arquivo: ARQUIVO_DO_INVENTARIO_DO_GRUPO,
      conteudo: serializar(VERSAO_DO_FORMATO, this.#guardado),
      descricao: "o Inventário do grupo",
    });
  }
}

const soDePersonagem = falha(
  "dados-invalidos",
  "Só um Personagem pode equipar um item ou se sintonizar com ele.",
);
