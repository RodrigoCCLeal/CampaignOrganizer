# 39: Encerrar o Combate e dividir XP

Status: ready-for-agent
Blocked by: 29, 36

Spec: `.scratch/campaign-organizer/spec.md` (histórias 103-105)

## O que construir

Ao encerrar, o estado dos Personagens fica na Ficha, os exemplares de Inimigo somem e o app sugere o XP.

## Bloqueada por

- 29: XP e aviso de novo nível
- 36: Dano e cura no Combate

## Critérios de aceite

- [ ] PV, recursos e condições de PCs e NPCs permanecem na Ficha
- [ ] Exemplares de Inimigo são descartados
- [ ] Em Campanhas por XP, a divisão é sugerida e pode ser ajustada antes de confirmar
- [ ] Em Campanhas por marco, não há sugestão
- [ ] Testes pela interface pública cobrem os dois tipos de Campanha
