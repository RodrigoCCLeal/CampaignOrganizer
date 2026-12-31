/** O que cada Sistema fornece às telas. Quais são as de cada um está em `sistemas.ts`. */
import { createContext, type Component, type Snippet } from "svelte";
import type {
  CombateDescrito,
  Consultas,
  EncontroNoSistema,
  LembreteDoCombate,
  ParticipanteDescrito,
  Resultado,
} from "../regras";
import type { Navegacao } from "./navegacao.svelte";

/**
 * As partes das telas que só um Sistema conhece. As telas comuns as montam sem saber qual é ele, e o que
 * só muda de nome vem das regras, como `consultas.inventarioNaTela`. O que é `null` não aparece.
 */
export interface TelasDoSistema {
  readonly personagem: TelasDoPersonagem;
  readonly encontro: TelasDoEncontro;
  readonly combate: TelasDoCombate;
}

export interface TelasDoPersonagem {
  /**
   * A Ficha, completa ou simples, na tela do Personagem. `pagina` é a tela inteira, com o lugar da Ficha:
   * o que toma o lugar de tudo, como uma criação guiada, não a usa.
   */
  readonly Ficha: Component<{ id: string; pagina: Snippet<[ficha: Snippet]> }>;
  /** Depois de criar um Personagem com a Ficha completa, já na tela dele. */
  readonly aoCriar: (navegacao: Navegacao) => void;
  /** Na lista, o que se faz com os PCs juntos, como descansar. */
  readonly ComOsPcs: Component<{ ids: readonly string[] }> | null;
  /** O que dizer dele na lista além do tipo; `null` se nada. */
  readonly detalhe: (id: string, consultas: Consultas) => string | null;
}

/** Um Inimigo ou NPC, como na tela do Encontro. */
export type AdversarioNoEncontro = EncontroNoSistema["inimigos" | "npcs"][number];

export interface TelasDoEncontro {
  /** A conta que o Sistema faz do Encontro, como a dificuldade. */
  readonly Avaliacao: Component<{ encontro: EncontroNoSistema }> | null;
  /** O resultado dela na lista; vazio se não há. */
  readonly detalhe: (encontro: EncontroNoSistema) => string;
  /** Na linha de um Inimigo ou NPC, o que mais o Mestre decide sobre ele. */
  readonly OpcoesDoAdversario: Component<{ encontro: string; adversario: AdversarioNoEncontro }> | null;
  /** Abaixo dessa linha; `null` se não há o que dizer. */
  readonly notaDoAdversario: (adversario: AdversarioNoEncontro) => string | null;
  /** Ao lado do nome de um PC; `null` se nada. */
  readonly detalheDoPc: (pc: EncontroNoSistema["pcs"][number]) => string | null;
  readonly semPcs: string;
}

export interface TelasDoCombate {
  /** Na linha de um Participante, ao lado do nome, como os PV. */
  readonly Numeros: Component<{ participante: ParticipanteDescrito; saiu?: boolean; fazer: Fazer }>;
  /** Abaixo, o que ele sofre, como as condições. Sem nada a mostrar, não ocupa lugar. */
  readonly Situacao: Component<{ participante: ParticipanteDescrito; fazer: Fazer }>;
  /** Cada um com um botão na barra dos turnos. */
  readonly paineis: readonly PainelDoCombate[];
  readonly lembrete: {
    /** Não se repete, e continua a mesma enquanto o lembrete for o mesmo. */
    readonly chave: (lembrete: LembreteDoCombate) => string;
    /** Os botões que o resolvem. */
    readonly Acoes: Component<{ lembrete: LembreteDoCombate; fazer: Fazer }>;
  };
  /** O que mais há para decidir ao encerrar, como o XP. Só existe com a confirmação aberta. */
  readonly Encerramento: Component<
    { combate: CombateDescrito; aoMudar: () => void },
    EncerramentoDoSistema
  > | null;
}

/** Faz uma ação e, se for recusada, diz por quê. */
export type Fazer = (acao: () => Resultado) => void;

export interface PainelDoCombate {
  /** Não se repete. Nenhuma pode ser "reforcos", que é comum. */
  readonly chave: string;
  readonly rotulo: string;
  readonly Painel: Component<{ combate: CombateDescrito; aoFechar: () => void }>;
  /** Ao fim do Combate, para o próximo não começar com o que ficou nele. */
  readonly esquecer: (navegacao: Navegacao) => void;
}

export interface EncerramentoDoSistema {
  /** O botão que confirma. */
  acao(): string;
  /** Encerra o Combate com o que foi decidido. */
  encerrar(): Resultado;
}

/** As do Sistema da Campanha aberta: `Estrutura.svelte` fornece, e as telas obtêm com `obterTelas()`. */
export const [obterTelas, fornecerTelas] = createContext<TelasDoSistema>();
