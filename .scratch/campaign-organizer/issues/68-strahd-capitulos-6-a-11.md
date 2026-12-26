# 68: Strahd: capítulos 6 a 11

Status: done
Blocked by: 32, 65

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

Os locais dos capítulos 6 a 11 estão prontos na campanha, com Mapas, Marcadores, Notas e Encontros.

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

Entraram 16 Mapas, 187 Marcadores, 23 Notas e 44 Encontros. Todas as áreas numeradas dos seis capítulos têm Marcador.

Decisões:

- O moinho e o Passo Tsolenka são uma prancha só, como no livro. A torre foi dividida em quatro andares, mais a imagem do símbolo da porta. O andar superior e a adega da abadia ficam no mesmo Mapa.
- Ganharam Marcador próprio, sem número no livro: o túmulo do sol (S7), os espantalhos de Berez e os pontos de chegada das chamas de K78 (em S17 e T4).
- Cada evento especial é uma Nota, e as lutas dele são Encontros.
- As ligações com os capítulos 1 a 5 ficam em uma parte só de `completar`. O, Q, S, T, U e V agora abrem os Mapas. Foram ligados também K41, K62, K67, K78 e a cripta 11, sem trocar ids.
- `passagem` agora aceita `pontos`, como `area`.
- Glossário: nenhum termo novo.

O que fica para a 69 (aqui está só o nome):

- Mago dos Vinhos (W), Templo de Âmbar (X), colina de Yester (Y) e Covil dos Lobisomens (Z), que ainda não têm Mapa na região.
- Apêndice E (tarokka) e apêndice F: Diário de Argynvost (Q40), Diário de Rudolph van Richten (V1) e Convite de Strahd (algo azul e retirada de Ezmerelda).

Incoerências do livro, anotadas no Marcador: o T de Q51 não foi impresso no mapa, e a escada de T4 está na parede sul no texto e no lado noroeste no mapa.

Conferência:

- As posições de todos os Marcadores foram vistas desenhadas sobre os mapas.
- O texto foi comparado com o inglês por script e com a imagem das páginas dos capítulos 6 a 11, menos cinco (129, 132, 142, 149 e 172), das quais só o texto extraído foi lido. A leitura achou uma frase que faltava em S12c, uma caixa de leitura a mais em Q31 e três traduções imprecisas, já corrigidas.
- A campanha foi exportada, importada em outro disco e reaberta: 3.511 links, nenhuma falha. Gerar de novo dá os mesmos arquivos, e nenhum id antigo sumiu.
- Na interface, com a camada nativa simulada, a 1024 px: os 16 Mapas e os 187 Marcadores foram abertos, e os 105 links para Mapa foram seguidos na ida e com o botão Voltar. Também foram abertos todas as Notas e Encontros da campanha, um NPC e um Combate vindo de um Marcador, nos temas claro e escuro, sem erro no console. O app compilado não foi aberto.
