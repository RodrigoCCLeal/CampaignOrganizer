# 55: Conteúdo: Xanathar, magias e itens

Status: done
Blocked by: 44

Spec: `.scratch/campaign-organizer/spec.md`

## O que construir

As magias e os itens mágicos do Guia de Xanathar entram na Biblioteca.

## Bloqueada por

- 44: Conteúdo: ferramenta de conversão dos livros

## Critérios de aceite

- [x] O Pacote passa na validação do app e é importado sem erros
- [x] Os itens têm nome em português e em inglês, chave comum e Referência com livro e página
- [x] Uma amostra de pelo menos 10% dos itens foi conferida contra o livro, e os erros encontrados foram corrigidos
- [x] A lista de itens foi comparada com o índice do livro, sem faltas
- [x] Nada extraído do livro foi para o Git

## Comments

- Entraram 143 itens, em 12 lotes: 95 magias (páginas 150 a 171) e 48 itens mágicos comuns (páginas 136 a 140). Com os 46 da issue 54, que ficaram idênticos à cópia feita antes, o Pacote tem 189 itens.
- Lista: as 95 magias descritas são exatamente as das listas por classe (páginas 147 a 149), e os 48 itens mágicos são os da tabela de itens comuns (páginas 140 e 141) que não vêm do Guia do Mestre. Sem faltas. Os outros quatro da tabela (dois pergaminhos e duas poções) são daquele livro.
- Amostra: 16 itens sorteados (11%), 11 magias e 5 itens mágicos, conferidos campo a campo com a imagem, sem erro. Antes dela, os números, os dados rolados, os componentes e as listas de classe das 143 foram lidos na imagem.
- As listas de classe foram copiadas das imagens, porque a leitura do PDF mistura as colunas. No código do app, Fichas de 20º nível de cada classe mostram, no nível certo, todas as magias novas da classe e nenhuma outra: bardo 12, bruxo 36, clérigo 7, druida 40, feiticeiro 55, mago 77, paladino 3 e patrulheiro 9. Todas entram na Ficha.
- Importação com o SRD, o Livro do Jogador, o Manual dos Monstros e o Guia do Mestre, sem falhas.
- São 363 correções novas em `correcoes.json`, a maioria de leitura.
- São 23 suspeitas aceitas uma a uma, depois de vistas na imagem, com base no aval do usuário repassado pelo coordenador para as issues 53 a 59.
- Nenhuma magia ou item repete a chave de outro Pacote.

Erros do próprio livro, corrigidos com o motivo:

- "acima do" nível errado em Chamado Infernal (5º, e não 2º, página 152), Coroa de Estrelas (7º, e não 4º, 154) e Transferência de Vida (3º, e não 2º, 170): a própria frase mostra o nível;
- Inteligência e Sabedoria trocadas no quadro do Pequeno Servo (169): a Percepção passiva 10 pede Sabedoria 10;
- falta de "metros" no alcance de Maremoto (164) e Transmutar Pedra (171);
- 1,54 centímetro onde é uma polegada, 2,54, em Fortaleza Poderosa (159, pelo original, de memória);
- um dado ilegível em Infestação (161), concordância e letras trocadas em campos;
- a lista do bardo põe Fortalecimento de Perícia no 9º nível; vale o 5º, da descrição e das listas de feiticeiro e mago;
- a descrição da Flecha Inquebrável diz item maravilhoso, e a tabela, arma: ficou arma, como toda munição mágica.

A altura dos tetos do forte, em Fortaleza Poderosa (158), não se vê na imagem: os 3 metros são do original, de memória.

Em aberto quando a issue fechou, e resolvido depois (ver o fim destes comentários). Tinha ficado como no livro, mas o original em inglês, de memória e sem conferência, parecia dizer outra coisa:

- alcance: Abraço Terrestre e Lufada, 90 metros (seriam 9); Catapulta, 45 metros e voo de 18 (seriam 18 e 27); Queimadura de Aganazzar, pessoal (seriam 9 metros);
- duração: os quatro Mantos, 1 minuto (seriam 10); Redemoinho, 1 hora (seria 1 minuto); Parede de Luz, sem concentração (teria);
- números: Esfera Aquosa, 3 metros de raio (seria 1,5); Imolação, 7d6 e 3d6 (seriam 8d6 e 4d6); paredes do forte de Fortaleza Poderosa, 6 centímetros (seriam 15);
- texto que falta: a imunidade de construtos e mortos-vivos em Causar Medo, o rito fúnebre em Cerimônia e a frase de abertura de Lufada;
- Chamado Infernal fala em demônio, e o original, em diabo.

