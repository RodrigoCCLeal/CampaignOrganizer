# 10: Filtrar Marcadores e mostrar nomes

Status: done
Blocked by: 09

Spec: `.scratch/campaign-organizer/spec.md` (histórias 57, 58)

## O que construir

O Mestre limpa um Mapa cheio, escolhendo quais Tipos de marcador ver e se os nomes aparecem.

## Bloqueada por

- 09: Marcadores no Mapa

## Critérios de aceite

- [x] O filtro aceita um ou vários Tipos de marcador ao mesmo tempo
- [x] Os nomes podem ser ligados e desligados
- [x] Filtrar não altera os Marcadores gravados
- [x] Testes pela interface pública cobrem o filtro

## Comments

### Medições no executável

22/12/2026, mesmo computador, janela (1280x800) e tamanho de mapa (JPEG de 8000 px) da issue 09, com 201 Marcadores e 3 rodadas de cada caso. Quadros apresentados pelo compositor; cada rodada tem um zoom de 4 s e um arraste de 3 s. O roteiro dos gestos foi refeito, por isso a comparação mais segura é entre as duas linhas.

| Caso | Zoom: mediana / pior p95 / pior quadro de cada rodada (ms) | Arraste: mediana / pior p95 / pior quadro de cada rodada (ms) |
| --- | --- | --- |
| Nomes ligados | 16,7 / 17,7 / 42, 42, 38 | 16,7 / 18,2 / 23, 26, 29 |
| Nomes desligados | 16,7 / 17,2 / 37, 34, 34 | 16,7 / 18,3 / 24, 24, 19 |

Ligar e desligar o filtro e os nomes deixou o `mapas.json` idêntico, byte a byte.

### Decisões

- Sem nenhum Tipo marcado, todos aparecem: ver um só Tipo pede um clique.
- O Marcador aberto na barra lateral aparece sempre, mesmo com o Tipo escondido. Isso vale ao filtrar, criar, trocar o Tipo e abrir por uma citação; o filtro não muda sozinho. A barra avisa que o Marcador sai do Mapa ao fechá-la e oferece mostrar todos.
- Com filtro, o Mapa mostra "Filtro: 40 de 200" e "Mostrar todos", mesmo com o painel fechado. O Marcador aberto entra na conta.
- O filtro e os nomes são lembrados por Mapa até a Campanha fechar, como o zoom. Não são gravados: um filtro de outra sessão faria os Marcadores parecerem perdidos. Os nomes começam desligados.
- O nome fica do lado do meio da imagem, abaixo dos círculos. Um nome longo é cortado e aparece inteiro com o mouse, com o foco ou na barra.
