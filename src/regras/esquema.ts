/**
 * Confere dados vindos de fora e anota cada problema com o lugar em que está,
 * para quem fez o arquivo saber o que corrigir.
 */
import { ehObjeto } from "./formato";
import { ehTextoFormatado, linksDoTexto, temConteudo, type TextoFormatado } from "./texto-formatado";

/** Os campos e as posições, a partir de 0, que levam a um valor. Vazio no começo do arquivo. */
export type Lugar = readonly (string | number)[];

export interface Problema {
  readonly lugar: Lugar;
  readonly texto: string;
}

/** Anota os problemas do valor em `problemas`. */
export type Regra = (valor: unknown, lugar: Lugar, problemas: Problema[]) => void;

export function problemasDe(regra: Regra, valor: unknown): readonly Problema[] {
  const problemas: Problema[] = [];
  regra(valor, [], problemas);
  return problemas;
}

export const FALTA = "falta";

export type Campos = Readonly<Record<string, Regra>>;

/** Um campo desconhecido também é problema: pode ser um opcional com o nome errado. */
export function objeto(obrigatorios: Campos, opcionais: Campos = {}): Regra {
  return (valor, lugar, problemas) => {
    if (!ehObjeto(valor)) return anotar(problemas, lugar, "deve ser um objeto");
    for (const [campo, regra] of Object.entries(obrigatorios)) {
      if (valor[campo] === undefined) anotar(problemas, [...lugar, campo], FALTA);
      else regra(valor[campo], [...lugar, campo], problemas);
    }
    for (const [campo, regra] of Object.entries(opcionais)) {
      if (valor[campo] !== undefined) regra(valor[campo], [...lugar, campo], problemas);
    }
    for (const campo of Object.keys(valor)) {
      if (Object.hasOwn(obrigatorios, campo) || Object.hasOwn(opcionais, campo)) continue;
      anotar(problemas, [...lugar, campo], "este campo não existe");
    }
  };
}

export function lista(regra: Regra, { minimo = 0, maximo = Infinity } = {}): Regra {
  return (valor, lugar, problemas) => {
    if (!Array.isArray(valor)) return anotar(problemas, lugar, "deve ser uma lista");
    if (valor.length < minimo) anotar(problemas, lugar, "não pode ser uma lista vazia");
    if (valor.length > maximo) anotar(problemas, lugar, `não pode ter mais de ${maximo} itens`);
    valor.forEach((item, indice) => regra(item, [...lugar, indice], problemas));
  };
}

export const texto = conferir(
  (valor) => typeof valor === "string" && valor.trim() !== "",
  "deve ser um texto não vazio",
);

export const logico = conferir((valor) => typeof valor === "boolean", "deve ser true ou false");

export function inteiro(minimo: number, maximo = Number.MAX_SAFE_INTEGER): Regra {
  const limite = maximo === Number.MAX_SAFE_INTEGER ? `a partir de ${minimo}` : `de ${minimo} a ${maximo}`;
  return conferir(
    (valor) => Number.isInteger(valor) && Number(valor) >= minimo && Number(valor) <= maximo,
    `deve ser um número inteiro ${limite}`,
  );
}

/** Distância em metros. */
export const metros = conferir(
  (valor) => typeof valor === "number" && Number.isFinite(valor) && valor >= 0,
  "deve ser uma distância em metros",
);

/** Um peso em quilogramas ou outra medida que pode não ser inteira. */
export const medida = conferir(
  (valor) => typeof valor === "number" && Number.isFinite(valor) && valor >= 0,
  "deve ser um número a partir de 0",
);

/** Aceita também `null`, que é o que ainda falta. */
export function ouNada(regra: Regra): Regra {
  return (valor, lugar, problemas) => {
    if (valor !== null) regra(valor, lugar, problemas);
  };
}

export function umDe(valores: readonly unknown[]): Regra {
  return conferir((valor) => valores.includes(valor), `deve ser um destes: ${valores.join(", ")}`);
}

/** Uma das chaves de um conjunto de termos, como os atributos de uma Ficha. */
export function umaChaveDe(termos: object): Regra {
  return umDe(Object.keys(termos));
}

