# 58: Conteúdo: Monsters of the Multiverse, raças e criaturas (parte 1)

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

As raças e a primeira metade do bestiário entram na Biblioteca, traduzidas do inglês.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

- Entraram 160 itens, em 30 lotes: as 33 raças do capítulo 1 (páginas 6 a 36) e 127 Inimigos (páginas 38 a 151).
- **Corte**: a 58 vai de A a G, até Guard Drake (151). A 59 começa em Hellfire Engine (152) e tem os 134 Inimigos restantes. O livro tem 261.
- Lista: igual ao sumário (páginas 3 e 4) e ao apêndice (283 a 285), sem faltas nem repetidos. A única a mais é a Estátua Sagrada (114), que nenhum dos dois traz, por não ter nível de desafio, mas que tem ficha própria.
- Tradução: feita aqui, sem tradutor. Os cabeçalhos e as frases de fórmula saem por tabelas, nas palavras do Manual dos Monstros; o resto foi traduzido um Inimigo por vez, com os números conferidos contra o inglês por script.
- Nomes: valem o glossário e o Guia do Volo em português, salvo erro claro. Os que faltavam foram escolhidos aqui, e a observação de cada um no `glossario.json` diz isso. O glossário ganhou 132 termos, entre nomes e palavras do texto, e nenhum dos antigos mudou.
- Amostra: 35 dos 160 itens (22%), 9 raças e 26 Inimigos, comparados campo a campo com a imagem. Houve um erro, no nível de desafio do Bisão Fétido (72): um conserto de leitura nosso tinha pegado o da ficha vizinha. Por isso todos os consertos de leitura feitos à mão, os erros do livro e as suspeitas foram vistos de novo na imagem. A segunda metade da amostra, sorteada depois disso, não teve erro.
- Nome, nível de desafio, tamanho, tipo e tendência dos 127 Inimigos são os da lista do D&D Beyond para este livro.
- Trechos esquecidos: as 749 características das fichas e cada seção do texto corrido foram comparadas com o inglês em tamanho, frases e números, e as diferenças, vistas uma a uma. Não falta nada.
- Raças: cada uma foi posta em três Fichas (1º, 3º e 5º nível), com valores escritos à mão a partir da imagem: atributos, CA, pontos de vida, deslocamentos, resistências, perícias, recursos, magias com CD e ataque, e escolhas. São 99 Fichas, sem falhas. Como prova do conferidor, 364 valores esperados foram trocados de propósito, e todos foram acusados.
- Inimigos: os 127 foram à Biblioteca, a um Encontro e a um Combate, e tudo o que se pode rolar foi rolado (209 ataques e 365 danos), sem falhas.
- Importação com o SRD e os cinco Pacotes prontos, sem falhas. Os cinco são idênticos à cópia feita antes, os lotes deles foram reconferidos com o glossário novo, sem nada a apontar, e a importação de cada um continua sem falhas.
- Errata oficial: não há documento para este livro (visto em dezembro de 2026). Nada a aplicar.

São 294 correções em `correcoes.json`: 289 de leitura (dados que a leitura do PDF traz com letras no lugar dos números) e 5 erros do próprio livro. Em cada par, o que está impresso vem primeiro e, depois do ponto e vírgula, como ficou:

- Bisão Fétido (72): nível de desafio 1/2 com 50 XP; 100 XP. Fonte: o XP das outras fichas do mesmo nível e a tabela do Guia do Mestre. A lista do D&D Beyond confirma o 1/2.
- Esganador (76): nível de desafio 1 com 100 XP; 200 XP. Mesma fonte, e a ficha pública em aidedd.org.
- Drow Lâmina das Sombras (105): média 27 para 7d6 + 5; 29. É a conta da fórmula.
- Dybbuk (113): o segundo deslocamento, que pode pairar, não diz o modo; é de voo, o único que pode pairar.
- Mirmidão Elemental da Água (123): Constituição 15 com modificador +3; 16. Os pontos de vida confirmam o +3. O 17 também serviria: o 16 é o de uma transcrição pública (azgaarnoth.tedneward.com), e a de aidedd.org repete o 15.

São 12 suspeitas aceitas uma a uma, vistas na imagem. Nas quatro da primeira linha, nada no livro explica a diferença:

- Bael (54), Pavor: CD 22, e a conta dá 21. Bruxa Invernal (62), Banquete Horripilante: 15, e a conta dá 14. Bruxo da Morte Mentor (87), Raio Sepulcral: 16, e a conta dá 14. Geryon (136), Olhar Infernal: 23, e a conta dá 21.
- Barghest (60), Banimento pelo Fogo, CD 15; Froghemoth (130), regurgitar, CD 20; e Giff (138), granada, CD 15: a ficha pública deste livro em aidedd.org traz as mesmas.
- Comandante Supremo Githyanki (141): ataque +12, por causa da arma mágica +3.
- Estátua Sagrada (114), os dois ataques: +8, com a proficiência do Eidolon que a ocupa. São duas suspeitas.
- Gauth (133) e Contemplante (134): o dado está no plural em inglês, que a ferramenta não reconhece. São duas suspeitas.

Decisões:

- Cada raça traz as regras comuns do começo do capítulo (aumento de atributos, idiomas, tipo, deslocamento), e a Ficha funciona sem a página 5.
- A Estátua Sagrada usa valores do Eidolon que a ocupa. O app pede números: ela entra com nível de desafio 0 e 0 XP, e uma nota no texto diz que isso é da conversão.
- Cada raio ocular é uma ação, como no Manual dos Monstros.

Fica só no texto, porque o livro não dá uma ficha à parte ou porque o app não calcula:

- variantes (invocações do Amnizu e dos drow, Contemplante como familiar, Guarda Dragonete por cor de dragão e outras), venenos dos grungs, traços de cultistas, covis, efeitos regionais e tabelas;
- nas raças: visão no escuro, ataques desarmados que causam 1d6, benefícios que só valem durante uma transformação (Transmorfo e Aasimar) e a armadura natural do Povo Lagarto por cima de uma armadura pior. Na Ficha, tire a armadura para usar a natural.

Em aberto, como no livro:

- Cavaleiro Negro (63): o arco curto causa 1d6 + 2, e a Destreza da ficha é +0. O ataque, de +3, fecha com ela.
- Duergar Déspota (107): CD 12 na conjuração; a conta dá 14.

Chaves que coincidem com as de outros Pacotes. Com o mesmo tipo, só `aasimar`: a daqui, mais recente, substitui a do Guia do Mestre. Com outro tipo, os dois itens ficam: `eladrin` é raça aqui e sub-raça no Guia do Mestre; 13 raças têm a chave de um Inimigo do Manual dos Monstros; e os Inimigos `bard` e `champion` têm a da classe e a da subclasse do Livro do Jogador.

Para as próximas issues:

- Issue 59: o passo a passo está em `livros/conversao/monstros-do-multiverso/progresso.txt`, com o que já foi visto na imagem das páginas 152 em diante. `esperados.json` só tem a 58: `python lista.py gravar 59` acrescenta o resto.
- Issues 60 e 61: a versão daqui substitui a de lá só quando a chave é a mesma. Os magos por escola têm "Wizard" no nome original deste livro, e os do Volo, de memória, não: não os inclua de novo. Os nomes do Volo em português que tinham erro (Hadrossauro, Dimetrodonte e os dois Firenewts) já estão corrigidos no glossário.
- Uma raça se confere na Ficha com `livros/conversao/racas-no-app.mjs` e `racas`, em `<livro>/fichas-*.mjs`.
