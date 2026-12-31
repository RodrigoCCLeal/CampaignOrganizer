/**
 * O que `npm run check:regras` confere: as regras só importam de si mesmas, e cada Sistema fica isolado do
 * que é comum e dos outros. As regras estão explicadas em `docs/desenvolvimento.md`, em "O isolamento dos
 * Sistemas". Aqui não há disco: quem lê os arquivos é `verificar-isolamento-das-regras.mjs`.
 */
import { parse } from "svelte/compiler";
import ts from "typescript";

export interface Arquivo {
  /** A partir da raiz do repositório e com "/", como "src/regras/links.ts". */
  readonly caminho: string;
  readonly texto: string;
}

/** Os únicos módulos comuns que podem importar um Sistema e dizer o nome dele. */
const LISTA_NAS_REGRAS = "src/regras/sistemas";
const PUBLICO_NAS_REGRAS = "src/regras/publico-dos-sistemas";
const TELAS = "src/interface/sistemas";
const pontosDeLigacao = [LISTA_NAS_REGRAS, PUBLICO_NAS_REGRAS, TELAS];

const INTERFACE_PUBLICA = "src/regras/index";

/** Como mais se chama um Sistema, pela pasta, além do que `sistema.ts` diz. */
const outrosNomes: Readonly<Record<string, readonly string[]>> = {
  dnd5e: ["dnd", "Dungeons & Dragons"],
};

interface Importacao {
  /** `null` se não é um texto fixo. */
  readonly destino: string | null;
  /** Os nomes que traz, como são em `destino`; `null` se o traz inteiro. */
  readonly nomes: readonly string[] | null;
  /** Onde começa, no texto do arquivo. */
  readonly posicao: number;
  /** Onde acaba: é onde está o destino, se ela ocupa mais de uma linha. */
  readonly fim: number;
}

type Relatar = (caminho: string, linha: number, motivo: string) => void;

interface SistemaNoCodigo {
  readonly pasta: string;
  readonly nome: string;
  /** Acha onde um texto o cita. */
  readonly citacoes: RegExp;
  /** O que ele exporta para fora das regras. */
  readonly publicos: ReadonlySet<string>;
}

