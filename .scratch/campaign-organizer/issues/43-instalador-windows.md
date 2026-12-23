# 43: Instalador para Windows

Status: done
Blocked by: 02

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

O Mestre instala e usa o app em um Windows 10 ou 11 sem internet.

## Bloqueada por

- 02: Criar, abrir e salvar uma Campanha

## Critérios de aceite

- [x] O instalador inclui o WebView2 para o caso de ele faltar
- [x] Instala, abre, grava uma Campanha e desinstala com a rede desligada
- [x] Atualizar ou desinstalar não apaga Campanhas nem a Biblioteca
- [x] Os passos para gerar o instalador estão documentados fora do `README.md`

## Comments

- O critério 2 foi testado pelo Mestre em 2026-12-23, com o instalador anterior às issues 23, 24, 30, 41 e 44, que não mudaram a instalação.
