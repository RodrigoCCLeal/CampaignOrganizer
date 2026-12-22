# 04: Experimentar o desempenho de um Mapa grande

Status: ready-for-agent
Blocked by: 01

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

Um experimento descartável mostra se uma imagem de mapa muito grande, com muitos marcadores, pode ser ampliada e arrastada com fluidez no app. O resultado orienta o ticket de Mapas.

## Bloqueada por

- 01: Esqueleto do app

## Critérios de aceite

- [ ] Testado no Windows com uma imagem de pelo menos 8000 px de lado e 200 pontos sobre ela
- [ ] Memória usada e fluidez do zoom e do arraste estão anotadas em `## Comments`
- [ ] A técnica recomendada para o app está escrita em `## Comments`, com o limite de tamanho de imagem, se houver
- [ ] O código do experimento não fica no app
