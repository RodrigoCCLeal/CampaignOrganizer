import { vistaAjustada, type PosicaoNoMapa, type TipoDeMarcador, type Vista } from "../regras";
import type { Barra } from "./barra.svelte";
import DetalhesDoMarcador from "./DetalhesDoMarcador.svelte";
import type { Navegacao } from "./navegacao.svelte";

/** A vista do Mapa aberto, lembrada enquanto a Campanha estiver aberta. */
export function vistaDoMapa(navegacao: Navegacao): { vista: Vista } {
  return navegacao.lembrar<{ vista: Vista }>("vista", { vista: vistaAjustada });
}

/** Como o Mestre quer ver os Marcadores de um Mapa. Não muda nada neles. */
export interface Exibicao {
  /** Os Tipos que o filtro mostra. Sem nenhum, não há filtro. */
  tipos: readonly TipoDeMarcador[];
  nomes: boolean;
}

/**
 * Lembrada como a vista do Mapa aberto. Fechar a Campanha a esquece: um filtro de
 * outra sessão faria os Marcadores parecerem perdidos.
 */
export function exibicaoDosMarcadores(navegacao: Navegacao): Exibicao {
  return navegacao.lembrar<Exibicao>("marcadores", { tipos: [], nomes: false });
}

/** Vai ao Mapa, com o Marcador no meio da tela e na barra lateral. O zoom continua o que era. */
export function abrirMarcador(
  navegacao: Navegacao,
  barra: Barra,
  mapa: string,
  { id, posicao }: { readonly id: string; readonly posicao: PosicaoNoMapa },
): void {
  navegacao.abrir("mapas", mapa);
  const lembranca = vistaDoMapa(navegacao);
  // Ajustado à tela, o Mapa inteiro já aparece.
  if (lembranca.vista.zoom !== null) lembranca.vista = { ...lembranca.vista, centro: posicao };
  barra.mostrar(DetalhesDoMarcador, { id });
}

/** O Marcador que a barra lateral mostra ou de onde partiu o resumo que ela mostra. */
export function marcadorNaBarra({ aberta, base }: Barra): string | null {
  if (!aberta || base?.componente !== DetalhesDoMarcador) return null;
  return base.props.id as string;
}
