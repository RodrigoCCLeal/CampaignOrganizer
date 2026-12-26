# 69: Strahd: capítulos 12 a 15, epílogo e apêndices

Status: done
Blocked by: 32, 65

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

Os últimos locais, o epílogo e os apêndices de apoio, como a leitura das cartas, estão prontos na campanha.

## Bloqueada por

- 32: Encontros com dificuldade
- 65: Strahd: Inimigos, NPCs e itens

## Critérios de aceite

- [x] Textos em português, com os termos do glossário de tradução
- [x] Todas as áreas numeradas desses capítulos têm Marcador, comparadas com o livro
- [x] NPCs, Notas e Encontros estão ligados aos Marcadores onde aparecem
- [x] O trecho foi aberto e percorrido no app
- [x] Nada extraído do livro foi para o Git

## Comments

Entraram 20 Mapas, 250 Marcadores, 41 Notas e 45 Encontros. Todas as áreas numeradas de W, X, Y, Z e da Casa da Morte têm Marcador. A campanha inteira tem 67 Mapas, 860 Marcadores, 101 Notas, 197 Encontros, 124 NPCs e 5.325 links; o `.zip` passou de 19,8 para 27,2 MB, sobretudo pelas imagens novas.

Decisões:

- A leitura das cartas é uma Nota passo a passo, com uma Nota de resultados por naipe, uma do aliado de Strahd e uma do lugar dele. Marcador não é alvo de link: o resultado liga o Mapa e diz a área.
- As imagens das 54 cartas têm boa qualidade no PDF e viraram 6 Mapas, com um Marcador em cada carta. Uma Nota só guarda uma imagem.
- Os materiais para os jogadores entraram como texto traduzido, sem as páginas manuscritas em inglês.
- O antecedente Assombrado já está no Pacote do Van Richten, mais recente. Uma Nota traz a versão deste livro e diz a diferença.
- Uma parte só de `completar` fecha todas as pendências das issues 65 a 68, sem trocar ids. `completar` agora também vale para Encontros.
- Glossário: nenhum termo novo. Os Pacotes não mudaram.

O que ficou de fora: o prefácio (p. 4), que conta a história da criação do livro e não serve à mesa, e o pôster, que não está no PDF.

Incoerências do livro, anotadas no Marcador: X22, X33d, X40 e a referência de X30; Z4a não tem texto. O livro não diz onde está uma das três gemas da vinícola.

Dez NPCs aparecem só em Notas, porque são de ganchos e eventos. Nenhum ficou sem citação.

Conferência:

- O texto foi comparado com o inglês por script. Um sorteio de 18 das áreas contra a imagem das páginas achou um item faltando em uma lista e uma tradução imprecisa (W17) e uma frase fora do lugar (X33c), já corrigidos. Um segundo, de outras 22 áreas, não achou erro. As demais áreas não foram relidas contra a imagem.
- A campanha foi exportada, importada em outro disco e reaberta, sem falha. Gerar de novo dá os mesmos arquivos, e nenhum id antigo sumiu.
- Na interface, com a camada nativa simulada, a 1024 px: foram abertos os 67 Mapas, os 860 Marcadores e todas as Notas e Encontros. Os 191 links para Mapa dos 20 Mapas novos, da região e da aldeia foram seguidos na ida e com o botão Voltar. Também foram vistos os links da leitura das cartas, um NPC e um Combate vindo de um Marcador, sem erro no console. A varredura foi no tema escuro; no claro, foram vistos dois Mapas novos.
- Tempos nesta máquina, com os pedaços dos Mapas já prontos: importar, 0,6 s; abrir um Mapa, 10 ms na mediana e 24 ms no pior; abrir um Marcador, até 14 ms. O app compilado e um computador fraco não foram testados.
