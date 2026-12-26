# 66: Strahd: Baróvia e Vallaki (capítulos 1 a 3 e 5)

Status: done
Blocked by: 32, 65

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

A abertura, o mapa da região, a vila de Baróvia e Vallaki estão prontos na campanha, com Mapas, Marcadores, Notas e Encontros.

## Bloqueada por

- 32: Encontros com dificuldade
- 65: Strahd: Inimigos, NPCs e itens

## Critérios de aceite

- [x] O mapa da região leva por Marcadores aos mapas dos locais
- [x] Textos em português, com os termos do glossário de tradução
- [x] Todas as áreas numeradas desses capítulos têm Marcador, comparadas com o livro
- [x] NPCs, Notas e Encontros estão ligados aos Marcadores onde aparecem
- [x] O trecho foi aberto e percorrido no app
- [x] Nada extraído do livro foi para o Git

## Comments

Entraram 18 Mapas, 176 Marcadores, 30 Notas e 44 Encontros. São 124 áreas do livro, com 150 rótulos nos mapas, e todas têm Marcador. Os outros 26 Marcadores são três do acampamento da Lagoa de Tser, que o livro não numera, e as escadas e saídas. O modelo, os scripts e como acrescentar um trecho estão em `docs/campanha-strahd.md`.

Decisões:

- O texto inteiro de cada área fica no Marcador. O que o livro manda ler aos jogadores vem sob "Leia aos jogadores"; o resto, sob "Para o Mestre".
- Vallaki não tem mapa da igreja: o Marcador N1 leva ao da igreja da aldeia, como o livro sugere.
- A Introdução do livro, que nenhuma issue cita, entrou aqui, em Notas.
- Glossário: 9 termos novos, nenhum antigo mudou. Os lotes de todos os livros foram reconferidos, e os Pacotes continuam iguais.

O que fica para as próximas:

- 69: a leitura das cartas (capítulo 1), as cartas e os materiais para os jogadores, a Casa da Morte (o Marcador E7 já existe) e o epílogo. As áreas daqui dizem, sob "Cartas", o que muda se a leitura apontar para elas.
- Marcadores da região ainda sem Mapa, a ligar com `completar`: K na 67; O, Q, S, T, U e V na 68; W, X, Y e Z na 69.

Enganos do livro corrigidos: em N3c, "área N2l" → N3l; em N4b, "área N2l" → N4l; em N9c, "fora da carroça" → fora da tenda.

Conferência:

- As posições de todos os Marcadores foram vistas desenhadas sobre os mapas.
- O tamanho, os números e os nomes foram comparados com o inglês por script: por área, onde o OCR deixou reconhecer o título, e por página, em todas. As maiores diferenças foram lidas lado a lado com o inglês, sem trecho esquecido.
- Mais de 20 áreas dos capítulos 2, 3 e 5 foram comparadas com a imagem da página, sem erro.
- A campanha foi exportada, importada em outro disco e reaberta: 1.483 links, nenhum ausente. Gerar de novo dá os mesmos arquivos.
- Na interface, com a camada nativa simulada, a 1024 px: os 18 Mapas e os 176 Marcadores foram abertos, e o primeiro link para Mapa de cada Marcador foi seguido até o destino. Um NPC, um Encontro, uma Nota e um Combate iniciado a partir de um Marcador também foram vistos, nos temas claro e escuro, sem erro no console.
