import {
  comSinal,
  ehTextoFormatado,
  escreverProblema,
  modificador,
  proficienciaPorDesafio,
  type Lugar,
  type TextoFormatado,
} from "../../src/regras";
import { ehObjeto, type Objeto } from "./arquivos";
import type { Glossario } from "./glossario";
import { chaveDoNome, idDe, type ItemEscrito } from "./itens";
import type { Livro } from "./livros";
import { impressao, type Esperado, type PaginasDoLote } from "./lotes";
import type { TextoDoLivro, Vocabulario } from "./texto-do-livro";

/** O que o app aceitaria, mas pode ser um erro de extração, de leitura ou de tradução. */
export interface Suspeita {
  /** Muda se a suspeita mudar: é por ele que ela é aceita. */
  readonly id: string;
  readonly item: string;
  readonly tipo: TipoDeSuspeita;
  /** O lugar e o que há de errado. */
  readonly texto: string;
}

export const tiposDeSuspeita = {
  "texto-diferente": "Texto diferente do livro",
  "coluna-misturada": "Coluna misturada",
  "campo-vazio": "Campo vazio",
  "palavra-partida": "Palavra partida",
  "caractere-estranho": "Caractere estranho",
  "texto-cortado": "Texto cortado",
  "numero-fora-da-faixa": "Número fora da faixa",
  "diferente-da-lista": "Diferente da lista de esperados",
  "chave-diferente": "Chave diferente do nome em inglês",
  "traducao-divergente": "Tradução divergente",
} as const;
export type TipoDeSuspeita = keyof typeof tiposDeSuspeita;

export interface ContextoDoItem {
  readonly livro: Livro;
  readonly lote: PaginasDoLote;
  readonly texto: TextoDoLivro;
  readonly vocabulario: Vocabulario;
  readonly glossario: Glossario;
  /** `undefined` se o item não está na lista. */
  readonly esperado: Esperado | undefined;
}

/** O terceiro é a frase em que está, se o segundo não a cita. */
type Achado = readonly [TipoDeSuspeita, string, string?];

/** Só faz sentido para um item que o módulo de regras aceita. */
export function suspeitasDoItem(item: ItemEscrito, contexto: ContextoDoItem): readonly Suspeita[] {
  const achados: Achado[] = [
    ...suspeitasDaIdentidade(item, contexto),
    ...textosDe(item).flatMap((texto) => suspeitasDoTexto(texto, contexto)),
    ...formulasDe(item.dados, ["dados"]).flatMap(({ lugar, texto }) => dadosDiferentes(lugar, texto, contexto)),
    ...listasVazias(item.dados, ["dados"]),
    ...(item.tipo === "inimigo" ? suspeitasDoInimigo(item.dados as DadosDeInimigo) : []),
  ];
  const id = idDe(item);
  const iguais = Map.groupBy(achados, ([tipo, texto]) => `${id} ${tipo} ${texto}`);
  return [...iguais].map(([chave, ocorrencias]) => {
    const [tipo, texto] = ocorrencias[0]!;
    // Com as frases, aceitar uma ocorrência não aceita outra que apareça depois.
    const frases = ocorrencias.map(([, , frase]) => frase ?? "").join("");
    return { id: impressao(chave + frases).slice(0, 8), item: id, tipo, texto };
  });
}

const em = (lugar: Lugar, texto: string) => escreverProblema({ lugar, texto });
const citar = (texto: string) => `“${texto}”`;