/** Cada um com o arquivo, a linha e o que está errado. Nenhum, se está tudo certo. */
export function problemasDeIsolamento(arquivos: readonly Arquivo[]): readonly string[] {
  const problemas: string[] = [];
  const relatar: Relatar = (caminho, linha, motivo) => {
    problemas.push(`${caminho}:${linha}: ${motivo}`);
  };
  const sistemas = acharSistemas(arquivos, relatar);
  const nomeDe = (pasta: string) => sistemas.find((sistema) => sistema.pasta === pasta)?.nome ?? pasta;

  for (const arquivo of arquivos) {
    const { caminho, texto } = arquivo;
    const nasRegras = caminho.startsWith("src/regras/");
    const modulo = semExtensao(caminho);
    const dono = pastaDoSistema(modulo);
    const ehPonto = pontosDeLigacao.some((ponto) => caminho === `${ponto}.ts`);
    if (nasRegras && !caminho.endsWith(".ts")) {
      relatar(caminho, 1, "o módulo de regras só tem arquivos .ts");
      continue;
    }

    const conferirImportacao = ({ destino, nomes }: Importacao): string | null => {
      if (destino === null) return "importa um caminho calculado, ou por import.meta.glob, e não dá para conferi-lo";
      const alvo = resolver(modulo, destino);
      if (nasRegras && !alvo?.startsWith("src/regras/")) {
        return `importa "${destino}": as regras são TypeScript puro e só importam de src/regras`;
      }
      if (alvo === null) return null;
      if (nasRegras && alvo === INTERFACE_PUBLICA) {
        return `importa "${destino}": a interface pública é só para quem está fora das regras`;
      }
      if (!nasRegras && alvo.startsWith("src/regras/")) {
        if (alvo !== INTERFACE_PUBLICA) {
          return `importa "${destino}": a interface só usa as regras por src/regras/index.ts`;
        }
        if (ehPonto) return null;
        if (nomes === null) return `importa "${destino}" inteiro: diga os nomes, para dar para conferi-los`;
        for (const { pasta, nome, publicos } of sistemas) {
          const achado = pasta !== dono && nomes.find((importado) => publicos.has(importado));
          if (achado) return `importa "${achado}", que é só do Sistema ${nome}`;
        }
        return null;
      }
      const donoDoAlvo = pastaDoSistema(alvo);
      if (dono !== null) {
        if (donoDoAlvo !== null && donoDoAlvo !== dono) {
          return `o Sistema ${nomeDe(dono)} importa o Sistema ${nomeDe(donoDoAlvo)} ("${destino}")`;
        }
        if (pontosDeLigacao.includes(alvo)) {
          return `o Sistema ${nomeDe(dono)} importa "${destino}", que junta os de todos`;
        }
        return null;
      }
      if (donoDoAlvo !== null && !ehPonto) {
        return `importa o Sistema ${nomeDe(donoDoAlvo)} ("${destino}"): o que é comum chega a ele por ${
          nasRegras ? "DefinicaoDeSistema" : "obterTelas()"
        }`;
      }
      if (alvo === PUBLICO_NAS_REGRAS && modulo !== INTERFACE_PUBLICA) {
        return `importa "${destino}", que só src/regras/index.ts pode importar`;
      }
      return null;
    };

    // Uma importação errada já diz o que há de errado na linha: a pasta no caminho não é outro problema.
    const linhasComProblema = new Set<number>();
    if (/\.(svelte|ts|js)$/.test(caminho)) {
      const importacoes = lerImportacoes(arquivo, relatar);
      for (const importacao of importacoes) {
        const motivo = conferirImportacao(importacao);
        if (!motivo) continue;
        relatar(caminho, linhaDe(texto, importacao.posicao), motivo);
        const fim = linhaDe(texto, importacao.fim);
        for (let linha = linhaDe(texto, importacao.posicao); linha <= fim; linha++) linhasComProblema.add(linha);
      }
    }

    if (ehPonto) continue;
    const regra = dono === null ? "o que é comum não cita um Sistema" : "um Sistema não cita outro";
    const semEntidades = texto.replaceAll("&amp;", "&");
    for (const { pasta, nome, citacoes } of sistemas) {
      if (pasta === dono) continue;
      if (caminho.search(citacoes) >= 0) relatar(caminho, 1, `tem o Sistema ${nome} no nome do arquivo: ${regra}`);
      const citadas = new Map<number, string>();
      for (const achada of semEntidades.matchAll(citacoes)) {
        const linha = linhaDe(semEntidades, achada.index);
        if (!linhasComProblema.has(linha) && !citadas.has(linha)) citadas.set(linha, achada[0]);
      }
      for (const [linha, achada] of citadas) {
        relatar(caminho, linha, `cita o Sistema ${nome} ("${achada.replace(/\s+/g, " ")}"): ${regra}`);
      }
    }
  }
  return problemas;
}

/** Os de `src/regras/sistemas/`, com o `id` e o `nome` que cada um declara em `sistema.ts`. */
function acharSistemas(
  arquivos: readonly Arquivo[],
  relatar: Relatar,
): readonly SistemaNoCodigo[] {
  const porCaminho = new Map(arquivos.map((arquivo) => [arquivo.caminho, arquivo]));
  const pastas = new Set<string>();
  for (const { caminho } of arquivos) {
    const partes = /^src\/(?:regras|interface)\/sistemas\/(?:([^/]+)\/)?/.exec(caminho);
    if (!partes) continue;
    if (partes[1]) pastas.add(partes[1]);
    else relatar(caminho, 1, "está em sistemas/, mas fora da pasta de um Sistema");
  }
  return [...pastas].map((pasta) => {
    const declaracao = `${LISTA_NAS_REGRAS}/${pasta}/sistema.ts`;
    const texto = porCaminho.get(declaracao)?.texto ?? "";
    const id = /\bid: "([^"]+)"/.exec(texto)?.[1];
    const nome = /\bnome: "([^"]+)"/.exec(texto)?.[1];
    if (!id || !nome) relatar(declaracao, 1, "precisa dizer o id e o nome do Sistema");
    const caminhoDoPublico = `${LISTA_NAS_REGRAS}/${pasta}/publico.ts`;
    const publico = lerPublico(porCaminho.get(caminhoDoPublico)?.texto ?? "");
    for (const linha of publico.linhasIlegiveis) {
      relatar(caminhoDoPublico, linha, 'só pode ter "export { nomes } from", para dar para saber o que é do Sistema');
    }
    return {
      pasta,
      nome: nome ?? pasta,
      citacoes: montarCitacoes([id ?? pasta, pasta, semEdicao(nome ?? pasta), ...(outrosNomes[pasta] ?? [])]),
      publicos: publico.nomes,
    };
  });
}

