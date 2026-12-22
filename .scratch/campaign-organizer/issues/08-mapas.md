# 08: Mapas com zoom e arraste

Status: done
Blocked by: 04, 05

Spec: `.scratch/campaign-organizer/spec.md` (histórias 46, 47)

## O que construir

O Mestre cria um Mapa a partir de uma imagem e o explora com zoom e arraste.

## Bloqueada por

- 04: Experimentar o desempenho de um Mapa grande
- 05: Notas com imagem e etiquetas

## Critérios de aceite

- [x] Mapas podem ser criados, renomeados e listados
- [x] Zoom pela roda do mouse centrado no cursor, por botões, e arraste com o mouse
- [x] Há um comando para ajustar o Mapa à tela
- [x] Usa a técnica recomendada no experimento de Mapa grande e se mantém fluido com a mesma imagem

## Comments

### Medições no executável

22/12/2026, mesmo computador, janela (1280x800) e gestos da issue 04, com um mapa gerado de novo, com relevo, grade e ruído. Quadros apresentados pelo compositor; memória privada somada de todos os processos. Pior valor entre as rodadas.

| Imagem | Zoom: mediana / p95 / pior quadro (ms) | Arraste: mediana / p95 / pior quadro (ms) | Pico (MB) | Ao fim (MB) |
| --- | --- | --- | --- | --- |
| 8000 JPEG, 5 rodadas | 16,7 / 17,6 / 33 | 16,7 / 17,7 / 34 | 452 | 363 |
| 16000 JPEG, 2 rodadas | 16,7 / 17,8 / 33 | 16,7 / 17,7 / 33 | 482 | 437 |

No experimento, pedaços de 8000 px: zoom com mediana de 16,7 ms, p95 de 17,0 e pior quadro de 35; pico de 597 MB. Lá havia também 200 pontos sobre o mapa, que aqui não existem.

Preparar a imagem, com até 4 threads: 8000 px em cerca de 2 s (até 222 MB no processo nativo); 16000 px em cerca de 7 s (841 MB).

### Limites conhecidos

- Uma imagem com cabeçalho válido e conteúdo danificado só é descoberta na preparação: o Mapa fica criado, com o aviso, até poder ser excluído (issue da Lixeira).
- Com o app aberto duas vezes na mesma Campanha, preparar o mesmo Mapa nas duas janelas pode interromper uma delas; "Tentar de novo" resolve.
- Não verificado: Ubuntu, Celeron, telas com escala acima de 100% e JPEG progressivo perto do limite, que pode usar bem mais memória.
