// Falha se as regras importarem algo de fora de src/regras, ou se o que é comum e
// cada Sistema não estiverem isolados. O que é conferido está em isolamento.ts;
// aqui ficam só o disco e o que aparece no terminal. O uso de globais do DOM é
// barrado pelo tsconfig.regras.json, que não inclui a lib DOM.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { problemasDeIsolamento } from "./isolamento.ts";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const arquivos = ["regras", "interface"].flatMap((pasta) =>
  readdirSync(join(raiz, "src", pasta), { recursive: true, withFileTypes: true })
    .filter((entrada) => entrada.isFile())
    .map((entrada) => {
      const arquivo = join(entrada.parentPath, entrada.name);
      return {
        caminho: relative(raiz, arquivo).split(sep).join("/"),
        texto: readFileSync(arquivo, "utf8"),
      };
    }),
);

const problemas = problemasDeIsolamento(arquivos);
if (problemas.length > 0) {
  console.error("As regras e os Sistemas precisam ficar isolados (veja docs/desenvolvimento.md):");
  for (const problema of problemas) console.error(`  ${problema}`);
  process.exit(1);
}
