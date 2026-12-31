import type { ValoresDaFicha } from "./calculo-da-ficha";
import type { ValorDaFicha } from "../../valor-da-ficha";
import { comObservacao } from "../../escrita";
import { falha } from "../../resultado";
import { interpretarFormula, rolagemInexistente, type Formula, type RolagemAchada } from "../../rolagens";
import { testeCom, type DanoParaRolar } from "./rolagens";

/** O que a Ficha completa de `de` rola pela `chave` de um valor dela, que pode ser um Valor fixado. */
export function rolagemDaFicha(ficha: ValoresDaFicha, de: string, chave: string): RolagemAchada {
  const testes = [
    ...ficha.atributos.map(({ salvaguarda }) => salvaguarda),
    ...ficha.pericias,
    ficha.iniciativa,
    ficha.testeContraAMorte,
    ...ficha.ataques.map(({ ataque }) => ataque),
    ...ficha.conjuracao.habilidades.map(({ ataque }) => ataque),
  ];
  const teste = testes.find((valor) => valor.chave === chave);
  if (teste) return montar(teste, { de, rotulo: teste.rotulo }, testeCom);
  const dano = ficha.ataques.flatMap(({ danos }) => danos).find(({ valor }) => valor.chave === chave);
  const dado = dano?.dado ? interpretarFormula(dano.dado) : null;
  if (!dano || !dado) return rolagemInexistente;
  const rotulo = comObservacao(dano.valor.rotulo, dano.tipo);
  return montar(dano.valor, { de, rotulo, ehDano: true }, (bonus) => ({ ...dado, bonus: dado.bonus + bonus }));
}

/** Os das armas equipadas que já dá para rolar. */
export function danosDaFicha({ ataques }: ValoresDaFicha): readonly DanoParaRolar[] {
  return ataques.flatMap(({ nome, danos }) =>
    danos.flatMap(({ rotulo, dado, tipo, chaveDoTipo, valor }) =>
      dado === null || valor.valor === null
        ? []
        : [
            {
              chave: valor.chave,
              nome: danos.length > 1 ? comObservacao(nome, rotulo.toLowerCase()) : nome,
              escrito: `${valor.escrito} ${tipo}`,
              tipo: chaveDoTipo,
            },
          ],
    ),
  );
}

function montar(
  { valor, faltam, ressalvas, situacionais }: ValorDaFicha,
  rolagem: { readonly de: string; readonly rotulo: string; readonly ehDano?: true },
  comBonus: (bonus: number) => Formula,
): RolagemAchada {
  if (valor === null) {
    return falha("dados-invalidos", `Ainda não dá para rolar ${rolagem.rotulo}. Falta: ${faltam.join(", ")}.`);
  }
  const avisos = [...ressalvas, ...situacionais.map((situacional) => `À parte: ${situacional}.`)];
  return { ok: true, pronta: { ...rolagem, formula: comBonus(valor), avisos } };
}
