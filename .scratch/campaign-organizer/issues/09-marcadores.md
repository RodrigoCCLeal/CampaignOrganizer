# 09: Marcadores no Mapa

Status: done
Blocked by: 07, 08

Spec: `.scratch/campaign-organizer/spec.md` (histórias 48-52)

## O que construir

O Mestre clica no Mapa para criar um Marcador e, ao clicar nele, lê suas anotações na barra lateral.

## Bloqueada por

- 07: Texto formatado, links com @ e citações
- 08: Mapas com zoom e arraste

## Critérios de aceite

- [x] Marcadores podem ser criados, movidos, editados e excluídos
- [x] Cada um tem título, ícone, cor, Tipo de marcador e anotações com texto formatado e links
- [x] O Marcador continua no mesmo ponto da imagem em qualquer zoom e tamanho de janela
- [x] Clicar abre a barra lateral sem sair do Mapa
- [x] Testes pela interface pública cobrem a posição relativa e a edição

## Comments

### Medições no executável

22/12/2026, mesmo computador, janela (1280x800) e gestos equivalentes aos da issue 08, com um mapa JPEG de 8000 px e 200 Marcadores. Quadros apresentados pelo compositor. Cada rodada tem um zoom de 4 s e um arraste de 3 s.

| Caso | Zoom: mediana / pior p95 / pior quadro de cada rodada (ms) | Arraste: mediana / pior p95 / pior quadro de cada rodada (ms) |
| --- | --- | --- |
| Versão final, 200 Marcadores, 3 rodadas seguidas | 16,7 / 18,1 / 55, 35, 33 | 16,7 / 17,9 / 25, 20, 18 |
| Sem Marcadores, app recém-aberto, 3 rodadas | 16,7 / 19,0 / 39, 50, 64 | 16,7 / 17,6 / 20, 19, 19 |
| 200 Marcadores, app recém-aberto, 3 rodadas (antes dos ajustes da revisão) | 16,7 / 19,4 / 53, 34, 34 | 16,7 / 17,9 / 24, 17, 21 |

- O primeiro zoom depois de abrir o app pode ter um quadro isolado mais longo, com ou sem Marcadores (o pior visto foi de 108 ms, com eles). A issue 08 registrou no máximo 33 ms.
- Os 200 Marcadores custam cerca de 2,3 ms a mais de estilo e layout por quadro no zoom, e nada mensurável no arraste.
- Posição: distância de até 0,7 px entre o centro do Marcador e o ponto pintado na imagem, com zoom de 8% a 800%, barra aberta, janela de 1024x700 e de 1700x1000 em escala de 150% (as três últimas emuladas). Inclui o arredondamento da foto.

### Decisões

- Um Marcador não é um item da Campanha: não entra nas sugestões do `@` nem na Lixeira. Excluí-lo é definitivo e pede confirmação. A spec não diz isso expressamente.
- A citação mostra o Marcador e o nome do Mapa, e abre o Mapa com ele no meio e na barra lateral.
- Criar e mover pedem antes um botão. Arrastar um Marcador não o move.
