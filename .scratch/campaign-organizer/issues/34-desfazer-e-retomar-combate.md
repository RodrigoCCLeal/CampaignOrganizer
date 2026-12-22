# 34: Desfazer e retomar o Combate

Status: ready-for-agent
Blocked by: 33

Spec: `.scratch/campaign-organizer/spec.md` (histórias 101, 102)

## O que construir

O Mestre desfaz a última ação do Combate e retoma uma luta interrompida.

## Bloqueada por

- 33: Combate: iniciar e conduzir turnos

## Critérios de aceite

- [ ] É possível desfazer várias ações em sequência, até o início do Combate
- [ ] Fechar e reabrir o app volta ao mesmo turno e estado
- [ ] Novas ações de Combate passam a ser desfeitas sem mecanismo próprio
- [ ] Testes pela interface pública cobrem desfazer e retomar
