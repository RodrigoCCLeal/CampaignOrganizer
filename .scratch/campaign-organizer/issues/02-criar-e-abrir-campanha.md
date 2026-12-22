# 02: Criar, abrir e salvar uma Campanha

Status: ready-for-agent
Blocked by: 01

Spec: `.scratch/campaign-organizer/spec.md` (histórias 1-6, 9, 116)

## O que construir

O Mestre cria uma Campanha com nome, Sistema, evolução (XP ou marco) e pasta. Tudo é salvo sozinho, e ele a reabre pela pasta ou pela lista de recentes.

## Bloqueada por

- 01: Esqueleto do app

## Critérios de aceite

- [ ] Criar, fechar e reabrir mostra a mesma Campanha
- [ ] O Sistema é escolhido em uma lista que hoje só tem D&D 5e (2014)
- [ ] Cada mudança é gravada em arquivo temporário, que depois substitui o original
- [ ] Os arquivos gravados trazem a versão do formato
- [ ] Pasta inexistente, arquivo danificado e falha de gravação geram mensagens claras, sem perder o que já estava salvo
- [ ] Os testes usam armazenamento em memória, inclusive simulando falha de gravação
