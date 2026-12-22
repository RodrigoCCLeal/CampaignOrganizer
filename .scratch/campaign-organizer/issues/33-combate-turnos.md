# 33: Combate: iniciar e conduzir turnos

Status: ready-for-agent
Blocked by: 31, 32

Spec: `.scratch/campaign-organizer/spec.md` (histórias 80-85, 87)

## O que construir

O Mestre inicia um Combate, por um Encontro, um Marcador ou do zero, define iniciativas e avança os turnos.

## Bloqueada por

- 31: Rolagens digitadas ou feitas no app
- 32: Encontros com dificuldade

## Critérios de aceite

- [ ] O Mestre escolhe quais PCs participam
- [ ] A iniciativa de cada Participante pode ser digitada ou rolada, e a ordem pode ser ajustada
- [ ] Cada exemplar de Inimigo tem nome distinto e PV próprio
- [ ] A rodada atual aparece, e é possível avançar e voltar turnos
- [ ] Só há um Combate em andamento por Campanha
- [ ] O Combate é registrado como sequência de ações
- [ ] Testes pela interface pública cobrem as três formas de iniciar, os empates e a troca de rodada
