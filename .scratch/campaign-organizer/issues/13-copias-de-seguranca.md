# 13: Cópias de segurança

Status: ready-for-agent
Blocked by: 02

Spec: `.scratch/campaign-organizer/spec.md` (histórias 7, 8)

## O que construir

O app guarda as 3 cópias mais recentes de cada Campanha, e o Mestre pode restaurar uma delas.

## Bloqueada por

- 02: Criar, abrir e salvar uma Campanha

## Critérios de aceite

- [ ] A cópia é feita ao abrir a Campanha, só se houve mudança desde a última
- [ ] A quarta cópia elimina a mais antiga
- [ ] Restaurar pede confirmação e antes guarda o estado atual, para que seja possível voltar
- [ ] Testes pela interface pública usam relógio fixo e cobrem os casos acima
