# Desenvolvimento

## Preparação

No Windows: Node 24, Rust (MSVC), Build Tools do Visual Studio 2022 com C++ e WebView2. Depois de clonar o repositório, rode `npm ci`. Só a instalação de dependências e a primeira compilação usam a internet.

## Comandos

Todos na raiz do repositório.

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Abre o app em desenvolvimento, com recarga automática |
| `npm test` | Roda os testes do módulo de regras |
| `npm run check` | Verifica o isolamento do módulo de regras e os tipos de regras, testes e interface |
| `npm run build` | Gera `src-tauri/target/release/campaign-organizer.exe`, sem instalador |

`npm run dev` usa um servidor do Vite em `127.0.0.1:1420`, só durante o desenvolvimento. No executável, a interface vai embutida e não há servidor. Não abra o `.exe` de `target/debug` sozinho: ele depende desse servidor.

## Estrutura

| Pasta | Conteúdo |
| --- | --- |
| `src/regras/` | Módulo de regras, em TypeScript puro. `index.ts` é a única interface pública |
| `src/interface/` | Interface em Svelte. Usa as regras só por `src/regras/index.ts` |
| `src-tauri/` | Camada nativa, em Rust |
| `testes/regras/` | Testes, que usam só a interface pública do módulo de regras |
| `scripts/` | Verificações usadas por `npm run check` |

`criarModuloDeRegras()` devolve o módulo com as suas `consultas`. As ações e o que vem de fora (armazenamento, aleatoriedade, relógio e identificadores) entram ali com a primeira funcionalidade que precisar deles.

`npm run check` falha se `src/regras/` importar algo de fora da própria pasta ou usar o DOM ou o Node.

## Sem rede

A CSP em `src-tauri/tauri.conf.json` bloqueia qualquer recurso remoto. Fontes, ícones e imagens precisam acompanhar o app. Em `npm run dev`, o Vite envia a `devCsp` do mesmo arquivo, que só acrescenta o necessário para a recarga automática.
