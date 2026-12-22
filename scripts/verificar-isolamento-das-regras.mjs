// Falha se algum arquivo de src/regras importar algo de fora de src/regras:
// Svelte, Tauri, Node ou qualquer outro pacote. O uso de globais do DOM é
// barrado pelo tsconfig.regras.json, que não inclui a lib DOM.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pastaDasRegras = join(raiz, "src", "regras");

/** Lista o que o arquivo importa; `null` indica um caminho que não é literal. */
function listarImportacoes(codigo) {
  const fonte = ts.createSourceFile("regras.ts", codigo, ts.ScriptTarget.Latest);
  const destinos = [
    ...fonte.referencedFiles,
    ...fonte.typeReferenceDirectives,
    ...fonte.libReferenceDirectives,
  ].map((referencia) => referencia.fileName);

  const anotar = (no) => destinos.push(no && ts.isStringLiteralLike(no) ? no.text : null);
  const visitar = (no) => {
    if ((ts.isImportDeclaration(no) || ts.isExportDeclaration(no)) && no.moduleSpecifier) {
      anotar(no.moduleSpecifier);
    } else if (ts.isExternalModuleReference(no)) {
      anotar(no.expression);
    } else if (ts.isImportTypeNode(no)) {
      anotar(no.argument.literal);
    } else if (ts.isCallExpression(no) && no.expression.kind === ts.SyntaxKind.ImportKeyword) {
      anotar(no.arguments[0]);
    }
    ts.forEachChild(no, visitar);
  };
  visitar(fonte);
  return destinos;
}

const problemas = [];

for (const entrada of readdirSync(pastaDasRegras, { recursive: true, withFileTypes: true })) {
  if (!entrada.isFile()) continue;
  const arquivo = join(entrada.parentPath, entrada.name);
  const relatar = (motivo) => problemas.push(`${relative(raiz, arquivo)}: ${motivo}`);

  if (!entrada.name.endsWith(".ts")) {
    relatar("só arquivos .ts são permitidos");
    continue;
  }

  for (const destino of listarImportacoes(readFileSync(arquivo, "utf8"))) {
    if (destino === null) {
      relatar("importa um caminho não literal");
      continue;
    }
    const dentroDasRegras =
      destino.startsWith(".") && resolve(dirname(arquivo), destino).startsWith(pastaDasRegras + sep);
    if (!dentroDasRegras) relatar(`importa "${destino}"`);
  }
}

if (problemas.length > 0) {
  console.error("O módulo de regras deve ser TypeScript puro e só importar de src/regras:");
  for (const problema of problemas) console.error(`  ${problema}`);
  process.exit(1);
}
