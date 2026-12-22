# 18: Ficha simples e NPC criado a partir de Inimigo

Status: ready-for-agent
Blocked by: 06, 14

Spec: `.scratch/campaign-organizer/spec.md` (histórias 17-19)

## O que construir

O Mestre dá a um NPC uma Ficha simples, do zero ou copiada de um Inimigo, e acompanha PV e condições.

## Bloqueada por

- 06: Personagens: PC e NPC com imagem e anotações
- 14: Biblioteca: consultar Inimigos e magias

## Critérios de aceite

- [ ] Ao criar um NPC, escolhe-se Ficha completa (ainda sem conteúdo) ou simples
- [ ] Um NPC criado a partir de um Inimigo recebe uma cópia dos dados, sem ligação com o original
- [ ] Todos os campos são editáveis, e modificadores e perícias saem do cálculo
- [ ] PV atuais, PV temporários e condições são gravados na Ficha
- [ ] O resumo na barra lateral mostra CA, PV e ações
- [ ] Testes pela interface pública cobrem a independência entre NPC e Inimigo
