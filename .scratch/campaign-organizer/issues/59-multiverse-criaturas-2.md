# 59: Conteúdo: Monsters of the Multiverse, criaturas (parte 2)

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

A segunda metade do bestiário entra na Biblioteca, traduzida do inglês.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

- Entraram 134 Inimigos, em 26 lotes: de Hellfire Engine (152) a Zuggtmoy (282). Com os 160 itens da 58, o livro está completo: 33 raças e 261 Inimigos, 294 itens, no Pacote de versão 10.
- Lista: igual ao sumário (páginas 3 e 4) e ao apêndice (283 a 285), vistos na imagem, sem faltas nem repetidos.
- Tradução: feita aqui, sem tradutor, com as frases do Manual dos Monstros, como na 58.
- Nomes: valem o glossário e o Guia do Volo em português, salvo erro claro. O `glossario.json` ganhou 107 termos (78 nomes de Inimigos e 29 palavras do texto), a observação de cada nome diz que foi escolhido aqui, e nenhum dos antigos mudou.
- Nomes que não são os do Guia do Volo: Apanhador (o de lá já é o do Cloaker, no Manual dos Monstros), Cão Yeth (o de lá confunde com o yeti), Vegepigmeu Espinhoso (lá, só o adjetivo), Bruxo Xvart de Raxivort (grafia) e os três bruxos, que seguem o patrono do Livro do Jogador.
- Nome, nível de desafio, tamanho, tipo e tendência são os da lista do D&D Beyond para este livro, menos a tendência do Marut e do Narzugon: o livro diz "geralmente", e a lista não.
- Trechos esquecidos: as 796 características das fichas e cada seção do texto corrido foram comparadas com o inglês em tamanho, frases e números. Não falta nada.
- Inimigos: os 134 foram à Biblioteca, a um Encontro e a um Combate, e tudo o que se pode rolar foi rolado (221 ataques e 396 danos), sem falhas.
- Importação com o SRD e os cinco Pacotes prontos, sem falhas. Os cinco são idênticos à cópia feita antes, e os lotes deles foram reconferidos com o glossário novo, sem nada a apontar.

**Amostra**: 66 dos 134 (49%), campo a campo, contra a imagem da página, em três sorteios de 20 e mais 6 no fim.

- 1º sorteio: um erro, a CA do Espadachim (238), 77 em vez de 17. O reconhecimento de texto do PDF leu 1 como 7, e a CA e o alcance não têm conta que os prove. O livro inteiro foi lido de novo por outro reconhecimento de texto, o do Windows, sem internet, e as duas leituras foram comparadas linha a linha. A CA das 261 fichas também foi vista na imagem. Apareceram mais dois: a CA da Cria Estelar Grue (227), 17 em vez de 11, e o alcance da Mordida do Wastrilith (258), 21 m em vez de 3 m. Na 58 não havia nenhum.
- 2º sorteio: números certos e uma omissão nossa. A frase automática do ataque com as duas mãos perdia um trecho em duas fichas, Kobold Escudo de Dragão (163) e Chefe Vegepigmeu (253), e não concordava com o gênero da arma em outras. Foi corrigida no script que a escreve, e por isso em todas.
- 3º sorteio: números certos e um termo em inglês que o glossário traduz, na Mentetestemunha (181). Era o único: o texto das 261 fichas foi comparado com o glossário e com o vocabulário dos cinco livros em português.
- As 6 do fim não tiveram erro.

**Mudaram 8 itens da 58**, só no texto: "Gehenna" virou "Geena", como nos livros em português, no Barghest (60); e "se usado" virou "se usada com as duas mãos" na Espada Longa de Abishai Branco (41), Eladrin do Outono (115), da Primavera e do Verão (116) e do Inverno (117), Giff (138) e Gish Githyanki (140). Os outros 152 são idênticos à cópia.

São 310 correções novas em `correcoes.json`: 304 de leitura e 6 erros do próprio livro. Em cada par, o que está impresso vem primeiro e, depois do ponto e vírgula, como ficou:

