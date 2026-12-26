import type { Barra } from "./barra.svelte";
import ResumoDoParticipante from "./ResumoDoParticipante.svelte";

/** Mostra quem está no turno e o acompanha, a pedido do Mestre. */
export function mostrarTurno(barra: Barra): void {
  barra.mostrar(ResumoDoParticipante, { participante: null });
}

/** Mostra sempre o mesmo Participante. */
export function mostrarParticipante(barra: Barra, participante: string): void {
  barra.mostrar(ResumoDoParticipante, { participante });
}

/**
 * Abre a barra em quem está no turno, sem tirar o foco de onde está. Não troca o que o Mestre tem
 * aberto nela, nem a reabre se ele a fechou com o turno à mostra.
 */
export function acompanharTurno(barra: Barra): void {
  const livre = barra.aberta ? barra.conteudo === null : !mostraOTurno(barra);
  if (livre) barra.mostrar(ResumoDoParticipante, { participante: null }, { focar: false });
}

/** O Combate acabou: não há mais Participantes. */
export function esquecerParticipantes(barra: Barra): void {
  if (barra.base?.componente === ResumoDoParticipante) barra.esvaziar();
}

function mostraOTurno({ base }: Barra): boolean {
  return base?.componente === ResumoDoParticipante && base.props.participante === null;
}
