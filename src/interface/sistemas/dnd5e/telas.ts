import type { TelasDoSistema } from "../../telas-do-sistema";
import AcoesDoLembrete from "./AcoesDoLembrete.svelte";
import { chaveDoLembrete } from "./chave-do-lembrete";
import ComOsPcs from "./ComOsPcs.svelte";
import CondicoesNoCombate, { esquecerCondicoes } from "./CondicoesNoCombate.svelte";
import ContaNoMultiplicador from "./ContaNoMultiplicador.svelte";
import DanoNoCombate, { esquecerDano } from "./DanoNoCombate.svelte";
import DificuldadeDoEncontro from "./DificuldadeDoEncontro.svelte";
import FichaNaTela from "./FichaNaTela.svelte";
import { abrirCriacaoGuiada } from "./guia-da-criacao";
import PvEReacao from "./PvEReacao.svelte";
import SituacaoDoParticipante from "./SituacaoDoParticipante.svelte";
import XpAoEncerrar from "./XpAoEncerrar.svelte";

export const telas: TelasDoSistema = {
  personagem: {
    Ficha: FichaNaTela,
    aoCriar: (navegacao) => abrirCriacaoGuiada(navegacao),
    ComOsPcs,
    detalhe(id, consultas) {
      const xp = consultas.xp(id);
      return xp && `XP ${xp.escrito}`;
    },
  },
  encontro: {
    Avaliacao: DificuldadeDoEncontro,
    detalhe: ({ dificuldade }) => (dificuldade.nivel ? `Dificuldade: ${dificuldade.rotulo}` : ""),
    OpcoesDoAdversario: ContaNoMultiplicador,
    notaDoAdversario: ({ motivo, sugestao }) => (motivo ? `Fora da conta. ${motivo}` : sugestao),
    detalheDoPc: ({ nivel }) => (nivel === null ? "sem nível na Ficha" : `${nivel}º nível`),
    semPcs: "Esta Campanha ainda não tem PCs. Crie-os em Personagens, com o nível na Ficha.",
  },
  combate: {
    Numeros: PvEReacao,
    Situacao: SituacaoDoParticipante,
    paineis: [
      { chave: "condicoes", rotulo: "Condições", Painel: CondicoesNoCombate, esquecer: esquecerCondicoes },
      { chave: "dano", rotulo: "Dano ou cura", Painel: DanoNoCombate, esquecer: esquecerDano },
    ],
    lembrete: { chave: chaveDoLembrete, Acoes: AcoesDoLembrete },
    Encerramento: XpAoEncerrar,
  },
};
