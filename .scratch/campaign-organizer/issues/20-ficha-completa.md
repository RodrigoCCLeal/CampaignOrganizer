# 20: Ficha completa com o cálculo base

Status: ready-for-agent
Blocked by: 15, 18

Spec: `.scratch/campaign-organizer/spec.md` (histórias 25, 27)

## O que construir

O Mestre preenche raça, classe, nível e atributos de um PC ou NPC, e a Ficha calcula os valores básicos.

## Bloqueada por

- 15: Biblioteca: demais tipos e formato dos Efeitos
- 18: Ficha simples e NPC criado a partir de Inimigo

## Critérios de aceite

- [ ] Calcula modificadores, bônus de proficiência, perícias, salvaguardas, PV, CA sem armadura e iniciativa
- [ ] Cada valor mostra de onde vêm suas parcelas
- [ ] Só as escolhas e o estado atual são gravados; os valores são recalculados
- [ ] Uma Ficha com escolhas faltando continua utilizável
- [ ] Testes pela interface pública comparam com exemplos calculados a partir dos livros
