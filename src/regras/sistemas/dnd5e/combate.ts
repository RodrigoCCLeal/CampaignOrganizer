/** O que o Combate do D&D 5e fornece à condução, que é comum. */
import { definirCombate, type OrdemDosTurnos } from "../../definicao-de-sistema";
import { inteiro } from "../../esquema";
import type { ConteudoDoResumo } from "../../links";
import { falha } from "../../resultado";
import { rolar } from "../../rolagens";
import type { ItemGuardado } from "../../tipos-da-biblioteca";
import { descreverAcao, descreverNaLuta, type ParticipanteDoDnd5e } from "./descricao-do-combate";
import { escreverEstado, regraDaTroca } from "./estado-atual";
import { comoItemDoDnd5e } from "./itens";
import { lembretesDe } from "./lembretes-do-combate";
import {
  acoesNaLuta,
  aoEntrar,
  passarForaDaLuta,
  regraDoExemplar,
  type AcaoDoDnd5e,
  type DadosDoExemplar,
  type Luta,
} from "./luta";
import { rolagens } from "./rolagens";
import { INICIATIVA, rolagensGerais } from "./rolagens-do-inimigo";

const MINIMO_DA_INICIATIVA = -99;
const MAXIMO_DA_INICIATIVA = 999;

/** Da maior para a menor; quem empata ou não tem fica depois. */
const ordem: OrdemDosTurnos = {
  regra: inteiro(MINIMO_DA_INICIATIVA, MAXIMO_DA_INICIATIVA),
  invalida: falha(
    "dados-invalidos",
    `A iniciativa deve ser um número inteiro de −${-MINIMO_DA_INICIATIVA} a ${MAXIMO_DA_INICIATIVA}.`,
  ),
  naTela: {
    nome: "Iniciativa",
    de: (nome) => `Iniciativa de ${nome}`,
    rolar: (nome) => `Rolar a iniciativa de ${nome}`,
    antesDoPrimeiroTurno: "Iniciativas",
    todosTem: "Todas definidas.",
    quemFicarSem: "Quem ficar sem iniciativa age por último.",
    obterAsQueFaltam: "Rolar as que faltam, menos PCs",
    pcsDizem: true,
    empate: "Empate na iniciativa: use as setas para decidir quem age antes.",
    nosReforcos:
      "A iniciativa vale para todos os exemplares do Inimigo. Em branco, entram no fim da ordem, até você " +
      "defini-la na lista.",
  },
  descrever: (quem) => `iniciativa de ${quem}`,
  vemAntes: (quem, outro) => (quem.iniciativa ?? -Infinity) > (outro.iniciativa ?? -Infinity),
  // Os dos PCs são dos jogadores.
  obter({ tipo, rolagem }, acaso) {
    if (tipo === "pc") return null;
    const achada = rolagem(INICIATIVA);
    if (!achada.ok) return achada;
    const rolada = rolar(achada.pronta, {}, acaso, rolagens);
    return rolada.ok ? rolada.rolagem.total : rolada;
  },
};

export const combate = definirCombate<Luta, DadosDoExemplar, AcaoDoDnd5e, ParticipanteDoDnd5e>({
  regraDoExemplar,
  regraDaTroca,
  acoes: acoesNaLuta,
  ordem,
  aoExcluir: {
    naLuta: "Está no Combate em andamento: continua na ordem dos turnos, mas sem os PV à vista.",
    depoisDeSair: "Saiu do Combate em andamento: excluído, fica fora da divisão do XP.",
  },
  dadosDoExemplar(inimigo) {
    const item = comoItemDoDnd5e(inimigo);
    if (item.tipo !== "inimigo") throw new Error("Só um Inimigo tem exemplares.");
    return { pvMaximos: item.dados.pv.media };
  },
  aoEntrar,
  passarForaDaLuta,
  descreverAcao,
  descrever: descreverNaLuta,
  lembrar: lembretesDe,
  resumirExemplar,
});

/** O do Inimigo, com os PV e as condições do exemplar. */
function resumirExemplar(
  { exemplar }: Luta,
  inimigo: { readonly item: ItemGuardado; readonly resumo: ConteudoDoResumo } | null,
): ConteudoDoResumo {
  const doExemplar = exemplar ? escreverEstado(exemplar.estado, exemplar.pvMaximos) : [];
  const item = inimigo && comoItemDoDnd5e(inimigo.item);
  if (item?.tipo !== "inimigo") return { dados: doExemplar, imagem: null, texto: [] };
  const { resumo } = inimigo!;
  return {
    ...resumo,
    dados: resumo.dados.flatMap((dado) => (dado.rotulo === "PV" ? doExemplar : [dado])),
    rolagens: rolagensGerais(item.dados),
  };
}
