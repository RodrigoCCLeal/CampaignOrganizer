# 11: Links do Marcador com resumo na barra lateral

Status: done
Blocked by: 09

Spec: `.scratch/campaign-organizer/spec.md` (histórias 53-56)

## O que construir

O Mestre liga um Marcador a vários Personagens, Notas e outros Mapas e lê o resumo de cada um sem sair do Mapa.

## Bloqueada por

- 09: Marcadores no Mapa

## Critérios de aceite

- [x] Um Marcador aceita vários links, e eles contam como citação no item ligado
- [x] Clicar em um link abre o resumo na barra, com volta ao Marcador
- [x] "Abrir tela completa" leva ao item, e voltar restaura a posição e o zoom do Mapa
- [x] Um link para outro Mapa permite abri-lo diretamente
- [x] Novos tipos de item podem ganhar link e resumo sem mudar o Marcador
- [x] Testes pela interface pública cobrem links e resumos

## Comments

### Decisões

- Os links ficam na ordem em que foram ligados. Ligar de novo ao mesmo item não muda nada; ligar ao Mapa em que o Marcador está é recusado, e as sugestões já não oferecem nenhum dos dois.
- A lista "Links" é separada dos links com `@` das anotações: retirar um não mexe no outro. Quando os dois apontam para o mesmo item, a citação é uma só.
- Na barra, os links com `@` também abrem o resumo (história 54). Fora dela, continuam abrindo a tela completa. Um link dentro de um resumo abre outro por cima, e a volta é um nível por vez.
- Cada link da lista tem um botão que abre a tela completa direto, de qualquer tipo; é assim que se vai de um Mapa a outro.
- O resumo traz o texto inteiro, e os botões de voltar e abrir ficam sempre à vista. O de um Mapa mostra quantos Marcadores ele tem, sem miniatura.
- Ao voltar de outro Mapa, a barra continua com o que foi aberto por último, mesmo que seja um Marcador do outro Mapa.
- Consultar um link recomeça o editor das anotações: o texto está salvo, mas o Ctrl+Z não alcança o que foi escrito antes.
