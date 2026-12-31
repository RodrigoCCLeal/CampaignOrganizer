import { expect, test } from "vitest";
import { problemasDeIsolamento } from "../../scripts/isolamento";

/** Um aplicativo mínimo, com dois Sistemas, em que tudo está no lugar. */
const isolado: Readonly<Record<string, string>> = {
  "src/regras/index.ts": 'export type * from "./publico-dos-sistemas";\nexport { sistemas } from "./sistemas";\n',
  "src/regras/sistemas.ts": 'import { dnd5e } from "./sistemas/dnd5e/definicao";\nimport "./sistemas/aventura7/definicao";\n',
  "src/regras/publico-dos-sistemas.ts": 'export * from "./sistemas/dnd5e/publico";\n',
  "src/regras/links.ts": 'import type { Sistema } from "./sistemas";\n// Como a vantagem.\n',
  "src/regras/sistemas/dnd5e/sistema.ts": 'export const sistema = { id: "dnd5e-2014", nome: "D&D 5e (2014)" };\n',
  "src/regras/sistemas/dnd5e/definicao.ts": 'import "../../links";\nimport { sistema } from "./sistema";\n',
  "src/regras/sistemas/dnd5e/publico.ts": 'export type { DadosA as Atributo } from "./definicao";\n',
  "src/regras/sistemas/aventura7/sistema.ts": 'export const sistema = { id: "aventura7-2e", nome: "Aventura Sete (2020)" };\n',
  "src/regras/sistemas/aventura7/definicao.ts": 'import "./sistema";\n',
  "src/interface/sistemas.ts": 'import "./sistemas/dnd5e/telas";\nconst telas = { "dnd5e-2014": 1 };\n',
  "src/interface/Tela.svelte": '<script lang="ts">\n  import type { Resultado } from "../regras";\n</script>\n<p>A & B</p>\n',
  "src/interface/estilos.css": ".tela { color: red }\n",
  "src/interface/sistemas/dnd5e/telas.ts": 'import type { Atributo } from "../../../regras";\nimport "svelte";\n',
};

/** Os problemas com estes arquivos a mais, ou no lugar dos que já há. */
function conferir(mudados: Readonly<Record<string, string>> = {}): readonly string[] {
  return problemasDeIsolamento(Object.entries({ ...isolado, ...mudados }).map(([caminho, texto]) => ({ caminho, texto })));
}

const svelte = (codigo: string, marcacao = "") => `<script lang="ts">\n  ${codigo}\n</script>\n${marcacao}\n`;

test("nada a dizer de um aplicativo em que tudo está no lugar", () => {
  expect(conferir()).toEqual([]);
});

const deUmComum = "importa o Sistema D&D 5e (2014)";

test.each([
  ["estática", 'import { a } from "./sistemas/aventura7/definicao";', "importa o Sistema Aventura Sete (2020)"],
  ["só pelo efeito", 'import "./sistemas/aventura7/definicao";', "importa o Sistema Aventura Sete (2020)"],
  ["só de tipo", 'import type { a } from "./sistemas/aventura7/definicao";', "importa o Sistema Aventura Sete (2020)"],
  ["em um tipo", 'type A = import("./sistemas/aventura7/definicao").A;', "importa o Sistema Aventura Sete (2020)"],
  ["dinâmica", 'const a = await import("./sistemas/aventura7/definicao");', "importa o Sistema Aventura Sete (2020)"],
  ["reexportada", 'export { a } from "./sistemas/aventura7/definicao";', "importa o Sistema Aventura Sete (2020)"],
  ["reexportada inteira", 'export * from "./sistemas/aventura7/definicao";', "importa o Sistema Aventura Sete (2020)"],
  ["por um caminho com voltas", 'import "../regras/./sistemas/aventura7/definicao.ts";', "importa o Sistema Aventura Sete (2020)"],
  ["do que é público dos Sistemas", 'import "./publico-dos-sistemas";', "só src/regras/index.ts pode importar"],
  ["da interface pública", 'import "./index";', "a interface pública é só para quem está fora"],
  ["da interface pública, pela pasta", 'import "../regras";', "a interface pública é só para quem está fora"],
  ["de fora das regras", 'import "../interface/estilos.css";', "só importam de src/regras"],
  ["de um pacote", 'import "svelte";', "só importam de src/regras"],
  ["de um caminho calculado", "const a = await import(caminho);", "importa um caminho calculado, ou por import.meta.glob"],
])("um módulo comum das regras não pode ter uma importação %s", (_, codigo, motivo) => {
  const problemas = conferir({ "src/regras/links.ts": `\n${codigo}\n` });
  expect(problemas).toEqual([expect.stringMatching(/^src\/regras\/links\.ts:2: /)]);
  expect(problemas[0]).toContain(motivo);
});