- Ogro Bruto da Corrente (201), Punho: alcance sem o número; 1,5 m. Fonte: as outras três fichas de ogro da seção e a ficha pública em aidedd.org.
- Orcus (204), Arcanismo e Percepção: +12; +13. É a conta, a do teste de resistência de Sabedoria e a de uma transcrição pública (dnd-notes-7fb.pages.dev).
- Shadar-Kai Mercador de Almas (214), Sabedoria: 15 com modificador +3; 16. Mesma transcrição, e o teste de resistência e a perícia confirmam.
- Bruxo do Corruptor (255), Cimitarra: dano de concussão; cortante. Fonte: a tabela de armas do Livro do Jogador, a mesma transcrição e aidedd.org.
- Yeenoghu (270), Constituição: 23 com modificador +8; 26. Inteligência: 15 com modificador +3; 16. Mesma transcrição, e os pontos de vida confirmam o +8.

São 18 suspeitas aceitas uma a uma, vistas na imagem. Nas seis primeiras, a conta não fecha, nada no livro explica a diferença, e a ficha pública deste livro traz o mesmo:

- Hydroloth (158), Mordida e Garra: 9 (2d10), e a média é 11. São duas suspeitas.
- Moloch (183), Chicote de Muitas Pontas: CD 24, e a conta dá 23.
- Neogi (192), Escravizar: CD 14, e a conta dá 12. A do Neogi Mestre, também 14, fecha.
- Yagnoloth (268), Sugar Vida: 36 (7d8 + 4), e a média é 35.
- Zaratan (278), Cuspir Pedra: 31 (6d8 + 10), e a média é 37.
- Orcus (204), Cetro de Orcus: ataque +19, por causa da arma mágica +3.
- Ki-Rin (nove suspeitas) e Sacerdote da Guerra (uma): "ki" é parte do nome da criatura. Meenlock: "range" é o verbo ranger.

Em aberto, como no livro:

- Bruxo Xvart de Raxivort (267): Furtividade +3, e a conta dá +4.
- Tlincalli (243), Corrente Farpada: CD 11 para escapar, e a conta dá 14. Yuan-Ti Oradora de Pesadelos (275), Constrição: CD 14 para escapar, e a conta dá 13.
- Rutterkin (210): o texto do traço cita outro nome, de uma versão antiga. Ficou o mesmo nome nos dois lugares.
- A Percepção passiva impressa da Cria de Oblex (197), 12, e do Orcus (204), 22, não é a calculada (10 e 23). O app calcula.

Decisões:

- Opção que tem ataque, dano ou teste de resistência próprio é uma ação à parte, com botão de rolar: Máquina de Fogo Infernal, Kobold Inventor, Orthon, Cria do Mar e Yeenoghu.
- Quando o tipo do dano é escolhido na hora (Kobold Feiticeiro Escamoso, Tortle Druida e Evocador), há um botão de dano por tipo.
- O texto comum a um grupo vai em todas as fichas do grupo.

Fica só no texto, porque o livro não dá uma ficha à parte ou porque o app não calcula: variantes, covis, efeitos regionais, tabelas, traços de cultistas, o item do Narzugon, a resistência do Kobold Escudo de Dragão, que muda com a cor, e a perícia adicional dos dois Oblex maiores. As notas manuscritas das margens e o mapa do templo yuan-ti (277) não entram.

Chaves que coincidem com as de outros Pacotes: entre os 134, nenhuma do mesmo tipo, e por isso nada é substituído. Com outro tipo, os dois itens ficam: `swashbuckler` é também a subclasse do Guia de Xanathar, e `tortle`, a raça deste livro.

Para as próximas issues:

- Issues 60 e 61: a versão daqui substitui a de lá só quando a chave é a mesma. No Mordenkainen, das 139 fichas da lista por nível de desafio (254), 126 têm aqui o mesmo nome e 12 voltaram com o nome mudado, e não devem entrar de novo: três shadar-kai, quatro autômatos (Clockwork) e os cinco pesarosos (Sorrowsworn). Só Abyssal Wretch não tem par.
- Em livro escaneado, a CA e o alcance não têm conta que os prove. Em `livros/conversao/`, `paginas_jpg.py` faz as imagens e `segunda-leitura.ps1` lê as páginas de novo, sem internet. `monstros-do-multiverso/duas_leituras.py <de> <até>` mostra as linhas em que os números diferem, e serve de modelo para outro livro.
- `monstros-do-multiverso/em_ingles.py` e `termos_usados.py <de> <até>` acham inglês esquecido e termos do glossário traduzidos de outro jeito.
