# 60: Conteúdo: Guia do Volo, o que não foi republicado

Status: done
Blocked by: 58, 59

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

As raças, os Inimigos e os itens do Volo que o Multiverse não republicou entram na Biblioteca.

## Bloqueada por

- 58: Conteúdo: Monsters of the Multiverse, raças e criaturas (parte 1)
- 59: Conteúdo: Monsters of the Multiverse, criaturas (parte 2)

## Critérios de aceite

- [x] A lista do que foi deixado de fora por ter versão mais recente está em `## Comments`
- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

Entraram 14 itens, todos sem par em outro Pacote:

- Inimigos (8): Orc Garra de Luthic e Orc Lâmina de Ilneval (192), Orc Maculado de Yurtrus e Orc Mão de Yurtrus (193), Orc Presa Vermelha de Shargaas (194), Devorador de Mentes Lich (146), Vaca (211) e Rothé (212).
- Itens mágicos (4, p. 27): Lâmina da Mente, Armadura de Carapaça da Mente, Chicote da Mente e Escudo da Visão Além do Alcance.
- Equipamento (2, p. 27): Garras Esfoladoras e Manto da Sobrevivência.

Ficou de fora, porque o Monsters of the Multiverse tem a versão mais recente:

- As 13 raças: Aasimar, Firbolg, Golias, Kenku, Povo Lagarto, Tabaxi, Tritão, Bugbear, Goblin, Hobgoblin, Kobold, Orc e Yuan-ti Puro Sangue (lá, Yuan-Ti). Os três tipos de Aasimar viraram opções de um traço do Aasimar.
- 105 fichas com o mesmo nome: Abjurador, Adepto em Artes Marciais, Alhoon, Aprendiz de Mago, Arqueiro, Arquidruida, Auroque, Babau, Banderhobb, Bardo, Barghest, Beijo da Morte, Bisão Fétido, Bodak, Boi, Brontossauro, Bruxa Annis, Bruxa Invernal, Bruxo Xvart de Raxivort, Campeão, Capuzcarlate, Caracol Mangual, Carvalho Guardião, Catoblepas, Cavaleiro Negro, Celerito, Cérebro Ancião, Chefe Vegepigmeu, Chitina, Choldrith, Conjurador, Contemplante, Cria de Kyuss, Cria do Mar, Darkling, Darkling Ancião, Deinonico, Demônio da Mandíbula, Devorador, Devoto Profundo, Draegloth, Encantador, Enxame de Larvas Podres, Enxame de Ratos Cranianos, Espadachim, Estegossauro, Evocador, Flind, Froghemoth, Gigante das Nuvens Sorridente, Gigante de Pedra Sonhador, Gigante do Fogo Encouraçado, Gigante do Gelo Eterno, Gigante Quintessência da Tempestade, Girallon, Gnoll Caçador, Gnoll Lívido, Gnoll Roedor de Carne, Golfinho, Grung, Grung Guerreiro de Elite, Grung Selvagem, Guarda Dragonete, Hadrossauro, Hobgoblin Devastador, Hobgoblin Sombra de Ferro, Ilusionista, Ki-rin, Kobold Escudo de Dragão, Kobold Feiticeiro Escamoso, Kobold Inventor, Korred, Ladrão Mestre, Leucrotta, Mastim das Sombras, Meenlock, Mentetestemunha, Morkoth, Necromante, Neogi, Neogi Filhote, Neogi Mestre, Nilbog, Quetzalcoatlus, Rastreador Rastejante, Rato Craniano, Rothé das Profundezas, Sacerdote da Guerra, Sacerdote Kraken, Saltarelo Gigante, Senhor da Guerra, Shoosuva, Tanarukk, Terrífico, Tlincalli, Transmutador, Ulitharid, Vargouille, Velociraptor, Xvart, Yuan-ti Anátema, Yuan-ti Guarda da Ninhada, Yuan-ti Murmurador da Mente, Yuan-ti Oradora de Pesadelos e Yuan-ti Senhor do Abismo.
- 15 fichas com outro nome (o do Volo → o da Biblioteca): Advinho → Adivinho; Bruxo Arquifeérico → Bruxo da Arquifada; Bruxo Corrompido → Bruxo do Corruptor; Bruxo dos Supremos Anciões → Bruxo do Grande Antigo; Bruxo Firenewr de Imix → Bruxo Firenewt de Imix; Guerreiro Firenewr → Guerreiro Firenewt; Cão Yeti → Cão Yeth; Devorador (Observador) → Gauth; Dimetrodon → Dimetrodonte; Espinhoso → Vegepigmeu Espinhoso; Vegepigmeus → Vegepigmeu; Gigante Boca de Grolantor → Boca de Grolantor; Mantor → Apanhador; Neothelideos → Neothelídeo; Pescador das Cavernas → Pescador de Cavernas.