test.each([
  ["estática", svelte('import T from "./sistemas/dnd5e/T.svelte";'), 2, deUmComum],
  ["só de tipo", svelte('import type { T } from "./sistemas/dnd5e/telas";'), 2, deUmComum],
  ["em um tipo", svelte('let a: import("./sistemas/dnd5e/telas").T;'), 2, deUmComum],
  ["dinâmica", svelte('const a = () => import("./sistemas/dnd5e/telas");'), 2, deUmComum],
  ["dinâmica, na marcação", svelte("", '{#await import("./sistemas/dnd5e/telas")}{/await}'), 4, deUmComum],
  ["de um módulo interno das regras", svelte('import "../regras/links";'), 2, "só usa as regras por src/regras/index.ts"],
  ["de um tipo de um Sistema só", svelte('import type { Atributo } from "../regras";'), 2, 'importa "Atributo"'],
  ["de um tipo de um Sistema só, com outro nome", svelte('export type { Atributo as A } from "../regras";'), 2, 'importa "Atributo"'],
  ["de um tipo de um Sistema só, em um tipo", svelte('let a: import("../regras").Atributo;'), 2, 'importa "Atributo"'],
  ["das regras inteiras", svelte('import type * as regras from "../regras";'), 2, 'importa "../regras" inteiro'],
  ["das regras inteiras, reexportadas", svelte('export type * from "../regras";'), 2, 'importa "../regras" inteiro'],
  ["das regras inteiras, dinâmica", svelte('const { a } = await import("../regras");'), 2, 'importa "../regras" inteiro'],
  ["por import.meta.glob", svelte('const a = import.meta.glob("./sistemas/*/telas.ts");'), 2, "importa um caminho calculado, ou por import.meta.glob"],
])("um componente comum não pode ter uma importação %s", (_, texto, linha, motivo) => {
  const problemas = conferir({ "src/interface/Tela.svelte": texto });
  expect(problemas).toEqual([expect.stringMatching(new RegExp(`^src/interface/Tela\\.svelte:${linha}: `))]);
  expect(problemas[0]).toContain(motivo);
});

test.each([
  ["src/regras/sistemas/aventura7/definicao.ts", 'import "../dnd5e/definicao";', "o Sistema Aventura Sete (2020) importa o Sistema D&D 5e (2014)"],
  ["src/regras/sistemas/aventura7/definicao.ts", 'import type { A } from "../../sistemas";', "que junta os de todos"],
  ["src/interface/sistemas/aventura7/telas.ts", 'import "../dnd5e/telas";', "o Sistema Aventura Sete (2020) importa o Sistema D&D 5e (2014)"],
  ["src/interface/sistemas/aventura7/telas.ts", 'import type { Atributo } from "../../../regras";', "que é só do Sistema D&D 5e (2014)"],
  ["src/interface/sistemas/dnd5e/T.svelte", svelte('import T from "../aventura7/T.svelte";'), "o Sistema D&D 5e (2014) importa o Sistema Aventura Sete (2020)"],
])("um Sistema não pode importar outro: %s, %s", (caminho, texto, motivo) => {
  const problemas = conferir({ [caminho]: texto });
  expect(problemas).toEqual([expect.stringMatching(new RegExp(`^${caminho}:[12]: `))]);
  expect(problemas[0]).toContain(motivo);
});