/** Os nomes que um `publico.ts` exporta e as linhas do que não os diz um a um. */
function lerPublico(texto: string): { readonly nomes: ReadonlySet<string>; readonly linhasIlegiveis: readonly number[] } {
  const fonte = ts.createSourceFile("publico.ts", texto, ts.ScriptTarget.Latest);
  const nomes = new Set<string>();
  const linhasIlegiveis: number[] = [];
  for (const no of fonte.statements) {
    if (ts.isExportDeclaration(no) && no.exportClause && ts.isNamedExports(no.exportClause)) {
      for (const { name } of no.exportClause.elements) nomes.add(name.text);
    } else linhasIlegiveis.push(linhaDe(texto, no.getStart(fonte)));
  }
  return { nomes, linhasIlegiveis };
}

/** "D&D 5e (2014)" é "D&D". */
function semEdicao(nome: string): string {
  return nome.replace(/\s*\(.*\)$/, "").replace(/\s+\S*\d\S*$/, "");
}

/**
 * Um dos nomes do Sistema conta sozinho, com maiúsculas ou minúsculas e mesmo partido entre duas linhas, ou
 * no fim ou no meio de outro nome, como em "MoedasDoDnd5e".
 */
function montarCitacoes(nomes: readonly string[]): RegExp {
  const formas = nomes.flatMap((nome) => {
    const palavras = nome.split(/[\s-]+/);
    const sozinho = palavras.map(semDiferencaDeCaixa).join("[\\s*/-]+");
    const composto = palavras.map((palavra) => escapar(palavra[0]!.toUpperCase() + palavra.slice(1))).join("");
    return [`(?<![\\p{L}\\d])${sozinho}(?!\\p{L})`, `${composto}(?![\\p{Ll}\\d])`];
  });
  return new RegExp(formas.join("|"), "gu");
}

/** Só em parte da expressão, porque no meio de outro nome a maiúscula é o que diz onde ele começa. */
function semDiferencaDeCaixa(palavra: string): string {
  return [...palavra]
    .map((letra) => (/\p{L}/u.test(letra) ? `[${letra.toLowerCase()}${letra.toUpperCase()}]` : escapar(letra)))
    .join("");
}

function escapar(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}

/** A do Sistema de que o módulo é, ou `null` se ele é comum. */
function pastaDoSistema(modulo: string): string | null {
  return /^src\/(?:regras|interface)\/sistemas\/([^/]+)/.exec(modulo)?.[1] ?? null;
}

function semExtensao(caminho: string): string {
  return caminho.replace(/\.(svelte|ts|js)$/, "");
}

