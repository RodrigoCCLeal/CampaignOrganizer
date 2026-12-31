/** O cadastro de um item do D&D 5e, com os Efeitos dele e o que ele herda dos itens de que faz parte. */
import type { Acervo, CadastroDoSistema, TipoDeItem } from "../../definicao-de-sistema";
import { ehObjeto } from "../../formato";
import type { Campo } from "../../formulario";
import type { ItemGuardado, ItensParaCitar, TipoDaBiblioteca } from "../../tipos-da-biblioteca";
import {
  abrirEfeitos,
  acharReferencias,
  campoDosEfeitos,
  comChavesNovas,
  donosDasEscolhas,
  fecharEfeitos,
  problemasDosSubstitutos,
  type ReferenciasDosDonos,
} from "./formulario-dos-efeitos";
import type { TipoDoDnd5e } from "./itens";

export const cadastro: CadastroDoSistema = {
  abrir: (item, acervo) => abrirEfeitos({ ...item.dados }, herdadosPor(item, acervo)),
  fechar: fecharEfeitos,
  conferir: problemasDosSubstitutos,
  renovarChaves: (item, acervo, nova) => comChavesNovas(item.dados, herdadosPor(item, acervo), nova),
};

/** Os campos dos dados de um tipo. `efeitos` é o campo deles, para onde o tipo os aceita. */
type CamposDosDados = (
  citar: ItensParaCitar,
  efeitos: Campo,
  dosDonos: ReferenciasDosDonos,
) => readonly Campo[];

/** Com o rascunho, os Efeitos também podem citar o que já está nele. */
export function comEfeitos(tipo: TipoDoDnd5e, campos: CamposDosDados): TipoDeItem["campos"] {
  return (rascunho, acervo) => {
    const donos = acharDonos(tipo, rascunho, acervo);
    const alheios = donosDasEscolhas(rascunho).flatMap((dono) => acervo.item(dono.tipo, dono.chave) ?? []);
    const { citar, nomear } = acervo;
    const referencias = acharReferencias(rascunho, {
      donos,
      comEscolhas: tiposDeQualquerPersonagem.includes(tipo)
        ? acervo.itens().filter((item) => tiposComOpcoesParaOutros.includes(item.tipo))
        : [...new Set([...donos, ...alheios])],
    });
    return campos(citar, campoDosEfeitos({ tipo, citar, nomear, referencias }), referencias.dosDonos);
  };
}

/** Os itens de que este faz parte, como a classe de uma subclasse: o Personagem tem os dois. */
function acharDonos(tipo: TipoDaBiblioteca, dados: unknown, acervo: Acervo): readonly ItemGuardado[] {
  if (!ehObjeto(dados)) return [];
  return Object.entries(camposDosDonos[tipo] ?? {}).flatMap(([campo, doDono]) =>
    [dados[campo]].flat().flatMap((chave) => {
      const dono = typeof chave === "string" && acervo.item(doDono, chave);
      return dono ? [dono] : [];
    }),
  );
}

function herdadosPor({ tipo, dados }: ItemGuardado, acervo: Acervo): readonly unknown[] {
  return acharDonos(tipo, dados, acervo).map((dono) => dono.dados);
}

/** Dos tipos que fazem parte de outro item, os campos que dizem de qual, com o tipo dele. */
const camposDosDonos: Partial<Record<TipoDaBiblioteca, Readonly<Record<string, TipoDoDnd5e>>>> = {
  subclasse: { classe: "classe" },
  "sub-raca": { raca: "raca" },
  "caracteristica-opcional": { classes: "classe", subclasses: "subclasse" },
};

/** Podem estar com um Personagem de qualquer raça e classe. */
const tiposDeQualquerPersonagem: readonly TipoDaBiblioteca[] = ["antecedente", "talento", "item-magico"];
/** Onde a Ficha procura as opções que um item toma de outro. */
const tiposComOpcoesParaOutros: readonly TipoDaBiblioteca[] = [
  "raca",
  "sub-raca",
  "classe",
  "subclasse",
  "antecedente",
];
