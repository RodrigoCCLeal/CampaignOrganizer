# 57: Conteúdo: Tasha, magias e itens

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

As magias e os itens mágicos do Caldeirão de Tasha entram na Biblioteca.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] Os acentos embaralhados pela extração foram corrigidos
- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

- Entraram 68 itens, em 8 lotes: 21 magias (páginas 105 a 117) e 47 itens mágicos (páginas 120 a 135). Com os 108 da issue 56, que ficaram idênticos à cópia feita antes, o Pacote tem 176 itens.
- Lista: as 21 magias são as da tabela da página 104, e os 47 itens mágicos, os títulos das páginas 120 a 135 e as linhas da tabela da página 119, sem faltas. As duas listas são também as do D&D Beyond para este livro.
- Amostra: 14 dos 68 itens (21%), 4 magias e 10 itens mágicos, sorteados e comparados campo a campo com a imagem, sem erro. Antes dela, os 68 textos foram lidos inteiros.
- Fichas, com o código do app e sem falhas: em cada classe, no 20º nível, todas as magias novas da classe no nível certo e nenhuma outra (artífice 7, bardo 2, bruxo 15, clérigo 2, druida 3, feiticeiro 11, mago 19, paladino 2 e patrulheiro 3); os 47 itens no inventário, com 39 opções de escolha, em 152 Fichas; e 712 conferências com valores escritos à mão, entre elas a lista do artífice, agora com as 95 magias do livro, e as oito listas de magias adicionais, agora completas.
- Nenhuma das 30 subclasses do livro mostra mais uma chave no lugar do nome, e as 2.819 citações entre itens dos cinco Pacotes têm item. Nenhum dos 68 repete a chave de outro Pacote.
- Importação com o SRD e os outros quatro Pacotes prontos, e os 1.801 itens dos cinco conferidos no app, sem falhas. Os 262 lotes dos cinco livros foram reconferidos com o glossário novo, sem nada a apontar.
- São 367 correções novas em `correcoes.json`: 84 para o original em inglês, listadas abaixo, e 283 de leitura, digitação, medida, termo e tradução automática. As 116 da issue 56 não mudaram.
- São 5 suspeitas aceitas, vistas na imagem: "Guardião" em Emblema do Guardião (126) e em Guardião da Vida (133), que não é a classe patrulheiro; "Feitiço" em Tatuagem do Feitiço Forjado (134, duas), que é nome próprio; e "de um círculo", que é a magia Círculo Mágico, no Demonômico (124).

Padrões, os das issues 47, 53, 55 e 56:

- Um item por entrada do livro. Os bônus de +1 a +3, a Tatuagem de Absorção, a Tatuagem da Barreira e os Fragmentos de Essência são uma escolha na Ficha, com raridade variável onde ela muda.
- Os quadros de estatísticas das magias de invocação e do Poderoso Servo de Leuk-o estão no texto: dependem do nível da magia, ou não são Inimigos.
- São Efeitos: os bônus em ataque e dano com arma, em ataque com magias e em ataque desarmado, a classe de armadura e as resistências das tatuagens, e as magias que o item conjura à vontade.

Corrigido para o original em inglês, a pedido do usuário. As fontes são do D&D 5e de 2014: (D) as listas do D&D Beyond filtradas pelo livro; (E) a errata oficial; (T) o texto da regra em inglês, em dnd5e.wikidot.com, com uma segunda fonte onde havia dúvida. Nenhuma foi só de memória. Cada uma está em `original.py`, na pasta do livro, com o motivo: tirar a linha e refazer as correções e os lotes desfaz só aquela. Em cada par, o que o livro dizia vem primeiro e, depois do ponto e vírgula, como ficou.

Magias:

- Disfarce Sobrenatural de Tasha (105): material sem preço; no mínimo 500 po (T).
- Chicote Mental de Tasha (105) e Fortaleza Intelectual (106): em níveis superiores, um alvo a mais por espaço; por nível do espaço (T).
- Fortaleza Intelectual (106): duração de 1 minuto; 1 hora (D).
- Invocar Aberração (106): Raio Ocular e Pancada Psíquica em um alvo; em uma criatura. Pancada Psíquica com arma; com magia (T).
- Invocar Construto (108): pontos de vida por nível acima do 3º; do 4º (E). Material com dois objetos; um cofre só, com preço mínimo. Faltava o começo do texto (T).
- Invocar Corruptor (109): voo do diabo de 12 metros; 18. Arremessar Chamas põe fogo no que o alvo leva; no objeto atingido. Preço exato do material; mínimo (T).
- Invocar Elemental (110): faltava o idioma Primordial. Preço exato do material; mínimo (T).
- Invocar Fada (111): Força 18, Destreza 15, Constituição 17, Inteligência 4 e Sabedoria 10, que eram do elemental; 13, 16, 14, 14 e 11. Faltavam cinco linhas do quadro. Espada Curta com 1d6 + 6 de energia; 1d6 + 3 perfurante e mais 1d6 de energia. Em Jubiloso, faltavam por quem e a duração, de 1 minuto. Preço exato do material; mínimo (T).
- Invocar Besta (112): alcance de 18 metros; 27. Só V; V, S e M. Sem concentração; com (D). O material, de 200 po (T).
- Invocar Morto-vivo (113): visão no escuro de 36 metros; 18. Toque Mortal com 1d10; 1d8. Virote do Túmulo e Garra Apodrecida em uma criatura; em um alvo. Preço exato do material; mínimo (T).
- Invocar Prole das Sombras (114): alcance de 18 metros; 27. Só V; V, S e M. Sem concentração; com (D). O material, de 300 po (T). Imunidade a dano necrótico; resistência. Furtividade Sombria como reação; ação bônus (T).
- Lâmina do Desastre (115): lâmina de 1,5 metro; 90 centímetros (T).
- Lâmina Estrondosa (116): dano extra a quem se move depois do próximo turno; antes (T).
- Mortalha Espiritual (116): tipo de dano a cada ataque; escolhido ao conjurar (T).
- Sonho do Véu Azul (117): material com uma criatura que está no mundo de destino; vinda dele (T).

Itens mágicos:

- Atlas de Infinitos Horizontes (121), Cartilha da Afeição do Tecelão (122), Códex do Invocador de Planos e Compêndio Alquímico (123), Livro da Alma e Carne e Manuscrito Duplicado (129), Tratado Fulminante e Versos Protetores (135): foco para todas as magias; só para as de mago (T).
- Caldeirão do Renascimento (122) e Fragmento Astral (127): foco só para as magias de druida e de feiticeiro; para as de quem o usa (E).
- Caldeirão do Renascimento (122) e Ramo de Sinos (131): sintonização com druida ou feiticeiro; druida ou bruxo (T, e D confirma a sintonização).
- Dentes de Dahlver-Nar (3 metros, 124; 9 metros no dente 12, 125), Emblema do Guardião (9 metros, 126), Fragmento Astral (9 metros, 127), Fragmento do Plano Distante (9 metros) e Lira da Construção (90 metros, 128): distância exata; até ela (T).
- Cajado de Rao (121 e 122), Códex do Invocador de Planos (123), Demonômico de Iggwilv (124) e Ramo de Sinos (131): demônio; corruptor de todo tipo, e também celestial no Ramo (T).
- Caldeirão do Renascimento (122): componente das magias de adivinhação; da magia Vidência. Volta à vida sem dizer como; como por Reviver os Mortos (T).
- Demonômico de Iggwilv (123): uma propriedade benéfica maior; uma prejudicial maior (T).
- Dentes de Dahlver-Nar (125 e 126): dente 4, dano extra contra quem não fez uma jogada; contra quem não teve um turno, e as bruxas formam uma convenção. Dente 8, uma perícia que não existe; Intuição. Dente 16, presa de outra criatura; do Senhor das Profundezas. Dente 19, cone de 30 metros; 27. Dente 20, um clérigo; a ficha Sacerdote (T).
- Foice da Lua (127): faltava a última propriedade, 1d4 a mais na cura (T).
- Poderoso Servo de Leuk-o (129 e 130): Mente de Metal, com todas as criaturas sintonizadas; com alguma. Age sozinho sem sintonização; sem tripulação. Ataca as desatentas; as não sintonizadas. Uma frase sobre autoria não fazia sentido (T).
- Tambor Fabricante de Ritmo (131): recupera o uso da Inspiração de Bardo; um uso (T).
- Tarokka das Almas de Luba (132): duas almas eram Espectros; são Aparições. O benefício da alma liberada é a Prosperidade da Reviravolta do Destino (T).
- Tatuagem da Marca da Umbra (134): a reação volta ao amanhecer; ao pôr do sol (T).
- Tatuagem de Aperto em Espiral (134): "long" era tempo; é o tamanho dos desenhos (T).

Erros do próprio livro, corrigidos por outra página dele, por outro livro ou pela própria regra:

- Invocar Prole das Sombras diz 8º círculo na descrição (114); vale o 3º, da tabela (104) e das listas (30 e 68). A escola de Invocar Morto-vivo é necromancia, como na descrição (113) e na tabela; a lista da página 68 diz outra.
- O quadro de Invocar Besta (112) tem um começo de linha de outra magia, com outros pontos de vida.
- Faltam as letras dos componentes de Lâmina Estrondosa (116).
- Medidas em pés e milhas, "l" no lugar de 1 e, na leitura do PDF, colunas de tabelas misturadas (125, 126, 127, 133 e 134), refeitas pela imagem.

