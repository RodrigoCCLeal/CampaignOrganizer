import { descreverInventario, type InventarioDescrito } from "./descricao-do-inventario";
import type { BibliotecaDaFicha } from "./sistemas/dnd5e/ficha-completa";
import { interpretar, serializar, type Lido } from "./formato";
import type { Gravador } from "./gravador";
import { ehInventario, inventarioVazio, linksDoInventario, type Inventario } from "./inventario";
import type { GuardaDeInventarios, InventarioLocalizado, InventarioNovo } from "./inventarios";
import { ehItemCitado, type ItemCitado, type ItensCitados } from "./itens-citados";
import type { Citacao, FonteDeCitacoes } from "./links";
import type { Pasta } from "./portas";
import { nenhumaCampanhaAberta, sucesso, type Falha, type Resultado } from "./resultado";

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
  const serve =
    ehInventario(inventario) &&
    ehDoGrupo(inventario) &&
    Array.isArray(citados) &&
    citados.every(ehItemCitado);
  return serve ? { situacao: "valido", conteudo: { inventario, citados } } : { situacao: "danificado" };
}

/** Ele não vende nada, e o dinheiro dele é sempre controlado. */
function ehDoGrupo({ itens, moedas }: Inventario): boolean {
  return moedas !== null && itens.every(({ venda }) => venda === undefined);
}

/** O Inventário do grupo da Campanha aberta. Não é um item dela: não tem Lixeira nem lugar nas listas. */
export class InventarioDoGrupo implements FonteDeCitacoes, GuardaDeInventarios {
  readonly arquivo = ARQUIVO_DO_INVENTARIO_DO_GRUPO;
  readonly #gravador: Gravador;
  readonly #citados: ItensCitados;
  readonly #biblioteca: BibliotecaDaFicha;
  readonly #aoMudar: () => void;
  #pasta: Pasta | null = null;
  /** O que está no arquivo ou a caminho dele. */
  #guardado = inventarioDoGrupoVazio;

  constructor(
    gravador: Gravador,
    citados: ItensCitados,
    biblioteca: BibliotecaDaFicha,
    aoMudar: () => void,
  ) {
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

  localizarInventario(): InventarioLocalizado | Falha {
    if (!this.#pasta) return nenhumaCampanhaAberta;
    const { inventario } = this.#guardado;
    return {
      ok: true,
      inventario,
      ajusteDePrecos: 0,
      tipo: "grupo",
      guardadoDaLinha: () => null,
    };
  }

  /** O único é o dele. */
  substituirInventarios([novo]: readonly InventarioNovo[]): Resultado {
    if (!this.#pasta) return nenhumaCampanhaAberta;
    if (novo) this.#gravar(this.#pasta, novo.inventario);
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