Para as próximas issues:

- Soar os Mortos é um truque de necromancia novo e não entra sozinho na escolha do Domínio da Morte, como a issue 53 já avisou.
- Issue 57 (Tasha): `magias-nas-fichas.mjs <livro>`, em `livros/conversao/`, confere as magias de um livro nas Fichas de todas as classes. Uma magia deste livro que volte no Tasha segue a versão mais recente, com a mesma chave.

Depois, a pedido do usuário ("Pode corrigir as magias do Xanathar para o original"):

- 42 das 95 magias mudaram, e só elas: os outros 161 itens do Pacote, na versão 4, ficaram idênticos à cópia feita antes, em `livros/conversao/backup/xanathar-antes-do-original/`. Para desfazer uma, tire a linha dela de `original.py`, em `livros/conversao/guia-de-xanathar/`, e refaça as correções e os lotes.
- As 95 foram comparadas com o texto em inglês do D&D Beyond e com a errata oficial do livro. Cada mudança está em `correcoes.json`, com o motivo e a fonte.
- Pela errata oficial: Espírito Curativo cura um número de vezes limitado (1 mais o modificador do atributo de conjuração, no mínimo 2); Arma Sagrada mede os 9 metros a partir da arma; Espinho Mental ganha 1d8 por nível acima; Transferência de Vida causa dano que não pode ser reduzido.
- Alcance: Abraço Terrestre, Lufada e Queimadura de Aganazzar, 9 metros; Catapulta, 18; Golpe Trovejante, 1,5; Tremor de Terra, 3.
- Duração: os quatro Mantos, 10 minutos; Redemoinho, 1 minuto; Parede de Luz, com concentração; Transmutar Pedra, até ser dissipada; Controlar Chamas, Moldar Água e Moldar Terra, instantânea ou 1 hora.
- Dano e área: Imolação, 8d6 e 4d6; Soar os Mortos, 1d12 em alvo ferido; Esfera Aquosa, 1,5 metro de raio; Faca de Gelo, a 1,5 metro do alvo; Fortaleza Poderosa, paredes de 15 centímetros; Catapulta, voo de 27 metros.
- Regras que faltavam ou estavam trocadas: Causar Medo, Cerimônia (o rito fúnebre), Chamado Infernal (diabo), Criar Fogueira, Criar Homúnculo (a adaga não é consumida), Esfera Aquosa, Gaiola da Alma, Guardião da Natureza, Manto de Pedra, Manto de Vento, Maremoto, Ossos da Terra, Pirotecnia, Raio de Caos, Transmutar Pedra, Tremor de Terra e Vendaval.
- Só o termo da regra: Encontrar Montaria Maior e Templo dos Deuses (corruptor), Inundação de Energia Negativa, Ira da Natureza e Laço.
- Conferido no código do app: importação com todos os Pacotes e Fichas de todas as classes, sem falhas.
- A mesma errata muda dois itens da issue 54, que ficaram como no livro, porque o pedido foi só das magias: o Disparo Arcano, do Arqueiro Arcano, vale para qualquer flecha; o do Guardião Ancestral, uma tabela que não está no Pacote.

Depois, pela regra do usuário (na divergência entre versões, vale a mais recente em inglês, só do D&D 5e de 2014):

- 8 trechos desta parte foram corrigidos para o original, com a página entre parênteses, na lista abaixo. Fontes: (E) a errata oficial; (T) o texto da regra em inglês, em páginas públicas. Antes, depois e a fonte de cada um estão em `livros/correcoes-para-o-original.md`. Para desfazer um, veja "Qual versão vale" em `docs/conversao-dos-livros.md`.
- Conferido: o relatório do livro não tem nada a resolver; os cinco Pacotes e as Fichas passam no código do app, sem falhas; e só mudaram os itens citados, em relação à cópia de antes, em `livros/conversao/backup/antes-do-original/`.

- Boneca Falante (137): a condição precisa ser observável (E).
- Instrumento da Escrita (138): um bardo escreve mais sete palavras (T).
- Munição Colossal (139): é um teste de resistência (T).
- Varinha Carrancuda (139): é um teste de resistência (T).
- Varinha Sorridente (140): é um teste de resistência (T).
- Abraço Terrestre de Maximilian (150): o espaço é um quadrado de 1,5 metro (5 pés) de lado (T).
- Erupção de Terra (156): a porção é um quadrado de 1,5 metro (5 pés) de lado (T).
- Muralha de Água (165): a seção é um quadrado de 1,5 metro (5 pés) de lado (T).