function suspeitasDaIdentidade(item: ItemEscrito, contexto: ContextoDoItem): Achado[] {
  const { livro, lote, esperado, glossario } = contexto;
  const { tipo, chave, nome, nomeOriginal, referencia } = item as {
    tipo: string;
    chave: string;
    nome: string;
    nomeOriginal: string;
    referencia: { pagina: number };
  };
  const achados: Achado[] = [];
  const certa = chaveDoNome(nomeOriginal);
  if (chave !== certa) {
    achados.push(["chave-diferente", `chave: é “${chave}”, e a de “${nomeOriginal}” seria “${certa}”`]);
  }
  const divergente = glossario.nomeDivergente({ tipo, nome, nomeOriginal }, livro);
  if (divergente) achados.push(["traducao-divergente", `nome: ${divergente}`]);
  const { pagina } = referencia;
  if (!esperado) {
    if (pagina < lote.de || pagina > lote.ate) {
      achados.push([
        "numero-fora-da-faixa",
        `referencia.pagina: ${pagina} não é uma das páginas do lote, ${lote.de} a ${lote.ate}`,
      ]);
    }
    return achados;
  }
  const naLista = { nome: esperado.nome, "referencia.pagina": esperado.pagina, ...esperado.confere };
  for (const [caminho, valor] of Object.entries(naLista)) {
    const escrito = caminho.split(".").reduce<unknown>((dentro, campo) => (ehObjeto(dentro) ? dentro[campo] : undefined), item);
    if (emOrdem(escrito) !== emOrdem(valor)) {
      achados.push(["diferente-da-lista", `${caminho}: é ${mostrar(escrito)}, e a lista diz ${mostrar(valor)}`]);
    }
  }
  return achados;
}

/** A ordem de uma lista, como a das classes de uma magia, não importa. */
function emOrdem(valor: unknown): string {
  return JSON.stringify(Array.isArray(valor) ? valor.toSorted() : valor) ?? "nada";
}

function mostrar(valor: unknown): string {
  if (Array.isArray(valor)) return valor.toSorted().join(", ") || "vazio";
  return typeof valor === "string" ? `“${valor}”` : String(valor ?? "vazio");
}

interface TextoDoItem {
  readonly lugar: Lugar;
  readonly texto: string;
  /** Um parágrafo inteiro, que termina com um ponto. */
  readonly paragrafo: boolean;
}

/** O que não é texto do livro: chaves, dados rolados e o nome em inglês. */
const foraDoLivro = new Set(["chave", "tipo", "nomeOriginal", "formula"]);
const pareceChave = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Os textos do item que devem estar no livro, com o lugar de cada um. */
function textosDe(valor: unknown, lugar: Lugar = [], emEfeito = false): TextoDoItem[] {
  if (typeof valor === "string") {
    return pareceChave.test(valor) ? [] : [{ lugar, texto: valor, paragrafo: false }];
  }
  if (lugar.at(-1) === "texto" && ehTextoFormatado(valor)) return paragrafosDe(valor, lugar);
  if (Array.isArray(valor)) {
    return valor.flatMap((dentro, indice) => textosDe(dentro, [...lugar, indice], emEfeito));
  }
  if (!ehObjeto(valor)) return [];
  return Object.entries(valor).flatMap(([campo, dentro]) => {
    // O nome de uma escolha ou de um recurso é um rótulo da Ficha.
    if (foraDoLivro.has(campo) || (emEfeito && campo === "nome")) return [];
    // "Ataque Extra: três ataques": o que vem depois dos dois-pontos distingue níveis, no app.
    const lido = campo === "nome" && typeof dentro === "string" ? dentro.split(": ")[0] : dentro;
    return textosDe(lido, [...lugar, campo], emEfeito || campo === "efeitos");
  });
}

/** Os dados rolados que o app usa, como os de um dano ou dos PV de um Inimigo. */
function formulasDe(valor: unknown, lugar: Lugar): Pick<TextoDoItem, "lugar" | "texto">[] {
  if (Array.isArray(valor)) return valor.flatMap((dentro, indice) => formulasDe(dentro, [...lugar, indice]));
  if (!ehObjeto(valor)) return [];
  return Object.entries(valor).flatMap(([campo, dentro]) =>
    campo === "formula" && typeof dentro === "string"
      ? [{ lugar: [...lugar, campo], texto: dentro }]
      : formulasDe(dentro, [...lugar, campo]),
  );
}

function paragrafosDe(texto: TextoFormatado, lugar: Lugar): TextoDoItem[] {
  return texto.map(({ tipo, trechos }) => ({
    lugar,
    texto: trechos.map((trecho) => ("texto" in trecho ? trecho.texto : "")).join(""),
    paragrafo: tipo === "paragrafo",
  }));
}

