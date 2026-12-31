import { ARQUIVO_DA_CAMPANHA, interpretarCampanha, type Campanha } from "./campanha";
import {
  interpretarItens,
  nadaGuardado,
  type Formato,
  type Item,
  type ItensGuardados,
} from "./colecao";
import { formatoDosEncontros, type Encontro } from "./encontro";
import {
  ARQUIVO_DO_COMBATE,
  interpretarCombate,
  semCombate,
  type CombateGuardado,
} from "./combate";
import type { CombateDoSistema, FichaNoArquivo } from "./definicao-de-sistema";
import { texto } from "./esquema";
import type { Lido } from "./formato";
import {
  ARQUIVO_DO_INVENTARIO_DO_GRUPO,
  interpretarInventarioDoGrupo,
  type InventarioDoGrupoGuardado,
} from "./inventario-do-grupo";
import { regraDoInventario } from "./inventario";
import type { ItemCitado } from "./itens-citados";
import { formatoDosMapas, type Mapa } from "./mapa";
import { formatoDasNotas, type Nota } from "./nota";
import { ARQUIVO_DOS_PERSONAGENS, formatoDosPersonagens, type Personagem, type SistemaDoArquivo } from "./personagem";
import { ehTextoInvalido, type Armazenamento, type Pasta } from "./portas";
import { definicaoDe } from "./sistemas";

export interface Itens {
  readonly notas: ItensGuardados<Nota>;
  readonly personagens: ItensGuardados<Personagem>;
  readonly mapas: ItensGuardados<Mapa>;
  readonly encontros: ItensGuardados<Encontro>;
}

export interface ConteudoDaCampanha {
  readonly campanha: Campanha;
  readonly itens: Itens;
  readonly combate: CombateGuardado;
  /** `null` se o arquivo dele ainda não existe. */
  readonly inventarioDoGrupo: InventarioDoGrupoGuardado | null;
}

export const semItens: Itens = {
  notas: nadaGuardado,
  personagens: nadaGuardado,
  mapas: nadaGuardado,
  encontros: nadaGuardado,
};

/**
 * Só existem depois do primeiro item do tipo, do primeiro Combate ou da primeira mudança no
 * Inventário do grupo.
 */
export const arquivosOpcionais: readonly string[] = [
  formatoDasNotas.arquivo,
  ARQUIVO_DOS_PERSONAGENS,
  formatoDosMapas.arquivo,
  formatoDosEncontros.arquivo,
  ARQUIVO_DO_COMBATE,
  ARQUIVO_DO_INVENTARIO_DO_GRUPO,
];

/** Todos os JSON de uma Campanha, os mesmos que uma cópia de segurança leva. */
export const arquivosDaCampanha: readonly string[] = [ARQUIVO_DA_CAMPANHA, ...arquivosOpcionais];

/** O texto de cada arquivo, como está em disco. O que não existe não aparece. */
export type Textos = Readonly<Record<string, string>>;

export interface ArquivosLidos {
  readonly textos: Textos;
  /** Existem, mas não contêm texto. */
  readonly ilegiveis: readonly string[];
}

/** Falha, sem devolver nada, se algum arquivo existir e não puder ser lido. */
export async function lerArquivos(
  armazenamento: Armazenamento,
  pasta: Pasta,
): Promise<ArquivosLidos> {
  const textos: Record<string, string> = {};
  const ilegiveis: string[] = [];
  for (const arquivo of arquivosDaCampanha) {
    try {
      const texto = await armazenamento.lerTexto(pasta, arquivo);
      if (texto !== null) textos[arquivo] = texto;
    } catch (erro) {
      if (!ehTextoInvalido(erro)) throw erro;
      ilegiveis.push(arquivo);
    }
  }
  return { textos, ilegiveis };
}

export type Interpretados =
  | { readonly situacao: "valido"; readonly conteudo: ConteudoDaCampanha }
  /** Falta o arquivo principal. */
  | { readonly situacao: "sem-campanha" }
  | { readonly situacao: "danificado" | "versao-mais-nova"; readonly arquivo: string };

/** Sem o arquivo principal, não se sabe de que Sistema são as Fichas, as moedas e o Combate: só o resto é conferido. */
const fichaSemSistema: FichaNoArquivo = {
  ehValida: () => true,
  migrar: (ficha) => ficha,
  linksDe: () => [],
};
const semSistema: SistemaDoArquivo & { readonly combate: CombateDoSistema | null } = {
  fichaCompleta: fichaSemSistema,
  fichaSimples: fichaSemSistema,
  inventario: {
    regra: regraDoInventario({ item: texto, base: texto, moedas: () => undefined, idsReservados: [] }),
    dinheiro: { nenhum: {} },
  },
  combate: null,
};

/** `caminho` é o da pasta da Campanha, que os arquivos não guardam. */
export function interpretarArquivos(
  { textos, ilegiveis }: ArquivosLidos,
  caminho: string,
): Interpretados {
  const [ilegivel] = ilegiveis;
  if (ilegivel !== undefined) return { situacao: "danificado", arquivo: ilegivel };

  let problema: Interpretados | null = null;
  function ler<T>(arquivo: string, interpretar: (texto: string) => Lido<T>): T | null {
    const texto = textos[arquivo];
    if (problema || texto === undefined) return null;
    const lido = interpretar(texto);
    if (lido.situacao === "valido") return lido.conteudo;
    problema = { situacao: lido.situacao, arquivo };
    return null;
  }
  const itensDe = <T extends Item>(
    formato: Pick<Formato<T>, "arquivo" | "versao" | "campo" | "ehValido" | "migrar">,
  ): ItensGuardados<T> =>
    ler(formato.arquivo, (texto) => interpretarItens(formato, texto)) ?? nadaGuardado;

  const campanha = ler(ARQUIVO_DA_CAMPANHA, (texto) => interpretarCampanha(texto, caminho));
  const doSistema = campanha ? definicaoDe(campanha.sistema) : semSistema;
  const itens: Itens = {
    notas: itensDe(formatoDasNotas),
    personagens: itensDe(formatoDosPersonagens(() => doSistema)),
    mapas: itensDe(formatoDosMapas),
    encontros: itensDe(formatoDosEncontros),
  };
  const combate = ler(ARQUIVO_DO_COMBATE, (texto) => interpretarCombate(texto, doSistema.combate)) ?? semCombate;
  const inventarioDoGrupo = ler(ARQUIVO_DO_INVENTARIO_DO_GRUPO, (texto) =>
    interpretarInventarioDoGrupo(texto, doSistema.inventario),
  );
  if (problema) return problema;
  if (!campanha) return { situacao: "sem-campanha" };
  return { situacao: "valido", conteudo: { campanha, itens, combate, inventarioDoGrupo } };
}

/** Os itens da Biblioteca que a Campanha cita, como cada arquivo os guarda. Podem se repetir. */
export function citadosNa({ itens, combate, inventarioDoGrupo }: ConteudoDaCampanha): readonly ItemCitado[] {
  return [...Object.values(itens), combate, inventarioDoGrupo].flatMap((guardado) => guardado?.citados ?? []);
}

export function mesmosTextos(uns: Textos, outros: Textos): boolean {
  return arquivosDaCampanha.every((arquivo) => uns[arquivo] === outros[arquivo]);
}
