# 11: Links do Marcador com resumo na barra lateral

Status: ready-for-agent
Blocked by: 09

Spec: `.scratch/campaign-organizer/spec.md` (histórias 53-56)

## O que construir

O Mestre liga um Marcador a vários Personagens, Notas e outros Mapas e lê o resumo de cada um sem sair do Mapa.

## Bloqueada por

- 09: Marcadores no Mapa

## Critérios de aceite

- [ ] Um Marcador aceita vários links, e eles contam como citação no item ligado
- [ ] Clicar em um link abre o resumo na barra, com volta ao Marcador
- [ ] "Abrir tela completa" leva ao item, e voltar restaura a posição e o zoom do Mapa
- [ ] Um link para outro Mapa permite abri-lo diretamente
- [ ] Novos tipos de item podem ganhar link e resumo sem mudar o Marcador
- [ ] Testes pela interface pública cobrem links e resumos
