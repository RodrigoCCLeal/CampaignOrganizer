# 36: Dano e cura no Combate

Status: ready-for-agent
Blocked by: 25, 34

Spec: `.scratch/campaign-organizer/spec.md` (histórias 93-95)

## O que construir

O Mestre aplica dano ou cura a um ou vários alvos, com valor sugerido e confirmação.

## Bloqueada por

- 25: PV, espaços, recursos e condições na Ficha completa
- 34: Desfazer e retomar o Combate

## Critérios de aceite

- [ ] Dano digitado ou rolado, com tipo e opção de metade por alvo
- [ ] A sugestão considera resistência, imunidade e vulnerabilidade e mostra o motivo
- [ ] O valor pode ser corrigido, e nada muda antes de confirmar
- [ ] Em Personagens, o PV alterado é o da própria Ficha
- [ ] A ação pode ser desfeita, inclusive na Ficha
- [ ] Testes pela interface pública cobrem vários alvos, metade com resistência e desfazer
