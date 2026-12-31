import type { ChaveDoPasso, MetodoDeAtributos } from "../../../regras";
import type { Navegacao } from "../../navegacao.svelte";

/** Onde o Mestre está na criação guiada de um Personagem. */
export interface GuiaDaCriacao {
  aberta: boolean;
  /** `null` é o primeiro. */
  passo: ChaveDoPasso | null;
  metodo: MetodoDeAtributos;
}

/** A do Personagem aberto, lembrada enquanto a Campanha estiver aberta. */
export function guiaDaCriacao(navegacao: Navegacao): GuiaDaCriacao {
  return navegacao.lembrar<GuiaDaCriacao>("criacao guiada", {
    aberta: false,
    passo: null,
    metodo: "digitados",
  });
}

/** Abre a criação guiada do Personagem aberto, no primeiro passo se nenhum for dado. */
export function abrirCriacaoGuiada(navegacao: Navegacao, passo: ChaveDoPasso | null = null): void {
  const guia = guiaDaCriacao(navegacao);
  guia.passo = passo;
  guia.aberta = true;
}