A comparação foi com o índice de fichas da p. 3 (127 nomes: 8 entraram e 119 ficaram de fora), mais o Rothé das Profundezas, que o índice não traz. `guia-do-volo/classificacao.py` refaz a conta contra os Pacotes prontos.

Correções para o original em inglês (nome, página: antes → depois; fonte):

- Orc Lâmina de Ilneval (192), Azagaia: +6 → +5; aidedd.org.
- Orc Lâmina de Ilneval (192), Comando de Ilneval: sem recarga → recarrega 4–6; aidedd.org.
- Agressivo, em Garra de Luthic e Lâmina de Ilneval (192) e em Maculado e Mão de Yurtrus (193): usa o movimento do turno → move-se até o deslocamento, com a ação bônus; aidedd.org, e dnd-notes-7fb.pages.dev para o Maculado.
- Orc Garra de Luthic (192), Conjuração: conjurador nato → conjurador; aidedd.org.
- Orc Presa Vermelha (194), Ação Astuta: Correr e Furtividade → Disparada e Esconder; aidedd.org.
- Orc Presa Vermelha (194), Assassino: alvo que se aproximou e foi surpreendido, dano crítico → alvo surpreendido, acerto crítico; aidedd.org.
- Vaca e Rothé (211), Carga: 4,5 m → 6 m; dnd-notes-7fb.pages.dev.
- Armadura de Carapaça da Mente (27): vantagem em testes → em testes de resistência; assustado → amedrontado; dnd5e.wikidot.com.
- Chicote da Mente (27): teste e desvantagem em testes → em testes de resistência; dnd5e.wikidot.com.
- Garras Esfoladoras (27): Gigante → Enorme; Minúsculas e Colossais → Miúdas e Imensas; dnd-notes-7fb.pages.dev.
- Manto da Sobrevivência (27): vantagem em testes → em testes de resistência; gás fedorento → névoa fétida; dnd-notes-7fb.pages.dev.

Também foram corrigidos erros de impressão, as ligaduras que o PDF perde e os nomes de magias e termos que o Livro do Jogador escreve de outro jeito. A errata oficial não toca em nenhum dos 14.

Decisões:

- A Vaca entrou porque o Multiverse só trouxe o Boi, com números iguais. O Rothé usa a ficha dela, com visão no escuro, como o livro manda.
- O Devorador de Mentes Lich é a ficha do Lich (Manual dos Monstros, 211) com as mudanças da p. 146. Conjurar Magia, que custa de 1 a 3 ações lendárias, virou três opções, porque o app guarda um custo por opção.
- Garras Esfoladoras: o campo de dano tem o do tamanho Médio; os outros ficam no texto. O livro não diz a categoria, e ficou arma simples. Manto da Sobrevivência: os números são os da Meia-Armadura, a que o livro o iguala. Nenhum dos dois tem preço.
- Sem ficha própria, não viraram itens: variantes de goblinoides conjuradores, opções para yuan-ti e observadores, objetos e montarias das bruxas, armadilhas dos kobolds, covis e tabelas.

Suspeitas aceitas, uma a uma, vistas na imagem (45):

- Devorador de Mentes Lich (42): 37 são partes que vêm da ficha do Lich, que está em outro livro; uma é a linha de idiomas, uma a forma da recarga e três os nomes das opções de Conjurar Magia.
- Orc Mão de Yurtrus (1) e Orc Presa Vermelha (1): parágrafo que continua em outra coluna ou página.
- Rothé (1): o nome dele no texto da Vaca.

Conferência: os 14 itens foram comparados campo a campo com a imagem das páginas, e não só a amostra. A comparação achou quatro erros do livro, corrigidos (um acento, um parêntese, uma maiúscula e "armas de bafo", que é arma de sopro). A CA e os alcances de todas as fichas conferem.

Em aberto, como no livro:

- Orc Maculado (193): a Percepção passiva impressa é 12, e a conta e o original dão 10. O app calcula.
- Devorador de Mentes Lich (146): a frase sobre as almas e a filactéria parece mal traduzida; ficou como está.
- O PDF acaba na p. 224: falta o Apêndice C (225), que é só a lista de monstros.

Para as próximas issues: nenhuma chave daqui coincide com a de outro Pacote, e o glossário não mudou.
