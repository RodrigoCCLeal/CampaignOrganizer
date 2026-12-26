# 67: Strahd: Castelo Ravenloft (capítulo 4)

Status: done
Blocked by: 32, 65

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

O Castelo Ravenloft está pronto na campanha, com um Mapa por andar.

## Bloqueada por

- 32: Encontros com dificuldade
- 65: Strahd: Inimigos, NPCs e itens

## Critérios de aceite

- [x] Escadas e passagens entre andares são Marcadores que levam ao outro Mapa
- [x] Textos em português, com os termos do glossário de tradução
- [x] Todas as áreas numeradas desses capítulos têm Marcador, comparadas com o livro
- [x] NPCs, Notas e Encontros estão ligados aos Marcadores onde aparecem
- [x] O trecho foi aberto e percorrido no app
- [x] Nada extraído do livro foi para o Git

## Comments

Entraram 13 Mapas (os andares, mais os diagramas do elevador e das armadilhas de K73), 247 Marcadores, 7 Notas e 64 Encontros. São 190 áreas esperadas, com 201 rótulos, e todas têm Marcador, inclusive as 40 criptas. Os Marcadores a mais são o coração de K20, as três armadilhas de teletransporte de K84 e as escadas, portas e saídas.

Decisões:

- O livro repete o rótulo das áreas que atravessam andares. O texto inteiro fica em um Marcador, e os outros dizem aonde se chega. O modelo está em `docs/campanha-strahd.md`.
- A lista `ligacoes`, em `esperados.mjs`, traz os pares de Marcadores entre Mapas, e `conferir.mjs` confere cada um nos dois sentidos. Onde uma torre só passa pelo andar, sem abertura, o Marcador leva às pontas dela, sem volta própria.
- Três Notas reúnem o que está espalhado: escadas e passagens, Strahd no castelo e os lugares das cartas. O encontro final com Strahd é um Encontro só, ligado às dez áreas possíveis.
- `completar` agora também acrescenta texto a uma Nota. Assim foram ligados K, J, E3, N3l, N4p, N6f e a Marcha dos Mortos, sem trocar ids.
- Glossário: nenhum termo novo.

O que ficou de fora: o mapa 1 (a fachada) só existe no pôster, que não está no PDF.

O que fica para as próximas:

- 68 e 69: ligar com `completar` os destinos de K78 (S17 e T4 na 68, X42 na 69) e as citações da cripta 11 (S7), da cripta 21 (capítulo 13), de K67 (capítulo 7) e de K75a (capítulo 15).
- 69: a leitura das cartas pode levar a `nota-ravenloft-cartas`.

Incoerências do livro, mantidas: a altura do poço K18a (390 pés em K18a, 450 em K59, 380 no mapa 10) e o alçapão de K47 (4 pés em K47, 5 em K31a).

Conferência:

- As posições de todos os Marcadores foram vistas desenhadas sobre os mapas.
- Tamanho, números e nomes foram comparados com o inglês por script, por área e por página, e as diferenças sem explicação foram lidas lado a lado. Mais de 45 áreas, entre elas as 40 criptas, foram comparadas com a imagem da página, sem erro de conteúdo.
- A campanha foi exportada, importada em outro disco e reaberta: 2.471 links, nenhum ausente. Gerar de novo dá os mesmos arquivos.
- Na interface, com a camada nativa simulada, a 1024 px: os 13 Mapas e os 247 Marcadores foram abertos, e todos os links para Mapa foram seguidos na ida e com o botão Voltar. Também foram vistos Notas, NPCs, Encontros e um Combate vindo de um Marcador, com telas nos temas claro e escuro, sem erro do app. Depois disso entraram só ajustes de texto e seis links de volta, conferidos por script. O app compilado não foi aberto.
