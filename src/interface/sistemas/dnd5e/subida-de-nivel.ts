import type { Decisao, MudancaDasOpcionais } from "../../../regras";
import type { Navegacao } from "../../navegacao.svelte";

/** O que o Mestre já escolheu para subir um Personagem de nível, e que só vale depois de confirmado. */
export interface SubidaEmAndamento {
  aberta: boolean;
  usaMedia: boolean;
  /** O que o dado deu. `null` com o campo em branco. */
  dado: number | null;
  /** `undefined` enquanto ele não mexeu nela. */
  subclasse: string | null | undefined;
  caracteristicasOpcionais: MudancaDasOpcionais;
  decisoes: readonly Decisao[];
  magias: readonly string[];
}

const nova: Readonly<SubidaEmAndamento> = {
  aberta: false,
  usaMedia: true,
  dado: null,
  subclasse: undefined,
  caracteristicasOpcionais: {},
  decisoes: [],
  magias: [],
};

/** A do Personagem aberto, lembrada enquanto a Campanha estiver aberta. */
export function subidaDeNivel(navegacao: Navegacao): SubidaEmAndamento {
  return navegacao.lembrar<SubidaEmAndamento>("subida de nivel", { ...nova });
}

/** Abre a do Personagem aberto, do começo. */
export function abrirSubidaDeNivel(navegacao: Navegacao): void {
  Object.assign(subidaDeNivel(navegacao), nova, { aberta: true });
}
