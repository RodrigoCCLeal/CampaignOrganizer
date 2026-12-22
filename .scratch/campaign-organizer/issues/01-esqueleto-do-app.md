# 01: Esqueleto do app

Status: done
Blocked by: nenhum (pode começar já)

Spec: `.scratch/campaign-organizer/spec.md` (histórias 115)

## O que construir

O aplicativo abre no Windows em uma janela própria, com uma tela inicial vazia em português, sem servidor e sem internet. A estrutura já separa módulo de regras, interface e camada nativa, na pasta `D:\CampaignOrganizer`, com Tauri 2, Svelte e TypeScript.

## Critérios de aceite

- [x] Um comando abre o app em desenvolvimento e outro gera o executável no Windows
- [x] A tela inicial vazia aparece com o nome do aplicativo
- [x] O módulo de regras é TypeScript puro e não importa Svelte, Tauri, DOM nem sistema de arquivos
- [x] Existe um teste passando que usa só a interface pública do módulo de regras
- [x] A verificação de tipos passa
- [x] O `.gitignore` cobre Node, Rust e Tauri, e continua ignorando `livros/`
- [x] O `README.md` não foi lido nem alterado
