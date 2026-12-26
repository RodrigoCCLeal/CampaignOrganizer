# 65: Strahd: Inimigos, NPCs e itens

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

Os Inimigos e itens próprios de Curse of Strahd entram em um Pacote, e os NPCs entram na campanha com Ficha, imagem e anotações.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] Strahd e os NPCs principais têm Ficha e anotações com objetivos e segredos
- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

Feito, em duas partes, as duas em `livros/`:

- O Pacote `maldicao-de-strahd`, com 32 itens: 18 Inimigos, 12 itens mágicos e 2 equipamentos.
- A campanha em `livros/campanha-strahd/pronta/`, com 124 NPCs, todos com Ficha e anotações, e 52 com retrato. Como gerar, conferir e continuar está em `docs/campanha-strahd.md`.

Ficou de fora do Pacote:

- Vale a versão de 2021, do Van Richten: `wereraven`, `haunted-one` e `monster-hunters-pack`. Os NPCs homens-corvo usam a ficha de lá. Nenhum outro item repete os Pacotes prontos, comparados por chave, nome e semelhança.
- Não é item da Biblioteca, ou depende do lugar: a tabela de bugigangas, o espelho da área N3p, as gemas do Mago dos Vinhos, as dádivas sombrias, o cajado de Jakarion, o crânio voador. São das issues 66 a 69.

NPCs, o critério: todo indivíduo com nome, vivo ou morto-vivo, que tenha papel, motivação, segredo ou ficha na aventura. Ficaram de fora:

- Só citados na história: Barov, Ravenovia, Sergei, Tatyana, Marina, Leo Dilisnya, Khazan, Artimus, Stefan Gregorovich, Intree Sik-Valoo, os outros nomes das criptas e Kavan.
- Cadáveres: Gustav Herrenghast, Kolyan Indirovich, Dalvan Olensky, Jakarion e a cabeça de Yan.
- Aparições sem ficha: Varushka, Santa Markovia e Argynvost.
- Figurantes: os criados de Lady Wachter (Dhavit, Madalena, Amalthia e Haliq), a ama e o bebê Walter.
- Criaturas sem papel de personagem: Lorghoth, a Roca do Monte Ghakis, Piccolo e Drusilla.
- Só dos ganchos de aventura: Morwen, Zelraun Roaringhorn, Lanniver Strayl, Eravien Haund e Davra Jassur.

Decisões:

- A Ficha é a própria do NPC, quando o livro a tem, ou a cópia do Inimigo indicado, com as mudanças que o livro manda. O rodapé das anotações diz qual e o que mudou. Quando o livro não dá números (Dimira, Freek, Myrtle, Lucian Jarov, Yeska, Ilya), a base é o Plebeu, e a anotação diz isso.
- Retratos: só ilustrações com legenda ou com a descrição do livro que as identifique. As três noivas foram separadas pela roupa descrita. Brom e Bray usam a imagem da família, porque a legenda não diz quem é quem. A bruxa que abre o capítulo 6 não tem legenda e não foi atribuída a Morgantha.
- Vladimir Horngaard foi montado com a ficha do ressurgido, como o livro manda; os 192 pontos de vida não têm fórmula.
- Os itens mágicos dos capítulos não têm raridade no livro: foi escolhida, e uma nota no item diz isso.
- Glossário: 67 termos novos. Vale "Barovia", sem acento, que já estava nos Pacotes prontos, e "convenção" para "coven". Nenhum outro Pacote mudou, e os lotes de todos foram reconferidos.

Correções: 50 de leitura do OCR (letra no lugar de número) e 7 da errata oficial 1.1:

- Árvore Infectada (230): pontos de vida, 149 (13d12 + 65) → 92 (8d12 + 40).
- Ezmerelda (231): o nome da seção sobre a prótese e a frase que dizia que ela a esconde.
- Strahd (240): golpe desarmado, só na forma de vampiro → de vampiro ou lobo, e dano de concussão → cortante; mordida, só de morcego ou vampiro → qualquer forma.

Suspeitas aceitas, vistas na imagem:

- 769ac02c, Espada do Sol: o 1d8 não está no texto; vem da Lâmina do Sol, do Guia do Mestre.
- 4290ef77, Ezmerelda: o +8 da rapieira +1 é o impresso (Destreza 4, proficiência 3, arma 1).
- 8b22cb67 e 9bae36b7, Vladimir: os 2d6 vêm do Punho do ressurgido, do Manual dos Monstros.
- b95171aa, Vladimir: o +9 é o impresso (Força 4, proficiência 3, arma 2).

Achado fora do escopo: a Lâmina do Sol do Pacote do Guia do Mestre não diz que a luz dela é luz solar, como diz o original em inglês. Corrigido depois, com o aval do usuário (veja a issue 53).

Conferência: a CA, os alcances e os números de todas as 18 fichas foram vistos na imagem. A amostra do relatório (5 de 32) não tinha erro; fora dela, dois erros de tradução foram achados e corrigidos (Planador Asa de Dragão e Pastel dos Sonhos). As anotações de 13 NPCs sorteados foram comparadas com o texto do livro, sem erro. `importar.mjs` não deu falhas. A campanha foi exportada, importada em outro disco e reaberta: 124 NPCs, 488 links e 52 imagens, nenhum ausente. Gerar de novo dá os mesmos arquivos. Na interface, com a camada nativa simulada, foram vistos a importação, a lista, Strahd, Sir Godfrey, Clovin e o topo da tela de Ireena.