/** O módulo, a partir da raiz e sem a extensão; `null` se é um pacote. */
function resolver(modulo: string, destino: string): string | null {
  // O Vite aceita também um caminho a partir da raiz.
  if (!/^[./]/.test(destino)) return null;
  const partes = destino.startsWith("/") ? [] : modulo.split("/").slice(0, -1);
  for (const parte of destino.replace(/[?#].*$/, "").split("/")) {
    if (parte === "..") partes.pop();
    else if (parte !== "." && parte !== "") partes.push(parte);
  }
  const caminho = semExtensao(partes.join("/"));
  return caminho === "src/regras" ? INTERFACE_PUBLICA : caminho;
}

function linhaDe(texto: string, posicao: number): number {
  return texto.slice(0, posicao).split("\n").length;
}

function lerImportacoes({ caminho, texto }: Arquivo, relatar: Relatar): readonly Importacao[] {
  if (!caminho.endsWith(".svelte")) return importacoesDoTypeScript(texto);
  try {
    return importacoesDoSvelte(texto);
  } catch (erro) {
    // O Svelte põe no erro onde ele está; `npm run check:interface` diz o resto.
    const { start } = erro as { readonly start?: { readonly line: number } };
    relatar(caminho, start?.line ?? 1, "tem um erro de sintaxe, e não dá para conferi-lo");
    return [];
  }
}

function importacoesDoTypeScript(texto: string): readonly Importacao[] {
  const fonte = ts.createSourceFile("modulo.ts", texto, ts.ScriptTarget.Latest);
  const importacoes: Importacao[] = [
    ...fonte.referencedFiles,
    ...fonte.typeReferenceDirectives,
    ...fonte.libReferenceDirectives,
  ].map(({ fileName, pos, end }) => ({ destino: fileName, nomes: [], posicao: pos, fim: end }));

  const anotar = (no: ts.Node, destino: ts.Node | undefined, nomes: readonly string[] | null = null) =>
    importacoes.push({
      destino: destino && ts.isStringLiteralLike(destino) ? destino.text : null,
      nomes,
      posicao: no.getStart(fonte),
      fim: no.getEnd(),
    });
  const visitar = (no: ts.Node): void => {
    if (ts.isImportDeclaration(no)) {
      const lista = no.importClause?.namedBindings;
      anotar(no, no.moduleSpecifier, lista && ts.isNamespaceImport(lista) ? null : nomesDeOrigem(lista?.elements));
    } else if (ts.isExportDeclaration(no) && no.moduleSpecifier) {
      const lista = no.exportClause;
      anotar(no, no.moduleSpecifier, lista && ts.isNamedExports(lista) ? nomesDeOrigem(lista.elements) : null);
    } else if (ts.isExternalModuleReference(no)) {
      anotar(no, no.expression);
    } else if (ts.isImportTypeNode(no)) {
      const { argument: destino, qualifier } = no;
      anotar(
        no,
        ts.isLiteralTypeNode(destino) ? destino.literal : undefined,
        qualifier ? [qualifier.getText(fonte).split(".")[0]!] : null,
      );
    } else if (ts.isCallExpression(no)) {
      if (no.expression.kind === ts.SyntaxKind.ImportKeyword) anotar(no, no.arguments[0]);
      else if (ehGlobDoVite(no.expression)) anotar(no, undefined);
    }
    ts.forEachChild(no, visitar);
  };
  visitar(fonte);
  return importacoes;
}

/** `import.meta.glob`, que importa tudo o que combinar. */
function ehGlobDoVite(no: ts.Expression): boolean {
  return ts.isPropertyAccessExpression(no) && ts.isMetaProperty(no.expression) && no.name.text.startsWith("glob");
}

function nomesDeOrigem(
  lista: ts.NodeArray<ts.ImportSpecifier> | ts.NodeArray<ts.ExportSpecifier> | undefined,
): readonly string[] {
  return [...(lista ?? [])].map(({ propertyName, name }) => (propertyName ?? name).text);
}

/**
 * Os nós que importam algo começam todos por "import" ou "export": a árvore do Svelte diz onde estão, no
 * código e na marcação, e o TypeScript os lê como em qualquer outro arquivo.
 */
function importacoesDoSvelte(texto: string): readonly Importacao[] {
  const importacoes: Importacao[] = [];
  const visitar = (valor: unknown): void => {
    if (Array.isArray(valor)) return valor.forEach(visitar);
    if (typeof valor !== "object" || valor === null) return;
    const no = valor as Readonly<Record<string, unknown>>;
    const { type, start, end } = no;
    if (typeof type === "string" && typeof start === "number" && typeof end === "number") {
      const trecho = texto.slice(start, end);
      if (/^(Import|Export|TSImport|MetaProperty|CallExpression)/.test(type) && /^(import|export)\b/.test(trecho)) {
        // Fora de um tipo, `import("...").Nome` seria uma importação dinâmica.
        const antes = type === "TSImportType" ? "type Tipo = " : "";
        const achadas = importacoesDoTypeScript(antes + trecho);
        const inicio = start - antes.length;
        importacoes.push(...achadas.map((achada) => ({
          ...achada,
          posicao: inicio + achada.posicao,
          fim: inicio + achada.fim,
        })));
        if (achadas.length > 0) return;
      }
    }
    Object.values(no).forEach(visitar);
  };
  visitar(parse(texto, { modern: true }));
  return importacoes;
}