function suspeitasDoTexto({ lugar, texto, paragrafo }: TextoDoItem, contexto: ContextoDoItem): Achado[] {
  if (/^[-–—?.…\s]*$/.test(texto)) {
    return [["campo-vazio", em(lugar, `${citar(texto)} parece um lugar por preencher`)]];
  }
  const estranhos = texto.match(/[\ufffd|\p{Co}\p{Cc}]/gu);
  const hifens = texto.match(/\p{L}+[-‐] \p{L}+/gu) ?? [];
  // A partir daqui, o resto só repetiria o mesmo problema.
  if (estranhos) return [["caractere-estranho", em(lugar, citar([...new Set(estranhos)].join(" "))), texto]];
  if (hifens.length > 0) return hifens.map((parte) => ["palavra-partida", em(lugar, citar(parte)), texto]);
  return [
    ...(contexto.livro.idioma === "pt" && !contexto.livro.traducaoAutomatica
      ? [
          ...diferencas(lugar, texto, contexto),
          ...contexto.vocabulario
            .partidas(texto)
            .map(({ partes, inteira }): Achado => [
              "palavra-partida",
              em(lugar, `“${partes}” parece ser “${inteira}”`),
              texto,
            ]),
        ]
      : dadosDiferentes(lugar, texto, contexto)),
    ...(paragrafo && !/[.!?:;…)”"'’]$/.test(texto.trim())
      ? [["texto-cortado", em(lugar, `${citar(texto)} não termina com um ponto`)] as const]
      : []),
    ...contexto.glossario
      .termosDivergentes(texto, contexto.livro)
      .map((divergencia): Achado => ["traducao-divergente", em(lugar, divergencia), texto]),
    ...numerosEstranhos(texto).map((problema): Achado => ["numero-fora-da-faixa", em(lugar, problema), texto]),
  ];
}

const nasPaginas = ({ lote: { de, ate, tambem } }: ContextoDoItem) =>
  `nas páginas ${de} a ${ate}${tambem.length > 0 ? ` nem em ${tambem.join(", ")}` : ""}`;

/** Frase a frase, porque um quadro ou uma figura no meio do texto separa duas delas. */
function diferencas(lugar: Lugar, texto: string, contexto: ContextoDoItem): Achado[] {
  return texto.split(/(?<=[.!?:;])\s+/).flatMap((frase): Achado[] => {
    const diferenca = contexto.texto.comparar(frase);
    if (diferenca.tipo === "igual") return [];
    if (diferenca.tipo === "misturado") {
      return [["coluna-misturada", em(lugar, `${citar(frase)} junta partes de lugares diferentes`)]];
    }
    const onde = `difere em “${diferenca.palavra}”`;
    return [["texto-diferente", em(lugar, `${citar(frase)} não está assim ${nasPaginas(contexto)}: ${onde}`)]];
  });
}

const DADO = /\b\d*d\d+\b/g;

/** Um texto traduzido ou revisado não se compara, mas os dados rolados são os mesmos. */
function dadosDiferentes(lugar: Lugar, texto: string, contexto: ContextoDoItem): Achado[] {
  const doLivro = new Set(contexto.texto.texto.match(DADO));
  const ausentes = new Set((texto.match(DADO) ?? []).filter((dado) => !doLivro.has(dado)));
  return [...ausentes].map((dado) => [
    "texto-diferente",
    em(lugar, `${dado} não está ${nasPaginas(contexto)}`),
    texto,
  ]);
}

const LADOS = new Set([2, 3, 4, 6, 8, 10, 12, 20, 100]);