/** O campo `campo` diz qual das formas o objeto tem. Cada regra confere o objeto inteiro. */
export function variante(campo: string, formas: Readonly<Record<string, Regra>>): Regra {
  return (valor, lugar, problemas) => {
    if (!ehObjeto(valor)) return anotar(problemas, lugar, "deve ser um objeto");
    const qual = valor[campo];
    if (qual === undefined) return anotar(problemas, [...lugar, campo], FALTA);
    if (typeof qual === "string" && Object.hasOwn(formas, qual)) {
      return formas[qual]!(valor, lugar, problemas);
    }
    umaChaveDe(formas)(qual, [...lugar, campo], problemas);
  };
}

/**
 * Confere também o que depende de mais de um campo, se cada um já estiver certo. O problema que é
 * de um lugar dentro do valor diz qual, a partir dele.
 */
export function comCondicao<T>(
  regra: Regra,
  conferir: (valor: T) => readonly (string | Problema)[],
): Regra {
  return (valor, lugar, problemas) => {
    const antes = problemas.length;
    regra(valor, lugar, problemas);
    if (problemas.length > antes) return;
    for (const problema of conferir(valor as T)) {
      if (typeof problema === "string") anotar(problemas, lugar, problema);
      else anotar(problemas, [...lugar, ...problema.lugar], problema.texto);
    }
  };
}

export const chave = conferir(
  (valor) => typeof valor === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(valor),
  "deve ter só letras minúsculas sem acento, números e hifens",
);

/** Como "2014-08-19". */
export const data = conferir((valor) => {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const lida = new Date(`${valor}T00:00:00Z`);
  // Um dia que não existe vira outro ou não é lido.
  return !Number.isNaN(lida.getTime()) && lida.toISOString().startsWith(valor);
}, "deve ser uma data, como 2014-08-19");

/** Dados e números somados, como "2d6+3". */
export const formula = conferir(
  (valor) => typeof valor === "string" && /^\d+(d\d+)?([+-]\d+(d\d+)?)*$/.test(valor),
  "deve ser uma fórmula, como 2d6+3",
);

/** Um Pacote não conhece os itens da Campanha, por isso não pode ter links. */
export const textoFormatadoSemLinks = conferir(
  (valor) => ehTextoFormatado(valor) && linksDoTexto(valor).length === 0,
  "deve ser um texto formatado, sem links",
);

export const textoFormatadoComConteudo: Regra = (valor, lugar, problemas) => {
  const antes = problemas.length;
  textoFormatadoSemLinks(valor, lugar, problemas);
  if (problemas.length === antes && !temConteudo(valor as TextoFormatado)) {
    anotar(problemas, lugar, "não pode ficar em branco");
  }
};

function conferir(ehValido: (valor: unknown) => boolean, problema: string): Regra {
  return (valor, lugar, problemas) => {
    if (!ehValido(valor)) anotar(problemas, lugar, problema);
  };
}

const MAXIMO_DE_PROBLEMAS_NA_MENSAGEM = 3;

/** Só os primeiros, para a mensagem caber na tela, e quantos são os outros. */
export function juntarProblemas(escritos: readonly string[]): string {
  const mostrados = escritos.slice(0, MAXIMO_DE_PROBLEMAS_NA_MENSAGEM).join("; ");
  const resto = escritos.length - MAXIMO_DE_PROBLEMAS_NA_MENSAGEM;
  return resto > 0
    ? `${mostrados}; e mais ${resto} ${resto === 1 ? "problema" : "problemas"}`
    : mostrados;
}

export function anotar(problemas: Problema[], lugar: Lugar, texto: string): void {
  problemas.push({ lugar, texto });
}

/** Como "dados.acoes, 2º: nome: falta", para quem fez o arquivo. */
export function escreverProblema({ lugar, texto }: Problema): string {
  let escrito = "";
  for (const parte of lugar) {
    if (typeof parte === "number") escrito += `, ${parte + 1}º: `;
    else escrito += escrito === "" || escrito.endsWith(": ") ? parte : `.${parte}`;
  }
  return escrito === "" || escrito.endsWith(": ") ? escrito + texto : `${escrito}: ${texto}`;
}