Nomes que mudaram em relação ao título da página:

- Fragmento de Faéria e Fragmento da Umbra (128) e Tatuagem da Marca da Umbra (134): o livro deixa os planos em inglês, e os nomes são os do Livro do Jogador.
- Invocar Fada (111) e Invocar Prole das Sombras (114), como nas listas das páginas 30 e 68 e na tabela; Invocar Besta (112), pelo glossário.
- A tabela da página 119 dá outros nomes a vários itens: vale o título da descrição.
- Glossário: Deep Speech é Dialeto Subterrâneo, e Undercommon, Subcomum, como no Livro do Jogador. A issue 56 tinha tomado o "Dialeto Obscuro" deste livro por Undercommon; nenhum item dela usa o termo.

Fica só no texto, porque os Efeitos do app não representam:

- bônus na CD das magias (os seis itens de +1 a +3 e a Sanfona de Folião);
- cargas e o que elas pagam, usos por amanhecer e as magias conjuradas uma vez por amanhecer (Sanfona, Tarokka, Tatuagem Mascarada, quatro da Lira da Construção e algumas dos Dentes): o app só conta usos por descanso;
- visão no escuro, vantagens, dano extra e o que depende de situação;
- a Tatuagem da Barreira rara, que limita a +2 o bônus de Destreza: a incomum e a muito rara são Efeitos;
- a opção de Essência dos Fragmentos: a escolha fica marcada, e o que ela faz está no texto.

Ficou de fora, porque não é magia nem item mágico: a abertura do capítulo e as falas da Tasha, Viajando para Outros Mundos (117), Personalizando Magias (118), as regras gerais das tatuagens mágicas e a tabela da área que elas cobrem (119) e o quadro sobre a Mãe Luba e os Vistani (132).

Em aberto, para o usuário decidir. São só palavras, e ficaram como no livro:

- nomes que traduzem mal o original: Devoto de Censer (126), que é um incensário; Tatuagem da Etapa Fantasma (133), que é um passo; Cartilha da Afeição do Tecelão (122); e Manuscrito Duplicado (129), que é enganoso;
- Livro da Alma e Carne (129), a aparência é de morto, e não "mortal"; Poderoso Servo de Leuk-o (131), a frase do tamanho da explosão conjunta; Dentes de Dahlver-Nar, dente 8 (125), a distância da telepatia.

Para as próximas issues:

- Issues 58 e 59 (Monsters of the Multiverse): acrescente os termos direto no glossário e não rode `termos.py glossario`, do Tasha, que o refaz sem eles. A errata oficial de cada livro está em dndbeyond.com/sources/dnd/sae.
- Issue 62 (Van Richten): Shadowfell é Umbra, e Feywild, Faéria.
- Issue 63 (Costa da Espada): `booming-blade`, `green-flame-blade`, `lightning-lure` e `sword-burst` já estão aqui, na versão que vale: não os inclua.
- Issue 64 (material dracônico): uma magia de invocação com quadro de estatísticas segue as "Invocar" daqui; o modelo é `magias_tasha.py`, com `cap3.py`.
- Issues 65 e 69 (Curse of Strahd): os nomes das cartas do tarokka já estão em `lubas-tarokka-of-souls`; a carta Beast ficou "A Besta", pelo glossário. Use os mesmos.

Depois, pela regra do usuário (na divergência entre versões, vale a mais recente em inglês, só do D&D 5e de 2014):

- 7 trechos desta parte foram corrigidos para o original, com a página entre parênteses, na lista abaixo. Fontes: (T) o texto da regra em inglês, em páginas públicas. Antes, depois e a fonte de cada um estão em `livros/correcoes-para-o-original.md`. Para desfazer um, veja "Qual versão vale" em `docs/conversao-dos-livros.md`.
- Conferido: o relatório do livro não tem nada a resolver; os cinco Pacotes e as Fichas passam no código do app, sem falhas; e só mudaram os itens citados, em relação à cópia de antes, em `livros/conversao/backup/antes-do-original/`.

- Cartilha do Tecelão de Corações (122): era outro nome; em inglês é Heart Weaver’s Primer (T).
- Dentes de Dahlver-Nar, dente 8 (125): é o alcance da telepatia (T).
- Incensário do Devoto (126): era outro nome; em inglês é Devotee’s Censer, e “censer” é incensário (T).
- Manuscrito Enganoso (129): era outro nome; em inglês é Duplicitous Manuscript, e “duplicitous” é enganoso (T).
- Livro da Alma e Carne (129): a aparência é de morto (T).
- Poderoso Servo de Leuk-o (131): a explosão com a Máquina de Lum tem o triplo do tamanho e do dano (T).
- Tatuagem do Passo Fantasma (133): era outro nome; em inglês é Ghost Step Tattoo, e “step” é passo (T).