function numerosEstranhos(texto: string): string[] {
  const problemas: string[] = [];
  for (const [dado, lados] of texto.matchAll(/\b\d*d(\d+)\b/g)) {
    if (!LADOS.has(Number(lados))) problemas.push(`“${dado}” não é um dado`);
  }
  for (const [medida, valor] of texto.matchAll(/(\d[\d.]*(?:,\d+)?) (?:metros?|m)\b/g)) {
    // 1 pé é 0,3 metro.
    const centimetros = Math.round(Number(valor!.replaceAll(".", "").replace(",", ".")) * 100);
    if (centimetros % 30 !== 0) problemas.push(`“${medida}” não vem de uma medida em pés`);
  }
  for (const [conta, escrita, formula] of texto.matchAll(/\b(\d+) \((\d+d\d+(?: ?[-+–−] ?\d+)?)\)/g)) {
    const media = mediaDe(formula!);
    if (media !== Number(escrita)) problemas.push(`“${conta}”: a média é ${media}`);
  }
  return problemas;
}

/** De "2d6 + 3", arredondada para baixo. */
function mediaDe(formula: string): number {
  const [, dados, lados, sinal, soma] = /^(\d+)d(\d+)(?: ?([-+–−]) ?(\d+))?$/.exec(formula) ?? [];
  const extra = Number(soma ?? 0) * (sinal === "+" ? 1 : -1);
  return Math.floor((Number(dados) * (Number(lados) + 1)) / 2 + extra);
}

function listasVazias(valor: unknown, lugar: Lugar): Achado[] {
  if (Array.isArray(valor)) {
    if (valor.length === 0) return [["campo-vazio", em(lugar, "a lista está vazia")]];
    return valor.flatMap((dentro, indice) => listasVazias(dentro, [...lugar, indice]));
  }
  if (!ehObjeto(valor)) return [];
  return Object.entries(valor).flatMap(([campo, dentro]) =>
    // Um círculo sem espaços e uma CA sem atributos são listas vazias de propósito.
    campo === "efeitos" || campo === "conjuracao" ? [] : listasVazias(dentro, [...lugar, campo]),
  );
}

interface AcaoDeInimigo {
  readonly nome: string;
  readonly ataque?: number;
  readonly salvaguarda?: { readonly cd: number };
}

interface DadosDeInimigo extends Objeto {
  readonly nd: number;
  readonly pv: { readonly media: number; readonly formula?: string };
  readonly atributos: Readonly<Record<string, number>>;
  readonly acoesLendarias?: { readonly opcoes: readonly AcaoDeInimigo[] };
}

/** Um ataque é a proficiência mais um dos modificadores; uma CD, 8 mais isso. */
function suspeitasDoInimigo(inimigo: DadosDeInimigo): Achado[] {
  const { nd, pv, atributos, acoesLendarias } = inimigo;
  const achados: Achado[] = [];
  const suspeitar = (texto: string) => achados.push(["numero-fora-da-faixa", texto]);
  if (pv.formula && /^\d+d\d+([+-]\d+)?$/.test(pv.formula) && mediaDe(pv.formula) !== pv.media) {
    suspeitar(`dados.pv: a média de ${pv.formula} é ${mediaDe(pv.formula)}, e não ${pv.media}`);
  }
  const bonus = Object.values(atributos).map((valor) => proficienciaPorDesafio(nd) + modificador(valor));
  const possiveis = [...new Set(bonus)].sort((a, b) => a - b);
  const listar = (valores: readonly string[]) => `${valores.slice(0, -1).join(", ")} ou ${valores.at(-1)}`;
  const acoes = ["tracos", "acoes", "acoesBonus", "reacoes"].flatMap(
    (campo) => (inimigo[campo] as AcaoDeInimigo[] | undefined) ?? [],
  );
  for (const { nome, ataque, salvaguarda } of [...acoes, ...(acoesLendarias?.opcoes ?? [])]) {
    if (ataque !== undefined && !possiveis.includes(ataque)) {
      const certos = listar(possiveis.map(comSinal));
      suspeitar(`${nome}: ataque ${comSinal(ataque)}; pelos atributos seria ${certos}`);
    }
    if (salvaguarda && !possiveis.includes(salvaguarda.cd - 8)) {
      const certas = listar(possiveis.map((valor) => String(valor + 8)));
      suspeitar(`${nome}: CD ${salvaguarda.cd}; pelos atributos seria ${certas}`);
    }
  }
  return achados;
}
