# 43: Instalador para Windows

Status: ready-for-agent
Blocked by: 02

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

O Mestre instala e usa o app em um Windows 10 ou 11 sem internet.

## Bloqueada por

- 02: Criar, abrir e salvar uma Campanha

## Critérios de aceite

- [ ] O instalador inclui o WebView2 para o caso de ele faltar
- [ ] Instala, abre, grava uma Campanha e desinstala com a rede desligada
- [ ] Atualizar ou desinstalar não apaga Campanhas nem a Biblioteca
- [ ] Os passos para gerar o instalador estão documentados fora do `README.md`
