import { juntarProblemas, problemasDe, type Problema, type Regra } from "./esquema";
import {
  arrumar,
  camposQueFaltam,
  escreverNoFormulario,
  type Campo,
  type Rascunho,
} from "./formulario";
import { congelar } from "./imutavel";
import { falha, type Falha } from "./resultado";

/**
 * Do que o Mestre preencheu aos dados, conferidos por `regra`. `completar` acrescenta o
 * que não vem do formulário, e `conferir` vê o que só a forma dele diz. Quem chama garante que `regra` aceita só um `T`.
 */
export function montarDoRascunho<T extends object>(
  campos: readonly Campo[],
  rascunho: Rascunho,
  regra: Regra,
  completar: (arrumado: Rascunho) => Rascunho = (arrumado) => arrumado,
  conferir: (arrumado: Rascunho) => readonly Problema[] = () => [],
): { readonly ok: true; readonly dados: T } | Falha {
  const arrumado = arrumar(campos, rascunho);
  const dados = completar(arrumado);
  const faltas = camposQueFaltam(campos, arrumado);
  const problemas =
    faltas.length > 0 ? faltas : [...problemasDe(regra, dados), ...conferir(arrumado)];
  if (problemas.length > 0) {
    const escritos = problemas.map((problema) => escreverNoFormulario(campos, arrumado, problema));
    return falha("dados-invalidos", `${juntarProblemas(escritos)}.`);
  }
  return { ok: true, dados: congelar(copiar(dados)) as unknown as T };
}

/** Os dados são JSON: assim, nada do que a tela ainda tem na mão é congelado ou muda o item. */
function copiar<T>(dados: T): T {
  return JSON.parse(JSON.stringify(dados)) as T;
}
