import type { FontesDasAcoes } from "../../definicao-de-sistema";
import type { Resultado } from "../../resultado";
import { bibliotecaDasFichas } from "./biblioteca-da-ficha";
import { CombateDoDnd5e, type AcoesNoCombate, type ConsultasDoCombate } from "./combate-do-dnd5e";
import { FichasCompletas, type AcoesDaFichaCompleta, type ConsultasDaFichaCompleta } from "./fichas-completas";
import { FichasEmUso, type AcoesDaFichaEmUso, type ConsultasDaFichaEmUso } from "./fichas-em-uso";
import { FichasSimples, type AcoesDaFichaSimples, type ConsultasDaFichaSimples } from "./fichas-simples";

/** As ações públicas que só há em uma Campanha de D&D 5e. Nas outras, são recusadas. */
export interface AcoesDoDnd5e
  extends AcoesDaFichaCompleta,
    AcoesDaFichaSimples,
    AcoesDaFichaEmUso,
    AcoesNoCombate {}

/**
 * As consultas públicas do D&D 5e. Em uma Campanha de outro Sistema, é como se os Personagens não tivessem
 * Ficha e não houvesse Combate; as listas fixas, como a das condições, são sempre as do D&D 5e.
 */
export interface ConsultasDoDnd5e
  extends ConsultasDaFichaCompleta,
    ConsultasDaFichaSimples,
    ConsultasDaFichaEmUso,
    ConsultasDoCombate {}

/** O XP de cada PC, pelo identificador. */
export type XpPorPc = Readonly<Record<string, number>>;

export interface PartesDoDnd5e {
  readonly acoes: AcoesDoDnd5e;
  readonly consultas: ConsultasDoDnd5e;
  /** Encerra o Combate dando o XP. Se um dos PCs não puder recebê-lo, nada muda. */
  encerrarCom(xp: XpPorPc): Resultado;
}

export function montarDnd5e({ ids, personagens, combates, participantes, evolucao }: FontesDasAcoes): PartesDoDnd5e {
  const biblioteca = bibliotecaDasFichas(() => participantes.biblioteca, participantes.nomeDoLink);
  const completas = new FichasCompletas(ids, biblioteca, personagens, evolucao);
  const simples = new FichasSimples(biblioteca, personagens);
  const emUso = new FichasEmUso(personagens, completas, simples);
  const combate = new CombateDoDnd5e(combates, biblioteca, completas, emUso, participantes, () => evolucao() === "xp");
  return {
    acoes: {
      alterarFichaSimples: (id, rascunho) => simples.alterarFichaSimples(id, rascunho),
      alterarFichaCompleta: (id, mudanca) => completas.alterarFichaCompleta(id, mudanca),
      distribuirAtributo: (id, metodo, atributo, valor) =>
        completas.distribuirAtributo(id, metodo, atributo, valor),
      receberEquipamentoInicial: (id, origem, opcoes) =>
        completas.receberEquipamentoInicial(id, origem, opcoes),
      reabrirEquipamentoInicial: (id, origem) => completas.reabrirEquipamentoInicial(id, origem),
      alterarEstado: (id, mudanca) => emUso.alterarEstado(id, mudanca),
      receberDano: (id, dano) => emUso.receberDano(id, dano),
      receberCura: (id, cura) => emUso.receberCura(id, cura),
      descansar: (pedido) => emUso.descansar(pedido),
      subirDeNivel: (id, escolhas) => completas.subirDeNivel(id, escolhas),
      darXp: (valores) => completas.darXp(valores),
      definirXp: (id, xp) => completas.definirXp(id, xp),
      aplicarNoCombate: (aplicacao) => combate.aplicarNoCombate(aplicacao),
      marcarCondicaoNoCombate: (condicao) => combate.marcarCondicaoNoCombate(condicao),
      tirarCondicaoNoCombate: (participante, condicao) =>
        combate.tirarCondicaoNoCombate(participante, condicao),
      concentrarNoCombate: (participante, magia) => combate.concentrarNoCombate(participante, magia),
      manterConcentracao: (participante, teste) => combate.manterConcentracao(participante, teste),
      encerrarConcentracao: (participante) => combate.encerrarConcentracao(participante),
      marcarReacao: (participante, usada) => combate.marcarReacao(participante, usada),
      marcarAcoesLendarias: (participante, usadas) => combate.marcarAcoesLendarias(participante, usadas),
      registrarTesteContraAMorte: (participante, resultado) =>
        combate.registrarTesteContraAMorte(participante, resultado),
      usarTestesContraAMorte: (participante) => combate.usarTestesContraAMorte(participante),
      estabilizarNoCombate: (participante) => combate.estabilizarNoCombate(participante),
    },
    consultas: {
      ficha: (id) => emUso.ficha(id),
      opcoesDaFichaCompleta: (id) => completas.opcoesDaFichaCompleta(id),
      metodosDeAtributos: () => completas.metodosDeAtributos(),
      distribuicaoDeAtributos: (id, metodo) => completas.distribuicaoDeAtributos(id, metodo),
      niveisDeMagia: () => completas.niveisDeMagia(),
      magiasParaAFicha: (id, filtro) => completas.magiasParaAFicha(id, filtro),
      formularioDaFicha: () => simples.formularioDaFicha(),
      rascunhoDaFicha: (id) => simples.rascunhoDaFicha(id),
      condicoes: () => emUso.condicoes(),
      descanso: (pedido) => emUso.descanso(pedido),
      subidaDeNivel: (id, escolhas) => completas.subidaDeNivel(id, escolhas),
      xp: (id) => completas.xp(id),
      divisaoDeXp: (total, pcs) => completas.divisaoDeXp(total, pcs),
      sugestaoNoCombate: (pedido) => combate.sugestaoNoCombate(pedido),
      testeContraAMorte: (rolagem) => combate.testeContraAMorte(rolagem),
      danosNoCombate: (participante) => combate.danosNoCombate(participante),
      xpDoCombate: (ajustes) => combate.xpDoCombate(ajustes),
      tiposDeDano: () => combate.tiposDeDano(),
    },
    encerrarCom: (xp) => combate.encerrarComXp(xp),
  };
}
