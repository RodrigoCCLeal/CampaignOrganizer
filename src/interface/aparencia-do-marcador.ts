import type { CorDeMarcador, IconeDeMarcador, TipoDeMarcador } from "../regras";

// Na ordem em que aparecem para escolher.

export const tiposDeMarcador: Readonly<Record<TipoDeMarcador, string>> = {
  local: "Local",
  npc: "NPC",
  perigo: "Perigo",
  tesouro: "Tesouro",
  missao: "Missão",
};

/** O desenho de cada um tem o mesmo nome em `Icone.svelte`. */
export const iconesDeMarcador: Readonly<Record<IconeDeMarcador, string>> = {
  ponto: "Ponto",
  casa: "Casa",
  torre: "Torre",
  porta: "Porta",
  pessoa: "Pessoa",
  caveira: "Caveira",
  alerta: "Alerta",
  espadas: "Espadas",
  bau: "Baú",
  bandeira: "Bandeira",
  estrela: "Estrela",
};

interface Cor {
  readonly rotulo: string;
  readonly fundo: string;
  /** A cor do ícone, legível sobre o fundo. */
  readonly tinta: string;
}

/** As mesmas nos dois temas: o Marcador fica sobre a imagem, não sobre o fundo do app. */
export const coresDeMarcador: Readonly<Record<CorDeMarcador, Cor>> = {
  vermelho: { rotulo: "Vermelho", fundo: "#b3261e", tinta: "#ffffff" },
  laranja: { rotulo: "Laranja", fundo: "#f08a24", tinta: "#17181c" },
  amarelo: { rotulo: "Amarelo", fundo: "#f5cf3d", tinta: "#17181c" },
  verde: { rotulo: "Verde", fundo: "#1f7a3d", tinta: "#ffffff" },
  azul: { rotulo: "Azul", fundo: "#1f5fbf", tinta: "#ffffff" },
  roxo: { rotulo: "Roxo", fundo: "#7a3fb0", tinta: "#ffffff" },
  cinza: { rotulo: "Cinza", fundo: "#4a4e57", tinta: "#ffffff" },
  branco: { rotulo: "Branco", fundo: "#f4f4f1", tinta: "#17181c" },
};

export function listar<Chave extends string, Valor>(
  registro: Readonly<Record<Chave, Valor>>,
): [Chave, Valor][] {
  return Object.entries(registro) as [Chave, Valor][];
}