test.each([
  ["src/regras/links.ts", 'const a = 1;\nconst id = "dnd5e-2014";', '2: cita o Sistema D&D 5e (2014) ("dnd5e-2014")'],
  ["src/regras/links.ts", "// No D&D 5e, a vantagem.", '1: cita o Sistema D&D 5e (2014) ("D&D")'],
  ["src/regras/links.ts", "type A = MoedasDoDnd5e;", '1: cita o Sistema D&D 5e (2014) ("Dnd5e")'],
  ["src/interface/Tela.svelte", "<p>Uma mesa\nde D&amp;D</p>", '2: cita o Sistema D&D 5e (2014) ("D&D")'],
  ["src/interface/estilos.css", ".dnd5e { color: red }", '1: cita o Sistema D&D 5e (2014) ("dnd5e")'],
  ["src/regras/links.ts", '"Uma mesa de Aventura Sete"', '1: cita o Sistema Aventura Sete (2020) ("Aventura Sete")'],
  ["src/regras/sistemas/aventura7/definicao.ts", "// Como no D&D.", '1: cita o Sistema D&D 5e (2014) ("D&D")'],
  ["src/regras/links.ts", 'id.startsWith("dnd")', '1: cita o Sistema D&D 5e (2014) ("dnd")'],
  ["src/regras/links.ts", "const telasDnd = 1; // D&D5e", '1: cita o Sistema D&D 5e (2014) ("Dnd")'],
  ["src/regras/links.ts", "/**\n * Como em Dungeons\n * & Dragons.\n */", '2: cita o Sistema D&D 5e (2014) ("Dungeons * & Dragons")'],
  ["src/regras/dnd5e.ts", "", "1: tem o Sistema D&D 5e (2014) no nome"],
  ["src/regras/sistemas/aventura7/dnd5e.ts", "", "1: tem o Sistema D&D 5e (2014) no nome"],
])("ninguém cita um Sistema que não é o seu: %s, %s", (caminho, texto, motivo) => {
  expect(conferir({ [caminho]: texto })).toEqual([expect.stringContaining(`${caminho}:${motivo}`)]);
});

test("uma palavra parecida não é uma citação", () => {
  expect(conferir({ "src/regras/links.ts": "const aventura = a.d && d;\n// Outra aventura, sete vezes: xdnd5e." })).toEqual([]);
});

test("o nome que conta é o da origem, e não o que a tela lhe dá", () => {
  expect(conferir({ "src/interface/Tela.svelte": svelte('import type { Resultado as Atributo } from "../regras";') })).toEqual([]);
});

test("o que um Sistema torna público é dito nome a nome", () => {
  const caminho = "src/regras/sistemas/dnd5e/publico.ts";
  expect(conferir({ [caminho]: 'export * from "./definicao";\nexport type A = 1;' })).toEqual([
    expect.stringContaining(`${caminho}:1: só pode ter`),
    expect.stringContaining(`${caminho}:2: só pode ter`),
  ]);
});

test("um componente que não dá para ler é dito pelo nome", () => {
  expect(conferir({ "src/interface/Tela.svelte": "<p>\n{#if a}</p>" })).toEqual([
    expect.stringMatching(/^src\/interface\/Tela\.svelte:2: tem um erro de sintaxe/),
  ]);
});

test("cada Sistema tem uma pasta, com o id e o nome dele", () => {
  expect(conferir({ "src/regras/sistemas/solto.ts": "", "src/interface/sistemas/novo/telas.ts": "" })).toEqual([
    "src/regras/sistemas/solto.ts:1: está em sistemas/, mas fora da pasta de um Sistema",
    "src/regras/sistemas/novo/sistema.ts:1: precisa dizer o id e o nome do Sistema",
  ]);
});
